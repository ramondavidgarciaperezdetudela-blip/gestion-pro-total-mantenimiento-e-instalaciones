// Revisión orientativa de normativa española: REBT (RD 842/2002), autoconsumo (RD 244/2019, RD 1699/2011)
// y Pliego de Condiciones Técnicas del IDAE. NO sustituye al proyecto, al técnico instalador ni a la inspección:
// avisa de lo que se ve en el dibujo y en los datos introducidos.
import { terminales, resumenCuadro, TIPOS } from './cuadroElectrico.js';
import { simularAnual, perdidasOrientacion, normalizarSim, generarPaneles, DIA_MEDIO, posicionSol } from './solarSim.js';

export const SECCIONES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95];
// Intensidad admisible (A), cobre, PVC, método B1 (tubo empotrado/en pared) — 2 y 3 conductores cargados.
const IZ2 = { 1.5: 17.5, 2.5: 24, 4: 32, 6: 41, 10: 57, 16: 76, 25: 101, 35: 125, 50: 151, 70: 192, 95: 232 };
const IZ3 = { 1.5: 15.5, 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110, 50: 134, 70: 171, 95: 207 };
export const izDe = (s, trifasico) => (trifasico ? IZ3 : IZ2)[s] || 0;
const RHO = 1 / 48; // cobre a 70 °C (Ω·mm²/m)
export const caidaPct = ({ i, l, s, tri }) => (tri ? (Math.sqrt(3) * RHO * l * i) / (s * 400) : (2 * RHO * l * i) / (s * 230)) * 100;
export const seccionPorCaida = (i, l, tri, maxPct) => SECCIONES.find((s) => caidaPct({ i, l, s, tri }) <= maxPct) || 95;

// ITC-BT-25: circuitos de una vivienda (calibre máximo del automático y sección mínima).
const TIPOS_CIRCUITO = [
  { id: 'C3', re: /(?<!enchuf)(horno|cocina|vitro|inducci|placa)/i, no: /enchuf|toma|base/i, nombre: 'Cocina y horno', amp: 25, sec: 6, caida: 5 },
  { id: 'C4', re: /lavadora|lavavajillas|termo/i, nombre: 'Lavadora, lavavajillas y termo', amp: 20, sec: 4, caida: 5 },
  { id: 'C5', re: /ba[ñn]o|enchuf.*cocina|cocina.*enchuf|toma.*cocina/i, nombre: 'Baño y bases auxiliares de cocina', amp: 16, sec: 2.5, caida: 5 },
  { id: 'C8', re: /calefacc|radiador|suelo radiante/i, nombre: 'Calefacción eléctrica', amp: 25, sec: 6, caida: 5 },
  { id: 'C9', re: /aire|climat|split|a\/a/i, nombre: 'Aire acondicionado', amp: 25, sec: 6, caida: 5 },
  { id: 'C10', re: /secadora/i, nombre: 'Secadora', amp: 16, sec: 2.5, caida: 5 },
  { id: 'C11', re: /automat|dom[oó]tica|alarma/i, nombre: 'Automatización', amp: 10, sec: 1.5, caida: 5 },
  { id: 'C1', re: /alumbr|luz|luces|ilumin|focos/i, nombre: 'Alumbrado', amp: 10, sec: 1.5, caida: 3 },
  { id: 'C2', re: /enchuf|toma|base/i, nombre: 'Tomas de uso general', amp: 16, sec: 2.5, caida: 5 },
];
export function tipoCircuito(etiqueta) {
  const t = String(etiqueta || '');
  return TIPOS_CIRCUITO.find((c) => c.re.test(t) && !(c.no && c.no.test(t))) || null;
}

const dc = (estado, ref, titulo, detalle = '', grupo = 'REBT') => ({ estado, ref, titulo, detalle, grupo });
const ok = (...a) => dc('ok', ...a); const aviso = (...a) => dc('aviso', ...a); const error = (...a) => dc('error', ...a); const info = (...a) => dc('info', ...a);
const n0 = (x) => Math.round(x); const n1 = (x) => Math.round(x * 10) / 10;

