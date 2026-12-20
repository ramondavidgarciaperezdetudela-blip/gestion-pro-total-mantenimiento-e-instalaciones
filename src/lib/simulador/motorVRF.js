// Sistema VRV/VRF: una unidad exterior de caudal variable (compresor inverter) y cuatro unidades interiores con su válvula de expansión electrónica.
import { resolverCiclo, limita } from './ciclo.js';
import { ENTRADAS_ELEC, efectoRed, avanzaFuga, cargaEfectiva, ppmFuga, alarmasElectricas } from './electrico.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const GASES_VRF = ['R-410A', 'R-32', 'R-454B', 'R-407C'];
const FAN = { ok: 1, lento: 0.55, parado: 0.1 };
export const N_UNIDADES = 4;
export const NOMBRES_UNIDADES = ['Salón', 'Dormitorio', 'Oficina', 'Sala de reuniones'];
export const ESTADOS_UNIDAD = [['ok', 'Normal'], ['eev_cerrada', 'Válvula EEV atascada cerrada'], ['eev_abierta', 'Válvula EEV atascada abierta'], ['sin_comunicacion', 'Sin comunicación'], ['sin_alimentacion', 'Sin alimentación'], ['filtro_sucio', 'Filtro muy sucio'], ['ventilador_parado', 'Ventilador interior parado']];

const unidad = (i) => ({ [`u${i}On`]: true, [`u${i}Consigna`]: 24, [`u${i}Carga`]: [3.2, 2.2, 3.6, 4.5][i - 1], [`u${i}Estado`]: 'ok', [`u${i}Tini`]: 28, [`u${i}Dir`]: i });
export const ENTRADAS_VRF = {
  gas: 'R-410A', modo: 'frio', tExt: 35, qNom: 28, wNom: 7.6, inom: 13, ith: 16, compEstado: 'ok', rendimiento: 100, aceite: 100, contactor: 'ok',
  ventExt: 'ok', suciedadExt: 0, carga: 100, shAjuste: 7, apCorte: 41, bpCorte: 1.5, tDescargaMax: 118, bus: 'ok', placaExt: 'ok', capUnidad: 7, capTermica: 450, difTermostato: 1,
  fugaPPM: 0, fugaUmbral: 500, matriz: {},
  ...[1, 2, 3, 4].reduce((a, i) => ({ ...a, ...unidad(i) }), {}),
  ...ENTRADAS_ELEC,
};

const ids = [1, 2, 3, 4];
const porUnidad = ids.flatMap((i) => {
  const n = NOMBRES_UNIDADES[i - 1];
  return [
    { id: `u${i}_com`, nombre: `${n}: sin comunicación con la exterior`, nivel: 'aviso', retardo: 10, cond: ({ ent, m }) => (ent[`u${i}Estado`] === 'sin_comunicacion' || ent.bus !== 'ok' || m.dirDuplicada === i), causa: 'La interior no responde en el bus de comunicación (F1-F2).', revisar: 'Cable del bus, polaridad, direcciones repetidas, placa de la interior.' },
    { id: `u${i}_eev`, nombre: `${n}: válvula de expansión electrónica atascada`, nivel: 'aviso', retardo: 60, cond: ({ ent, est }) => /^eev_/.test(ent[`u${i}Estado`]) && est[`u${i}Pide`], causa: 'La EEV no abre lo que pide la placa.', revisar: 'Bobina de la EEV, conector, sonda de gas, resistencia de la bobina y movimiento de pasos.' },
    { id: `u${i}_filtro`, nombre: `${n}: filtro muy sucio`, nivel: 'aviso', retardo: 0, cond: ({ ent }) => ent[`u${i}Estado`] === 'filtro_sucio', causa: 'Menos caudal de aire y menos potencia.', revisar: 'Limpiar el filtro.' },
    { id: `u${i}_vent`, nombre: `${n}: ventilador interior parado`, nivel: 'aviso', retardo: 10, cond: ({ ent }) => ent[`u${i}Estado`] === 'ventilador_parado', causa: 'Sin aire por la batería interior.', revisar: 'Motor, condensador, turbina, placa.' },
    { id: `u${i}_alim`, nombre: `${n}: sin alimentación`, nivel: 'aviso', retardo: 5, cond: ({ ent }) => ent[`u${i}Estado`] === 'sin_alimentacion', causa: 'La interior no tiene tensión.', revisar: 'Magnetotérmico, regleta, transformador de la placa.' },
    { id: `u${i}_no_llega`, nombre: `${n}: no alcanza la consigna`, nivel: 'aviso', retardo: 1800, cond: ({ ent, est }) => ent[`u${i}On`] && est[`u${i}T`] > ent[`u${i}Consigna`] + 3, causa: 'La interior recibe poca potencia.', revisar: 'EEV, filtro, ventilador, carga del sistema.' },
  ];
});

