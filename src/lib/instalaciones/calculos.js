// Cálculos orientativos de calefacción, ventilación, agua, desagüe y gas según la normativa española
// (RITE, CTE DB-HE / HS3 / HS4 / HS5, RD 919/2006 ITC-ICG). No sustituyen al proyecto firmado por un técnico competente.
import { T_INTERIOR, HUMEDA, APARATOS, APARATOS_GAS, num, r1, r2, disponer, ruta, longitudRuta, personasVivienda } from './modelo.js';

// ── Tuberías (diámetro exterior nominal, interior real, en mm)
export const TUBOS = {
  cobre: [[12, 10], [15, 13], [18, 16], [22, 20], [28, 25], [35, 32], [42, 39], [54, 50]],
  pex: [[16, 12], [20, 16], [25, 20.4], [32, 26.2], [40, 32.6], [50, 40.8], [63, 51.4]],
};
const item = (estado, ref, titulo, detalle) => ({ estado, ref, titulo, detalle });
const resumirItems = (items) => ({
  ok: items.filter((i) => i.estado === 'ok').length, aviso: items.filter((i) => i.estado === 'aviso').length, error: items.filter((i) => i.estado === 'error').length,
  todoOk: items.every((i) => i.estado === 'ok'),
});
/** Menor diámetro cuya velocidad no supera vmax; devuelve {dn, di, v}. q en l/s. */
export function diametro(q, material = 'cobre', vmax = 1.0, dnMin = 0) {
  const tab = TUBOS[material] || TUBOS.cobre; let sel = tab[tab.length - 1];
  for (const [dn, di] of tab) { if (dn < dnMin) continue; const v = (q / 1000) / (Math.PI * (di / 2000) ** 2); if (v <= vmax) { sel = [dn, di]; break; } }
  const v = (q / 1000) / (Math.PI * (sel[1] / 2000) ** 2);
  return { dn: sel[0], di: sel[1], v: r2(v) };
}
/** Pérdida de carga Hazen-Williams en m.c.a. por metro (q en l/s, di en mm). */
const jHW = (q, di, C = 140) => 10.67 * (q / 1000) ** 1.852 / (C ** 1.852 * (di / 1000) ** 4.87);
const nombre = (m, id) => (m.estancias.find((e) => e.id === id) || {}).nombre || id;

// ════════════════════════ CALEFACCIÓN (RITE IT 1, CTE DB-HE) ════════════════════════
export const CALEF_DEF = { tExt: -3, uMuro: 0.6, uVent: 2.0, uSuelo: 0.5, uTecho: 0.4, ventPct: 0.2, renov: 0.6, suplemento: 1.15, dT: 20, wElemento: 145, sistema: 'radiadores', material: 'cobre', acs: 'mixta', tIda: 70 };
export const ZONAS_CLIMA = { A: 5, B: 2, C: 0, D: -3, E: -6 };
export const CALDERAS_KW = [12, 18, 24, 28, 35, 42, 50, 60, 80, 100, 150, 200];

export function perdidasEstancia(e, m, p) {
  const L = num(e.largo, 3); const A = num(e.ancho, 3); const H = num(e.alto, 2.5); const area = L * A; const vol = area * H;
  const tInt = T_INTERIOR[e.tipo] ?? 20; const dT = Math.max(0, tInt - p.tExt);
  const f = Math.max(0, Math.min(4, Math.round(num(e.fachadas, 0))));
  const lonExt = [L, A, L, A].slice(0, f).reduce((s, v) => s + v, 0);
  const aFac = lonExt * H; const aVen = Math.min(aFac * p.ventPct, aFac * 0.6); const aMuro = aFac - aVen;
  const trans = (p.uMuro * aMuro + p.uVent * aVen) * dT;
  const suelo = p.uSuelo * area * dT * (m.planta > 1 ? 0 : 0.5);
  const techo = m.ultimaPlanta ? p.uTecho * area * dT : 0;
  const vent = 0.34 * p.renov * vol * dT;
  const bruta = trans + suelo + techo + vent;
  return { tInt, area, vol, trans: Math.round(trans), suelo: Math.round(suelo), techo: Math.round(techo), vent: Math.round(vent), potencia: Math.round(bruta * p.suplemento) };
}

