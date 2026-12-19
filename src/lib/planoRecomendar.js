// Cálculo del plano dibujado y recomendación de equipos.
//
// Mira lo que hay dibujado (cámaras, salas, líneas eléctricas), calcula lo que
// hace falta (kW de frío, kW de clima, calibre de las protecciones, sección del
// cable) y busca en las tarifas de TODOS los proveedores los artículos que lo
// cubren. Cada necesidad se elige por separado, así cada equipo puede ser de un
// proveedor distinto. Al aplicar, los datos del artículo (referencia, marca,
// proveedor, precio) pasan al equipo del plano y de ahí a la hoja de materiales
// y al presupuesto.
import { buscarIndexado, norm } from './buscarArticulos.js';
import { capacidadDeTexto, tensionDeTexto, tipoDeMaquina } from './planoBuscarPrecios.js';
import { consultasDe } from './precioProveedorPlano.js';
import { elementoDe } from './planoFrigorificoCatalogo.js';
import { camarasDePlano, cargaFrigorifica } from './planoCargaFrigorifica.js';
import { sugerirSeccion } from './instalacionCalculos.js';

const r1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
export const CALIBRES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100];
export const W_POR_M2_CLIMA = 110; // carga media de climatización, W por m² de sala
const ESCALONES_CLIMA = [2.0, 2.5, 3.5, 4.5, 5.2, 6.0, 7.1, 8.0, 10.0, 12.5, 14.0, 16.0, 20.0, 25.0, 30.0];
const escalon = (kw) => ESCALONES_CLIMA.find((e) => e >= kw) || Math.ceil(kw);
const CLIMA_INTERIOR = ['split_pared', 'cassette', 'conductos', 'fancoil'];

const esDe = (a) => a.origen === 'Tarifa de proveedor' || a.origen === 'Mi base de datos';

/** Los artículos del índice que sirven para un equipo, de cualquier proveedor (o del indicado). */
export function candidatosPara(indice = [], necesidad = {}, { proveedor = '', max = 8, porProveedor = 3 } = {}) {
  const def = elementoDe(necesidad.tipo);
  if (!def || !indice.length) return [];
  const kw = Number(necesidad.kw) || 0;
  const consultas = [...(necesidad.consultas || []), ...consultasDe(def)];
  let lista = [];
  for (const q of consultas) {
    const r = buscarIndexado(indice, q, { proveedor, campo: 'nombre', max: 300 });
    if (r.parcial) continue;
    lista = r.items.filter((a) => esDe(a) && a.precio > 0);
    if (lista.length) break;
  }
  // El tipo de máquina del frío se comprueba por el texto (un evaporador no es una condensadora).
  const clase = { evaporador: 'evaporador', condensadora_aire: 'condensadora' }[necesidad.tipo];
  if (clase) lista = lista.filter((a) => tipoDeMaquina(`${a.nombre} ${a.ref}`) === clase);
  // Calibre: el texto tiene que nombrarlo (16A, 16 A...).
  if (necesidad.calibre) {
    const re = new RegExp(`(^|[^0-9])${necesidad.calibre}\\s?a(mp)?\\b`, 'i');
    lista = lista.filter((a) => re.test(`${a.nombre} ${a.ref}`));
  }
  const con = lista.map((a) => ({ ...a, cap: capacidadDeTexto(`${a.nombre} ${a.ref}`), tension: tensionDeTexto(`${a.nombre} ${a.ref}`) }));
  let buenos = con;
  if (kw > 0 && !necesidad.calibre) buenos = con.filter((a) => a.cap && a.cap >= kw * 0.97);
  if (necesidad.tension) buenos = buenos.filter((a) => !a.tension || a.tension === necesidad.tension);
  if (!buenos.length && con.length && kw > 0) {
    const mayor = [...con].filter((a) => a.cap).sort((x, y) => y.cap - x.cap)[0];
    return mayor ? [{ ...mayor, insuficiente: true }] : [];
  }
  buenos.sort((x, y) => ((x.cap || 0) - (y.cap || 0)) || (x.precio - y.precio));
  const cuenta = {}; const out = [];
  for (const a of buenos) {
    const k = norm(a.proveedor);
    cuenta[k] = (cuenta[k] || 0) + 1;
    if (cuenta[k] > porProveedor) continue;
    out.push(a);
    if (out.length >= max) break;
  }
  return out;
}

const dentro = (el, r, margen = 0) => el.x >= r.x - margen && el.x <= r.x + r.w + margen && el.y >= r.y - margen && el.y <= r.y + r.h + margen;

