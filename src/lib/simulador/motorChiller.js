// Enfriadora de agua (chiller) condensada por aire o por agua con torre de refrigeración.
import { resolverCiclo, limita } from './ciclo.js';
import { ENTRADAS_ELEC, efectoRed, efectoTXV, avanzaFuga, cargaEfectiva, ppmFuga, alarmasElectricas } from './electrico.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const GASES_CHILLER = ['R-134a', 'R-410A', 'R-513A', 'R-407C', 'R-32', 'R-1234ze', 'R-290'];
const FAN = { ok: 1, lento: 0.55, parado: 0.1 };
const BOMBA = { ok: 1, lento: 0.6, parado: 0.01 };
const CP = 4.18;

export const ENTRADAS_CHILLER = {
  gas: 'R-134a', tipoCond: 'aire', tConsigna: 7, difTermostato: 1.5, tRetIni: 12, cargaKW: 60, capAgua: 6000,
  qRef: 100, wRef: 30, inom: 55, ith: 70, compEstado: 'ok', rendimiento: 100, aceite: 100, contactor: 'ok',
  caudalAgua: 17, bombaEvap: 'ok', filtroAgua: 0, glicol: 0, antihieloT: 3.5, caudalMinPct: 30,
  tAmb: 35, condFan: 'ok', suciedad: 0,
  tBH: 24, bombaCond: 'ok', fanTorre: 'ok', incrustacion: 0, nivelTorre: 100,
  carga: 100, shAjuste: 6, obstruccionTXV: 0, filtroSec: 0, apCorte: 24, bpCorte: 1.2, tDescargaMax: 110, aceiteMin: 0.65,
  fugaPPM: 0, fugaUmbral: 500, seta: false, matriz: {},
  ...ENTRADAS_ELEC,
};