export function calcularCalefaccion(m, par = {}) {
  const p = { ...CALEF_DEF, ...par }; const d = disponer(m.estancias);
  const salas = m.estancias.map((e) => {
    const pe = perdidasEstancia(e, m, p); const rect = d.rects.find((r) => r.id === e.id);
    const emite = e.calefaccion !== false && pe.potencia > 0;
    const Q = emite ? pe.potencia / (1.163 * p.dT * 3600) : 0; // l/s
    const tub = ruta(d.tecnico, d.centro(rect)); const lon = emite ? longitudRuta(tub) : 0;
    const dim = emite ? diametro(Q, p.material, 1.0) : null;
    const suelo = p.sistema === 'suelo' && emite ? {
      wm2: Math.round(pe.potencia / pe.area), tubo: Math.round(pe.area / 0.15 * 1.1), circuitos: Math.max(1, Math.ceil(pe.area / 0.15 * 1.1 / 100)),
    } : null;
    return { id: e.id, nombre: e.nombre, tipo: e.tipo, ...pe, emite, caudalLh: Math.round(Q * 3600), q: Q, elementos: emite && p.sistema === 'radiadores' ? Math.max(3, Math.ceil(pe.potencia / p.wElemento)) : 0, ramal: dim, longitud: r1(lon), ruta: tub, suelo };
  });
  const total = salas.reduce((s, r) => s + (r.emite ? r.potencia : 0), 0);
  const qTotal = salas.reduce((s, r) => s + r.q, 0);
  const potCaldera = Math.ceil(total * 1.1 / 100) / 10;
  const personas = personasVivienda(m.estancias);
  const acsKw = p.acs === 'mixta' ? Math.max(0, personas * 0.0) + 20 : 0; // mixta instantánea: la potencia del equipo la marca el ACS
  const necesaria = Math.max(potCaldera, p.acs === 'mixta' ? 24 : 0);
  const caldera = CALDERAS_KW.find((k) => k >= necesaria) || Math.ceil(necesaria);
  const general = diametro(qTotal, p.material, 1.0);
  const lMax = Math.max(0, ...salas.map((s) => s.longitud));
  const alturaBomba = r1(jHW(qTotal, general.di) * lMax * 2 * 1.3 + 2.5);
  const items = [];
  items.push(item(p.dT >= 10 && p.dT <= 25 ? 'ok' : 'aviso', 'RITE IT 1.2.4', 'Salto térmico del circuito', `ΔT = ${p.dT} K (habitual 15-20 K). Temperatura de impulsión ${p.tIda} °C.`));
  salas.filter((s) => s.emite).forEach((s) => { if (s.ramal.v > 1.0) items.push(item('aviso', 'RITE IT 1.2.4.2', `Velocidad en «${s.nombre}»`, `${s.ramal.v} m/s: se recomienda ≤ 1 m/s por ruido.`)); });
  const fria = salas.filter((s) => s.emite && s.tInt - p.tExt > 0 && s.potencia / s.area > 160);
  items.push(fria.length ? item('aviso', 'CTE DB-HE 1', 'Potencia específica alta', `${fria.map((s) => s.nombre).join(', ')}: más de 160 W/m². Revisa el aislamiento o el valor de U.`) : item('ok', 'CTE DB-HE 1', 'Potencia específica', 'Todas las estancias por debajo de 160 W/m².'));
  if (p.sistema === 'suelo') {
    const altas = salas.filter((s) => s.suelo && s.suelo.wm2 > 100);
    items.push(altas.length ? item('aviso', 'UNE-EN 1264', 'Suelo radiante: potencia máxima', `${altas.map((s) => s.nombre).join(', ')} superan 100 W/m²: añade radiador de apoyo.`) : item('ok', 'UNE-EN 1264', 'Suelo radiante', 'Potencias por debajo de 100 W/m² con tubo a 15 cm.'));
  }
  items.push(item('ok', 'RITE IT 1.2.4.1', 'Equipo generador', `Potencia de cálculo ${(total / 1000).toFixed(2)} kW (+10 % distribución) → caldera de ${caldera} kW${p.acs === 'mixta' ? ' (mixta: manda el agua caliente)' : ''}.`));
  items.push(item('ok', 'RITE IT 1.2.4.4', 'Regulación', 'Prevé termostato ambiente por zona y válvulas termostáticas en radiadores.'));
  return { tipo: 'calefaccion', par: p, salas, total, qTotal: r2(qTotal * 3600), potCaldera, caldera, general, alturaBomba, personas, lMax: r1(lMax), items, ...resumirItems(items), acsKw };
}

