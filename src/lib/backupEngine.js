import { base44 } from '@/api/base44Client';
import { mapaIds, reenlazarFilas } from '@/lib/vinculos';
import {
  enLotes, sinMetadatos, planRestauracion, planSobrantes, firmaRegistro,
  planDuplicados, revisarPlanDuplicados, quitarDuplicados,
} from '@/lib/copiasLotes';
import {
  conReintento, crearFreno, crearFrenoGlobal, esDemasiadasPeticiones, errorLecturaIncompleta,
} from '@/lib/limiteServidor';

// ── Motor de copia de seguridad / restauración / duplicados ────────────────
// Vive fuera de BackupCenter.jsx a propósito: así el trabajo sigue corriendo
// aunque el usuario navegue a otra pantalla mientras se hace (no depende del
// ciclo de vida de ese componente), y un pequeño indicador global (ver
// BackupProgressIndicator.jsx) puede mostrar el progreso desde cualquier
// página. También pagina y procesa por entidad EN PARALELO en vez de una a
// una, para que cuentas con muchos registros (documentos, fotos...) tarden
// mucho menos.

// El motor usa el cliente SIN los avisos automáticos: ya cuenta sus propios
// fallos y los enseña al final. Si no, una restauración con mala cobertura
// llenaría la pantalla de carteles rojos, uno por lote.
//
// OJO con esto: ese cliente en crudo tampoco trae el reintento por "demasiadas
// peticiones" que sí tiene el resto del programa. Por eso TODA petición de
// este fichero pasa por pedir(), que lo pone aquí. Sin ello, la parte que más
// aprieta al servidor era la única sin protección — y una página fallada se
// daba por "fin de los datos", con lo que la copia salía a medias sin avisar.
const entidades = base44.sinAvisos?.entities || base44.entities;

// El servidor entrega como mucho 5.000 registros por petición. Antes se
// pedían de 1.000 en 1.000: con 474.000 tarifas (SupplierPrice) eran 474
// lecturas solo para leer una sección, y a 500 ms el freno eran 4 minutos.
// A 5.000 por página son 95 lecturas — cinco veces menos.
const PAGE = 5000;
// El servidor limita a 140 lecturas/min por usuario. Antes se lanzaban 4
// entidades a la vez × 3 páginas en paralelo = 12 lecturas simultáneas, que
// vaciaban el cupo en unos segundos; entonces el freno paraba a todos, pero
// al soltar volvían a salir 12 de golpe y se volvía a saturar, hasta que
// los reintentos de una página se agotaban y la copia fallaba entera.
//
// Ahora las páginas van SEGUIDAS dentro de cada entidad (PAGE_BATCH=1) y solo
// 2 entidades a la vez: 2 lecturas concurrentes como mucho. Con el freno y
// los reintentos alargados, cuando el servidor dice "para" se espera, y al
// seguir solo sale una o dos peticiones, que ya no lo vuelven a saturar.
const PAGE_BATCH = 1;         // páginas en paralelo dentro de una misma entidad
const ENTITY_CONCURRENCY = 2; // entidades en paralelo al hacer copia/restauración

