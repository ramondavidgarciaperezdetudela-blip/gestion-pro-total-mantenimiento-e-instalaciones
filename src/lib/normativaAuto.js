// Corrección automática: ajusta el cuadro y la instalación solar para cumplir lo que la revisión detecta como error o aviso
// (calibres, diferenciales, secciones, protecciones que faltan, cadenas fuera de rango...). Devuelve la lista de cambios.
import { nuevoModulo, nuevaFila, cuadroSolar, asignarCodigos, equilibrarFases, unidadesDe, resumenCuadro, U_POR_FILA } from './cuadroElectrico.js';
import { revisarNormativa, circuitos, tipoCircuito, SECCIONES, izDe, caidaPct, dimensionadoSolar, longitudTipica, gradoElectrificacion, pdcMinimo, pdcNormal } from './normativa.js';
import { normalizarSim, simularAnual } from './solarSim.js';

const ESTAND = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100];
const trif = (m) => /^(3P|4P)/i.test(m.polos || '');
const n1 = (x) => Math.round(x * 10) / 10;

export function reflow(q) {
  for (let i = 0; i < q.filas.length; i++) {
    const f = q.filas[i]; let u = 0; const quedan = [];
    for (let k = 0; k < f.modulos.length; k++) { const w = unidadesDe(f.modulos[k]); if (u + w > U_POR_FILA && k > 0) { quedan.push(...f.modulos.slice(k)); f.modulos = f.modulos.slice(0, k); break; } u += w; }
    if (quedan.length) { if (!q.filas[i + 1]) q.filas.push(nuevaFila(`Fila ${q.filas.length + 1}`)); q.filas[i + 1].modulos.unshift(...quedan); }
  }
}

function agruparDiferenciales(q, cambios) {
  const lista = circuitos(q); if (!lista.length) return;
  const hayRcbo = lista.some((c) => c.propio); const sinDif = lista.some((c) => !c.dif);
  const grande = new Map(); lista.forEach((c) => { if (c.dif) grande.set(c.dif, (grande.get(c.dif) || 0) + 1); });
  if (!hayRcbo && !sinDif && ![...grande.values()].some((n) => n > 5)) return;
  const circ = lista.map((c) => c.m); const set = new Set(circ);
  const tri = circ.some((m) => trif(m)); const n = circ.length; const nDif = Math.ceil(n / 5); const base = Math.floor(n / nDif); let extra = n % nDif;
  const cabecera = []; const flatMods = q.filas.filter((f) => !f.modulos.some((m) => m.tipo === 'inversor')).flatMap((f) => f.modulos);
  for (const m of flatMods) if (!set.has(m) && m.tipo !== 'diferencial') cabecera.push(m);
  const mods = []; let i = 0;
  for (let g = 0; g < nDif; g++) {
    const tam = base + (extra > 0 ? 1 : 0); if (extra > 0) extra--;
    const grupo = circ.slice(i, i + tam); i += tam;
    const suma = grupo.reduce((a, m) => a + (Number(m.amp) || 0), 0);
    const amp = [25, 40, 63, 80, 100].find((a) => a >= Math.max(...grupo.map((m) => Number(m.amp) || 0), suma * 0.5)) || 100;
    mods.push(nuevoModulo('diferencial', { polos: tri ? '4P' : '2P', amp, sens: 30, etiqueta: `Grupo ${g + 1}` }));
    for (const m of grupo) { if (m.tipo === 'magneto_dif') { m.tipo = 'magneto'; delete m.sens; m.polos = trif(m) ? '3P' : '1P+N'; } mods.push(m); }
  }
  const resto = q.filas.filter((f) => f.modulos.some((m) => m.tipo === 'inversor'));
  q.filas = []; let act = nuevaFila('Fila 1', []); let u = 0;
  for (const m of [...cabecera, ...mods]) { const w = unidadesDe(m); if (u + w > U_POR_FILA && act.modulos.length) { q.filas.push(act); act = nuevaFila(`Fila ${q.filas.length + 1}`); u = 0; } act.modulos.push(m); u += w; }
  q.filas.push(act); q.filas.push(...resto);
  cambios.push(`Diferenciales: ${nDif} de 30 mA, cada uno con como máximo 5 circuitos; el resto de circuitos son solo magnetotérmicos (ITC-BT-25).`);
}