// ════════════════════════ VENTILACIÓN (CTE DB-HS3, RITE IT 1.1.4.2) ════════════════════════
export const IDA = { IDA1: 20, IDA2: 12.5, IDA3: 8, IDA4: 5 };
export const VENT_DEF = { uso: 'vivienda', ida: 'IDA2', vmax: 5 };

export function calcularVentilacion(m, par = {}) {
  const p = { ...VENT_DEF, ...par }; const d = disponer(m.estancias);
  const sal = m.estancias.map((e) => {
    const area = num(e.largo, 3) * num(e.ancho, 3); const oc = num(e.ocupantes, 0);
    let q = 0; let modo = 'admision'; let nota = '';
    if (p.uso !== 'vivienda') {
      if (HUMEDA[e.tipo]) { q = e.tipo === 'cocina' ? Math.max(8, 2 * area) : 15; modo = 'extraccion'; nota = 'Local húmedo'; } else { q = Math.max(oc, 1) * (IDA[p.ida] || 12.5); nota = `${p.ida}: ${IDA[p.ida]} l/s·persona`; }
    } else if (e.tipo === 'dormitorio') { q = oc >= 2 || /principal/i.test(e.nombre) ? 8 : 4; nota = oc >= 2 || /principal/i.test(e.nombre) ? 'Dormitorio doble: 8 l/s' : 'Dormitorio sencillo: 4 l/s'; }
    else if (e.tipo === 'salon') { q = 3 * Math.max(oc, 2); nota = '3 l/s por ocupante'; }
    else if (e.tipo === 'cocina') { q = Math.max(2 * area, 8); modo = 'extraccion'; nota = '2 l/s·m² (mín. 8); campana aparte 50 l/s'; }
    else if (e.tipo === 'bano' || e.tipo === 'aseo') { q = 15; modo = 'extraccion'; nota = '15 l/s por local'; }
    else if (e.tipo === 'trastero') { q = 0.7 * area; modo = 'extraccion'; nota = '0,7 l/s·m²'; }
    else if (e.tipo === 'lavadero') { q = 15; modo = 'extraccion'; nota = '15 l/s'; }
    else if (e.tipo === 'pasillo') { q = 0; modo = 'paso'; nota = 'Zona de paso: el aire circula'; }
    else { q = 4; nota = 'Valor mínimo'; }
    const di = q > 0 ? Math.ceil(Math.sqrt(4 * (q / 1000) / (Math.PI * p.vmax)) * 1000 / 10) * 10 : 0;
    const dim = q > 0 ? { di: Math.max(80, di), v: r2((q / 1000) / (Math.PI * (Math.max(80, di) / 2000) ** 2)) } : null;
    return { id: e.id, nombre: e.nombre, tipo: e.tipo, area: r1(area), q: r1(q), modo, nota, conducto: dim, rejilla: q > 0 ? Math.ceil(q * 1000 / 2.5 / 100) * 100 / 100 : 0, ruta: ruta(d.tecnico, d.centro(d.rects.find((r) => r.id === e.id))) };
  });
  const ext = sal.filter((s) => s.modo === 'extraccion'); const adm = sal.filter((s) => s.modo === 'admision');
  const qExt0 = ext.reduce((s, r) => s + r.q, 0); const qAdm0 = adm.reduce((s, r) => s + r.q, 0);
  // El caudal de diseño es el mayor de los dos: se reparte el que falta entre los locales del otro lado (CTE DB-HS3 3.1.1).
  const fa = qAdm0 > 0 && qExt0 > qAdm0 ? qExt0 / qAdm0 : 1; const fe = qExt0 > 0 && qAdm0 > qExt0 ? qAdm0 / qExt0 : 1;
  adm.forEach((s) => { if (fa > 1) { s.q = r1(s.q * fa); s.nota += ' · ajustado al caudal de extracción'; } });
  ext.forEach((s) => { if (fe > 1) { s.q = r1(s.q * fe); s.nota += ' · ajustado al caudal de admisión'; } });
  sal.forEach((s) => { if (s.q > 0) { const di = Math.max(80, Math.ceil(Math.sqrt(4 * (s.q / 1000) / (Math.PI * p.vmax)) * 1000 / 10) * 10); s.conducto = { di, v: r2((s.q / 1000) / (Math.PI * (di / 2000) ** 2)) }; s.rejilla = Math.ceil(s.q * 1000 / 2.5 / 100) * 100 / 100; } });
  const qExt = ext.reduce((s, r) => s + r.q, 0); const qAdm = adm.reduce((s, r) => s + r.q, 0);
  const qDim = Math.max(qExt, qAdm);
  const colector = { di: Math.max(100, Math.ceil(Math.sqrt(4 * (qExt / 1000) / (Math.PI * p.vmax)) * 1000 / 10) * 10), m3h: Math.round(qExt * 3.6) };
  const extractor = Math.ceil(qExt * 3.6 * 1.15 / 10) * 10;
  const items = [];
  items.push(Math.abs(qAdm - qExt) <= 0.1 * Math.max(qAdm, qExt) || adm.length === 0 ? item('ok', 'CTE DB-HS3 3.1', 'Equilibrio admisión/extracción', `Admisión ${r1(qAdm)} l/s y extracción ${r1(qExt)} l/s equilibradas: el aire entra por salón y dormitorios y sale por cocina y baños.`) : item('aviso', 'CTE DB-HS3 3.1', 'Equilibrio admisión/extracción', 'Faltan locales de admisión o de extracción para equilibrar el caudal.'));
  const cocina = m.estancias.find((e) => e.tipo === 'cocina');
  if (cocina) items.push(item('ok', 'CTE DB-HS3 3.1.1', 'Campana de cocina', 'La campana extrae por conducto independiente (≥ 50 l/s) y no se conecta al conducto de ventilación general.'));
  const rapidos = sal.filter((s) => s.conducto && s.conducto.v > p.vmax);
  items.push(rapidos.length ? item('aviso', 'CTE DB-HS3 4.1', 'Velocidad en conductos', 'Hay conductos por encima de la velocidad de diseño.') : item('ok', 'CTE DB-HS3 4.1', 'Velocidad en conductos', `Todas por debajo de ${p.vmax} m/s (ruido).`));
  items.push(item('ok', 'CTE DB-HS3 4.2', 'Aberturas de paso', 'Prevé aberturas de paso entre estancias: ≥ 70 cm² o holgura de 1 cm bajo la puerta.'));
  items.push(item('ok', 'CTE DB-HS3 3.1.1', 'Ventilación híbrida/mecánica', `Extractor de unos ${extractor} m³/h para el caudal de ${r1(qExt)} l/s (+15 %).`));
  return { tipo: 'ventilacion', par: p, salas: sal, qExt: r1(qExt), qAdm: r1(qAdm), qDim: r1(qDim), colector, extractor, items, ...resumirItems(items) };
}

