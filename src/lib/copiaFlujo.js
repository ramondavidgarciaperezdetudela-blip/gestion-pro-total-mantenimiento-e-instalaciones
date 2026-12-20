/**
 * copiaFlujo.js - Lectura de copias de seguridad por flujo, sin cargarlas en memoria.
 *
 * Una copia es un JSON con forma {"cabecera": valor, ..., "Entidad": [registro, registro, ...], ...}.
 * Aquí se recorre por BYTES, una sola vez y en trozos:
 *   - indexarFlujo(file): apunta dónde empieza y acaba el valor de cada clave de primer nivel (sin guardar nada más).
 *   - leerRegistros(file, ini, fin, alLote): lee los registros de una lista de uno en uno y los entrega en lotes pequeños.
 *     En memoria solo hay un trozo del fichero y el registro que se está leyendo.
 *
 * No depende del formato de líneas con que se escribió la copia (vale para copias de cualquier versión, con o sin saltos
 * de línea, en una sola línea o con sangrías).
 */

const COMILLA = 34, BARRA = 92, LLAVE_A = 123, LLAVE_C = 125, CORCH_A = 91, CORCH_C = 93, COMA = 44, DOS_PUNTOS = 58;
const esEspacio = (b) => b === 32 || b === 10 || b === 13 || b === 9;

/** Trozos del fichero (Uint8Array) entre los bytes ini y fin. */
async function* trozos(file, ini = 0, fin = file.size) {
  const parte = (ini === 0 && fin >= file.size) ? file : file.slice(ini, fin);
  const reader = parte.stream().getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      if (value && value.length) yield value;
    }
  } finally { try { reader.releaseLock(); } catch { /* ya liberado */ } }
}

/**
 * Recorre el nivel superior de la copia y devuelve, por cada clave, dónde está su valor.
 * @returns {Promise<{claves: Array<{nombre:string, ini:number, fin:number, tipo:'lista'|'objeto'|'otro'}>}>}
 */
export async function indexarFlujo(file, { alProgreso } = {}) {
  const dec = new TextDecoder('utf-8');
  const claves = [];
  let pos = 0;             // posición absoluta del primer byte del trozo
  let profundidad = 0;
  let enCadena = false, escape = false;
  let esperaClave = false; // en el nivel 1, a la espera de una clave
  let leyendoClave = null; // bytes de la clave que se está leyendo
  let nombrePend = null;   // clave leída, a la espera de ':'
  let valorPend = false;   // tras ':' falta el primer byte del valor
  let actual = null;       // clave cuyo valor se está recorriendo
  let abrio = false;

  const cerrarActual = (finPos) => { if (actual) { actual.fin = finPos; claves.push(actual); actual = null; } };

  for await (const buf of trozos(file)) {
    const n = buf.length;
    let i = 0;
    while (i < n) {
      if (enCadena) {
        // Dentro de un texto se salta hasta la comilla de cierre sin mirar byte a byte.
        if (escape) { escape = false; i++; continue; }
        const q = buf.indexOf(COMILLA, i);
        const b = buf.indexOf(BARRA, i);
        if (q < 0 && b < 0) { if (leyendoClave) leyendoClave.push(buf.subarray(i)); i = n; break; }
        if (b >= 0 && (q < 0 || b < q)) { if (leyendoClave) leyendoClave.push(buf.subarray(i, Math.min(n, b + 2))); i = b + 1; if (i >= n) { escape = true; } else i++; continue; }
        if (leyendoClave) leyendoClave.push(buf.subarray(i, q));
        enCadena = false; i = q + 1;
        if (leyendoClave) {
          try { nombrePend = JSON.parse(`"${dec.decode(concat(leyendoClave))}"`); } catch { nombrePend = String(dec.decode(concat(leyendoClave))); }
          leyendoClave = null; esperaClave = false;
        }
        continue;
      }
      const c = buf[i];
      if (esEspacio(c) || c === 0xEF || c === 0xBB || c === 0xBF) { i++; continue; }
      if (profundidad === 0) {
        if (c === LLAVE_A) { profundidad = 1; abrio = true; esperaClave = true; }
        i++; continue;
      }
      if (profundidad === 1 && !actual) {
        if (c === COMILLA && esperaClave) { enCadena = true; leyendoClave = []; i++; continue; }
        if (c === DOS_PUNTOS && nombrePend !== null) { valorPend = true; i++; continue; }
        if (c === COMA) { esperaClave = true; i++; continue; }
        if (c === LLAVE_C) { profundidad = 0; i++; continue; }
        if (valorPend) {
          valorPend = false;
          actual = { nombre: nombrePend, ini: pos + i, fin: -1, tipo: c === CORCH_A ? 'lista' : c === LLAVE_A ? 'objeto' : 'otro' };
          nombrePend = null;
          if (c === COMILLA) { enCadena = true; actual.tipo = 'otro'; i++; profundidad = 1; actual.simple = true; continue; }
          if (c === CORCH_A || c === LLAVE_A) { profundidad = 2; i++; continue; }
          // número, true, false, null: termina en coma, llave de cierre o espacio
          i++; actual.simple = true; continue;
        }
        i++; continue;
      }
      // Recorriendo el valor de `actual`
      if (actual?.simple) {
        // valor simple (texto ya cerrado, número, etc.): acaba en la coma o llave de cierre del nivel 1
        if (c === COMA || c === LLAVE_C) { cerrarActual(pos + i); if (c === COMA) esperaClave = true; else profundidad = 0; i++; continue; }
        i++; continue;
      }
      if (c === COMILLA) { enCadena = true; i++; continue; }
      if (c === LLAVE_A || c === CORCH_A) { profundidad++; i++; continue; }
      if (c === LLAVE_C || c === CORCH_C) {
        profundidad--; i++;
        if (profundidad === 1) cerrarActual(pos + i);
        continue;
      }
      i++;
    }
    pos += n;
    alProgreso?.(Math.min(99, Math.round((pos / (file.size || 1)) * 100)));
  }
  if (actual) cerrarActual(file.size);
  alProgreso?.(100);
  if (!abrio) return { claves: [] };
  return { claves };
}

