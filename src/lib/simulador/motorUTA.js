// Unidad de tratamiento de aire (UTA / climatizadora) con batería de agua fría, filtros, ventilador y compuertas de mezcla.
import { limita } from './ciclo.js';
import { ENTRADAS_ELEC, efectoRed, alarmasElectricas } from './electrico.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

const BOMBA = { ok: 1, lento: 0.6, parado: 0.01 };
const VENT = { ok: 1, lento: 0.6, parado: 0, correa_rota: 0.05, bloqueado: 0, motor_quemado: 0 };

export const ENTRADAS_UTA = {
  tExt: 32, tConsigna: 24, tLocalIni: 28, cargaLocal: 12, capLocal: 1800, renovacionPct: 30, compuertaExt: 100, compuertaRet: 100,
  caudalNom: 8000, ventEstado: 'ok', inom: 9, ith: 11, filtroSucio: 0, filtroFino: 0,
  tAguaEnt: 7, bombaAgua: 'ok', valvulaEstado: 'ok', bateriaSucia: 0, aireBateria: 0, sondaOffset: 0,
  humo: false, seta: false, matriz: {},
  ...ENTRADAS_ELEC,
};

export const ALARMAS_UTA = [
  { id: 'seta', nombre: 'Parada de emergencia (seta pulsada)', nivel: 'disparo', retardo: 0, parada: ['ventilador', 'bomba_evap'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'humo', nombre: 'Detector de humo en el conducto', nivel: 'disparo', retardo: 0, enclava: true, parada: ['ventilador', 'bomba_evap'], sirena: true, ventEmergencia: true,
    cond: ({ ent }) => ent.humo, rearmar: ({ ent }) => !ent.humo, causa: 'Humo en el aire de impulsión o de retorno.', revisar: 'Comprobar si hay fuego, cortafuegos y detector.' },
  { id: 'termico_vent', nombre: 'Térmico del ventilador disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['ventilador'],
    cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ m, ent }) => ent.ventEstado !== 'bloqueado' && !m.red.faltaFase && m.I0 <= ent.ith, causa: 'Intensidad por encima del ajuste.', revisar: 'Turbina bloqueada, falta de fase, tensión baja, rodamientos.' },
  { id: 'fallo_motor', nombre: 'Motor del ventilador sin corriente', nivel: 'disparo', retardo: 5, parada: ['ventilador'],
    cond: ({ ent }) => ent.ventEstado === 'motor_quemado', causa: 'Hay orden de marcha pero el motor no consume.', revisar: 'Bobinado, guardamotor, variador.' },
  { id: 'falta_fase', nombre: 'Relé de fases: falta de fase', nivel: 'disparo', retardo: 2, enclava: true, parada: ['ventilador'],
    cond: ({ m, ent }) => ent.releFases && m.red.faltaFase, rearmar: ({ m }) => !m.red.faltaFase, causa: 'Falta una fase en el ventilador trifásico.', revisar: 'Tensión por fase, fusibles y contactor.' },
  { id: 'correa', nombre: 'Correa rota o patinando: caudal casi nulo con motor en marcha', nivel: 'aviso', retardo: 10,
    cond: ({ ent }) => ent.ventEstado === 'correa_rota', causa: 'El motor gira sin mover la turbina: la intensidad baja y el caudal casi desaparece.', revisar: 'Correa, poleas y tensado.' },
  { id: 'filtro', nombre: 'Filtros sucios: presostato diferencial', nivel: 'aviso', retardo: 0, cond: ({ m }) => m.dpFiltros > 250, causa: 'La pérdida de carga de los filtros supera el límite.', revisar: 'Cambiar prefiltro y filtro fino.' },
  { id: 'caudal_bajo', nombre: 'Caudal de aire bajo', nivel: 'aviso', retardo: 20, cond: ({ m, est, ent }) => est.marcha && m.caudal < ent.caudalNom * 0.7 && ent.ventEstado !== 'correa_rota', causa: 'Llega menos aire del proyectado.', revisar: 'Filtros, compuertas, correa, giro del ventilador.' },
  { id: 'bomba_agua', nombre: 'Sin agua fría en la batería', nivel: 'aviso', retardo: 30, cond: ({ ent }) => ent.bombaAgua === 'parado', causa: 'La bomba no mueve agua: la batería no enfría.', revisar: 'Bomba, válvulas de corte, aire en el circuito.' },
  { id: 'valvula', nombre: 'Válvula de la batería sin respuesta', nivel: 'aviso', retardo: 120, cond: ({ ent, m }) => ent.valvulaEstado !== 'ok' && Math.abs(m.valvTarget - m.valv) > 0.25, causa: 'La válvula no se coloca donde manda el regulador.', revisar: 'Actuador, señal 0-10 V, vástago atascado, alimentación 24 V.' },
  { id: 'aire_bateria', nombre: 'Aire en la batería: poco rendimiento', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.aireBateria >= 40, causa: 'Una bolsa de aire impide que circule el agua por parte de la batería.', revisar: 'Purgar la batería por el purgador superior.' },
  { id: 'bateria_sucia', nombre: 'Batería sucia: poca transmisión', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.bateriaSucia >= 50, causa: 'Las aletas están tapadas de polvo.', revisar: 'Limpieza de la batería.' },
  { id: 'sobreenfriamiento', nombre: 'Impulsión demasiado fría', nivel: 'aviso', retardo: 120, cond: ({ m, ent }) => m.marcha && m.tImp < ent.tConsigna - 12, causa: 'La válvula está más abierta de lo que debe.', revisar: 'Válvula atascada abierta, sonda de impulsión, regulador.' },
  { id: 'no_llega', nombre: 'El local no alcanza la consigna', nivel: 'aviso', retardo: 1200, cond: ({ est, ent }) => est.tLocal > ent.tConsigna + 3, causa: 'La UTA no enfría lo suficiente.', revisar: 'Caudal de aire, agua fría, válvula, batería, carga.' },
  ...alarmasElectricas(['ventilador', 'bomba_evap'], { mando: false }).filter((a) => !['secuencia_fases', 'fuga_circuito'].includes(a.id)),
];