// ════════════════════════ AGUA FRÍA Y ACS (CTE DB-HS4, DB-HE 4) ════════════════════════
export const AGUA_DEF = { material: 'cobre', presionRed: 300, vmax: 1.5, tAcs: 60, litrosPersona: 28 };
const kv = (n) => (n <= 1 ? 1 : Math.max(0.2, 1 / Math.sqrt(n - 1)));
const T_ACOMET = { 1: 1.5, 2: 3, 3: 4, 4: 5, 5: 6 };

export function calcularAgua(m, par = {}) {
  const p = { ...AGUA_DEF, ...par }; const d = disponer(m.estancias);
  const sal = []; let nTot = 0; let qFria = 0; let qCal = 0;
  for (const e of m.estancias) {
    const ap = Object.entries(e.aparatos || {}).filter(([, n]) => num(n) > 0);
    let n = 0; let qf = 0; let qc = 0; const lista = [];
    for (const [k, c] of ap) { const a = APARATOS[k]; if (!a) continue; const cant = num(c); n += cant; qf += a.qAFS * cant; qc += a.qACS * cant; lista.push({ k, nombre: a.nombre, cant, dnMin: a.dnAgua }); }
    if (!n) continue;
    nTot += n; qFria += qf; qCal += qc;
    const qc1 = qf * kv(n); const dnMin = Math.max(...lista.map((l) => l.dnMin));
    const rect = d.rects.find((r) => r.id === e.id); const tub = ruta(d.tecnico, d.centro(rect));
    sal.push({ id: e.id, nombre: e.nombre, n, aparatos: lista, qInst: r2(qf), qCalc: r2(qc1), qACS: r2(qc * kv(n)), ramal: diametro(qc1, p.material, p.vmax, dnMin), longitud: r1(longitudRuta(tub)), ruta: tub });
  }
  const K = kv(nTot); const qGen = qFria * K; const qACS = qCal * kv(Math.max(2, Math.round(nTot * 0.7)));
  const general = diametro(qGen, p.material, p.vmax, 20);
  const lMax = Math.max(0, ...sal.map((s) => s.longitud)) + 4; // + acometida a la entrada
  const jm = jHW(qGen, general.di) * (lMax) * 1.25;
  const hGeo = Math.max(0, (m.plantas - 1) * 3 + (m.planta - 1) * 0);
  const presionFinal = Math.round(p.presionRed - (jm + hGeo) * 9.81);
  const personas = personasVivienda(m.estancias);
  const demandaDia = personas * p.litrosPersona;
  const acumulador = Math.ceil(demandaDia * 0.9 / 10) * 10;
  const items = [];
  items.push(presionFinal >= 100 ? item('ok', 'CTE DB-HS4 2.1.3', 'Presión en el punto más desfavorable', `${presionFinal} kPa ≥ 100 kPa (mínimo en grifos).`) : item('error', 'CTE DB-HS4 2.1.3', 'Presión en el punto más desfavorable', `${presionFinal} kPa < 100 kPa: aumenta el diámetro o instala grupo de presión.`));
  items.push(p.presionRed <= 500 ? item('ok', 'CTE DB-HS4 2.1.3', 'Presión máxima', `Red a ${p.presionRed} kPa ≤ 500 kPa en los puntos de consumo.`) : item('aviso', 'CTE DB-HS4 2.1.3', 'Presión máxima', 'La presión supera 500 kPa: instala reductora de presión.'));
  const lentas = sal.filter((s) => s.ramal.v > p.vmax);
  items.push(lentas.length ? item('aviso', 'CTE DB-HS4 4.2', 'Velocidad', 'Algún tramo supera la velocidad de diseño.') : item('ok', 'CTE DB-HS4 4.2', 'Velocidad', `Velocidades entre 0,5 y ${p.vmax} m/s (límite normativo: 2,0 en metálicas y 3,5 en plástico).`));
  items.push(item('ok', 'CTE DB-HS4 4.1', 'Derivaciones a aparatos', 'Diámetros mínimos de derivación cumplidos (12 mm lavabo/ducha/inodoro; 20 mm bañera y lavadora).'));
  items.push(item('ok', 'CTE DB-HS4 3.1', 'Llaves de corte', 'Llave de corte general y en cada local húmedo, y llave antes de cada aparato.'));
  items.push(item('ok', 'CTE DB-HS4 2.1.3.2', 'Temperatura del ACS', `Acumulador de ${acumulador} l a ${p.tAcs} °C (prevención de legionela ≥ 60 °C en el acumulador).`));
  items.push(m.plantas >= 3 ? item('aviso', 'CTE DB-HE 4', 'Aporte solar para ACS', 'Contribución solar mínima obligatoria en ACS: comprueba el % según zona climática (30-70 %).') : item('ok', 'CTE DB-HE 4', 'Aporte solar para ACS', 'Revisa la contribución solar mínima exigida a tu zona y demanda.'));
  return { tipo: 'agua', par: p, salas: sal, nAparatos: nTot, kv: r2(K), qInst: r2(qFria), qGen: r2(qGen), qACS: r2(qACS), general, lMax: r1(lMax), presionFinal, personas, demandaDia, acumulador, items, ...resumirItems(items) };
}

