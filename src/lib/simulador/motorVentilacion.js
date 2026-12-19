// Simulador de ventilación: ventilador, filtro, conductos y local. Punto de funcionamiento y calidad del aire.
import { limita } from './ciclo.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const ENTRADAS_VENT = {
  qMax: 3200, pMax: 450, rpm: 100, potenciaNom: 0.75, inom: 3.2, ith: 4, rendimientoVent: 55, ventEstado: 'ok',
  filtroSucio: 0, compuerta: 100, compuertaFuego: 'abierta', longitud: 30, diametro: 400, codos: 4, perdidasTerminales: 40,
  volumen: 300, personas: 20, tExt: 12, co2Ext: 420, generacionCO2: 18, humo: false, matriz: {},
  qDiseno: 2000, normaLs: 12.5, // L/s por persona (RITE IDA 2 = 12,5)
};

export const ALARMAS_VENT = [
  { id: 'humo', nombre: 'Detector de humo: parada de ventilación', nivel: 'disparo', retardo: 0, enclava: true, parada: ['ventilador', 'compuerta'], sirena: true,
    cond: ({ ent }) => ent.humo, rearmar: ({ ent }) => !ent.humo, causa: 'El detector de conducto ha detectado humo.', revisar: 'Comprobar el origen, rearmar la central y la compuerta cortafuegos.' },
  { id: 'compuerta_fuego', nombre: 'Compuerta cortafuegos cerrada', nivel: 'disparo', retardo: 0, parada: ['ventilador'],
    cond: ({ ent, paradas }) => ent.compuertaFuego === 'cerrada' || paradas?.has('compuerta'), causa: 'El conducto está cortado: el ventilador trabajaría a caudal cero.', revisar: 'Fusible térmico, motor de rearme.' },
  { id: 'fallo_motor', nombre: 'Fallo del motor del ventilador', nivel: 'disparo', retardo: 3, enclava: true, parada: ['ventilador'],
    cond: ({ ent }) => ent.ventEstado === 'motor_quemado', rearmar: ({ ent }) => ent.ventEstado !== 'motor_quemado', causa: 'Hay orden de marcha y no circula corriente.', revisar: 'Bobinado, bornero, variador.' },
  { id: 'termico', nombre: 'Térmico del ventilador disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['ventilador'],
    cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ ent, m }) => ent.ventEstado !== 'bloqueado' && m.I0 <= ent.ith, causa: 'Intensidad por encima del ajuste del térmico.', revisar: 'Rodamientos, turbina rozando, tensión, ajuste.' },
  { id: 'correa', nombre: 'Correa rota o ventilador sin caudal', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ent.ventEstado === 'correa_rota', causa: 'El motor gira pero la turbina no.', revisar: 'Sustituir correa y revisar poleas.' },
  { id: 'filtro', nombre: 'Filtro colmatado', nivel: 'aviso', retardo: 0,
    cond: ({ m }) => m.dpFiltro >= 200, causa: 'La caída de presión en el filtro es excesiva.', revisar: 'Cambiar el filtro.' },
  { id: 'caudal_bajo', nombre: 'Caudal por debajo del de diseño', nivel: 'aviso', retardo: 10,
    cond: ({ m, ent }) => m.caudal < ent.qDiseno * 0.85 && m.marcha, causa: 'El ventilador no mueve el caudal previsto.', revisar: 'Filtro, compuertas, conductos, velocidad.' },
  { id: 'rite', nombre: 'Ventilación insuficiente para las personas', nivel: 'aviso', retardo: 10,
    cond: ({ m, ent }) => m.lsPersona < ent.normaLs, causa: 'Caudal por persona inferior al mínimo exigido.', revisar: 'Aumentar caudal o reducir ocupación.' },
  { id: 'co2', nombre: 'CO₂ alto en el local', nivel: 'aviso', retardo: 30, sirena: false,
    cond: ({ m }) => m.co2 > 1200, causa: 'Concentración de CO₂ por encima de 1200 ppm.', revisar: 'Más aire exterior.' },
  { id: 'velocidad', nombre: 'Velocidad del aire en el conducto excesiva', nivel: 'aviso', retardo: 10,
    cond: ({ m }) => m.velocidad > 8, causa: 'Ruido y pérdidas de carga altas.', revisar: 'Aumentar la sección o reducir el caudal.' },
  { id: 'sobrecarga_pot', nombre: 'Potencia consumida superior a la nominal', nivel: 'aviso', retardo: 20,
    cond: ({ m, ent }) => m.potencia > ent.potenciaNom * 1000 * 1.15, causa: 'El motor trabaja por encima de su potencia.', revisar: 'Velocidad, caudal excesivo por falta de resistencia.' },
];