function concat(piezas) {
  let total = 0; for (const p of piezas) total += p.length;
  const out = new Uint8Array(total); let o = 0;
  for (const p of piezas) { out.set(p, o); o += p.length; }
  return out;
}

/**
 * Lee los registros de una lista (bytes ini..fin, empezando en el «[») de uno en uno y los entrega en lotes.
 * El lote se corta por número de registros o por tamaño (lo que llegue antes).
 * Cada lote se espera (await) antes de leer más: así nunca se acumula nada.
 * @returns {Promise<number>} cuántos registros ha leído
 */
export async function leerRegistros(file, ini, fin, alLote, { porLote = 200, bytesPorLote = 4 * 1024 * 1024, alProgreso } = {}) {
  const dec = new TextDecoder('utf-8');
  let enCadena = false, escape = false;
  let profundidad = 0; // 0 = dentro de la lista, entre registros
  let piezas = []; let tamPieza = 0; let empezo = false;
  let lote = []; let tamLote = 0; let total = 0; let leidos = 0;
  const largo = Math.max(1, fin - ini);

  const cerrarRegistro = () => {
    if (!piezas.length) return;
    const txt = dec.decode(piezas.length === 1 ? piezas[0] : concat(piezas)).trim();
    const t = tamPieza;
    piezas = []; tamPieza = 0; empezo = false;
    if (!txt) return;
    let v;
    try { v = JSON.parse(txt); } catch { return; } // un registro roto se salta; el resto sigue
    lote.push(v); tamLote += t; total++;
  };
  const vaciar = async () => {
    if (!lote.length) return;
    const entrega = lote; lote = []; tamLote = 0;
    await alLote(entrega, total);
  };

  let abierta = false, terminada = false;
  for await (const buf of trozos(file, ini, fin)) {
    if (terminada) break;
    const n = buf.length;
    let i = 0, desde = 0; // desde: inicio del fragmento del registro actual dentro de este trozo
    while (i < n) {
      if (enCadena) {
        if (escape) { escape = false; i++; continue; }
        const q = buf.indexOf(COMILLA, i);
        const b = buf.indexOf(BARRA, i);
        if (q < 0 && b < 0) { i = n; break; }
        if (b >= 0 && (q < 0 || b < q)) { i = b + 1; if (i >= n) escape = true; else i++; continue; }
        enCadena = false; i = q + 1; continue;
      }
      const c = buf[i];
      if (!abierta) { if (c === CORCH_A) abierta = true; i++; desde = i; continue; }
      if (profundidad === 0) {
        if (esEspacio(c) || c === COMA) { i++; desde = i; continue; }
        if (c === CORCH_C) { terminada = true; break; }
        // inicio de registro
        empezo = true; desde = i;
        if (c === COMILLA) { enCadena = true; i++; profundidad = 0; /* registro de tipo texto */ continue; }
        if (c === LLAVE_A || c === CORCH_A) { profundidad = 1; i++; continue; }
        i++; continue; // número u otro valor simple
      }
      if (c === COMILLA) { enCadena = true; i++; continue; }
      if (c === LLAVE_A || c === CORCH_A) { profundidad++; i++; continue; }
      if (c === LLAVE_C || c === CORCH_C) {
        profundidad--; i++;
        if (profundidad === 0) {
          piezas.push(buf.subarray(desde, i)); tamPieza += i - desde;
          cerrarRegistro(); desde = i;
          if (lote.length >= porLote || tamLote >= bytesPorLote) { alProgreso?.(Math.round((leidos / largo) * 100)); await vaciar(); }
        }
        continue;
      }
      i++;
    }
    leidos += n;
    // Registro a medias al acabar el trozo: se guarda lo leído de él y se sigue con el trozo siguiente.
    if (empezo && !terminada) {
      const tramo = buf.subarray(Math.min(desde, n), n);
      if (tramo.length) { piezas.push(tramo.slice()); tamPieza += tramo.length; }
    }
    alProgreso?.(Math.min(99, Math.round((leidos / largo) * 100)));
  }
  await vaciar();
  alProgreso?.(100);
  return total;
}

/** Lee un valor pequeño (cabecera, ajustes) de los bytes ini..fin. */
export async function leerValor(file, ini, fin) {
  const txt = await file.slice(ini, fin).text();
  return JSON.parse(txt.trim());
}