/** Circuitos de usuario: magnetotérmicos y magneto+dif de filas que no son de generación solar. */
export function circuitos(cuadro) {
  const lista = []; let difActual = null; // un diferencial sigue protegiendo los magnetotérmicos de la fila siguiente
  for (const f of cuadro.filas) {
    if (f.modulos.some((m) => m.tipo === 'inversor') || /^(continua|inversor|alterna)/i.test(f.nombre || '')) continue;
    for (const m of f.modulos) {
      if (m.tipo === 'general') continue;
      if (m.tipo === 'diferencial') { difActual = m; continue; }
      if (m.tipo === 'magneto_dif') lista.push({ m, dif: m, propio: true });
      else if (m.tipo === 'magneto') lista.push({ m, dif: difActual, propio: false });
    }
  }
  return lista;
}


/** Longitud típica (m) de la línea según el tipo de circuito, para cuando no se ha medido (se marca como estimada). */
export function longitudTipica(m) {
  const id = tipoCircuito(m.etiqueta)?.id;
  return { C1: 15, C2: 18, C3: 10, C4: 10, C5: 10, C8: 15, C9: 15, C10: 10, C11: 15, C12: 15 }[id] || 15;
}
/** Poder de corte mínimo (kA) del aparato: ICP/general 6 kA (10 kA trifásico), resto 4,5 kA en vivienda y 6 kA fuera. */
export function pdcMinimo(m, cuadro) {
  const viv = (cuadro.uso || 'vivienda') === 'vivienda'; const tri = /^(3P|4P)/i.test(m.polos || '');
  return m.tipo === 'general' ? (tri ? 10 : 6) : (viv ? 4.5 : 6);
}
/** Poder de corte normalizado que se pone al corregir (kA). */
export const pdcNormal = (m) => (m.tipo === 'general' && /^(3P|4P)/i.test(m.polos || '') ? 10 : 6);
/** Grado de electrificación de una vivienda (ITC-BT-10 / ITC-BT-25): elevada con ≥ 9.200 W, calefacción eléctrica, aire acondicionado, secadora o automatización. */
export function gradoElectrificacion(cuadro) {
  const P = resumenCuadro(cuadro).total; const ids = new Set(circuitos(cuadro).map((c) => tipoCircuito(c.m.etiqueta)?.id).filter(Boolean)); const motivos = [];
  if (P >= 9200) motivos.push(`potencia instalada ${n0(P)} W (≥ 9.200 W)`);
  for (const [id, n] of [['C8', 'calefacción eléctrica'], ['C9', 'aire acondicionado'], ['C10', 'secadora'], ['C11', 'automatización']]) if (ids.has(id)) motivos.push(n);
  return { grado: motivos.length ? 'elevada' : 'basica', motivos, minAmp: motivos.length ? 40 : 25, potencia: motivos.length ? 9200 : 5750 };
}