export function nuevoEstadoVent(ent = ENTRADAS_VENT) { return { t: 0, co2: ent.co2Ext + 300, alarmas: {}, log: [], hist: [], ultHist: -999, marcha: true, sirenaSilenciada: false }; }

/** Intersección entre la curva del ventilador y la de la red: pV(Q) = pMax·n²·(1-(Q/(qMax·n))²) frente a dp = k·Q² + filtro. */
export function puntoFuncionamiento(ent, marcha) {
  const n = limita(ent.rpm / 100, 0.1, 1.3);
  const A = Math.PI * (ent.diametro / 2000) ** 2;
  const dpFiltro = 60 + 190 * (ent.filtroSucio / 100) ** 1.3;
  const apertura = Math.max(0.02, ent.compuerta / 100) * (ent.compuertaFuego === 'cerrada' ? 0 : 1);
  const kRed = (0.02 * ent.longitud / (ent.diametro / 1000) + 0.45 * ent.codos + 1.5) * 0.6 / (A * A) / 3600 / 3600 * 1 + 0;
  const kComp = (1 / (apertura ** 2) - 1) * 0.6 / (A * A) / 3600 / 3600;
  const kTerm = ent.perdidasTerminales / (ent.qDiseno ** 2);
  const k = kRed + kComp + kTerm;
  if (!marcha || ent.ventEstado === 'correa_rota' || apertura <= 0.021 && ent.compuertaFuego === 'cerrada') return { q: 0, p: 0, dpFiltro, k, n, A };
  let lo = 0; let hi = ent.qMax * n;
  for (let i = 0; i < 50; i++) {
    const q = (lo + hi) / 2; const pv = ent.pMax * n * n * (1 - (q / (ent.qMax * n)) ** 2); const pr = k * q * q + dpFiltro * (q / ent.qDiseno) ** 1.0;
    if (pv > pr) lo = q; else hi = q;
  }
  const q = (lo + hi) / 2; const p = ent.pMax * n * n * (1 - (q / (ent.qMax * n)) ** 2);
  return { q, p, dpFiltro: dpFiltro * (q / ent.qDiseno), k, n, A };
}

export function pasoVent(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_VENT;
  const { paradas } = calcularParadas(est, defs, ent.matriz);
  const funciona = !paradas.has('ventilador') && ent.ventEstado !== 'motor_quemado';
  const pf = puntoFuncionamiento(ent, funciona);
  const q = pf.q; const marchaFis = funciona;
  const potenciaAire = (q / 3600) * pf.p; // W
  const potencia = marchaFis ? Math.max(40, potenciaAire / Math.max(0.15, ent.rendimientoVent / 100)) : 0;
  const I0 = marchaFis ? ent.inom * potencia / (ent.potenciaNom * 1000) : 0;
  const I = ent.ventEstado === 'bloqueado' ? ent.inom * 5 : I0;
  const velocidad = pf.A > 0 ? (q / 3600) / pf.A : 0;
  const ach = q / Math.max(1, ent.volumen);
  const lsPersona = ent.personas > 0 ? (q / 3.6) / ent.personas : 999;
  // CO2 en el local: balance de masa
  const gen = ent.personas * ent.generacionCO2 / 1000; // m3/h CO2
  const qs = Math.max(0.0001, q);
  const co2Eq = ent.co2Ext + (gen / qs) * 1e6;
  if (!solo) { est.co2 += (co2Eq - est.co2) * (1 - Math.exp(-dt * qs / Math.max(1, ent.volumen) / 3600)); est.marcha = marchaFis; est.t += dt; }
  const m = { caudal: Math.round(q), presion: pf.p, dpFiltro: pf.dpFiltro, velocidad, ach, lsPersona, co2: Math.round(est.co2), co2Eq: Math.round(Math.min(co2Eq, 20000)),
    potencia, I, I0, marcha: marchaFis, n: pf.n, qPorcentaje: Math.round(100 * q / Math.max(1, ent.qDiseno)), ventEstado: ent.ventEstado };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est, paradas }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = false;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.co2, te: m.caudal, pAlta: m.presion, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarVent(est, ent) { const m = pasoVent(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_VENT, { m, ent, est, paradas: new Set() }); }

export function validarVent(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A).`);
  if (ent.qDiseno > ent.qMax * 0.9) add('aviso', 'El caudal de diseño está casi al máximo del ventilador: sin reserva.');
  if (ent.personas * ent.normaLs * 3.6 > ent.qDiseno) add('mal', `Con ${ent.personas} personas hacen falta ${Math.round(ent.personas * ent.normaLs * 3.6)} m³/h y el diseño es ${ent.qDiseno} m³/h.`);
  if (ent.diametro < 200) add('aviso', 'Conducto de menos de 200 mm: muy limitado.');
  if (ent.longitud > 60) add('info', 'Red larga: revisar la pérdida de carga.');
  return v;
}
