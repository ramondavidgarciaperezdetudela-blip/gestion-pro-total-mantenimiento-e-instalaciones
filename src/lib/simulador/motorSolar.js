// Solar: fotovoltaica (strings, inversor, red) y solar térmica (captadores, bomba, intercambiador, acumulador).
import { limita } from './ciclo.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

// ============ Fotovoltaica ============
export const ENTRADAS_FV = {
  irradiancia: 850, tAmb: 25, modulos: 10, wp: 400, sombra1: 0, sombra2: 0, suciedad: 0, pid: 0,
  string1: 'ok', string2: 'ok', diodo2: 'ok', aislamiento: 'ok', seccionadorCC: 'cerrado', pInv: 8, inversor: 'ok',
  tensionRed: 100, red: 'ok', consumoCasa: 1.2, diferencial: 'ok', seta: false, matriz: {},
};

export const ALARMAS_FV = [
  { id: 'seta', nombre: 'Paro de emergencia', nivel: 'disparo', retardo: 0, parada: ['inversor'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'seccionador', nombre: 'Seccionador de continua abierto', nivel: 'aviso', retardo: 0, cond: ({ ent }) => ent.seccionadorCC === 'abierto', causa: 'No llega corriente continua al inversor.', revisar: 'Cerrar el seccionador si es seguro; comprobar fusibles.' },
  { id: 'sin_red', nombre: 'Red de CA ausente (anti-isla)', nivel: 'aviso', retardo: 2, parada: ['inversor'], cond: ({ ent }) => ent.red === 'sin_red', causa: 'El inversor se desconecta si la red falta.', revisar: 'Magnetotérmico de CA, protecciones y suministro.' },
  { id: 'tension_alta', nombre: 'Tensión de red alta (más del 110 %)', nivel: 'aviso', retardo: 5, parada: ['inversor'], cond: ({ ent }) => ent.tensionRed > 110, causa: 'El inversor se para por tensión de red alta.', revisar: 'Sección del cable de CA y reglaje del inversor.' },
  { id: 'aislamiento', nombre: 'Fallo de aislamiento en continua', nivel: 'disparo', retardo: 1, enclava: true, parada: ['inversor'], sirena: true, cond: ({ ent }) => ent.aislamiento !== 'ok', rearmar: ({ ent }) => ent.aislamiento === 'ok', causa: 'Una de las cadenas pierde a tierra (cable pelado, MC4 con agua, módulo dañado).', revisar: 'Medir aislamiento positivo y negativo a tierra con megóhmetro.' },
  { id: 'diferencial', nombre: 'Diferencial de CA disparado', nivel: 'disparo', retardo: 0, enclava: true, parada: ['inversor'], cond: ({ ent }) => ent.diferencial === 'salta', rearmar: ({ ent }) => ent.diferencial === 'ok', causa: 'Derivación en el lado de alterna.', revisar: 'Cableado de CA y consumos.' },
  { id: 'string_cortado', nombre: 'Cadena sin corriente con sol', nivel: 'aviso', retardo: 30, cond: ({ m, ent }) => ent.irradiancia > 300 && (m.i1 < 0.5 * Math.max(m.i2, 0.1) || m.i2 < 0.5 * Math.max(m.i1, 0.1)), causa: 'Una de las dos cadenas no produce: fusible, conector MC4 o cable cortado.', revisar: 'Medir tensión en vacío y corriente de cada cadena.' },
  { id: 'sombra', nombre: 'Sombras: gran diferencia entre cadenas', nivel: 'aviso', retardo: 120, cond: ({ ent }) => ent.sombra1 >= 40 || ent.sombra2 >= 40, causa: 'Una parte de la cadena recibe menos sol.', revisar: 'Obstáculos, suciedad y diodos de paso.' },
  { id: 'diodo', nombre: 'Diodo de paso en cortocircuito', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.diodo2 !== 'ok', causa: 'La cadena 2 pierde un tercio de tensión: el MPPT se desajusta.', revisar: 'Medir tensión de cada módulo; caja de conexiones.' },
  { id: 'derating', nombre: 'Inversor limitando potencia por temperatura', nivel: 'aviso', retardo: 60, cond: ({ m }) => m.derating, causa: 'El inversor está caliente: reduce potencia.', revisar: 'Ventilación, ubicación al sol, filtros del disipador.' },
  { id: 'suciedad', nombre: 'Módulos muy sucios', nivel: 'aviso', retardo: 300, cond: ({ ent }) => ent.suciedad >= 50, causa: 'La producción cae por suciedad.', revisar: 'Limpieza de los módulos.' },
  { id: 'pid', nombre: 'Degradación PID: potencia baja de forma continua', nivel: 'aviso', retardo: 300, cond: ({ ent }) => ent.pid >= 20, causa: 'Los módulos pierden potencia por tensión elevada contra tierra.', revisar: 'Medir curva I-V y valorar PID box o puesta a tierra del polo.' },
  { id: 'inversor_averia', nombre: 'Inversor averiado', nivel: 'disparo', retardo: 0, parada: ['inversor'], cond: ({ ent }) => ent.inversor === 'averia', causa: 'Fallo interno: sin producción.', revisar: 'Código de error del display y garantía.' },
];

export function nuevoEstadoFV() { return { t: 0, kWh: 0, kWhEsp: 0, kWhRed: 0, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoFV(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_FV; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const G = ent.irradiancia; const tC = ent.tAmb + 0.03 * G;
  const kT = 1 - 0.0035 * (tC - 25);
  const base = ent.wp * G / 1000 * kT * (1 - 0.15 * ent.suciedad / 100) * (1 - ent.pid / 100);
  const sombraFactor = (s, diodoMalo) => (1 - (diodoMalo ? 0.95 : 0.7) * s / 100);
  const mod1 = base * sombraFactor(ent.sombra1, false);
  const mod2 = base * sombraFactor(ent.sombra2, false);
  const tensMod = (G > 20 ? 1 : 0) * 41 * (1 - 0.0029 * (tC - 25));
  const v1 = ent.modulos * tensMod; const v2 = ent.modulos * tensMod * (ent.diodo2 === 'ok' ? 1 : 0.67);
  const vocFactor = 49.1 / 41;
  const cierre = ent.seccionadorCC === 'cerrado';
  const i1 = ent.string1 === 'ok' && cierre ? mod1 / (41 * (1 - 0.0029 * (tC - 25))) : 0;
  const i2 = ent.string2 === 'ok' && cierre ? mod2 / (41 * (1 - 0.0029 * (tC - 25))) * (ent.diodo2 === 'ok' ? 1 : 0.8) : 0;
  const pdc = (i1 * v1 + i2 * v2) / 1000;
  const tInv = 25 + (ent.tAmb - 20) * 0.7 + 38 * limita(pdc / ent.pInv, 0, 1.3);
  const derating = tInv > 70; const factorT = derating ? limita(1 - (tInv - 70) / 25, 0.3, 1) : 1;
  const invOn = !paradas.has('inversor') && ent.inversor === 'ok' && ent.red === 'ok' && ent.tensionRed <= 110 && ent.diferencial === 'ok' && pdc > 0.05;
  const pac = invOn ? Math.min(pdc * 0.97, ent.pInv * factorT) : 0;
  const tensionMppt = (i1 + i2 > 0 ? (i1 * v1 + i2 * v2) / (i1 + i2) : v1) * 0.85;
  const esperada = (ent.modulos * 2 * ent.wp * G / 1000 * kT) / 1000 * 0.97;
  const aCasa = Math.min(pac, ent.consumoCasa);
  if (!solo) { est.kWh += pac * dt / 3600; est.kWhEsp += Math.min(esperada, ent.pInv) * dt / 3600; est.kWhRed += (pac - aCasa) * dt / 3600; est.t += dt; }
  const m = { i1, i2, v1, v2, voc1: ent.modulos * tensMod * vocFactor, pdc, pac, tInv, derating, invOn, tensionMppt, esperada, pr: esperada > 0.05 ? pac / esperada : 0, kWh: est.kWh, kWhRed: est.kWhRed, aCasa, redKW: pac - ent.consumoCasa, paradas, sirena: false, fugaPPM: 0, mod1, mod2 };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: pac, te: pdc, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarFV(est, ent) { const m = pasoFV(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_FV, { m, ent, est }); }
export function validarFV(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  const voc = ent.modulos * 49.1 * 1.12;
  if (voc > 600) add('mal', `Tensión en vacío en frío de ${voc.toFixed(0)} V: supera el límite de entrada del inversor (600 V).`);
  if (ent.modulos * 2 * ent.wp / 1000 > ent.pInv * 1.4) add('aviso', 'Potencia de módulos muy superior al inversor: recortes de producción.');
  return v;
}

// ============ Solar térmica ============
export const ENTRADAS_ST = {
  irradiancia: 800, tAmb: 18, tFria: 12, consumoLmin: 0, areaM2: 4, acumuladoL: 300, tIniAcum: 30,
  bomba: 'ok', centralita: 'ok', sondaCaptOffset: 0, sondaAcumOffset: 0, presion: 2.2, vaso: 'ok', glicol: 100, aire: 0,
  suciedad: 0, aislamientoTub: 100, antirretorno: 'ok', fuga: 0, apoyo: 'ok', tConsApoyo: 45, redFallo: 'ok', diferencial: 'ok', seta: false, matriz: {},
};

export const ALARMAS_ST = [
  { id: 'seta', nombre: 'Paro de emergencia', nivel: 'disparo', retardo: 0, parada: ['bomba_solar', 'apoyo'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'sin_alimentacion', nombre: 'Sin tensión en la centralita y la bomba', nivel: 'disparo', retardo: 0, parada: ['bomba_solar', 'apoyo'], cond: ({ ent }) => ent.redFallo === 'sin_tension', causa: 'Sin 230 V.', revisar: 'Cuadro y magnetotérmico.' },
  { id: 'estancamiento', nombre: 'Estancamiento: captador a más de 130 °C', nivel: 'aviso', retardo: 10, cond: ({ m }) => m.tCapt > 130, causa: 'La bomba está parada con sol fuerte: el glicol se degrada y hay vapor.', revisar: 'Bomba, centralita y sondas; la presión sube y la válvula de seguridad puede abrir.' },
  { id: 'sobretemp_acum', nombre: 'Acumulador por encima de 90 °C', nivel: 'disparo', retardo: 0, enclava: true, parada: ['bomba_solar'], sirena: true, cond: ({ m }) => m.tAcum > 90, rearmar: ({ m }) => m.tAcum < 75, causa: 'Sin válvula mezcladora podría escaldar.', revisar: 'Válvula termostática, consumo y límite de temperatura de la centralita.' },
  { id: 'presion_baja', nombre: 'Presión baja del circuito solar (menos de 1 bar)', nivel: 'aviso', retardo: 20, cond: ({ m }) => m.presion < 1, causa: 'Fuga de glicol o vaso descargado.', revisar: 'Racores, purgador, vaso de expansión.' },
  { id: 'presion_alta', nombre: 'Presión alta: abre la válvula de seguridad', nivel: 'aviso', retardo: 5, cond: ({ m }) => m.presion > 5.5, causa: 'Vapor por estancamiento o vaso sin gas.', revisar: 'Vaso de expansión y precarga.' },
  { id: 'bomba_parada_sol', nombre: 'Bomba parada con sol: no se aprovecha la energía', nivel: 'aviso', retardo: 120, cond: ({ m, ent }) => ent.irradiancia > 400 && m.tCapt - m.tAcum > 20 && !m.bombaOn, causa: 'Hay diferencia de temperatura suficiente y la bomba no arranca.', revisar: 'Bomba, centralita, sondas y fusible.' },
  { id: 'circulacion_inversa', nombre: 'Circulación inversa nocturna', nivel: 'aviso', retardo: 300, cond: ({ m }) => m.inversa > 0.2, causa: 'La válvula antirretorno no cierra: el acumulador se enfría por la noche.', revisar: 'Válvula antirretorno y su asiento.' },
  { id: 'aire', nombre: 'Aire en el circuito solar', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.aire >= 40, causa: 'La bomba cavita y baja el caudal.', revisar: 'Purgador y purga manual.' },
  { id: 'glicol', nombre: 'Glicol degradado: pH ácido o mezcla pobre', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.glicol < 60, causa: 'Riesgo de congelación y de corrosión.', revisar: 'Medir densidad y pH; renovar el fluido.' },
  { id: 'sonda', nombre: 'Sonda de captador o acumulador incoherente', nivel: 'aviso', retardo: 120, cond: ({ ent }) => Math.abs(ent.sondaCaptOffset) >= 8 || Math.abs(ent.sondaAcumOffset) >= 8, causa: 'La centralita decide con datos falsos.', revisar: 'Medir resistencia de la PT1000 y comparar con la temperatura real.' },
  { id: 'poca_prod', nombre: 'Rendimiento bajo del captador', nivel: 'aviso', retardo: 600, cond: ({ m, ent }) => ent.irradiancia > 500 && m.bombaOn && m.eta < 0.3, causa: 'Suciedad, aire o aislamiento deteriorado.', revisar: 'Limpieza del vidrio, purga y tuberías.' },
];

export function nuevoEstadoST(ent = ENTRADAS_ST) { return { t: 0, tCapt: ent.tAmb + 5, tAcum: ent.tIniAcum, bomba: false, kWh: 0, perdidoL: 0, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoST(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_ST; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const elec = ent.redFallo === 'ok' && !paradas.has('bomba_solar');
  const centralita = ent.centralita === 'ok';
  const lect = est.tCapt + ent.sondaCaptOffset; const lectA = est.tAcum + ent.sondaAcumOffset;
  const mezclaOk = limita(ent.glicol / 100, 0.3, 1);
  const flujoRel = ent.bomba === 'ok' ? 1 : ent.bomba === 'lento' ? 0.6 : 0;
  const efectivo = flujoRel * (1 - 0.7 * ent.aire / 100) * (ent.presion < 0.8 ? 0.3 : 1);
  const sub = solo ? 0 : Math.max(1, Math.round(dt / 5));
  const h = sub ? dt / sub : 0;
  let qUtil = 0; let inversa = 0; let eta = 0;
  for (let i = 0; i < sub; i++) {
    const dTs = lect - lectA;
    if (!est.bomba && dTs > 7 && elec && centralita && est.tAcum < 90) est.bomba = true;
    if (est.bomba && (dTs < 3 || !elec || !centralita || est.tAcum >= 90)) est.bomba = false;
    const G = ent.irradiancia; const tm = est.tCapt;
    eta = G > 50 ? limita(0.78 * (1 - 0.2 * ent.suciedad / 100) - 3.9 * (tm - ent.tAmb) / G - 0.012 * Math.pow(tm - ent.tAmb, 2) / G, 0, 0.9) : 0;
    const qCap = ent.areaM2 * G * eta / 1000;
    const flujoEf = est.bomba ? efectivo : 0;
    const mcp = 0.09 * flujoEf * mezclaOk * 1.0;
    qUtil = mcp > 0.001 ? mcp * 0.85 * (est.tCapt - est.tAcum) : 0;
    const perdidasCapt = ent.areaM2 * (3.9 * (tm - ent.tAmb)) / 1000 * (G > 50 ? 0 : 1) + (G <= 50 ? ent.areaM2 * 4 * (tm - ent.tAmb) / 1000 : 0);
    est.tCapt = limita(est.tCapt + h * ((G > 50 ? qCap : -perdidasCapt) - qUtil) / 12, ent.tAmb - 5, 220);
    if (!est.bomba && ent.antirretorno === 'bloqueada' && est.tCapt < est.tAcum) { inversa = Math.min(1, (est.tAcum - est.tCapt) / 20); est.tAcum -= h * 0.6 * inversa / (ent.acumuladoL * 4.18) * 1000 / 1000; }
    const perdidaTub = (1 - ent.aislamientoTub / 100) * 0.12 * (est.tAcum - ent.tAmb);
    const extra = est.tAcum < ent.tConsApoyo && ent.apoyo === 'ok' && elec && !paradas.has('apoyo') ? Math.min(3, (ent.tConsApoyo - est.tAcum) * 0.5) : 0;
    const dAcum = (qUtil * (est.bomba ? 1 : 0) - perdidaTub - 0.02 * (est.tAcum - 20) - ent.consumoLmin / 60 * 4.18 * (est.tAcum - ent.tFria) + extra) / (ent.acumuladoL * 4.18);
    est.tAcum = limita(est.tAcum + h * dAcum, 5, 99);
    est.kWh += qUtil * h / 3600; est.t += h; est.perdidoL += ent.fuga * h / 3600;
  }
  const presion = Math.max(0, ent.presion - 0.12 * est.perdidoL + (ent.vaso === 'ok' ? 0.004 : 0.03) * Math.max(0, est.tCapt - 30) + (est.tCapt > 130 ? 2.5 : 0));
  const m = { tCapt: est.tCapt, tAcum: est.tAcum, bombaOn: est.bomba && flujoRel > 0, qUtil, eta, presion, kWh: est.kWh, inversa, dTs: lect - lectA, lect, lectA, paradas, sirena: false, fugaPPM: 0, bomba: est.bomba ? (ent.bomba === 'lento' ? 'lenta' : 'marcha') : 'parada' };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.tAcum, te: est.tCapt, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarST(est, ent) { const m = pasoST(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_ST, { m, ent, est }); }
export function validarST(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.areaM2 * 50 > ent.acumuladoL * 1.5) add('aviso', 'Acumulador pequeño para esa superficie: riesgo de estancamiento (recomendable 50-100 L/m²).');
  if (ent.glicol < 100) add('aviso', 'Glicol por debajo de la mezcla de diseño.');
  return v;
}