function revisarREBT(cuadro) {
  const r = []; const uso = cuadro.uso || 'vivienda'; const viv = uso === 'vivienda';
  const todos = cuadro.filas.flatMap((f) => f.modulos); const circ = circuitos(cuadro); const resumen = resumenCuadro(cuadro);
  const tri = todos.some((m) => /^(3P|4P)/i.test(m.polos || '') && m.tipo !== 'fusible_dc' && m.tipo !== 'seccionador_dc');
  if (!circ.length) return [cuadro.solar ? ok('REBT', 'Solo generación: no hay circuitos de usuario que revisar', '') : info('REBT', 'Sin circuitos de usuario', 'Añade magnetotérmicos para poder revisar la instalación interior.')];
  // Interruptor general (ITC-BT-17)
  const gen = todos.find((m) => m.tipo === 'general');
  if (!gen) r.push(error('ITC-BT-17', 'Falta el interruptor general automático (IGA)', 'Toda instalación interior necesita un dispositivo general de mando y protección.'));
  else r.push(ok('ITC-BT-17', `Interruptor general de ${gen.amp || '?'} A`, ''));
  // Intensidad de cálculo y calibre del general (ITC-BT-10 / ITC-BT-25)
  const P = resumen.total;
  if (P > 0) {
    const iSim = (P * 0.6) / (tri ? Math.sqrt(3) * 400 : 230);
    if (gen?.amp && gen.amp < iSim) r.push(aviso('ITC-BT-10', `El general (${gen.amp} A) parece corto`, `Con ${n0(P)} W instalados y simultaneidad 0,6 salen ≈${n1(iSim)} A. Revisa la potencia contratada y el cálculo.`));
    else if (gen?.amp) r.push(ok('ITC-BT-10', `Potencia instalada ${n0(P)} W`, `Intensidad estimada ≈${n1(iSim)} A con simultaneidad 0,6 (el general de ${gen.amp} A aguanta).`));
    if (viv) {
      const g = gradoElectrificacion(cuadro); const def = cuadro.electrificacion; const nom = (x) => (x === 'elevada' ? 'elevada (9.200 W)' : 'básica (5.750 W)');
      if (!def) r.push(aviso('ITC-BT-10', 'Grado de electrificación sin definir', `Por lo que hay en el cuadro corresponde la electrificación ${nom(g.grado)}${g.motivos.length ? ': ' + g.motivos.join(', ') : ''}. Elígela arriba o usa «Corregir automáticamente».`));
      else if (def === 'basica' && g.grado === 'elevada') r.push(error('ITC-BT-10', 'Electrificación básica, pero la instalación necesita elevada', `Motivo: ${g.motivos.join(', ')}. La elevada exige 9.200 W de potencia prevista y un general de al menos 40 A.`));
      else if ((Number(gen?.amp) || 0) < (def === 'elevada' ? 40 : 25)) r.push(error('ITC-BT-25', `Electrificación ${nom(def)} con un general de ${gen?.amp || '?'} A`, `Hace falta como mínimo ${def === 'elevada' ? 40 : 25} A (${def === 'elevada' ? '9.200' : '5.750'} W a 230 V).`));
      else r.push(ok('ITC-BT-10', `Electrificación ${nom(def)}`, `Potencia prevista mínima ${def === 'elevada' ? '9.200' : '5.750'} W; el general de ${gen.amp} A la cubre.`));
    }
  }
  // Protección diferencial (ITC-BT-24 / ITC-BT-25)
  const sin = circ.filter((c) => !c.dif); const dis = new Map();
  circ.forEach((c) => { if (c.dif && !c.propio) dis.set(c.dif, (dis.get(c.dif) || 0) + 1); });
  if (sin.length) r.push(error('ITC-BT-24', `${sin.length} circuito(s) sin protección diferencial`, `Sin diferencial: ${sin.map((c) => c.m.etiqueta || 'circuito').slice(0, 5).join(', ')}. Coloca un diferencial de 30 mA aguas arriba.`));
  else r.push(ok('ITC-BT-24', 'Todos los circuitos tienen protección diferencial', ''));
  const sens = [...new Set(circ.filter((c) => c.dif).map((c) => Number(c.dif.sens) || 30))];
  if (viv && sens.some((s) => s > 30)) r.push(error('ITC-BT-25', 'Diferencial de más de 30 mA en vivienda', 'En viviendas el diferencial de los circuitos debe ser de alta sensibilidad (30 mA).'));
  else if (sens.length) r.push(ok('ITC-BT-25', `Sensibilidad diferencial ${sens.join(' / ')} mA`, ''));
  const sobre = [...dis.entries()].filter(([, n]) => n > 5);
  if (viv && sobre.length) r.push(aviso('ITC-BT-25', 'Más de 5 circuitos bajo un mismo diferencial', 'Se recomienda un diferencial por cada 5 circuitos como máximo (o un diferencial por circuito).'));
  // Calibre frente a potencia y a lo prescrito (ITC-BT-22 / ITC-BT-25)
  const falloIB = []; const excede = []; const sinTipo = [];
  for (const { m } of circ) {
    const amp = Number(m.amp) || 0; const t = tipoCircuito(m.etiqueta); const w = Number(m.potencia) || 0; const triC = /^3P|4P/i.test(m.polos || '');
    if (w > 0 && amp > 0) { const ib = w / (triC ? Math.sqrt(3) * 400 : 230); if (amp < ib) falloIB.push(`${m.etiqueta || 'circuito'} (${amp} A < ${n1(ib)} A)`); }
    if (viv && t && amp > t.amp) excede.push(`${m.etiqueta} (${t.id}: máx. ${t.amp} A, tiene ${amp} A)`);
    if (viv && !t) sinTipo.push(m.etiqueta || 'circuito');
  }
  if (falloIB.length) r.push(error('ITC-BT-22', 'Calibre menor que la corriente del circuito', falloIB.join('; ')));
  else if (circ.some((c) => Number(c.m.potencia) > 0)) r.push(ok('ITC-BT-22', 'Los calibres cubren la potencia de cada circuito', ''));
  if (excede.length) r.push(aviso('ITC-BT-25', 'Calibre superior al previsto para ese tipo de circuito', excede.join('; ')));
  if (viv) {
    const ids = new Set(circ.map((c) => tipoCircuito(c.m.etiqueta)?.id).filter(Boolean));
    const faltan = ['C1', 'C2', 'C3', 'C4', 'C5'].filter((c) => !ids.has(c));
    if (faltan.length) r.push(aviso('ITC-BT-25', `Electrificación básica: faltan ${faltan.join(', ')}`, 'La vivienda básica lleva C1 alumbrado, C2 tomas, C3 cocina y horno, C4 lavadora/termo y C5 baño y cocina. Si usas otros nombres, la detección es solo orientativa.'));
    else r.push(ok('ITC-BT-25', 'Circuitos mínimos C1 a C5 presentes', ''));
  }
  // Cables: sección, intensidad admisible y caída de tensión (ITC-BT-19)
  const sinDatos = []; const malCable = []; const caidas = [];
  for (const { m } of circ) {
    const s = Number(m.seccion); const l = Number(m.longitud); const amp = Number(m.amp) || 0; const t = tipoCircuito(m.etiqueta); const triC = /^3P|4P/i.test(m.polos || '');
    if (!s || !l) { sinDatos.push(m.etiqueta || 'circuito'); continue; }
    if (viv && t && s < t.sec) malCable.push(`${m.etiqueta}: ${s} mm² < ${t.sec} mm² mínimos (${t.id})`);
    const iz = izDe(s, triC); if (iz && amp > iz) malCable.push(`${m.etiqueta}: ${amp} A supera lo que aguanta ${s} mm² (${iz} A)`);
    const ib = Number(m.potencia) > 0 ? Number(m.potencia) / (triC ? Math.sqrt(3) * 400 : 230) : amp;
    const lim = t?.caida ?? (/alumbr/i.test(m.etiqueta || '') ? 3 : 5); const c = caidaPct({ i: ib, l, s, tri: triC });
    caidas.push({ m, c, lim });
  }
  if (malCable.length) r.push(error('ITC-BT-19 / ITC-BT-25', 'Sección de cable insuficiente', malCable.join('; ')));
  const malCaida = caidas.filter((x) => x.c > x.lim);
  if (malCaida.length) r.push(error('ITC-BT-19', 'Caída de tensión excesiva', malCaida.map((x) => `${x.m.etiqueta}: ${n1(x.c)} % (máx. ${x.lim} %)`).join('; ')));
  else if (caidas.length) r.push(ok('ITC-BT-19', 'Caída de tensión dentro de los límites', `Máxima ${n1(Math.max(...caidas.map((x) => x.c)))} % (límite 3 % alumbrado, 5 % resto en vivienda).`));
  if (sinDatos.length) r.push(aviso('ITC-BT-19', `${sinDatos.length} circuito(s) sin sección o sin longitud`, `${sinDatos.slice(0, 6).join(', ')}. Sin ellas no se puede comprobar la intensidad admisible ni la caída de tensión: usa «Corregir automáticamente» o rellénalas en el módulo.`));
  const estim = circ.filter((c) => c.m.longitudEstimada);
  if (estim.length) r.push(ok('ITC-BT-19', `Longitudes típicas puestas en ${estim.length} circuito(s)`, 'Se han supuesto longitudes habituales (10–18 m) para calcular sección y caída: sustitúyelas por las medidas reales en la obra.'));
  // Sobretensiones (ITC-BT-23)
  if (!todos.some((m) => m.tipo === 'spd')) r.push(aviso('ITC-BT-23', 'No hay protector de sobretensiones', 'Es obligatorio cuando la instalación está en zona de riesgo (red aérea, categoría de sobretensión); en cualquier caso muy recomendable.'));
  else r.push(ok('ITC-BT-23', 'Protector de sobretensiones transitorias instalado', `Tipo ${todos.find((m) => m.tipo === 'spd').clase || 'T2'}.`));
  if (!todos.some((m) => m.tipo === 'rele_tension')) r.push(aviso('ITC-BT-23 / UNE 21186', 'Sin protección contra sobretensiones permanentes', 'Las transitorias (rayo, maniobras) las cubre el SPD; las permanentes (corte del neutro, subida de tensión sostenida) las cubre un relé de sobretensión. Se puede añadir desde «Añadir módulo».'));
  else r.push(ok('ITC-BT-23 / UNE 21186', 'Protección contra sobretensiones permanentes instalada', ''));
  // Fases
  if (tri) {
    const v = Object.values(resumen.potencia); const max = Math.max(...v); const min = Math.min(...v);
    if (max > 0 && (max - min) / max > 0.15) r.push(aviso('ITC-BT-19', 'Fases desequilibradas', `L1 ${n0(resumen.potencia.L1)} W · L2 ${n0(resumen.potencia.L2)} W · L3 ${n0(resumen.potencia.L3)} W. Usa «Equilibrar fases» (conviene menos de un 15 % de diferencia).`));
    else if (max > 0) r.push(ok('ITC-BT-19', 'Fases equilibradas', ''));
  }
  const aparatos = todos.filter((m) => ['general', 'magneto', 'magneto_dif'].includes(m.tipo));
  const sinPdc = aparatos.filter((m) => !Number(m.pdc)); const cortos = aparatos.filter((m) => Number(m.pdc) && Number(m.pdc) < pdcMinimo(m, cuadro));
  if (cortos.length) r.push(error('ITC-BT-22 / UNE-EN 60898', 'Poder de corte insuficiente', cortos.map((m) => `${m.codigo || m.etiqueta || TIPOS[m.tipo].nombre}: ${m.pdc} kA < ${pdcMinimo(m, cuadro)} kA`).join('; ')));
  else if (sinPdc.length) r.push(aviso('ITC-BT-22 / UNE-EN 60898', `Poder de corte sin indicar en ${sinPdc.length} aparato(s)`, 'Indica el poder de corte (kA) de cada automático: mínimo 4,5 kA en vivienda y 6 kA en el general (10 kA en trifásico). Usa «Corregir automáticamente».'));
  else if (aparatos.length) r.push(ok('ITC-BT-22 / UNE-EN 60898', 'Poder de corte suficiente en todos los automáticos', `General ${n0(Math.min(...aparatos.filter((m) => m.tipo === 'general').map((m) => Number(m.pdc))) || 0) || '—'} kA y circuitos ≥ ${n1(Math.min(...aparatos.filter((m) => m.tipo !== 'general').map((m) => Number(m.pdc))) || 0)} kA. Comprueba con la corriente de cortocircuito que te dé la distribuidora en tu punto.`));
  return r;
}