/** Sección y caída de tensión de un circuito: la mínima del tipo (ITC-BT-25), que aguante el calibre y, con longitud, que la caída no pase del límite. */
export function seccionCircuito(m, viv = true) {
  const t = tipoCircuito(m.etiqueta); const tri = trif(m); const w = Number(m.potencia) || 0; const ib = w ? w / (tri ? Math.sqrt(3) * 400 : 230) : Number(m.amp) || 0;
  const min = viv && t ? t.sec : 1.5; const lim = t?.caida ?? (/alumbr/i.test(m.etiqueta || '') ? 3 : 5); const l = Number(m.longitud) || 0;
  const sec = SECCIONES.find((x) => x >= min && izDe(x, tri) >= (Number(m.amp) || 0) && (!l || caidaPct({ i: ib, l, s: x, tri }) <= lim)) || 95;
  return { sec, ib, lim, tri, l, caida: l ? caidaPct({ i: ib, l, s: Number(m.seccion) || sec, tri }) : null };
}
/** Rellena la sección de los circuitos vacíos y sube la de los que no cumplen caída de tensión o calibre. Devuelve los cambios. */
export function rellenarSecciones(q, cambios = []) {
  const viv = (q.uso || 'vivienda') === 'vivienda';
  for (const { m } of circuitos(q)) {
    const r = seccionCircuito(m, viv); const nom = m.codigo || m.etiqueta || 'Circuito';
    if (!Number(m.seccion)) { m.seccion = r.sec; cambios.push(`${nom}: sección ${r.sec} mm²${r.l ? ` (caída ${n1(seccionCircuito(m, viv).caida)} % con ${r.l} m)` : ''}.`); }
    else if (Number(m.seccion) < r.sec) { cambios.push(`${nom}: sección ${m.seccion} → ${r.sec} mm² ${r.l ? `(con ${r.l} m la caída pasaba del ${r.lim} %)` : '(insuficiente para su calibre)'}.`); m.seccion = r.sec; }
  }
  return cambios;
}