export const ALARMAS_VRF = [
  { id: 'bus', nombre: 'Error en el bus de comunicación F1-F2', nivel: 'disparo', retardo: 15, parada: ['compresor'], cond: ({ ent }) => ent.bus !== 'ok', causa: 'La exterior no ve a ninguna interior: bus cortado o cruzado.', revisar: 'Continuidad del bus, polaridad F1-F2, tensión en la regleta, blindaje.' },
  { id: 'dir_duplicada', nombre: 'Dos interiores con la misma dirección', nivel: 'aviso', retardo: 30, cond: ({ m }) => m.dirDuplicada > 0, causa: 'Dos unidades responden a la misma dirección: una de ellas no se controla.', revisar: 'Revisar las direcciones con el mando o el PC de servicio.' },
  { id: 'placa_ext', nombre: 'Placa del inverter averiada', nivel: 'disparo', retardo: 5, parada: ['compresor', 'vent_cond'], cond: ({ ent }) => ent.placaExt === 'fallo', causa: 'El módulo inverter no gobierna el compresor.', revisar: 'Módulo IGBT, condensadores del bus DC, alimentación de la placa.' },
  { id: 'presostato_alta', nombre: 'Alta presión: seguridad disparada', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor'], cond: ({ m, ent }) => m.pAlta >= ent.apCorte, rearmar: ({ m, ent }) => m.pAlta < ent.apCorte - 6, causa: 'La presión de alta ha llegado al corte.', revisar: 'Ventilador exterior, batería sucia, exceso de gas, aire.' },
  { id: 'presostato_baja', nombre: 'Baja presión: seguridad disparada', nivel: 'disparo', retardo: 8, parada: ['compresor'], cond: ({ m, ent, est }, act) => (est.marcha && m.pBaja <= ent.bpCorte) || (act && m.pBaja < ent.bpCorte + 1), causa: 'La presión de aspiración está por debajo del corte.', revisar: 'Falta de gas, EEV cerradas, filtros, caudal de aire.' },
  { id: 'falta_fase', nombre: 'Falta de fase o secuencia', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'], cond: ({ ent, m }) => ent.compEstado === 'falta_fase' || (ent.releFases && m.red.faltaFase), rearmar: ({ ent, m }) => ent.compEstado !== 'falta_fase' && !m.red.faltaFase, causa: 'Falta una fase en la exterior.', revisar: 'Tensión por fase y fusibles.' },
  { id: 'termico_compresor', nombre: 'Térmico del compresor disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['compresor'], cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ ent, m }) => ent.compEstado !== 'gripado' && !m.red.faltaFase && m.I0 <= ent.ith, causa: 'Intensidad por encima del ajuste.', revisar: 'Compresor gripado, falta de fase, tensión baja.' },
  { id: 'fallo_motor', nombre: 'Fallo del motor del compresor', nivel: 'disparo', retardo: 5, enclava: true, parada: ['compresor'], cond: ({ ent, est }) => ent.compEstado === 'motor_quemado' && est.pedido, rearmar: ({ ent }) => ent.compEstado !== 'motor_quemado', causa: 'Hay orden de marcha y no circula corriente.', revisar: 'Bobinado y aislamiento.' },
  { id: 'descarga_alta', nombre: 'Temperatura de descarga excesiva', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'], cond: ({ m, ent }) => m.Td >= ent.tDescargaMax, rearmar: ({ m, ent }) => m.Td < ent.tDescargaMax - 25, causa: 'La descarga supera el máximo.', revisar: 'Falta de gas, EEV cerradas, condensación alta.' },
  { id: 'vent_ext', nombre: 'Ventilador exterior parado', nivel: 'aviso', retardo: 5, cond: ({ ent }) => ent.ventExt === 'parado', causa: 'La exterior no evacua el calor.', revisar: 'Motor, aspas, placa del inverter del ventilador.' },
  { id: 'golpe_liquido', nombre: 'Riesgo de golpe de líquido', nivel: 'aviso', retardo: 30, cond: ({ m, est }) => est.marcha && m.SH < 1.5, causa: 'Recalentamiento casi nulo: alguna EEV abierta de más.', revisar: 'EEV atascadas abiertas, exceso de gas.' },
  { id: 'falta_gas', nombre: 'Posible falta de refrigerante', nivel: 'aviso', retardo: 60, cond: ({ m, est }) => est.marcha && m.SH > 16 && m.SC < 2, causa: 'Recalentamiento alto y subenfriamiento casi nulo.', revisar: 'Fugas en uniones abocardadas, completar carga con el modo de carga automática.' },
  { id: 'cond_alta', nombre: 'Condensación alta', nivel: 'aviso', retardo: 20, cond: ({ m, ent }) => m.Tc - ent.tExt > 22, causa: 'La condensación está muy por encima del aire.', revisar: 'Batería sucia, ventilador, exceso de gas.' },
  { id: 'fuga_gas', nombre: 'Detector de fugas: refrigerante en el local', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor', 'vent_cond'], sirena: true, ventEmergencia: true, cond: ({ m, ent }) => m.fugaPPM >= ent.fugaUmbral, rearmar: ({ m, ent }) => m.fugaPPM < ent.fugaUmbral * 0.5, causa: 'Gas por encima del umbral.', revisar: 'Ventilar y localizar la fuga.' },
  ...porUnidad,
  ...alarmasElectricas(['compresor', 'vent_cond'], { mando: false }),
];

export function nuevoEstadoVRF(ent = ENTRADAS_VRF) {
  const o = { t: 0, perdido: 0, marcha: false, pedido: false, sinMarcha: 999, freq: 0, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false };
  for (const i of ids) { o[`u${i}T`] = ent[`u${i}Tini`]; o[`u${i}Pide`] = false; }
  return o;
}

export function pasoVRF(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_VRF; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const red = efectoRed(ent);
  // Qué unidades hablan con la exterior y qué piden
  const dirs = ids.map((i) => ent[`u${i}Dir`]); let dirDuplicada = 0;
  ids.forEach((i) => { if (dirs.indexOf(ent[`u${i}Dir`]) !== dirs.lastIndexOf(ent[`u${i}Dir`]) && i > dirs.indexOf(ent[`u${i}Dir`]) + 1 - 1 && dirs.indexOf(ent[`u${i}Dir`]) + 1 !== i) dirDuplicada = i; });
  const u = ids.map((i) => {
    const e = ent[`u${i}Estado`]; const t = est[`u${i}T`];
    const vivo = ent[`u${i}On`] && e !== 'sin_alimentacion' && e !== 'sin_comunicacion' && ent.bus === 'ok' && dirDuplicada !== i;
    const pide = vivo && t > ent[`u${i}Consigna`] + (est[`u${i}Pide`] ? -ent.difTermostato : ent.difTermostato) / 2;
    return { i, e, t, vivo, pide, cap: ent.capUnidad * (e === 'filtro_sucio' ? 0.7 : e === 'ventilador_parado' ? 0.4 : 1) };
  });
  const dem = u.filter((x) => x.pide && x.e !== 'eev_cerrada');
  const cargaEf = (x) => ent[`u${x.i}Carga`] * limita((ent.tExt - x.t + 8) / 11, 0, 2);
  const qDem = dem.reduce((a, x) => a + Math.min(x.cap * 1.3, cargaEf(x) * 1.1 + 1.5 * Math.max(0, x.t - ent[`u${x.i}Consigna`])), 0);
  const quiere = u.some((x) => x.pide) && ent.placaExt === 'ok';
  const marcha = ent.contactor === 'abierto' || red.noArranca || red.sinTension ? false : quiere && !paradas.has('compresor') && (est.marcha || est.sinMarcha >= 120);
  const estadoMotor = ent.compEstado === 'ok' ? red.motor : ent.compEstado === 'falta_fase' ? 'monofasico' : ent.compEstado;
  const marchaFisica = marcha ? estadoMotor : 'parado';
  const freq = marcha ? limita(qDem / ent.qNom, 0.18, 1) : 0;
  const abiertas = u.filter((x) => x.pide && x.e === 'eev_abierta').length;
  const ventExt = paradas.has('vent_cond') ? 'parado' : ent.ventExt;
  const tFuente = u.filter((x) => x.vivo).reduce((a, x, _, arr) => a + x.t / arr.length, 28) || 26;
  const c = resolverCiclo({
    gas: ent.gas, tFuente: Math.min(tFuente, 30), tSumidero: ent.tExt, UAe: 0.2 * ent.qNom / 3.5 * Math.max(0.15, freq), UAc: 0.28 * ent.qNom / 3.5, qRef: ent.qNom * Math.max(0.2, freq), wRef: ent.wNom * Math.pow(Math.max(0.2, freq), 1.1), ratioRef: 3.3, teRef: 7, tcRef: 45,
    rend: ent.rendimiento / 100 * red.rendF, carga: cargaEfectiva(est, ent), inundacion: abiertas ? 0.3 + 0.2 * abiertas : 0, obstruccion: 0, shAjuste: ent.shAjuste, fe: 1, fc: FAN[ventExt], hielo: 0, suciedad: ent.suciedadExt / 100, incond: 0, marcha: marchaFisica,
  });
  if (!solo) {
    est.marcha = marcha; est.sinMarcha = marcha ? 0 : est.sinMarcha + dt; est.freq = freq; est.pedido = quiere; avanzaFuga(est, ent, dt);
    const peso = (x) => ent[`u${x.i}Carga`] * Math.max(0.5, x.t - ent[`u${x.i}Consigna`] + 1);
    const reparto = dem.reduce((a, x) => a + peso(x), 0) || 1;
    for (const x of u) {
      est[`u${x.i}Pide`] = x.pide;
      const q = marcha && x.pide && x.e !== 'eev_cerrada' ? Math.min(x.cap * 1.4, c.Q * peso(x) / reparto * (x.e === 'eev_abierta' ? 1.3 : 1)) : 0;
      const carga = ent[`u${x.i}Carga`] * limita((ent.tExt - x.t + 8) / 11, 0, 2);
      est[`u${x.i}T`] = limita(x.t + dt * (carga - q) / ent.capTermica, 10, 45);
      est[`u${x.i}Q`] = q;
    }
    est.t += dt;
  }
  const I0 = c.W > 0 ? ent.inom * c.W / ent.wNom * red.fI : 0;
  const I = marchaFisica === 'gripado' ? ent.inom * 5 : marchaFisica === 'motor_quemado' ? 0 : marchaFisica === 'monofasico' ? I0 * 2.6 : I0;
  const m = { ...c, red, fugaPPM: ppmFuga(est, ent), cargaEf: cargaEfectiva(est, ent), I, I0, freq, marcha: est.marcha, pedido: est.pedido, dirDuplicada, ventExt, qDem, dtCond: c.Tc - ent.tExt, paradas, sirena: false,
    unidades: u.map((x) => ({ ...x, q: est[`u${x.i}Q`] || 0, nombre: NOMBRES_UNIDADES[x.i - 1], dir: ent[`u${x.i}Dir`] })), Qutil: c.Q, eer: c.W > 0 ? c.Q / c.W : 0 };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = r.ventEmergencia;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.u1T, te: c.Te, pAlta: c.pAlta, pBaja: c.pBaja }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarVRF(est, ent) { const m = pasoVRF(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_VRF, { m, ent, est }); }
export function validarVRF(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A).`);
  const suma = [1, 2, 3, 4].reduce((a, i) => a + ent[`u${i}Carga`], 0);
  if (suma > ent.qNom) add('aviso', `La suma de cargas (${suma.toFixed(1)} kW) supera la potencia de la exterior (${ent.qNom} kW).`);
  const cap = 4 * ent.capUnidad;
  if (cap > ent.qNom * 1.3) add('aviso', `Interiores conectadas (${cap} kW) por encima del 130 % de la exterior: fuera de la relación de conexión del fabricante.`);
  if (['R-32', 'R-454B'].includes(ent.gas)) add('info', `${ent.gas} es ligeramente inflamable: comprobar la carga máxima por local y los detectores.`);
  return v;
}