export function nuevoEstadoUTA(ent = ENTRADAS_UTA) { return { t: 0, tLocal: ent.tLocalIni, valv: 0.3, marcha: true, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoUTA(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_UTA; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const red = efectoRed(ent);
  const ventOn = !paradas.has('ventilador') && !red.sinTension && !red.noArranca;
  const fan = ventOn ? VENT[ent.ventEstado] * (red.faltaFase ? 0.4 : 1) * limita(Math.sqrt(red.rendF), 0.2, 1) : 0;
  const dpPre = 60 + 200 * ent.filtroSucio / 100; const dpFino = 90 + 260 * ent.filtroFino / 100;
  const obst = 1 / Math.sqrt(1 + ((dpPre + dpFino - 150) / 600) * 1.2);
  const damp = limita(Math.min(ent.compuertaExt, 100) / 100 * 0.4 + 0.6, 0.3, 1);
  const flujo = fan * obst * damp * ent.caudalNom;
  const mdot = flujo * 1.2 / 3600;
  const f = limita(ent.renovacionPct / 100 * ent.compuertaExt / 100, 0, 1) * (ent.compuertaRet < 100 ? 1 + (100 - ent.compuertaRet) / 200 : 1);
  const fe = limita(f, 0, 1);
  const tMezcla = fe * ent.tExt + (1 - fe) * est.tLocal;
  const aguaRel = BOMBA[paradas.has('bomba_evap') ? 'parado' : ent.bombaAgua];
  const eps = 0.75 * (1 - 0.5 * ent.bateriaSucia / 100) * (1 - 0.6 * ent.aireBateria / 100) * Math.pow(limita(aguaRel, 0.01, 1), 0.4) * limita(1.1 - 0.1 * (flujo / ent.caudalNom), 0.4, 1.1);
  const tLeida = est.tLocal + (ent.sondaOffset || 0);
  // Regulador PI de la válvula de 3 vías, independiente del paso de cálculo: el integral y el recorrido del actuador dependen de dt.
  const err = tLeida - ent.tConsigna;
  const integ = limita((est.integ ?? 0.3) + (solo ? 0 : 0.0003 * err * dt), 0, 1);
  const valvTarget = limita(0.3 * err + integ, 0, 1);
  let valv = est.valv;
  if (ent.valvulaEstado === 'atascada_cerrada') valv = 0;
  else if (ent.valvulaEstado === 'atascada_abierta') valv = 1;
  else if (ent.valvulaEstado === 'ok' && !solo) valv = est.valv + limita(valvTarget - est.valv, -dt / 90, dt / 90);
  if (!solo) est.integ = integ;
  const apert = Math.pow(valv, 0.7);
  const tImp = flujo > 1 ? tMezcla - eps * (tMezcla - ent.tAguaEnt) * apert : tMezcla;
  const Qfrio = mdot * 1.006 * (tMezcla - tImp);
  if (!solo) {
    est.valv = valv; est.marcha = flujo > 100;
    est.tLocal = limita(est.tLocal + dt * (ent.cargaLocal - mdot * 1.006 * (est.tLocal - tImp)) / ent.capLocal, 5, 50);
    est.t += dt;
  }
  const I0 = ventOn ? ent.inom * (0.25 + 0.75 * Math.pow(limita(flujo / ent.caudalNom, 0, 1.3), 2)) * red.fI : 0;
  const I = ent.ventEstado === 'bloqueado' && ventOn ? ent.inom * 5 : ent.ventEstado === 'correa_rota' && ventOn ? ent.inom * 0.3 : ent.ventEstado === 'motor_quemado' ? 0 : red.faltaFase && ventOn ? I0 * 2.6 : I0;
  const m = { red, I, I0, caudal: Math.round(flujo), tMezcla, tImp, tLocal: est.tLocal, valv, valvTarget, dpFiltros: dpPre + dpFino, dpPre, dpFino, Qfrio, eps, marcha: est.marcha, ventOn,
    tAguaSal: ent.tAguaEnt + (aguaRel > 0.05 ? Qfrio / (3 * aguaRel * 4.18) : 15), bomba: paradas.has('bomba_evap') ? 'parado' : ent.bombaAgua, paradas, sirena: false, fugaPPM: 0 };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = r.ventEmergencia;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.tLocal, te: tImp, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarUTA(est, ent) { const m = pasoUTA(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_UTA, { m, ent, est }); }
export function validarUTA(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A).`);
  if (ent.renovacionPct < 15) add('aviso', 'Menos del 15 % de aire exterior: puede incumplir la ventilación mínima (RITE IDA).');
  if (ent.tConsigna < 22) add('aviso', 'Consigna de confort por debajo de 22 °C: consumo alto.');
  const dt = ent.cargaLocal / (ent.caudalNom * 1.2 / 3600 * 1.006);
  if (dt > 12) add('aviso', `Con ese caudal el aire tendría que entrar ${dt.toFixed(1)} K más frío que el local: caudal escaso para la carga.`);
  return v;
}