function corregirREBT(q, cambios) {
  const viv = (q.uso || 'vivienda') === 'vivienda'; const todos = () => q.filas.flatMap((f) => f.modulos);
  // Circuitos: calibre, sección y diferencial
  for (const { m } of circuitos(q)) {
    const t = tipoCircuito(m.etiqueta); const tri = trif(m); const w = Number(m.potencia) || 0; const ib = w ? w / (tri ? Math.sqrt(3) * 400 : 230) : 0; const nom = m.etiqueta || 'Circuito';
    if (ib && (Number(m.amp) || 0) < ib) { const a = ESTAND.find((x) => x >= ib) || 100; cambios.push(`${nom}: calibre ${m.amp} A → ${a} A (la carga necesita ${n1(ib)} A).`); m.amp = a; }
    if (viv && t && m.amp > t.amp && (!ib || ib <= t.amp)) { cambios.push(`${nom}: calibre ${m.amp} A → ${t.amp} A (máximo de ${t.id}, ITC-BT-25).`); m.amp = t.amp; }
    if (!Number(m.longitud)) { m.longitud = longitudTipica(m); m.longitudEstimada = true; cambios.push(`${nom}: longitud ${m.longitud} m (valor típico: cámbiala por la real).`); }
    const min = viv && t ? t.sec : 1.5; const lim = t?.caida ?? (/alumbr/i.test(nom) ? 3 : 5); const l = Number(m.longitud) || 0;
    const sec = SECCIONES.find((s) => s >= min && izDe(s, tri) >= m.amp && (!l || caidaPct({ i: ib || m.amp, l, s, tri }) <= lim)) || 95;
    if (!Number(m.seccion) || Number(m.seccion) < sec) { cambios.push(`${nom}: sección ${m.seccion ? m.seccion + ' → ' : 'puesta a '}${sec} mm²${l ? ` (caída ≤ ${lim} % con ${l} m)` : ' (mínimo para su calibre y tipo)'}.`); m.seccion = sec; }
  }
  // Diferenciales: solo los necesarios. Cada diferencial protege como máximo 5 circuitos (ITC-BT-25); el resto, magnetotérmicos.
  if (!q.solar) agruparDiferenciales(q, cambios);
  // Sensibilidad en vivienda
  if (viv) for (const m of todos()) if ((m.tipo === 'diferencial' || m.tipo === 'magneto_dif') && Number(m.sens) > 30) { cambios.push(`Diferencial ${m.etiqueta || ''}: ${m.sens} mA → 30 mA (alta sensibilidad en vivienda).`); m.sens = 30; }
  // Más de 5 circuitos por diferencial → se parte el grupo
  if (viv) for (const f of q.filas) {
    const nuevos = []; let dif = null; let cuenta = 0;
    for (const m of f.modulos) {
      if (m.tipo === 'diferencial') { dif = m; cuenta = 0; nuevos.push(m); continue; }
      if (m.tipo === 'magneto' && dif) { if (cuenta >= 5) { const d2 = nuevoModulo('diferencial', { polos: dif.polos, amp: dif.amp, sens: 30, etiqueta: 'Grupo extra' }); nuevos.push(d2); dif = d2; cuenta = 0; cambios.push('Se añade un diferencial: había más de 5 circuitos bajo el mismo (ITC-BT-25).'); } cuenta++; }
      nuevos.push(m);
    }
    f.modulos = nuevos;
  }
  // Interruptor general y sobretensiones
  const circ = circuitos(q); const P = resumenCuadro(q).total; const tri = todos().some((m) => trif(m) && !/_dc$/.test(m.tipo) && m.tipo !== 'inversor');
  const iSim = P ? (P * 0.6) / (tri ? Math.sqrt(3) * 400 : 230) : 0; const amp = ESTAND.find((a) => a >= Math.max(iSim, viv ? 25 : 16)) || 100;
  const gen = todos().find((m) => m.tipo === 'general');
  if (circ.length) {
    if (!gen) { q.filas[0].modulos.unshift(nuevoModulo('general', { polos: tri ? '4P' : '2P', amp, etiqueta: 'General' })); cambios.push(`Se añade el interruptor general de ${amp} A (ITC-BT-17).`); }
    else if ((Number(gen.amp) || 0) < iSim) { cambios.push(`Interruptor general: ${gen.amp} A → ${amp} A (la carga estimada es ${n1(iSim)} A).`); gen.amp = amp; }
    if (!todos().some((m) => m.tipo === 'spd')) { const pos = q.filas[0].modulos.findIndex((m) => m.tipo === 'general') + 1; q.filas[0].modulos.splice(pos, 0, nuevoModulo('spd', { polos: tri ? '3P+N' : '1P+N', etiqueta: 'Sobretensiones' })); cambios.push('Se añade el protector de sobretensiones (ITC-BT-23).'); }
    if (tri) { const r = resumenCuadro(q); const v = Object.values(r.potencia); if (Math.max(...v) > 0 && (Math.max(...v) - Math.min(...v)) / Math.max(...v) > 0.15) { equilibrarFases(q); cambios.push('Fases equilibradas repartiendo los circuitos monofásicos.'); } }
  }
  reflow(q);
  asignarCodigos(q);
}