/** Datos de diseño y dimensionado del generador fotovoltaico. */
export function dimensionadoSolar(solar, simBruto) {
  const sim = normalizarSim(simBruto); const cad = solar.cadenas || []; const nStr = cad.length; const porStr = Number(cad[0]?.paneles) || 0;
  const N = cad.reduce((a, c) => a + (Number(c.paneles) || 0), 0); const wp = Number(cad[0]?.wp) || sim.panel.wp; const kwp = (cad.reduce((a, c) => a + (Number(c.paneles) || 0) * (Number(c.wp) || wp), 0)) / 1000;
  const p = sim.panel; const g = p.tcv / 100; const inv = sim.inversor;
  const vocFrio = porStr * p.voc * (1 + g * (sim.tmin - 25)); const vmpFrio = porStr * p.vmp * (1 + g * (sim.tmin - 25)); const vmpCal = porStr * p.vmp * (1 + g * (70 - 25));
  const porMppt = Math.max(1, Math.ceil(nStr / Math.max(1, inv.nmppt)));
  const tri = !!solar.trifasico; const kw = Number(solar.inversorKw) || 5;
  const iAc = (kw * 1000) / (tri ? Math.sqrt(3) * 400 : 230);
  const iDcMin = 1.25 * p.isc;
  const vStr = Math.max(1, porStr * p.vmp);
  const secDc = SECCIONES.find((s) => s >= 4 && ((2 * RHO * (Number(sim.longitudes.dc) || 20) * p.imp) / (s * vStr)) * 100 <= 1.5 && izDe(s, false) >= iDcMin) || 25;
  const secAc = SECCIONES.find((s) => izDe(s, tri) >= 1.25 * iAc && caidaPct({ i: iAc, l: Number(sim.longitudes.ac) || 10, s, tri }) <= 1.5) || 95;
  return { sim, nStr, porStr, N, kwp, kw, tri, vocFrio, vmpFrio, vmpCal, porMppt, iAc, iDcMin, secDc, secAc, ratio: kw ? kwp / kw : 0,
    caidaDc: ((2 * RHO * (Number(sim.longitudes.dc) || 20) * p.imp) / (secDc * vStr)) * 100, caidaAc: caidaPct({ i: iAc, l: Number(sim.longitudes.ac) || 10, s: secAc, tri }) };
}