export const ALARMAS_CHILLER = [
  { id: 'seta', nombre: 'Parada de emergencia (seta pulsada)', nivel: 'disparo', retardo: 0, parada: ['compresor', 'bomba_evap', 'bomba_cond', 'vent_cond', 'torre'], sirena: true,
    cond: ({ ent }) => ent.seta, causa: 'Se ha pulsado la seta de emergencia.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'flujostato', nombre: 'Flujostato del evaporador: sin caudal de agua', nivel: 'disparo', retardo: 3, parada: ['compresor'],
    cond: ({ m }) => m.flujoRel < 0.3, causa: 'No circula el agua mínima por el evaporador: si el compresor sigue en marcha el evaporador se congela.', revisar: 'Bomba, válvulas cerradas, filtro Y obstruido, aire en el circuito, giro de la bomba.' },
  { id: 'antihielo', nombre: 'Antihielo: agua de salida demasiado fría', nivel: 'disparo', retardo: 5, enclava: true, parada: ['compresor'],
    cond: ({ m, est, ent }) => est.marcha && m.tSal < ent.antihieloT, rearmar: ({ m, ent }) => m.tSal > ent.antihieloT + 3,
    causa: 'El agua sale por debajo de la temperatura de seguridad: riesgo de romper el evaporador por hielo.', revisar: 'Caudal de agua, flujostato, sonda de salida, glicol, consigna.' },
  { id: 'presostato_alta', nombre: 'Presostato de alta presión disparado', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.pAlta >= ent.apCorte, rearmar: ({ m, ent }) => m.pAlta < ent.apCorte - 4,
    causa: 'La presión de alta ha llegado al corte.', revisar: 'Condensador sucio o incrustado, ventilador, bomba de condensación, torre, exceso de gas, aire en el circuito.' },
  { id: 'presostato_baja', nombre: 'Presostato de baja presión', nivel: 'disparo', retardo: 8, parada: ['compresor'],
    cond: ({ m, ent, est }, act) => (est.marcha && m.pBaja <= ent.bpCorte) || (act && m.pBaja < ent.bpCorte + 0.8),
    causa: 'La presión de aspiración ha caído por debajo del corte.', revisar: 'Falta de gas, válvula obstruida, poco caudal de agua, filtro secador.' },
  { id: 'falta_fase', nombre: 'Relé de fases: falta de fase', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent, est }) => (ent.compEstado === 'falta_fase' || (ent.releFases && m.red.faltaFase)) && est.pedido, rearmar: ({ m, ent }) => ent.compEstado !== 'falta_fase' && !m.red.faltaFase,
    causa: 'Falta una fase en la alimentación del compresor.', revisar: 'Tensión por fase, fusibles, contactor y bornes.' },
  { id: 'termico_compresor', nombre: 'Térmico del compresor disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ ent, m }) => ent.compEstado !== 'gripado' && ent.compEstado !== 'falta_fase' && !m.red.faltaFase && m.I0 <= ent.ith,
    causa: 'La intensidad supera el ajuste.', revisar: 'Compresor gripado, falta de fase, alta presión, tensión baja.' },
  { id: 'fallo_motor', nombre: 'Fallo del motor del compresor', nivel: 'disparo', retardo: 5, enclava: true, parada: ['compresor'],
    cond: ({ ent, est }) => ent.compEstado === 'motor_quemado' && est.pedido, rearmar: ({ ent }) => ent.compEstado !== 'motor_quemado',
    causa: 'El contactor cierra y no circula corriente.', revisar: 'Medir resistencia y aislamiento del bobinado.' },
  { id: 'descarga_alta', nombre: 'Temperatura de descarga excesiva', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.Td >= ent.tDescargaMax, rearmar: ({ m, ent }) => m.Td < ent.tDescargaMax - 20,
    causa: 'La descarga supera el máximo del aceite.', revisar: 'Falta de gas, recalentamiento alto, condensación alta.' },
  { id: 'flujostato_cond', nombre: 'Flujostato de condensación: sin caudal', nivel: 'disparo', retardo: 3, parada: ['compresor'],
    cond: ({ m, ent }) => ent.tipoCond === 'agua' && m.flujoCond < 0.3, causa: 'No llega agua al condensador: bomba parada, torre sin nivel o válvula cerrada.', revisar: 'Bomba de condensación, nivel de la balsa de la torre, filtros, válvulas.' },
  { id: 'nivel_torre', nombre: 'Torre: nivel de la balsa bajo', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ent.tipoCond === 'agua' && ent.nivelTorre < 25, causa: 'La balsa se queda sin agua y la bomba aspira aire.', revisar: 'Válvula de flotador, aportación de agua, fugas de la balsa, purga excesiva.' },
  { id: 'fan_torre', nombre: 'Ventilador de la torre parado', nivel: 'aviso', retardo: 10,
    cond: ({ ent }) => ent.tipoCond === 'agua' && ent.fanTorre === 'parado', causa: 'La torre no enfría el agua: sube la condensación.', revisar: 'Motor, variador, correa o reductor, aspas.' },
  { id: 'vent_cond', nombre: 'Ventiladores del condensador parados', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ent.tipoCond === 'aire' && ent.condFan === 'parado', causa: 'El condensador no evacua el calor.', revisar: 'Motores, variador, protecciones.' },
  { id: 'incrustacion', nombre: 'Condensador incrustado (cal o suciedad)', nivel: 'aviso', retardo: 30,
    cond: ({ ent, m }) => ent.tipoCond === 'agua' && (ent.incrustacion >= 40 || m.approachCond > 9), causa: 'Gran diferencia entre la temperatura de condensación y la del agua.', revisar: 'Limpieza química o mecánica de los tubos, tratamiento del agua, purgas.' },
  { id: 'cond_alta', nombre: 'Condensación alta', nivel: 'aviso', retardo: 20,
    cond: ({ m, ent }) => m.Tc - m.tSumidero > (ent.tipoCond === 'agua' ? 10 : 16), causa: 'La condensación está muy por encima del medio de enfriamiento.', revisar: 'Suciedad, ventilador o bomba, caudal, incondensables, exceso de carga.' },
  { id: 'caudal_bajo', nombre: 'Caudal de agua fría bajo (ΔT alto)', nivel: 'aviso', retardo: 30,
    cond: ({ m, est }) => est.marcha && m.flujoRel < 0.7 && m.flujoRel >= 0.3, causa: 'Poca agua por el evaporador: el salto de temperatura es mayor de lo normal.', revisar: 'Filtro Y sucio, bomba lenta, válvulas parcialmente cerradas.' },
  { id: 'golpe_liquido', nombre: 'Riesgo de golpe de líquido', nivel: 'aviso', retardo: 30,
    cond: ({ m, est }) => est.marcha && m.SH < 1.5, causa: 'Recalentamiento casi nulo.', revisar: 'Válvula de expansión, caudal de agua, exceso de gas.' },
  { id: 'falta_gas', nombre: 'Posible falta de refrigerante', nivel: 'aviso', retardo: 60,
    cond: ({ m, est }) => est.marcha && m.SH > 16 && m.SC < 1.5, causa: 'Recalentamiento alto y subenfriamiento casi nulo.', revisar: 'Fugas, visor con burbujas, completar carga.' },
  { id: 'fuga_gas', nombre: 'Detector de fugas: refrigerante en la sala de máquinas', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor'], sirena: true, ventEmergencia: true,
    cond: ({ m, ent }) => m.fugaPPM >= ent.fugaUmbral, rearmar: ({ m, ent }) => m.fugaPPM < ent.fugaUmbral * 0.5, causa: 'Gas por encima del umbral en la sala.', revisar: 'Ventilar y localizar la fuga.' },
  { id: 'sin_arranque', nombre: 'Orden de marcha pero el compresor no arranca (contactor)', nivel: 'aviso', retardo: 240,
    cond: ({ ent, est }) => est.pedido && ent.contactor === 'abierto', causa: 'El contactor no cierra.', revisar: 'Bobina, contactos y circuito de mando.' },
  { id: 'no_llega', nombre: 'El agua fría no alcanza la consigna', nivel: 'aviso', retardo: 1800,
    cond: ({ m, ent }) => m.tSal > ent.tConsigna + 4, causa: 'La enfriadora no cubre la carga o está parada.', revisar: 'Capacidad, caudal, seguridades, carga térmica.' },
  ...alarmasElectricas(['compresor', 'bomba_evap', 'bomba_cond', 'vent_cond', 'torre'], { mando: false }),
];