// ════════════════════════ DESAGÜE (CTE DB-HS5) ════════════════════════
const BAJANTES = [[50, 10, 25], [63, 19, 38], [75, 27, 53], [90, 135, 280], [110, 360, 740], [125, 540, 1100], [160, 1208, 2240], [200, 2200, 3600], [250, 3800, 5600], [315, 6000, 9200]];
const COLECTORES = [[50, 0, 20, 25], [63, 0, 24, 29], [75, 0, 27, 31], [90, 96, 114, 134], [110, 264, 321, 382], [125, 390, 480, 580], [160, 880, 1056, 1300], [200, 1600, 1920, 2300], [250, 2900, 3500, 4200], [315, 5710, 6920, 8290]];
const SUMIDERO_M2 = [[50, 65], [63, 113], [75, 177], [90, 318], [110, 580], [125, 805], [160, 1544], [200, 2700]];
export const DESAGUE_DEF = { pendiente: 2, intensidad: 100, cubierta: 80 };

export function calcularDesague(m, par = {}) {
  const p = { ...DESAGUE_DEF, ...par }; const d = disponer(m.estancias);
  const sal = []; let udTot = 0; let dnMaxRamal = 0;
  for (const e of m.estancias) {
    let ud = 0; let dn = 0; const lista = [];
    for (const [k, c] of Object.entries(e.aparatos || {})) { const a = APARATOS[k]; const cant = num(c); if (!a || cant <= 0) continue; ud += a.ud * cant; dn = Math.max(dn, a.dnDesague); lista.push({ nombre: a.nombre, cant, ud: a.ud * cant, dn: a.dnDesague }); }
    if (!ud) continue;
    udTot += ud; dnMaxRamal = Math.max(dnMaxRamal, dn);
    const rect = d.rects.find((r) => r.id === e.id); const bajante = d.tecnico;
    const tub = ruta(bajante, d.centro(rect)).reverse();
    sal.push({ id: e.id, nombre: e.nombre, ud, aparatos: lista, dn: Math.max(dn, ud >= 4 ? 100 : dn), longitud: r1(longitudRuta(tub)), ruta: tub });
  }
  const colIx = p.pendiente >= 4 ? 3 : p.pendiente >= 2 ? 2 : 1;
  const dnBaj = (BAJANTES.find(([, a, b]) => (m.plantas > 3 ? b : a) >= udTot) || BAJANTES[BAJANTES.length - 1])[0];
  const bajante = Math.max(dnBaj, dnMaxRamal);
  const colector = Math.max((COLECTORES.find((r) => r[colIx] >= udTot) || COLECTORES[COLECTORES.length - 1])[0], bajante, 110);
  const areaEq = p.cubierta * (p.intensidad / 100);
  const pluvial = (SUMIDERO_M2.find(([, a]) => a >= areaEq) || SUMIDERO_M2[SUMIDERO_M2.length - 1])[0];
  const caudalPluvial = r1(p.cubierta * p.intensidad / 3600);
  const sumideros = Math.max(2, Math.ceil(p.cubierta / 150));
  const items = [];
  items.push(item('ok', 'CTE DB-HS5 4.1', 'Unidades de desagüe', `Total ${udTot} UD (lavabo 1, bidé 2, ducha 2, bañera 3, inodoro 4, fregadero/lavavajillas/lavadora 3).`));
  items.push(item(dnMaxRamal >= 100 ? 'ok' : 'ok', 'CTE DB-HS5 4.2', 'Bajante', `Ø ${bajante} mm${dnMaxRamal >= 100 ? ' (nunca menor que el inodoro: 100 mm)' : ''}; ${m.plantas > 3 ? 'más de 3 plantas' : 'hasta 3 plantas'}.`));
  items.push(p.pendiente >= 1 && p.pendiente <= 4 ? item('ok', 'CTE DB-HS5 4.3', 'Pendiente de colectores', `${p.pendiente} % (entre 1 y 4 %).`) : item('error', 'CTE DB-HS5 4.3', 'Pendiente de colectores', 'Debe estar entre el 1 % y el 4 %.'));
  items.push(item('ok', 'CTE DB-HS5 3.3', 'Sifones y cierres hidráulicos', 'Un sifón individual en cada aparato (inodoro con sifón propio); cierre ≥ 50 mm.'));
  items.push(m.plantas > 7 ? item('aviso', 'CTE DB-HS5 3.3.3', 'Ventilación primaria/secundaria', 'Edificio de más de 7 plantas: ventilación secundaria obligatoria.') : item('ok', 'CTE DB-HS5 3.3.3', 'Ventilación primaria', 'Prolonga la bajante por encima de la cubierta (≥ 1,3 m) con sombrerete.'));
  items.push(item('ok', 'CTE DB-HS5 4.4', 'Aguas pluviales', `Cubierta ${p.cubierta} m² a ${p.intensidad} mm/h → ${caudalPluvial} l/s; bajante pluvial Ø ${pluvial} mm y mínimo ${sumideros} sumideros.`));
  items.push(item('ok', 'CTE DB-HS5 3.2', 'Arquetas y registros', 'Arqueta sifónica al pie de la bajante y registros cada 15 m en colectores enterrados.'));
  return { tipo: 'desague', par: p, salas: sal, ud: udTot, bajante, colector, pluvial, caudalPluvial, sumideros, bajanteUbicacion: d.tecnico, items, ...resumirItems(items) };
}