function corregirSolar(q, cambios) {
  const s = q.solar; const sim = normalizarSim(s.sim); let rehacer = false; let d = dimensionadoSolar(s, sim);
  let porStr = d.porStr; const N = d.N; const vocPanel = sim.panel.voc * (1 + (sim.panel.tcv / 100) * (sim.tmin - 25)); const vmpCalPanel = sim.panel.vmp * (1 + (sim.panel.tcv / 100) * 45);
  const maxPorStr = Math.max(1, Math.floor(sim.inversor.vmax / vocPanel)); const minPorStr = Math.ceil(sim.inversor.mpptMin / vmpCalPanel);
  let nuevo = porStr;
  if (porStr > maxPorStr) nuevo = maxPorStr; else if (porStr < minPorStr && minPorStr <= maxPorStr) nuevo = minPorStr;
  if (nuevo !== porStr) {
    const nStr = Math.max(1, Math.round(N / nuevo)); const wp = Number(s.cadenas[0]?.wp) || sim.panel.wp;
    cambios.push(`Cadenas: ${d.nStr} × ${porStr} → ${nStr} × ${nuevo} placas, para que la tensión quede dentro del rango del inversor (${minPorStr}–${maxPorStr} placas por cadena).`);
    s.cadenas = Array.from({ length: nStr }, () => ({ paneles: nuevo, wp })); rehacer = true; porStr = nuevo;
  }
  d = dimensionadoSolar(s, sim);
  if (!s.trifasico && d.kw > 5) { s.trifasico = true; cambios.push(`Inversor de ${d.kw} kW: pasa a trifásico (monofásico máximo 5 kW, RD 1699/2011).`); rehacer = true; }
  if (d.ratio > 1.4) { const kw = Math.ceil((d.kwp / 1.3) * 2) / 2; cambios.push(`Inversor: ${s.inversorKw} kW → ${kw} kW (relación placas/inversor ${n1(d.ratio)} → ${n1(d.kwp / kw)}).`); s.inversorKw = kw; rehacer = true; }
  const todos = q.filas.flatMap((f) => f.modulos); const hay = (t) => todos.some((m) => m.tipo === t);
  const faltan = ['seccionador_dc', 'spd_dc', 'diferencial', 'magneto', 'spd'].filter((t) => !hay(t));
  if (faltan.length) { cambios.push('Se añaden las protecciones solares que faltaban (seccionador y protector DC, magnetotérmico, diferencial y protector AC).'); rehacer = true; }
  const mag = todos.find((m) => m.tipo === 'magneto' && /inversor/i.test(m.etiqueta || '')); const dd = dimensionadoSolar(s, sim);
  if (mag?.amp && mag.amp < dd.iAc) { cambios.push(`Magnetotérmico de salida: ${mag.amp} A → calibre para ${n1(dd.iAc)} A del inversor.`); rehacer = true; }
  if (dd.porMppt >= 3 && !hay('fusible_dc')) { cambios.push('Se añaden fusibles de cadena (3 o más cadenas en paralelo).'); rehacer = true; }
  const an = simularAnual(sim, s.cadenas.length, porStr, s.inversorKw);
  if (an.perdidaSombrasPct > 10 && !sim.optimizadores) { sim.optimizadores = true; cambios.push(`Sombras ${n1(an.perdidaSombrasPct)} % > 10 %: se activan optimizadores/microinversores (hay que montarlos de verdad).`); }
  if (sim.montaje === 'suelo' && sim.sepFilas > 0) { sim.sepFilas = 0; cambios.push('Separación entre filas: se usa la mínima del IDAE.'); }
  s.sim = sim;
  if (rehacer) { const nuevoQ = cuadroSolar({ cadenas: s.cadenas, inversorKw: s.inversorKw, trifasico: s.trifasico, bateria: s.bateria, nombre: q.nombre, sim }); q.filas = nuevoQ.filas; q.solar = nuevoQ.solar; }
}


/** Lo que queda al final: grado de electrificación, calibre del general, poder de corte y protección contra sobretensiones permanentes. */
function cierre(q, cambios) {
  const viv = (q.uso || 'vivienda') === 'vivienda'; const todos = q.filas.flatMap((f) => f.modulos);
  if (!circuitos(q).length) return;
  if (viv) {
    const g = gradoElectrificacion(q); const gen = todos.find((m) => m.tipo === 'general');
    if (!q.electrificacion) { q.electrificacion = g.grado; cambios.push(`Electrificación ${g.grado === 'elevada' ? 'elevada (9.200 W)' : 'básica (5.750 W)'}${g.motivos.length ? ` por ${g.motivos.join(', ')}` : ''} (ITC-BT-10).`); }
    else if (q.electrificacion === 'basica' && g.grado === 'elevada') { q.electrificacion = 'elevada'; cambios.push(`Electrificación básica → elevada (9.200 W) por ${g.motivos.join(', ')} (ITC-BT-10).`); }
    const min = q.electrificacion === 'elevada' ? 40 : 25;
    if (gen && (Number(gen.amp) || 0) < min) { cambios.push(`Interruptor general: ${gen.amp} A → ${min} A (mínimo de la electrificación ${q.electrificacion === 'elevada' ? 'elevada' : 'básica'}).`); gen.amp = min; }
  }
  const cuenta = { n: 0 };
  for (const m of todos) if (['general', 'magneto', 'magneto_dif'].includes(m.tipo)) { const min = pdcMinimo(m, q); if (!Number(m.pdc) || Number(m.pdc) < min) { m.pdc = pdcNormal(m); cuenta.n++; } }
  if (cuenta.n) cambios.push(`Poder de corte: ${cuenta.n} aparato(s) puestos a 6 kA (10 kA el general trifásico), por encima del mínimo de 4,5 kA / 6 kA (UNE-EN 60898).`);
  if (!todos.some((m) => m.tipo === 'rele_tension')) { const n = anadirSobretension(q, 'permanente'); if (n.length) { reflow(q); cambios.push('Protección contra sobretensiones permanentes: se añade el relé U> (UNE 21186, recomendado).'); } }
  asignarCodigos(q);
}