function revisarSolar(cuadro) {
  const solar = cuadro.solar; const r = []; const G = 'Solar';
  const d = dimensionadoSolar(solar, solar.sim); const { sim } = d; const inv = sim.inversor; const todos = cuadro.filas.flatMap((f) => f.modulos);
  const P = (estado, ref, titulo, detalle) => r.push({ estado, ref, titulo, detalle, grupo: G });
  const conf = (clave, ref, titulo, detalle) => r.push(cuadro.confirmado?.[clave] ? { estado: 'ok', ref, titulo: `${titulo} (confirmado por el instalador)`, detalle, grupo: G } : { estado: 'info', ref, titulo, detalle, grupo: G, confirmar: clave });
  // Tensión y corriente del campo frente al inversor (UNE-HD 60364-7-712)
  if (d.vocFrio > inv.vmax) P('error', 'UNE-HD 60364-7-712', `Tensión de circuito abierto en frío demasiado alta: ${n0(d.vocFrio)} V`, `Con ${d.porStr} placas por cadena a ${sim.tmin} °C supera los ${inv.vmax} V máximos del inversor: se destruiría. Pon menos placas por cadena.`);
  else P('ok', 'UNE-HD 60364-7-712', `Tensión máxima de la cadena ${n0(d.vocFrio)} V (límite ${inv.vmax} V)`, `Calculada a ${sim.tmin} °C.`);
  if (d.vmpCal < inv.mpptMin) P('error', 'Diseño del inversor', `Tensión de trabajo en verano ${n0(d.vmpCal)} V por debajo del mínimo MPPT (${inv.mpptMin} V)`, 'En los días calurosos el inversor dejaría de producir. Añade placas a la cadena.');
  else P('ok', 'Diseño del inversor', `Tensión en caliente ${n0(d.vmpCal)} V dentro del rango MPPT`, `Mínimo del inversor ${inv.mpptMin} V a 70 °C.`);
  if (d.vmpFrio > inv.mpptMax) P('aviso', 'Diseño del inversor', `Tensión en frío ${n0(d.vmpFrio)} V por encima del rango MPPT (${inv.mpptMax} V)`, 'En invierno el inversor trabajaría fuera de su ventana óptima.');
  if (excedeCorriente(d, inv)) P('aviso', 'Diseño del inversor', `${d.porMppt} cadena(s) por entrada MPPT: ${n1(d.porMppt * sim.panel.isc)} A > ${inv.imax} A`, 'Reparte las cadenas entre más entradas MPPT o usa un inversor con más corriente de entrada.');
  else P('ok', 'Diseño del inversor', `Corriente por MPPT ${n1(d.porMppt * sim.panel.isc)} A (máx. ${inv.imax} A)`, '');
  if (d.ratio > 1.4) P('aviso', 'Diseño', `Relación placas/inversor ${n1(d.ratio)} (${n1(d.kwp)} kWp / ${d.kw} kW)`, 'Hay mucho recorte de potencia en las horas centrales. Lo habitual es entre 1,0 y 1,3.');
  else if (d.ratio < 0.7) P('aviso', 'Diseño', `Inversor sobredimensionado (${n1(d.ratio)})`, 'El inversor trabaja casi siempre a baja carga y con peor rendimiento.');
  else P('ok', 'Diseño', `Relación placas/inversor ${n1(d.ratio)}`, '');
  // Protecciones DC y AC
  const hay = (t) => todos.some((m) => m.tipo === t);
  P(hay('seccionador_dc') ? 'ok' : 'error', 'UNE-HD 60364-7-712 / RD 1699/2011', hay('seccionador_dc') ? 'Seccionador de continua presente' : 'Falta el seccionador de corriente continua', hay('seccionador_dc') ? '' : 'Debe poder aislarse el campo fotovoltaico del inversor.');
  P(hay('spd_dc') ? 'ok' : 'aviso', 'UNE-HD 60364-7-712', hay('spd_dc') ? 'Protector de sobretensiones DC presente' : 'No hay protector de sobretensiones en continua', 'Recomendado en el lado de continua, especialmente con cables largos.');
  if (d.porMppt >= 3) P(hay('fusible_dc') ? 'ok' : 'error', 'UNE-HD 60364-7-712', hay('fusible_dc') ? 'Fusibles de cadena presentes' : 'Con 3 o más cadenas en paralelo hacen falta fusibles por cadena', '');
  else P('ok', 'UNE-HD 60364-7-712', 'Con menos de 3 cadenas en paralelo no son obligatorios los fusibles de cadena', 'El dibujo los incluye de forma preventiva.');
  P(hay('diferencial') && hay('magneto') ? 'ok' : 'error', 'ITC-BT-40', hay('diferencial') && hay('magneto') ? 'Protección magnetotérmica y diferencial en la salida del inversor' : 'Faltan magnetotérmico o diferencial en la salida de alterna', 'La línea de generación debe protegerse contra sobrecargas, cortocircuitos y contactos indirectos.');
  P(hay('spd') ? 'ok' : 'aviso', 'ITC-BT-23', hay('spd') ? 'Protector de sobretensiones AC presente' : 'No hay protector de sobretensiones en alterna', '');
  const mag = todos.find((m) => m.tipo === 'magneto' && /inversor/i.test(m.etiqueta || ''));
  if (mag?.amp && mag.amp < d.iAc) P('error', 'ITC-BT-40', `El magnetotérmico de salida (${mag.amp} A) es menor que la corriente del inversor (${n1(d.iAc)} A)`, '');
  else if (mag?.amp) P('ok', 'ITC-BT-40', `Magnetotérmico de salida ${mag.amp} A ≥ ${n1(d.iAc)} A del inversor`, '');
  // Conexión monofásica > 5 kW (RD 1699/2011, art. 12)
  if (!d.tri && d.kw > 5) P('error', 'RD 1699/2011 art. 12', `Inversor monofásico de ${d.kw} kW`, 'Las instalaciones monofásicas no pueden pasar de 5 kW. Usa un inversor trifásico (o varios monofásicos equilibrados con menos de 5 kW de diferencia entre fases).');
  else P('ok', 'RD 1699/2011 art. 12', d.tri ? 'Inversor trifásico' : 'Inversor monofásico dentro de 5 kW', '');
  // Cables
  P(d.caidaDc <= 1.5 ? 'ok' : 'aviso', 'UNE-HD 60364-7-712 / PCT-IDAE', `Cable de cadena: ${d.secDc} mm² solar (H1Z2Z2-K), caída ${n1(d.caidaDc)} %`, `Para ${sim.longitudes.dc} m de ida, ${n1(sim.panel.imp)} A, caída ≤ 1,5 % e intensidad ≥ 1,25 × Isc (${n1(d.iDcMin)} A).`);
  P(d.caidaAc <= 1.5 ? 'ok' : 'aviso', 'ITC-BT-40', `Cable de salida AC: ${d.secAc} mm², caída ${n1(d.caidaAc)} %`, `Para ${sim.longitudes.ac} m, ${n1(d.iAc)} A. La línea de generación se dimensiona para el 125 % de la corriente nominal y con caída ≤ 1,5 %.`);
  // Orientación, inclinación y sombras (PCT del IDAE)
  const o = perdidasOrientacion(sim.lat, sim.inclinacion, sim.azimut);
  P(o.pct <= 10 ? 'ok' : 'aviso', 'PCT-IDAE', `Pérdidas por orientación e inclinación ${n1(o.pct)} % (límite 10 %)`, `Inclinación óptima en tu latitud ≈ ${n0(o.inclinacionOptima)}°.`);
  const an = simularAnual(sim, d.nStr, d.porStr, d.kw);
  P(an.perdidaSombrasPct <= 10 ? 'ok' : 'aviso', 'PCT-IDAE', `Pérdidas por sombras ${n1(an.perdidaSombrasPct)} % al año (límite 10 %)`, an.perdidaSombrasPct > 10 ? 'Quita o poda el obstáculo, sube las placas o usa optimizadores/microinversores.' : '');
  const tot = o.pct + an.perdidaSombrasPct;
  P(tot <= 15 ? 'ok' : 'aviso', 'PCT-IDAE', `Pérdidas totales por orientación y sombras ${n1(tot)} % (límite 15 %)`, '');
  if (sim.montaje === 'suelo') {
    const gen = generarPaneles(sim, d.nStr, d.porStr); const hv = sim.panel.h * Math.sin(sim.inclinacion * Math.PI / 180); const dmin = hv / Math.tan(Math.max(5, 61 - Math.abs(sim.lat)) * Math.PI / 180);
    P(gen.separacionFilas + 1e-6 >= dmin ? 'ok' : 'aviso', 'PCT-IDAE', `Separación entre filas ${n1(gen.separacionFilas)} m (mínimo ${n1(dmin)} m)`, 'Garantiza 4 horas de sol sin sombras alrededor del mediodía del solsticio de invierno.');
  }
  if (an.desborda) P('aviso', 'Diseño', 'Las placas no caben en la zona dibujada', an.avisoLayout);
  // Plano de situación y documentación (REBT ITC-BT-04, RD 244/2019)
  P(sim.mapa.img ? 'ok' : 'aviso', 'ITC-BT-04 / RD 244/2019', sim.mapa.img ? 'Plano de situación adjunto' : 'Falta el plano de situación', sim.mapa.img ? 'Se incluirá en la memoria impresa.' : 'La memoria técnica de diseño o el proyecto deben incluir plano de situación y emplazamiento. Sube la imagen en el simulador.');
  (d.kw > 10 ? conf.bind(null, 'proyecto') : (...a) => P('ok', ...a))('ITC-BT-04', d.kw > 10 ? 'Con más de 10 kW hace falta proyecto firmado por técnico' : 'Hasta 10 kW basta la memoria técnica de diseño', 'El umbral es 10 kW de potencia de generación (confirma en tu comunidad autónoma).');
  if (d.kw <= 100) P('ok', 'RD 244/2019', 'Compensación simplificada de excedentes posible (hasta 100 kW)', d.kw <= 15 ? 'Hasta 15 kW en suelo urbanizado no necesitas permisos de acceso y conexión.' : 'Por encima de 15 kW necesitas permisos de acceso y conexión.');
  else P('aviso', 'RD 244/2019', 'Más de 100 kW: sin compensación simplificada', 'Requiere autorización administrativa y registro de producción.');
  if (solar.bateria) conf('bateria', 'ITC-BT-40 / UNE-EN 62619', 'Batería: protección y ventilación', 'Colócala en local ventilado, con protección propia en continua y señalización; comprueba que el inversor es híbrido.');
  conf('tierra', 'ITC-BT-18 / ITC-BT-40', 'Puesta a tierra', 'Conecta a tierra los marcos y la estructura de las placas y el inversor; sección mínima 6 mm² para equipotencialidad.');
  conf('certificado', 'RD 647/2020 / UNE-EN 50549-1', 'Inversor certificado', 'Exige el certificado de conformidad del inversor con las protecciones de tensión y frecuencia y antiisla.');
  return { items: r, dim: d, anual: an };
}
function excedeCorriente(d, inv) { return d.porMppt * d.sim.panel.isc > inv.imax; }

/** Revisión completa: cuadro eléctrico y, si lo hay, la instalación solar. */
export function revisarNormativa(cuadro) {
  const items = revisarREBT(cuadro); let solar = null;
  if (cuadro.solar) { const s = revisarSolar(cuadro); items.push(...s.items); solar = { dim: s.dim, anual: s.anual }; }
  const cuenta = items.reduce((a, c) => { a[c.estado] = (a[c.estado] || 0) + 1; return a; }, { ok: 0, aviso: 0, error: 0, info: 0 });
  return { items, cuenta, cumple: cuenta.error === 0, todoOk: cuenta.error === 0 && cuenta.aviso === 0 && cuenta.info === 0, solar, aviso: 'Revisión orientativa automática. No sustituye al proyecto, a la memoria técnica firmada por un instalador autorizado ni a la inspección (OCA) de tu comunidad autónoma.' };
}
export { TIPOS, terminales, DIA_MEDIO, posicionSol };