/** Rectángulo (en píxeles del plano) de cada recinto del plano. */
export function recintosDelPlano(walls = [], scale = 50) {
  const m = new Map();
  for (const w of walls) {
    if (!w.room_id || m.has(w.room_id)) continue;
    m.set(w.room_id, { room_id: w.room_id, camara: !!w.camara, tipo: w.tipo, nombre: w.room_name || w.nombre || '', x: w.room_x, y: w.room_y, w: (w.room_w_m || 0) * scale, h: (w.room_h_m || 0) * scale, ancho_m: w.room_w_m || 0, largo_m: w.room_h_m || 0 });
  }
  return [...m.values()].filter((r) => r.w > 0 && r.h > 0);
}

/**
 * Lo que hay que montar según el plano.
 * @param ajustes  { [room_id]: ajustes de la cámara } para cambiar temperatura, producto, etc.
 * @returns [{ clave, grupo: 'frio'|'clima'|'electrico', titulo, detalle, tipo, kw, requisito, objetivo (id de elemento ya dibujado o null), ... }]
 */
export function necesidadesDelPlano(plan = {}, ajustes = {}) {
  const walls = plan.walls || [], elements = plan.elements || [], connections = plan.connections || [], scale = plan.scale || 50;
  const out = [];
  const usados = new Set();
  const libre = (tipos, filtro) => elements.find((e) => tipos.includes(e.type || e.id) && !usados.has(e.id) && !e.datos?.referencia && (!filtro || filtro(e)));
  const recintos = recintosDelPlano(walls, scale);

  // Frío: cámaras
  const camaras = camarasDePlano(walls);
  camaras.forEach((c, i) => {
    const rec = recintos.find((r) => r.room_id === c.room_id);
    const res = cargaFrigorifica(c, ajustes[c.room_id] || {});
    const nom = `Cámara ${i + 1} ${c.tipo === 'negativa' ? 'negativa' : 'positiva'} (${c.ancho}×${c.largo} m)`;
    const ev = libre(['evaporador'], (e) => rec && dentro(e, rec, 10));
    if (ev) usados.add(ev.id);
    out.push({ clave: `${c.room_id}:evap`, grupo: 'frio', sala: c.room_id, titulo: `Evaporador de ${nom}`, detalle: `Carga ${res.kw_frio} kW, equipo a ${res.kw_equipo} kW, evaporación ${res.temp_evaporacion} °C`, tipo: 'evaporador', kw: res.kw_equipo, requisito: `${res.kw_equipo} kW`, objetivo: ev?.id || null, aviso: res.avisos?.[0] });
    const co = libre(['condensadora_aire']);
    if (co) usados.add(co.id);
    out.push({ clave: `${c.room_id}:cond`, grupo: 'frio', sala: c.room_id, titulo: `Unidad condensadora de ${nom}`, detalle: `Debe dar ${res.kw_equipo} kW a ${res.temp_evaporacion} °C de evaporación`, tipo: 'condensadora_aire', kw: res.kw_equipo, requisito: `${res.kw_equipo} kW`, objetivo: co?.id || null });
  });

  // Clima: salas que no son cámara
  const salas = recintos.filter((r) => !r.camara);
  let kwSalas = 0;
  salas.forEach((r, i) => {
    const area = r.ancho_m * r.largo_m;
    const kw = r1((area * W_POR_M2_CLIMA) / 1000);
    kwSalas += kw;
    const existente = libre(CLIMA_INTERIOR, (e) => dentro(e, r, 10));
    if (existente) usados.add(existente.id);
    out.push({ clave: `${r.room_id}:clima`, grupo: 'clima', sala: r.room_id, titulo: `Climatización de ${r.nombre || `sala ${i + 1}`} (${r1(area)} m²)`, detalle: `${W_POR_M2_CLIMA} W/m² · ${kw} kW de frío`, tipo: existente ? (existente.type || existente.id) : 'split_pared', kw: escalon(kw), requisito: `${escalon(kw)} kW`, objetivo: existente?.id || null });
  });
  if (salas.length) {
    const kwExt = escalon(kwSalas * (salas.length > 1 ? 0.85 : 1));
    const ext = libre(['exterior_clima']);
    out.push({ clave: 'exterior_clima', grupo: 'clima', titulo: 'Unidad exterior de climatización', detalle: `Suma de las salas con simultaneidad ${salas.length > 1 ? '0,85' : '1'}`, tipo: 'exterior_clima', kw: kwExt, requisito: `${kwExt} kW`, objetivo: ext?.id || null });
  }

  // Eléctrico: una protección por cada línea de potencia con potencia conocida
  const lineas = connections.filter((c) => c.type === 'electrica' && c.conn_kind !== 'comunicacion' && Number(c.power_w) > 0);
  lineas.forEach((c, i) => {
    const tri = /400|trif/i.test(`${c.voltage || ''} ${c.power_type || ''}`);
    const long = (() => { const a = elements.find((e) => e.id === c.from_id), b = elements.find((e) => e.id === c.to_id); return a && b ? Math.hypot(a.x - b.x, a.y - b.y) / scale : 0; })();
    const sec = sugerirSeccion({ potenciaW: c.power_w, tension: tri ? '400 V trifásica' : '230 V monofásica', longitudM: long });
    const amp = sec.intensidadA * 1.25;
    const cal = CALIBRES.find((x) => x >= amp) || CALIBRES[CALIBRES.length - 1];
    const a = elements.find((e) => e.id === c.from_id), b = elements.find((e) => e.id === c.to_id);
    const mt = libre(['magnetotermico']);
    if (mt) usados.add(mt.id);
    out.push({
      clave: `linea:${c.id}`, grupo: 'electrico', titulo: `Magnetotérmico de la línea ${nomEl(a)} → ${nomEl(b)}`,
      detalle: `${c.power_w} W · ${sec.intensidadA} A · cable ${sec.seccion?.mm2 || '?'} mm² (${r1(long)} m)`,
      tipo: 'magnetotermico', calibre: cal, requisito: `${cal} A ${tri ? 'IV' : 'I+N'}`, objetivo: mt?.id || null,
      conexion: c.id, seccion: sec.seccion?.mm2 || null, consultas: [`magnetotermico ${cal}a`, `automatico ${cal}a`],
    });
  });
  if (lineas.length) {
    const dif = libre(['diferencial']);
    out.push({ clave: 'diferencial', grupo: 'electrico', titulo: 'Interruptor diferencial general', detalle: `${lineas.length} líneas protegidas, 30 mA`, tipo: 'diferencial', calibre: 40, requisito: '40 A / 30 mA', objetivo: dif?.id || null, consultas: ['diferencial 40a 30ma', 'interruptor diferencial'] });
  }
  return out;
}