export function corregirNormativa(orig) {
  const q = JSON.parse(JSON.stringify(orig)); const cambios = [];
  corregirREBT(q, cambios);
  if (q.solar) corregirSolar(q, cambios);
  cierre(q, cambios);
  const r = revisarNormativa(q);
  return { cuadro: q, cambios, pendientes: r.items.filter((i) => i.estado === 'error' || i.estado === 'aviso' || (i.estado === 'info' && i.confirmar)), revision: r };
}

// ---- dibujo manual: añadir elementos respetando la estructura diferencial → térmicos ----
export const grupoDe = (q, difId) => circuitos(q).filter((c) => c.dif?.id === difId).map((c) => c.m);
/** Cierra el cuadro tras editarlo a mano: reparte en filas, numera C1.., D1.. y rellena secciones vacías. */
export function completarCuadro(q) { reflow(q); asignarCodigos(q); rellenarSecciones(q); return q; }
/** Añade un magnetotérmico colgando del diferencial (al final de su grupo, en su fila). */
export function anadirTermico(q, difId, extra = {}) {
  for (const f of q.filas) {
    const i = f.modulos.findIndex((m) => m.id === difId); if (i < 0) continue;
    let j = i + 1; while (j < f.modulos.length && f.modulos[j].tipo === 'magneto') j++;
    const dif = f.modulos[i]; const m = nuevoModulo('magneto', { polos: '1P+N', amp: 16, curva: 'C', etiqueta: 'Circuito nuevo', ...extra });
    if (/^3P|^4P/.test(dif.polos || '') && !extra.polos) m.polos = '3P';
    f.modulos.splice(j, 0, m); return m;
  }
  return null;
}
/** Diferencial nuevo en la fila indicada con `n` magnetotérmicos debajo. */
export function anadirGrupo(q, filaIdx, n = 3) {
  const f = q.filas[Math.min(Math.max(filaIdx, 0), q.filas.length - 1)]; const tri = q.filas.flatMap((x) => x.modulos).some((m) => /^(3P|4P)/.test(m.polos || '') && m.tipo === 'magneto');
  const d = nuevoModulo('diferencial', { polos: tri ? '4P' : '2P', amp: 40, sens: 30, etiqueta: 'Grupo' }); f.modulos.push(d);
  for (let k = 0; k < n; k++) f.modulos.push(nuevoModulo('magneto', { polos: '1P+N', amp: 16, curva: 'C', etiqueta: `Circuito ${k + 1}` }));
  return d;
}
/** Protección contra sobretensiones: 'transitoria' (SPD), 'permanente' (relé) o 'ambas'. Devuelve los módulos nuevos. */
export function anadirSobretension(q, tipo = 'ambas', clase = 'T2') {
  const todos = q.filas.flatMap((f) => f.modulos); const tri = todos.some((m) => /^(3P|4P)/.test(m.polos || '') && !['inversor', 'fusible_dc', 'seccionador_dc', 'spd_dc'].includes(m.tipo));
  const nuevos = []; const f0 = q.filas[0]; let pos = f0.modulos.findIndex((m) => m.tipo === 'general') + 1;
  if ((tipo === 'transitoria' || tipo === 'ambas') && !todos.some((m) => m.tipo === 'spd')) { const m = nuevoModulo('spd', { polos: tri ? '3P+N' : '1P+N', clase, etiqueta: 'SPD' }); f0.modulos.splice(pos++, 0, m); nuevos.push(m); }
  if ((tipo === 'permanente' || tipo === 'ambas') && !todos.some((m) => m.tipo === 'rele_tension')) { const m = nuevoModulo('rele_tension', { polos: '1P+N', etiqueta: 'Sobretensión' }); f0.modulos.splice(pos++, 0, m); nuevos.push(m); }
  return nuevos;
}