export function nuevoEstadoChiller(ent = ENTRADAS_CHILLER) {
  return { t: 0, perdido: 0, tRet: ent.tRetIni, Qprev: 0, marcha: false, pedido: false, sinMarcha: 999, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false };
}

export function pasoChiller(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_CHILLER; const agua = ent.tipoCond === 'agua';
  const { paradas } = calcularParadas(est, defs, ent.matriz);
  const red = efectoRed(ent); const txv = efectoTXV(ent);
  // Circuito de agua fría
  const bomba = paradas.has('bomba_evap') ? 'parado' : ent.bombaEvap;
  const flujoRel = limita(BOMBA[bomba] * (1 - 0.65 * ent.filtroAgua / 100), 0, 1.1);
  const kgs = ent.caudalAgua * flujoRel * 1000 / 3600; const cp = CP * (1 - 0.0035 * ent.glicol);
  const dtAgua = kgs > 0.05 ? Math.min(25, est.Qprev / (kgs * cp)) : 25;
  const tSal = est.tRet - dtAgua; const tMedia = est.tRet - dtAgua / 2;
  // Termostato sobre el agua de salida
  let quiere = est.pedido;
  if (tSal > ent.tConsigna + ent.difTermostato) quiere = true; else if (tSal < ent.tConsigna - ent.difTermostato) quiere = false;
  est.pedido = quiere;
  const marcha = ent.contactor === 'abierto' || red.noArranca || red.sinTension ? false : (ent.contactor === 'pegado' && !paradas.has('compresor')) || (est.pedido && !paradas.has('compresor') && (est.marcha || est.sinMarcha >= 180));
  const estadoMotor = ent.compEstado === 'ok' ? red.motor : ent.compEstado === 'falta_fase' ? 'monofasico' : ent.compEstado;
  const marchaFisica = marcha ? estadoMotor : 'parado';
  // Lado de condensación
  const flujoCond = agua ? limita(BOMBA[paradas.has('bomba_cond') ? 'parado' : ent.bombaCond] * (ent.nivelTorre < 20 ? 0.25 : 1), 0, 1) : 1;
  const fanT = FAN[paradas.has('torre') ? 'parado' : ent.fanTorre];
  const approach = 4 + 9 * (1 - fanT) + 0.1 * ent.incrustacion * 0.5;
  const tTorre = ent.tBH + approach;
  const fanC = FAN[paradas.has('vent_cond') ? 'parado' : ent.condFan];
  const tSumidero = agua ? tTorre : ent.tAmb;
  const UAe = 13 * (ent.qRef / 100) * Math.pow(limita(flujoRel, 0.02, 1.1), 0.5);
  const UAc = agua ? 14 * (ent.qRef / 100) * limita(Math.pow(flujoCond, 0.6), 0.02, 1) * (1 - 0.5 * ent.incrustacion / 100) : 10.8 * (ent.qRef / 100);
  const obst = limita(Math.max(ent.obstruccionTXV, ent.filtroSec * 0.6) / 100 + txv.cierre, 0, 1);
  const c = resolverCiclo({
    gas: ent.gas, tFuente: tMedia, tSumidero, UAe, UAc, qRef: ent.qRef, wRef: ent.wRef, ratioRef: 2.9, teRef: 5, tcRef: 40,
    rend: ent.rendimiento / 100 * red.rendF, carga: cargaEfectiva(est, ent), inundacion: txv.inundacion, obstruccion: obst, shAjuste: ent.shAjuste,
    fe: 1, fc: agua ? 1 : fanC, hielo: 0, suciedad: agua ? 0 : ent.suciedad / 100, incond: ent.incond ?? 0, marcha: marchaFisica,
  });
  if (!solo) {
    est.marcha = marcha; est.sinMarcha = marcha ? 0 : est.sinMarcha + dt; avanzaFuga(est, ent, dt);
    est.Qprev = c.Q;
    est.tRet = limita(est.tRet + dt * (ent.cargaKW - c.Q) / (ent.capAgua * (1 - 0.0035 * ent.glicol)), -5, 35);
    est.t += dt;
  }
  const I0 = c.W > 0 ? ent.inom * c.W / ent.wRef * red.fI : 0;
  const I = marchaFisica === 'gripado' ? ent.inom * 5 : marchaFisica === 'motor_quemado' ? 0 : marchaFisica === 'monofasico' ? I0 * 2.6 : I0;
  const m = {
    ...c, red, fugaPPM: ppmFuga(est, ent), cargaEf: cargaEfectiva(est, ent), I, I0, tRet: est.tRet, tSal, dtAgua, flujoRel, caudal: +(ent.caudalAgua * flujoRel).toFixed(1),
    bomba, flujoCond, fanTorre: fanT, tTorre, tSumidero, approachCond: c.Tc - tSumidero, marcha: est.marcha, pedido: est.pedido, condFan: agua ? 'ok' : paradas.has('vent_cond') ? 'parado' : ent.condFan,
    paradas, sirena: false, eer: c.W > 0 ? c.Q / c.W : 0,
  };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = r.ventEmergencia;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: tSal, te: c.Te, pAlta: c.pAlta, pBaja: c.pBaja }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarChiller(est, ent) { const m = pasoChiller(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_CHILLER, { m, ent, est }); }

export function validarChiller(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A).`);
  const dt = ent.qRef / (ent.caudalAgua * 1000 / 3600 * CP);
  if (dt > 7) add('aviso', `Con ese caudal el salto de agua a plena carga sería de ${dt.toFixed(1)} K: lo normal es entre 4 y 6 K.`);
  if (dt < 3) add('aviso', `Salto de agua de solo ${dt.toFixed(1)} K a plena carga: caudal excesivo.`);
  if (ent.tConsigna < 5 && ent.glicol < 20) add('mal', 'Agua por debajo de 5 °C sin glicol suficiente: riesgo de congelación del evaporador.');
  if (ent.cargaKW > ent.qRef) add('aviso', `La carga (${ent.cargaKW} kW) supera la potencia de la enfriadora (${ent.qRef} kW).`);
  if (ent.tipoCond === 'agua' && ent.tBH > 28) add('aviso', 'Temperatura de bulbo húmedo muy alta para una torre.');
  if (ent.tipoCond === 'aire' && ent.tAmb > 45) add('aviso', 'Temperatura ambiente muy alta para un condensador de aire.');
  return v;
}