const nomEl = (e) => e?.label || elementoDe(e?.type || e?.id)?.label || '?';

/** Datos del artículo tal y como se guardan en el equipo del plano. */
export function datosDeArticulo(art, necesidad = {}) {
  return {
    referencia: art.nombre, codigo: art.ref || '', marca: art.marca || '', proveedor: art.proveedor || '', precio_proveedor: art.precio,
    ...(art.cap ? { capacidad_kw: Math.round(art.cap * 100) / 100 } : {}),
    ...(necesidad.kw ? { potencia_necesaria_kw: necesidad.kw } : {}),
  };
}

/**
 * Aplica las elecciones al plano: rellena el equipo ya dibujado o, si no hay,
 * añade uno nuevo. Devuelve los nuevos arrays (no toca los de entrada).
 * @param elecciones [{ necesidad, articulo }]
 */
export function aplicarElecciones(plan, elecciones = []) {
  let elements = [...(plan.elements || [])];
  let connections = [...(plan.connections || [])];
  const scale = plan.scale || 50;
  const xs = elements.map((e) => e.x), ys = elements.map((e) => e.y);
  const baseX = xs.length ? Math.min(...xs) : 80;
  const baseY = ys.length ? Math.max(...ys) + 100 : 80;
  let nuevos = 0;
  const resumen = [];
  for (const { necesidad: n, articulo: art } of elecciones) {
    if (!art) continue;
    const datos = datosDeArticulo(art, n);
    const i = n.objetivo ? elements.findIndex((e) => e.id === n.objetivo) : -1;
    if (i >= 0) {
      elements[i] = { ...elements[i], ...(art.marca ? { brand: art.marca } : {}), model: art.ref || art.nombre, datos: { ...(elements[i].datos || {}), ...datos } };
      resumen.push(`${n.titulo}: rellenado ${art.nombre}`);
    } else {
      const def = elementoDe(n.tipo);
      if (!def) continue;
      elements.push({ id: crypto.randomUUID(), type: n.tipo, x: baseX + nuevos * 70, y: baseY, rot: 0, w_m: def.w_m, h_m: def.h_m, ...(art.marca ? { brand: art.marca } : {}), model: art.ref || art.nombre, datos });
      nuevos++;
      resumen.push(`${n.titulo}: añadido ${art.nombre}`);
    }
    if (n.conexion && n.seccion) connections = connections.map((c) => (c.id === n.conexion && !c.section_mm2 ? { ...c, section_mm2: n.seccion } : c));
  }
  return { elements, connections, resumen, nuevos, scale };
}