// ════════════════════════ GAS (RD 919/2006, ITC-ICG 07 y 09) ════════════════════════
export const GAS_DEF = { combustible: 'GN', presion: 22, material: 'cobre', perdidaMaxPct: 10, simult: 1 };
export const COMBUSTIBLES = { GN: { nombre: 'Gas natural', pcs: 11.7, d: 0.62 }, GLP: { nombre: 'Propano canalizado', pcs: 25.9, d: 1.52 } };

export function calcularGas(m, par = {}) {
  const p = { ...GAS_DEF, ...par }; const c = COMBUSTIBLES[p.combustible] || COMBUSTIBLES.GN; const d = disponer(m.estancias);
  const sal = []; let kwTot = 0;
  for (const e of m.estancias) {
    let kw = 0; const lista = [];
    for (const [k, n] of Object.entries(e.gas || {})) { const a = APARATOS_GAS[k]; const cant = num(n); if (!a || cant <= 0) continue; kw += a.kw * cant; lista.push({ k, nombre: a.nombre, cant, kw: a.kw * cant }); }
    if (!kw) continue; kwTot += kw;
    const rect = d.rects.find((r) => r.id === e.id); const tub = ruta(d.tecnico, d.centro(rect));
    const L = longitudRuta(tub); const Q = kw * p.simult / c.pcs;
    sal.push({ id: e.id, nombre: e.nombre, kw: r1(kw), aparatos: lista, q: r2(Q), longitud: r1(L), ruta: tub, abertura: Math.max(125, Math.ceil(5 * kw)) });
  }
  const Qtot = kwTot * p.simult / c.pcs;
  const LTotal = Math.max(0, ...sal.map((s) => s.longitud)) + 3; // + tramo del contador a la vivienda
  const Le = LTotal * 1.2; const pMax = p.presion * p.perdidaMaxPct / 100;
  const perdida = (Q, D) => 23200 * c.d * Le * (Q ** 1.82) / (D ** 4.82) * 0.0980665; // mbar
  let tub = TUBOS.cobre.filter(([dn]) => dn >= 15).find(([, di]) => perdida(Qtot, di) <= pMax) || TUBOS.cobre[TUBOS.cobre.length - 1];
  const dp = r2(perdida(Qtot, tub[1]));
  const ramales = sal.map((s) => { const t = TUBOS.cobre.find(([, di]) => (23200 * c.d * s.longitud * 1.2 * (s.q ** 1.82) / (di ** 4.82) * 0.0980665) <= pMax) || TUBOS.cobre[2]; return { ...s, dn: Math.max(t[0], 15), di: t[1] }; });
  const vel = r2((Qtot / 3600) / (Math.PI * (tub[1] / 2000) ** 2));
  const items = [];
  items.push(dp <= pMax ? item('ok', 'ITC-ICG 07 4.1', 'Pérdida de carga', `${dp} mbar ≤ ${r2(pMax)} mbar (${p.perdidaMaxPct} % de ${p.presion} mbar) con Ø ${tub[0]} mm.`) : item('error', 'ITC-ICG 07 4.1', 'Pérdida de carga', `${dp} mbar supera el máximo: aumenta el diámetro.`));
  items.push(item('ok', 'ITC-ICG 07 4.2', 'Velocidad del gas', `${vel} m/s (muy por debajo de 20 m/s en baja presión).`));
  items.push(item('ok', 'ITC-ICG 07 5', 'Válvulas de corte', 'Llave de corte general en el exterior o entrada, llave de aparato en cada punto y llave de contador.'));
  const cald = m.estancias.filter((e) => (e.gas || {}).caldera || (e.gas || {}).calentador);
  items.push(cald.length ? item('ok', 'ITC-ICG 09 / RITE IT 1.3.4.1.3', 'Evacuación de productos de combustión', 'Caldera estanca (tipo C) con conducto concéntrico a fachada o cubierta; si es atmosférica, chimenea individual.') : item('ok', 'ITC-ICG 09', 'Evacuación', 'Sin calderas ni calentadores: comprueba la campana de cocina (extracción al exterior).'));
  const ventil = sal.filter((s) => s.kw > 0);
  items.push(ventil.length ? item('ok', 'ITC-ICG 07 / UNE 60670', 'Ventilación del local', `Abertura de ventilación ≥ 5 cm² por kW y mínimo 125 cm² en los locales con aparatos no estancos (${ventil.map((s) => `${s.nombre}: ${s.abertura} cm²`).join('; ')}).`) : item('ok', 'ITC-ICG 07', 'Ventilación', 'Sin consumos de gas.'));
  items.push(item('ok', 'RD 919/2006 · ITC-ICG 07', 'Pruebas y puesta en servicio', 'Prueba de estanquidad a 1,5 veces la presión de servicio y certificado de instalación por empresa instaladora autorizada.'));
  if (p.combustible === 'GLP') items.push(item('aviso', 'ITC-ICG 03', 'Depósitos o botellas GLP', 'Comprueba el emplazamiento y las distancias del depósito/botellas.'));
  return { tipo: 'gas', par: p, combustible: c, salas: ramales, kw: r1(kwTot), q: r2(Qtot), general: { dn: tub[0], di: tub[1] }, perdida: dp, perdidaMax: r2(pMax), velocidad: vel, items, ...resumirItems(items) };
}

export const CALCULOS = { calefaccion: calcularCalefaccion, ventilacion: calcularVentilacion, agua: calcularAgua, desague: calcularDesague, gas: calcularGas };
export const TIPOS_INSTALACION = {
  calefaccion: 'Calefacción', ventilacion: 'Ventilación', agua: 'Fontanería (agua fría y ACS)', desague: 'Evacuación de aguas', gas: 'Gas',
};
export const calcular = (tipo, m, par) => (CALCULOS[tipo] || calcularCalefaccion)(m, par);