const LOTES_A_LA_VEZ = 2;
// Al restaurar por flujo, lo que hay ahora se lee en páginas pequeñas (cada página puede traer fotos dentro).
const TAM_PAGINA_HUELLA = 1000;
/** Huella corta de un texto (dos sumas de 32 bits + longitud): basta para saber si un registro ha cambiado. */
function huella(txt) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${txt.length}:${(h2 >>> 0).toString(36)}${(h1 >>> 0).toString(36)}`;
}
const BORRADOS_A_LA_VEZ = 4;

/**
 * Una petición al servidor, con espera y reintento si dice "demasiadas".
 *
 * Aquí es donde la copia decide NO rendirse. Se le dan muchos más intentos que
 * al resto del programa (25 en vez de 7): con la espera más larga (60 s) al
 * final, eso son más de 20 minutos de paciencia. El servidor repone su cupo
 * (140 lecturas/min) en menos de un minuto, así que por mucho que sature de
 * golpe, esperar y volver acaba funcionando. Antes, rendirse a los 7 intentos
 * cortaba la copia de «Tarifas Proveedores» a medias y dejaba sin respaldo.
 *
 * Mientras espera, lo dice en el indicador de progreso: para que no parezca
 * que se ha quedado colgado cuando lleva un minuto sin avanzar.
 */
function pedir(freno, hacer) {
  return conReintento(hacer, {
    freno,
    maxIntentos: 25,
    alEsperar: (espera, intento) => {
      publish({
        message: `El servidor está saturado. Esperando ${Math.round(espera / 1000)} s antes del reintento ${intento}/25…`,
      });
    },
  });
}

async function runPool(items, worker, concurrency) {
  let idx = 0;
  const n = Math.min(concurrency, items.length);
  const runners = Array.from({ length: n }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await worker(items[i], i);
    }
  });
  await Promise.all(runners);
}

/**
 * Lee TODOS los registros de una entidad, paginando en paralelo por rondas.
 *
 * Si una página no se puede leer, esto FALLA en vez de devolver lo que llevaba.
 * Parece más incómodo y es justo lo contrario: antes una página cortada por
 * exceso de peticiones se tomaba por "ya no hay más", así que la copia se
 * guardaba incompleta con toda tranquilidad, y restaurar esa copia en modo
 * "copia limpia" —que borra antes de escribir— se llevaba por delante lo que
 * faltaba. Mejor parar y decirlo.
 *
 * @param {string} ent
 * @param {{tolerante?: boolean, freno?: object}} [opciones]
 *   tolerante: para pintar una lista en pantalla, donde enseñar lo que haya es
 *   mejor que no enseñar nada. NUNCA para copiar, restaurar ni borrar.
 */
export async function fetchAllRecordsFast(ent, opciones = {}) {
  const { tolerante = false, freno = crearFreno(), onPage } = opciones;
  const E = entidades[ent];
  if (!E) return [];

  const pagina = (skip) => pedir(freno, () => E.filter({}, null, PAGE, skip));
  const fallar = (causa) => {
    if (tolerante) return null;
    throw errorLecturaIncompleta(ent, causa);
  };

  let all;
  try {
    all = await pagina(0);
  } catch (e) {
    // El camino alternativo (list) solo tiene sentido si el servidor no admite
    // filter. Si lo que ha dicho es "demasiadas peticiones", repetir de otra
    // manera da lo mismo y encima devolvería una lista corta.
    if (esDemasiadasPeticiones(e)) { const r = fallar(e); return r ?? []; }
    try { all = (await pedir(freno, () => E.list('', 10000))) || []; }
    catch (e2) { const r = fallar(e2); return r ?? []; }
  }
  if (!all) return [];
  onPage?.(all.length);
  if (all.length < PAGE) return all;

  let skip = PAGE;
  for (let guard = 0; guard < 250; guard++) {
    const skips = Array.from({ length: PAGE_BATCH }, (_, i) => skip + i * PAGE);
    let batches;
    try {
      batches = await Promise.all(skips.map((s) => pagina(s)));
    } catch (e) {
      const r = fallar(e);
      if (r === null) break;      // tolerante: se devuelve lo leído hasta aquí
      return r;
    }
    let reachedEnd = false;
    for (const batch of batches) {
      if (!batch || batch.length === 0) { reachedEnd = true; break; }
      all = all.concat(batch);
      if (batch.length < PAGE) { reachedEnd = true; break; }
    }
    onPage?.(all.length);
    if (reachedEnd) break;
    skip += PAGE * PAGE_BATCH;
  }
  // Red de seguridad: la paginación por desplazamiento sin orden estable
  // puede repetir algún registro entre rondas paralelas.
  const seen = new Set();
  return all.filter((r) => (r.id && !seen.has(r.id)) ? (seen.add(r.id), true) : !r.id);
}

/**
 * Lee una entidad PÁGINA A PÁGINA entregando cada página (onPagina) y soltándola: nunca hay más de una página en memoria.
 *
 * Es lo que evita que Android cierre la aplicación al copiar tarifas con miles de fotos: antes se juntaban TODOS los
 * registros (cientos de MB) antes de escribir el primero.
 * @returns {Promise<number>} cuántos registros se han entregado
 */
export async function leerPorPaginas(ent, { freno = crearFreno(), tam = PAGE, onPagina, onPage, desde = 0 } = {}) {
  const E = entidades[ent];
  if (!E) return 0;
  const vistos = new Set();   // solo los id (pocos bytes): la paginación por desplazamiento puede repetir alguno
  let total = 0;
  const entregar = async (batch, sigSkip) => {
    const nuevos = (batch || []).filter((r) => !(r?.id && vistos.has(r.id)));
    for (const r of nuevos) if (r?.id) vistos.add(r.id);
    total += nuevos.length; onPage?.(total);
    if (nuevos.length) await onPagina(nuevos, sigSkip);
  };
  let skip = desde;
  for (let guard = 0; guard < 5000; guard++) {
    let batch;
    try { batch = await pedir(freno, () => E.filter({}, null, tam, skip)); }
    catch (e) {
      if (skip === 0 && !esDemasiadasPeticiones(e)) {
        // El servidor no admite filter: camino de siempre (todo junto), pero entregado por trozos.
        const todo = (await fetchAllRecordsFast(ent, { freno })) || [];
        for (let i = desde; i < todo.length; i += tam) await entregar(todo.slice(i, i + tam), Math.min(i + tam, todo.length));
        return total;
      }
      throw errorLecturaIncompleta(ent, e);
    }
    if (!batch || batch.length === 0) break;
    await entregar(batch, skip + batch.length);
    if (batch.length < tam) break;
    skip += tam;
  }
  return total;
}

/**
 * Cuenta los registros de una entidad SIN traerse los registros.
 *
 * Contar pidiendo la ficha entera era lo que hacía que la pantalla de copias
 * tardase tanto en abrirse y en volver después de restaurar: se descargaban
 * las fotos, los PDF y las firmas de todo el histórico para acabar enseñando
 * un número. Aquí se pide únicamente el campo "id".
 *
 * Esto sí es tolerante: es un número informativo en pantalla, no la base de
 * ningún borrado.
 */
export async function contarRegistros(ent, freno = crearFrenoGlobal()) {
  const E = entidades[ent];
  if (!E) return 0;
  // count() es UNA sola llamada al servidor. Antes se paginaba registro a
  // registro (solo el id) para contar, y con 474.000 tarifas eran 474
  // lecturas a 500 ms cada una = 4 minutos solo para enseñar un número en
  // pantalla. Durante esos 4 minutos el freno compartido no dejaba arrancar
  // la copia ni la restauración: por eso se quedaba en «Restaurando…» sin
  // avanzar nada.
  try {
    return await pedir(freno, () => E.count({}));
  } catch {
    // Si count no se puede (p.ej. reglas de lectura por campo que lo
    // rechazan), se cuenta como antes: paginando solo el id. Es lento pero
    // tolerante, y solo llega aquí en casos raros.
    return (await fetchAllRecordsFast(ent, { tolerante: true, freno }))?.length || 0;
  }
}

// ── Estado global compartido (para el indicador persistente) ───────────────
let state = { active: false, kind: null, message: '', pct: 0, secciones: {} };
const listeners = new Set();
function publish(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l(state));
}
/** Actualiza el estado de UNA sección y lo publica (para el progreso por apartado). */
function setSeccion(ent, patch) {
  state = {
    ...state,
    secciones: { ...state.secciones, [ent]: { ...state.secciones[ent], ...patch } },
  };
  listeners.forEach((l) => l(state));
}
export function subscribeBackupState(fn) {
  listeners.add(fn);
  fn(state);
  return () => listeners.delete(fn);
}
export function getBackupState() { return state; }

/**
 * Exporta todas las entidades indicadas en paralelo (varias a la vez).
 *
 * Devuelve TAMBIÉN qué secciones no se han podido leer enteras. Antes esto se
 * perdía: una sección que fallaba salía como lista vacía y la copia se
 * guardaba igual, aparentemente correcta. Quien la restaurase después creería
 * que esa sección estaba vacía de verdad.
 *
 * @param {string[]} entities
 * @param {Record<string,string>} entityLabels
 * @param {(label:string, pct:number)=>void} [onProgress]
 * @param {{sinDuplicados?: boolean}} [opciones]
 * @returns {Promise<{datos: Record<string, any[]>, fallos: Array, duplicadosQuitados: number}>}
 */
export async function runBackupJob(entities, entityLabels = {}, onProgress, opciones = {}) {
  // alLeerSeccion: si se da, cada sección se entrega (para escribirla en el fichero) en cuanto se lee y se SUELTA de la memoria,
  // en vez de acumular todas: en el móvil, con muchas fotos, acumularlo todo hacía que Android cerrase la aplicación.
  const { sinDuplicados = false, alLeerSeccion = null, concurrencia = ENTITY_CONCURRENCY, escribirPorPaginas = null, tamPagina = PAGE } = opciones;
  const conteos = {};
  publish({ active: true, kind: 'backup', message: 'Iniciando copia de seguridad...', pct: 5, secciones: {} });
  const freno = crearFrenoGlobal();
  const datos = {};
  const fallos = [];
  let duplicadosQuitados = 0;
  let done = 0;

  await runPool(entities, async (ent) => {
    const label = entityLabels[ent] || ent;
    const msg = `Exportando ${label}...`;
    onProgress?.(msg, Math.round(5 + (done / entities.length) * 85));
    publish({ message: msg, pct: Math.round(5 + (done / entities.length) * 85) });
    setSeccion(ent, { label, leidos: 0, fase: 'leyendo' });
    try {
      if (escribirPorPaginas && !sinDuplicados) {
        // Lectura y escritura a la vez, página a página: la sección nunca está entera en memoria.
        const n = await escribirPorPaginas(ent, (alPagina, desde = 0) => leerPorPaginas(ent, { freno, tam: tamPagina, desde, onPagina: alPagina, onPage: (k) => setSeccion(ent, { leidos: k }) }));
        conteos[ent] = n;
        setSeccion(ent, { fase: 'hecho', leidos: n, total: n });
        done++;
        const pctP = Math.round(5 + (done / entities.length) * 85);
        onProgress?.(`Exportado ${label} (${done}/${entities.length})`, pctP);
        publish({ message: `Exportando... (${done}/${entities.length})`, pct: pctP });
        return;
      }
      let registros = (await fetchAllRecordsFast(ent, { freno, onPage: (n) => setSeccion(ent, { leidos: n }) })) || [];
      if (sinDuplicados) {
        const { limpios, quitados } = quitarDuplicados(registros);
        registros = limpios;
        duplicadosQuitados += quitados;
      }
      conteos[ent] = registros.length;
      if (alLeerSeccion) {
        try { await alLeerSeccion(ent, registros); } catch (e) { throw new Error(`ESCRIBIR: ${e?.message || e}`); }
      } else datos[ent] = registros;
      registros = null;
      setSeccion(ent, { fase: 'hecho', leidos: conteos[ent], total: conteos[ent] });
    } catch (err) {
      // No se pone [] : una sección que no se ha podido leer NO es una sección
      // vacía, y confundirlas es lo que convierte una copia en una trampa.
      fallos.push({ entidad: ent, etiqueta: label, motivo: err?.message || String(err) });
      setSeccion(ent, { fase: 'fallo', motivo: err?.message || String(err) });
    }
    done++;
    const pct = Math.round(5 + (done / entities.length) * 85);
    onProgress?.(`Exportado ${label} (${done}/${entities.length})`, pct);
    publish({ message: `Exportando... (${done}/${entities.length})`, pct });
  }, concurrencia);

  publish({ active: false, message: '', pct: 100 });
  return { datos, fallos, duplicadosQuitados, conteos };
}

const stripMeta = sinMetadatos;

// Ajustes únicos: no se "espejan" (solo hay uno y se actualiza).
const SIN_ESPEJO = new Set(['CompanySettings', 'SystemSettings']);

/**
 * Restaura las entidades indicadas en paralelo (varias entidades a la vez;
 * dentro de cada una, por lotes, para no saturar la API).
 *
 * @param {Record<string, any[]>} restoreData
 * @param {string[]} entities
 * @param {'update'|'clean'} mode
 * @param {Record<string, (r:any)=>string|null>} keyers
 * @param {(label:string, pct:number)=>void} [onProgress]
 * @param {{alRescatar?: (ent:string, registros:any[]) => Promise<void>}} [opciones]
 */
export async function runRestoreJob(
  restoreData, entities, mode, keyers, entityLabels = {}, onProgress, opciones = {},
) {
  publish({ active: true, kind: 'restore', message: 'Iniciando restauración...', pct: 5, secciones: {} });
  const freno = crearFrenoGlobal();
  let total = 0;
  let failed = 0;
  let sinCambios = 0;
  const avisos = [];
  const trackFail = (err) => { failed++; console.error('[backupEngine] Error real al restaurar:', err); };
  let done = 0;

  // Primero lo que los demás registros señalan (clientes, proveedores), luego
  // facturas/órdenes/fichas y al final el resto. Tras cada tanda se averigua el
  // identificador nuevo de cada registro y se cambia en las tandas siguientes,
  // así cada ficha sigue unida a su cliente.
  // Los planos van antes que los presupuestos para que cada presupuesto recupere el plano al que está unido (plan_id).
  const TANDAS = [['Contact', 'Supplier'], ['RefrigerationPlan', 'SATOrder', 'MaintenanceSheet', 'Project', 'NotaInformativa'], ['Invoice', 'NotaEnvio']];
  const enTandas = [];
  const usadas = new Set();
  TANDAS.forEach((t) => {
    const v = t.filter((e) => entities.includes(e));
    v.forEach((e) => usadas.add(e));
    if (v.length) enTandas.push(v);
  });
  const resto = entities.filter((e) => !usadas.has(e));
  if (resto.length) enTandas.push(resto);
  const idMap = new Map();
  let clientes = [];
  let vinculadas = 0, sinVincular = 0;

  const prepararVinculos = (lista) => {
    for (const ent of lista) {
      const rows = restoreData[ent] || [];
      if (!rows.length || ent === 'Contact') continue;
      const r = reenlazarFilas(rows, idMap, clientes);
      restoreData[ent] = r.filas;
      vinculadas += r.porId + r.porNombre;
      sinVincular += r.sinVincular;
    }
  };
  const visibles = {}; // ent -> { copia, visibles }
  const aprenderIds = async (lista) => {
    for (const ent of lista) {
      const clave = keyers[ent];
      const rows = restoreData[ent] || [];
      if (!rows.length) continue;
      try {
        const actuales = await fetchAllRecordsFast(ent, { freno });
        visibles[ent] = { copia: rows.length, visibles: actuales.length };
        if (clave) mapaIds(rows, actuales, clave).forEach((nuevo, viejo) => idMap.set(viejo, nuevo));
        if (ent === 'Contact') clientes = actuales;
      } catch (err) {
        avisos.push(`No se han podido comprobar los registros de «${entityLabels[ent] || ent}» (${err?.message || 'error de lectura'}).`);
      }
    }
  };

  const runTanda = (lista) => runPool(lista, async (ent) => {
    const label = entityLabels[ent] || ent;
    const rows = restoreData[ent] || [];
    const report = (extra = '') => {
      const pct = Math.round(5 + (done / entities.length) * 90);
      onProgress?.(`Restaurando ${label}...${extra}`, pct);
      publish({ message: `Restaurando... (${done}/${entities.length})`, pct });
    };
    setSeccion(ent, { label, leidos: 0, total: rows.length, fase: mode === 'clean' ? 'borrando' : 'preparando' });
    report();

    const E = entidades[ent];
    // Una sección que el servidor no conoce no se puede restaurar: antes se
    // contaba como hecha sin guardar nada y salía «Restauración completa».
    if (!E || typeof E.bulkCreate !== 'function') {
      avisos.push(`«${label}» no se ha restaurado: el servidor no tiene esa sección.`);
      failed++;
      setSeccion(ent, { fase: 'fallo' });
      done++; report();
      return;
    }
    // Cuenta cuántos registros de ESTA sección se han mandado ya, para el
    // progreso por apartado.
    let hechosEnEnt = 0;
    const contarLote = (lote) => { hechosEnEnt += (lote?.length || 0); setSeccion(ent, { leidos: hechosEnEnt }); };
    const crear = (lista) => runPool(
      enLotes(lista),
      (lote) => pedir(freno, () => E?.bulkCreate(lote)).then((r) => { contarLote(lote); return r; }).catch(trackFail),
      LOTES_A_LA_VEZ,
    );

    if (mode === 'clean') {
      // Nunca vaciar una sección para no meter nada dentro. Una copia con la
      // sección vacía casi siempre significa que esa sección no se pudo leer
      // cuando se hizo la copia — no que estuviera vacía de verdad.
      if (rows.length === 0) {
        avisos.push(`«${label}» no se ha tocado: la copia no trae ningún registro de esa sección, `
          + 'y vaciarla para no poner nada es la forma más rápida de perder datos.');
        setSeccion(ent, { fase: 'omitida' });
        done++; report();
        return;
      }
      const rescate = await borrarTodo(ent, trackFail, freno, opciones.alRescatar);
      if (rescate === 'sin_rescate') {
        avisos.push(`«${label}» no se ha tocado: no se ha podido guardar antes la copia de rescate, `
          + 'así que no se ha borrado nada.');
        setSeccion(ent, { fase: 'omitida' });
        done++; report();
        return;
      }
      setSeccion(ent, { fase: 'guardando', leidos: 0 });
      const clean = rows.map(stripMeta);
      await crear(clean);
      total += clean.length;
    } else {
      // Para decidir qué crear y qué actualizar hace falta saber qué hay ya.
      // Si esa lectura falla (el servidor corta por exceso de peticiones), NO
      // se toca esa sección: actualizar a ciegas crearía duplicados o
      // machacaría datos sin saberlo. Se anota y se SIGUE con las demás, que
      // antes este error tiraba la restauración entera.
      let existing;
      try {
        existing = await fetchAllRecordsFast(ent, { freno });
      } catch (err) {
        avisos.push(`«${label}» no se ha restaurado: no se han podido leer los registros actuales `
          + `(${err?.incompleta ? 'exceso de peticiones del servidor' : (err?.message || 'error de lectura')}). `
          + 'No se ha tocado nada de esa sección para no arriesgarla. Repite la restauración dentro de un par de minutos.');
        failed++;
        setSeccion(ent, { fase: 'fallo' });
        done++;
        report(` (omitida por error de lectura)`);
        return;
      }
      // Qué hay que crear, qué actualizar y qué dejar en paz. Lo decide una
      // función aparte y comprobada (src/lib/copiasLotes.js).
      const plan = planRestauracion(existing, rows, keyers[ent]);
      sinCambios += plan.sinCambios;
      hechosEnEnt = plan.sinCambios;   // los que ya estaban igual cuentan como hechos
      setSeccion(ent, { fase: 'guardando', leidos: hechosEnEnt });
      // Se dice ya lo que va a costar: así no parece parado cuando la
      // mayoría de los registros están igual y no hay nada que mandar.
      const porHacer = plan.aCrear.length + plan.aActualizar.length;
      report(porHacer === 0
        ? ` (${plan.sinCambios} sin cambios, nada que mandar)`
        : ` (${porHacer} por guardar)`);
      await crear(plan.aCrear);
      // En bloque, no de uno en uno: 2.000 registros pasan de 2.000
      // peticiones a ocho.
      await runPool(
        enLotes(plan.aActualizar),
        (lote) => pedir(freno, () => E?.bulkUpdate(lote)).then((r) => { contarLote(lote); return r; }).catch(trackFail),
        LOTES_A_LA_VEZ,
      );
      total += porHacer;
      // Que quede EXACTAMENTE lo de la copia: lo que hay ahora y no está en ella
      // (clientes antiguos, duplicados…) se quita. Antes se quedaba, y había que
      // borrarlo a mano.
      if (opciones.espejo !== false && !SIN_ESPEJO.has(ent)) {
        const { sobran, motivo } = planSobrantes(existing, rows, keyers[ent]);
        if (motivo === 'sin_coincidencias') {
          avisos.push(`«${label}» no se ha limpiado: ningún registro de la copia coincide con los actuales, `
            + 'así que no se borra nada por si acaso es otra copia.');
        } else if (sobran.length) {
          setSeccion(ent, { fase: 'borrando' });
          report(` (quitando ${sobran.length} que no están en la copia)`);
          let quitados = 0;
          await runPool(sobran, (rec) => pedir(freno, () => E.delete(rec.id)).then(() => { quitados++; }).catch(trackFail), BORRADOS_A_LA_VEZ);
          if (quitados) avisos.push(`«${label}»: se han quitado ${quitados.toLocaleString()} registros que no estaban en la copia o estaban repetidos.`);
        }
      }
    }
    setSeccion(ent, { fase: 'hecho', leidos: rows.length });
    done++;
    report(` (${done}/${entities.length})`);
  }, ENTITY_CONCURRENCY);

  // ── Restauración POR FLUJO ────────────────────────────────────────────────
  // La copia se lee del fichero registro a registro y cada lote va directo al sitio: nunca está entera en memoria,
  // ni la copia ni lo que hay ahora (de lo actual solo se guarda una huella por registro).
  const restaurarPorFlujo = async (ent) => {
    const label = entityLabels[ent] || ent;
    const E = entidades[ent];
    const clave = keyers[ent] || null;
    const totalCopia = opciones.flujo.contar(ent);
    const report = (extra = '') => {
      onProgress?.(`Restaurando ${label}...${extra}`, Math.round(5 + (done / entities.length) * 90));
      publish({ message: `Restaurando... (${done}/${entities.length})`, pct: Math.round(5 + (done / entities.length) * 90) });
    };
    setSeccion(ent, { label, leidos: 0, total: totalCopia, fase: mode === 'clean' ? 'borrando' : 'preparando' });
    report();
    if (!E || typeof E.bulkCreate !== 'function') {
      avisos.push(`«${label}» no se ha restaurado: el servidor no tiene esa sección.`);
      failed++; setSeccion(ent, { fase: 'fallo' }); done++; report(); return;
    }
    if (mode === 'clean') {
      if (totalCopia === 0) {
        avisos.push(`«${label}» no se ha tocado: la copia no trae ningún registro de esa sección, y vaciarla para no poner nada es la forma más rápida de perder datos.`);
        setSeccion(ent, { fase: 'omitida' }); done++; report(); return;
      }
      const rescate = await borrarTodo(ent, trackFail, freno, opciones.alRescatar);
      if (rescate === 'sin_rescate') {
        avisos.push(`«${label}» no se ha tocado: no se ha podido guardar antes la copia de rescate, así que no se ha borrado nada.`);
        setSeccion(ent, { fase: 'omitida' }); done++; report(); return;
      }
    }
    // Huella de lo que hay ahora (solo identificador, clave y firma corta por registro).
    const actual = { porClave: new Map(), firmas: new Set(), todos: [] };
    if (mode !== 'clean') {
      try {
        await leerPorPaginas(ent, {
          freno, tam: TAM_PAGINA_HUELLA,
          onPagina: async (pagina) => {
            for (const r of pagina) {
              const k = clave ? clave(r) : null;
              const f = huella(firmaRegistro(sinMetadatos(r)));
              if (clave) {
                if (k) { const l = actual.porClave.get(k); if (l) l.push({ id: r.id, f }); else actual.porClave.set(k, [{ id: r.id, f }]); }
                actual.todos.push({ id: r.id, k });
              } else actual.firmas.add(f);
            }
          },
        });
      } catch (err) {
        avisos.push(`«${label}» no se ha restaurado: no se han podido leer los registros actuales (${err?.incompleta ? 'exceso de peticiones del servidor' : (err?.message || 'error de lectura')}). No se ha tocado nada de esa sección para no arriesgarla. Repite la restauración dentro de un par de minutos.`);
        failed++; setSeccion(ent, { fase: 'fallo' }); done++; report(' (omitida por error de lectura)'); return;
      }
    }
    setSeccion(ent, { fase: 'guardando', leidos: 0 });
    let hechos = 0;
    const contar = (n) => { hechos += n; setSeccion(ent, { leidos: hechos }); };
    const clavesCopia = new Set(); const idsCopia = new Set(); const elegidos = new Set(); const pares = [];
    let aTocar = 0;
    await opciones.flujo.leer(ent, async (filasCrudas) => {
      let filas = filasCrudas.filter((r) => r && typeof r === 'object');
      if (!filas.length) return;
      if (ent !== 'Contact') {
        const r = reenlazarFilas(filas, idMap, clientes);
        filas = r.filas; vinculadas += r.porId + r.porNombre; sinVincular += r.sinVincular;
      }
      opciones.flujo.alFilas?.(ent, filas);
      const aCrear = []; const aActualizar = [];
      for (const fila of filas) {
        const datos = sinMetadatos(fila);
        const k = clave ? clave(fila) : null;
        if (fila.id) idsCopia.add(fila.id);
        if (k) { clavesCopia.add(k); if (fila.id) pares.push([fila.id, k]); }
        if (mode === 'clean') { aCrear.push(datos); continue; }
        const f = huella(firmaRegistro(datos));
        if (clave) {
          const cand = k ? actual.porClave.get(k) : null;
          const cur = cand ? (cand.find((c) => c.id === fila.id) || cand[0]) : null;
          if (!cur) { aCrear.push(datos); continue; }
          elegidos.add(cur.id);
          if (cur.f === f) { sinCambios++; hechos++; continue; }
          aActualizar.push({ id: cur.id, ...datos });
        } else if (actual.firmas.has(f)) { sinCambios++; hechos++; } else { actual.firmas.add(f); aCrear.push(datos); }
      }
      aTocar += aCrear.length + aActualizar.length;
      await runPool(enLotes(aCrear), (lote) => pedir(freno, () => E.bulkCreate(lote)).then(() => contar(lote.length)).catch(trackFail), LOTES_A_LA_VEZ);
      await runPool(enLotes(aActualizar), (lote) => pedir(freno, () => E.bulkUpdate(lote)).then(() => contar(lote.length)).catch(trackFail), LOTES_A_LA_VEZ);
      setSeccion(ent, { leidos: hechos });
    });
    total += aTocar;
    // Que quede EXACTAMENTE lo de la copia (lo que sobra se quita), con las mismas cautelas de siempre.
    if (mode !== 'clean' && opciones.espejo !== false && !SIN_ESPEJO.has(ent) && clave && actual.todos.length && clavesCopia.size) {
      if (!elegidos.size) {
        avisos.push(`«${label}» no se ha limpiado: ningún registro de la copia coincide con los actuales, así que no se borra nada por si acaso es otra copia.`);
      } else {
        const sobran = actual.todos.filter((r) => r.k && r.id && (!clavesCopia.has(r.k) || !elegidos.has(r.id)));
        if (sobran.length) {
          setSeccion(ent, { fase: 'borrando' });
          report(` (quitando ${sobran.length} que no están en la copia)`);
          let quitados = 0;
          await runPool(sobran, (rec) => pedir(freno, () => E.delete(rec.id)).then(() => { quitados++; }).catch(trackFail), BORRADOS_A_LA_VEZ);
          if (quitados) avisos.push(`«${label}»: se han quitado ${quitados.toLocaleString()} registros que no estaban en la copia o estaban repetidos.`);
        }
      }
    }
    // Identificadores nuevos (solo de las secciones a las que apuntan las demás).
    if (usadas.has(ent)) {
      try {
        const nuevos = new Map(); let ahora = 0; let contactos = [];
        const mirar = (r) => { ahora++; const k = clave ? clave(r) : null; if (k && r.id) { const prev = nuevos.get(k); if (!prev || (!idsCopia.has(prev) && idsCopia.has(r.id))) nuevos.set(k, r.id); } };
        if (ent === 'Contact') { contactos = await fetchAllRecordsFast(ent, { freno }); contactos.forEach(mirar); }
        else await leerPorPaginas(ent, { freno, tam: TAM_PAGINA_HUELLA, onPagina: async (pagina) => { for (const r of pagina) mirar(r); } });
        for (const [viejo, k] of pares) { const nuevo = nuevos.get(k); if (nuevo) idMap.set(viejo, nuevo); }
        visibles[ent] = { copia: totalCopia, visibles: ahora };
        if (ent === 'Contact') clientes = contactos;
      } catch (err) {
        avisos.push(`No se han podido comprobar los registros de «${label}» (${err?.message || 'error de lectura'}).`);
      }
    } else {
      try { visibles[ent] = { copia: totalCopia, visibles: await contarRegistros(ent, freno) }; } catch { /* informativo */ }
    }
    setSeccion(ent, { fase: 'hecho', leidos: totalCopia });
    done++; report(` (${done}/${entities.length})`);
  };

  if (opciones.flujo) {
    for (const tanda of enTandas) for (const ent of tanda) await restaurarPorFlujo(ent);
    enTandas.length = 0;
  }

  // Copias grandes (tablets): las secciones no están todas en memoria; se lee una, se restaura, se suelta y se sigue con la siguiente.
  const perezoso = typeof opciones.cargarSeccion === 'function';
  for (const tanda of enTandas) {
    if (!perezoso) {
      prepararVinculos(tanda);
      await runTanda(tanda);
      await aprenderIds(tanda);
      continue;
    }
    for (const ent of tanda) {
      onProgress?.(`Leyendo ${entityLabels[ent] || ent} de la copia…`);
      restoreData[ent] = await opciones.cargarSeccion(ent);
      prepararVinculos([ent]);
      await runTanda([ent]);
      await aprenderIds([ent]);
      restoreData[ent] = []; // se suelta para que la memoria vuelva a estar libre
    }
  }
  // ¿Se ve lo restaurado? El servidor guarda cada ficha a nombre de quien la
  // crea y solo se la enseña a esa cuenta (o al administrador). Si se restaura
  // con una cuenta y se mira con otra, «se restaura bien» y no aparece nada.
  const invisibles = Object.entries(visibles)
    .filter(([, v]) => v.copia > 0 && v.visibles === 0)
    .map(([ent, v]) => ({ ent, etiqueta: entityLabels[ent] || ent, copia: v.copia }));
  if (invisibles.length > 0) {
    avisos.push(`❌ El servidor ha aceptado datos de ${invisibles.map((i) => `«${i.etiqueta}» (${i.copia})`).join(', ')} pero NO los devuelve al leerlos. `
      + 'Cada ficha solo la ve la cuenta que la creó o el administrador: cierra sesión y entra con la cuenta administradora (o con la que usabas), y comprueba otra vez. '
      + 'Si ya eres esa cuenta, avisa: el permiso de esas secciones en el servidor está bloqueando la lectura.');
  }
  if (sinVincular > 0) {
    avisos.push(`${sinVincular.toLocaleString()} registros apuntan a un cliente que no está en la copia ni en el programa; `
      + 'se dejan sin vincular (el nombre del cliente sí se conserva).');
  }
  if (vinculadas > 0) avisos.push(`${vinculadas.toLocaleString()} registros se han vuelto a vincular con su cliente.`);

  publish({ active: false, message: '', pct: 100 });
  return { total, failed, sinCambios, avisos, visibles, invisibles };
}

/**
 * Vacía una entidad para la restauración "limpia".
 *
 * Antes de borrar nada se lee lo que hay y se entrega a quien haya pedido el
 * rescate (la pantalla lo guarda en un fichero). Si eso no sale bien, NO se
 * borra: la "copia limpia" es la única función del programa que borra datos
 * buenos a propósito, y tiene que haber una vuelta atrás.
 *
 * @returns {'ok'|'sin_rescate'}
 */
async function borrarTodo(ent, trackFail, freno, alRescatar) {
  const E = entidades[ent];
  if (!E) return 'ok';

  let existing;
  try {
    existing = await fetchAllRecordsFast(ent, { freno });
  } catch {
    return 'sin_rescate';        // sin poder leerlo, no se borra
  }

  if (alRescatar && existing.length > 0) {
    try { await alRescatar(ent, existing); }
    catch { return 'sin_rescate'; }
  }

  try {
    await pedir(freno, () => E.deleteMany({}));
    const quedan = await pedir(freno, () => E.filter({}, null, 1, 0)).catch(() => []);
    if (!quedan || quedan.length === 0) return 'ok';
  } catch {
    // No lo admite: se hace a la manera lenta.
  }
  await runPool(
    existing || [],
    (rec) => (rec?.id ? pedir(freno, () => E.delete(rec.id)).catch(trackFail) : null),
    BORRADOS_A_LA_VEZ,
  );
  return 'ok';
}

// ── Duplicados ─────────────────────────────────────────────────────────────

/**
 * MIRA qué duplicados hay. No borra nada.
 *
 * Separado del borrado a propósito: hasta ahora se analizaba y se borraba en
 * el mismo botón, así que no había ningún momento en el que se pudiera ver lo
 * que iba a pasar. Ahora primero se enseña y luego, si se quiere, se borra.
 *
 * @returns {Promise<Array<{entidad, etiqueta, total, duplicados, seConservan, seguro, motivo, aBorrar, error}>>}
 */
export async function analizarDuplicados(entities, entityLabels = {}, onProgress, opciones = {}) {
  const { conservar = 'antiguo' } = opciones;
  const freno = crearFrenoGlobal();
  const salida = [];
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];
    const etiqueta = entityLabels[ent] || ent;
    onProgress?.(`Analizando ${etiqueta}… (${i + 1}/${entities.length})`);
    try {
      const todos = await fetchAllRecordsFast(ent, { freno });
      const plan = planDuplicados(todos, { conservar });
      const revision = revisarPlanDuplicados(plan);
      salida.push({
        entidad: ent,
        etiqueta,
        total: plan.total,
        duplicados: plan.aBorrar.length,
        seConservan: plan.seConservan,
        grupos: plan.grupos.length,
        seguro: revision.seguro,
        motivo: revision.motivo,
        aBorrar: plan.aBorrar,
        error: null,
      });
    } catch (err) {
      // Una sección que no se ha podido leer entera NO se analiza: los
      // "duplicados" que salieran de una lectura a medias no serían reales.
      salida.push({
        entidad: ent, etiqueta, total: 0, duplicados: 0, seConservan: 0, grupos: 0,
        seguro: false, motivo: err?.message || String(err), aBorrar: [], error: true,
      });
    }
  }
  return salida;
}

/**
 * BORRA los duplicados de un análisis previo.
 *
 * Solo toca lo que el análisis marcó como seguro, solo registros con id, y
 * cuenta los borrados que fallan en vez de tragárselos. Antes se hacía
 * `.catch(() => {})` en cada borrado: si fallaban todos, el mensaje final
 * seguía diciendo "proceso completado".
 *
 * @param {Array} analisis  lo que devolvió analizarDuplicados()
 * @param {(msg:string)=>void} [onProgress]
 */
export async function borrarDuplicados(analisis, onProgress) {
  const freno = crearFrenoGlobal();
  const resultados = [];
  for (const fila of analisis || []) {
    if (!fila.seguro || fila.error || fila.duplicados === 0) {
      resultados.push({ ...fila, borrados: 0, fallidos: 0, omitida: !fila.seguro || !!fila.error });
      continue;
    }
    const E = entidades[fila.entidad];
    let borrados = 0;
    let fallidos = 0;
    onProgress?.(`Borrando ${fila.duplicados} duplicados de ${fila.etiqueta}…`);
    await runPool(fila.aBorrar, async (rec) => {
      if (!rec?.id) { fallidos++; return; }
      try { await pedir(freno, () => E.delete(rec.id)); borrados++; }
      catch (err) { fallidos++; console.error('[backupEngine] No se pudo borrar duplicado:', err); }
    }, BORRADOS_A_LA_VEZ);
    resultados.push({ ...fila, borrados, fallidos, omitida: false });
  }
  return resultados;
}