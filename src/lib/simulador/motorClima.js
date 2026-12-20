// Simulador de climatización (split, cassette, conductos): frío y bomba de calor, con sus seguridades.
import { resolverCiclo, limita } from './ciclo.js';
import { ENTRADAS_ELEC, efectoRed, efectoTXV, avanzaFuga, cargaEfectiva, ppmFuga, alarmasElectricas } from './electrico.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const GASES_CLIMA_SIM = ['R-410A', 'R-32', 'R-454B', 'R-22', 'R-407C', 'R-134a', 'R-290'];

export const ENTRADAS_CLIMA = {
  gas: 'R-410A', modo: 'frio', tInt: 29, hrInt: 50, tExt: 35, consigna: 24, difTermostato: 1, cargaLocal: 2.4, capTermica: 300,
  qNom: 3.5, wNom: 1.1, inom: 5.2, ith: 7, compEstado: 'ok', rendimiento: 100, aceite: 100,
  caudalNom: 650, ventInt: 'ok', ventExt: 'ok', velocidadInt: 100, filtroSucio: 0, suciedadExt: 0,
  carga: 100, obstruccion: 0, shAjuste: 7, bombaCondensados: 'ok', comunicacion: 'ok', fugaPPM: 0, fugaUmbral: 500,
  apCorte: 40, bpCorte: 2.0, tDescargaMax: 115, matriz: {},
  sondaOffset: 0, contactor: 'ok', placa: 'ok', valvula4v: 'ok',
  ...ENTRADAS_ELEC, alimentacion: 'monofasica', redFallo: 'ok',
};
const FAN = { ok: 1, lento: 0.55, parado: 0.1 };
const ES = (v) => v === 'parado';

export const ALARMAS_CLIMA = [
  { id: 'fuga_gas', nombre: 'Detector de fugas: refrigerante en el local', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor', 'vent_cond'], sirena: true, ventEmergencia: true,
    cond: ({ m, ent }) => m.fugaPPM >= ent.fugaUmbral, rearmar: ({ m, ent }) => m.fugaPPM < ent.fugaUmbral * 0.5,
    causa: 'Concentración de gas por encima del umbral (con gases inflamables R-32 o R-290 es crítico).', revisar: 'Ventilar, cortar focos de ignición, buscar la fuga.' },
  { id: 'comunicacion', nombre: 'Error de comunicación interior-exterior', nivel: 'disparo', retardo: 10, parada: ['compresor', 'vent_cond', 'vent_evap'],
    cond: ({ ent }) => ent.comunicacion !== 'ok', causa: 'La unidad exterior no recibe la señal de la interior (cable cortado, fase y neutro cruzados o placa).', revisar: 'Cable de comunicación, polaridad L-N-señal, regleta, placa electrónica.' },
  { id: 'falta_fase', nombre: 'Falta de fase o secuencia', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent, est }) => (ent.compEstado === 'falta_fase' || (ent.releFases && m.red.faltaFase)) && est.pedido, rearmar: ({ m, ent }) => ent.compEstado !== 'falta_fase' && !m.red.faltaFase,
    causa: 'Falta una fase en la alimentación del compresor trifásico.', revisar: 'Tensión por fase, contactor y fusibles.' },
  { id: 'presostato_alta', nombre: 'Alta presión: seguridad disparada', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.pAlta >= ent.apCorte, rearmar: ({ m, ent }) => m.pAlta < ent.apCorte - 6,
    causa: 'La presión de alta ha llegado al corte.', revisar: 'Ventilador exterior, batería sucia, exceso de gas, aire en el circuito.' },
  { id: 'presostato_baja', nombre: 'Baja presión: seguridad disparada', nivel: 'disparo', retardo: 8, parada: ['compresor'],
    cond: ({ m, ent, est }, act) => (est.marcha && m.pBaja <= ent.bpCorte) || (act && m.pBaja < ent.bpCorte + 1),
    causa: 'La presión de aspiración está por debajo del corte.', revisar: 'Falta de gas, filtro de aire sucio, ventilador interior, obstrucción.' },
  { id: 'antihielo', nombre: 'Sonda antihielo de la evaporadora', nivel: 'disparo', retardo: 120, parada: ['compresor'],
    cond: ({ m, est, ent }, act) => ent.modo === 'frio' && ((est.marcha && m.Te < -1) || (act && m.Te < 6)),
    causa: 'La batería interior baja de 0 °C y se forma hielo.', revisar: 'Filtro sucio, ventilador lento, falta de gas, temperatura exterior baja.' },
  { id: 'termico_compresor', nombre: 'Térmico del compresor disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ ent, m }) => ent.compEstado !== 'gripado' && ent.compEstado !== 'falta_fase' && !m.red.faltaFase && m.I0 <= ent.ith,
    causa: 'Intensidad por encima del ajuste.', revisar: 'Compresor gripado, alta presión, tensión baja, falta de fase.' },
  { id: 'fallo_motor', nombre: 'Fallo del motor del compresor', nivel: 'disparo', retardo: 5, enclava: true, parada: ['compresor'],
    cond: ({ ent, est }) => ent.compEstado === 'motor_quemado' && est.pedido, rearmar: ({ ent }) => ent.compEstado !== 'motor_quemado',
    causa: 'Hay orden de marcha pero no circula corriente.', revisar: 'Bobinado, condensador de arranque, placa.' },
  { id: 'descarga_alta', nombre: 'Temperatura de descarga excesiva', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.Td >= ent.tDescargaMax, rearmar: ({ m, ent }) => m.Td < ent.tDescargaMax - 25,
    causa: 'La sonda de descarga marca por encima del máximo.', revisar: 'Falta de gas, condensación alta, recalentamiento alto.' },
  { id: 'condensados', nombre: 'Bomba de condensados averiada: nivel alto', nivel: 'disparo', retardo: 60, parada: ['compresor'],
    cond: ({ ent }) => ent.bombaCondensados === 'fallo', causa: 'El flotador de seguridad corta la unidad para evitar goteras.', revisar: 'Bomba, manguera obstruida, pendiente.' },
  { id: 'placa', nombre: 'Placa electrónica averiada: la unidad no responde', nivel: 'disparo', retardo: 5, parada: ['compresor', 'vent_cond', 'vent_evap'],
    cond: ({ ent }) => ent.placa === 'fallo', causa: 'La placa no gobierna compresor ni ventiladores.', revisar: 'Alimentación de la placa, fusible, relés, condensadores electrolíticos.' },
  { id: 'sin_arranque', nombre: 'Orden de marcha pero el compresor no arranca (contactor)', nivel: 'aviso', retardo: 240,
    cond: ({ ent, est }) => est.pedido && ent.contactor === 'abierto', causa: 'El termostato pide marcha pero el contactor no cierra.', revisar: 'Bobina, contactos y circuito de mando.' },
  { id: 'v4v', nombre: 'Válvula de 4 vías atascada', nivel: 'aviso', retardo: 60,
    cond: ({ ent, est, m }) => ent.valvula4v === 'atascada' && est.marcha && m.Qutil < 0.4 * ent.qNom, causa: 'No invierte el ciclo: en calor sigue dando frío o al revés, poca potencia útil.', revisar: 'Bobina de la válvula, temperatura de los dos tubos de la válvula, presiones igualadas.' },
  { id: 'vent_int', nombre: 'Ventilador interior parado', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ES(ent.ventInt), causa: 'Sin caudal de aire por la evaporadora.', revisar: 'Motor, condensador, turbina, placa.' },
  { id: 'vent_ext', nombre: 'Ventilador exterior parado', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ES(ent.ventExt), causa: 'La condensadora no evacua el calor.', revisar: 'Motor, aspas, condensador de arranque.' },
  { id: 'filtro', nombre: 'Filtro de aire sucio', nivel: 'aviso', retardo: 0,
    cond: ({ ent }) => ent.filtroSucio >= 60, causa: 'Menos caudal de aire: baja la potencia y puede helarse la batería.', revisar: 'Limpiar o cambiar el filtro.' },
  { id: 'cond_sucia', nombre: 'Condensación alta', nivel: 'aviso', retardo: 20,
    cond: ({ m, ent }) => m.dtCond > (ent.modo === 'frio' ? 22 : 30), causa: 'La temperatura de condensación se aleja mucho del aire.', revisar: 'Batería sucia, ventilador, exceso de gas.' },
  { id: 'falta_gas', nombre: 'Posible falta de refrigerante', nivel: 'aviso', retardo: 60,
    cond: ({ m, est }) => est.marcha && m.SH > 16 && m.SC < 2, causa: 'Recalentamiento alto y subenfriamiento casi nulo.', revisar: 'Fugas en uniones y llaves, completar carga.' },
  { id: 'golpe_liquido', nombre: 'Riesgo de golpe de líquido', nivel: 'aviso', retardo: 30,
    cond: ({ m, est }) => est.marcha && m.SH < 1.5, causa: 'Recalentamiento casi nulo.', revisar: 'Caudal de aire, exceso de carga, válvula.' },
  { id: 'escarcha', nombre: 'Escarcha en la batería exterior', nivel: 'aviso', retardo: 0,
    cond: ({ est, ent }) => ent.modo === 'calor' && est.hielo > 0.6, causa: 'En bomba de calor la exterior se hiela con poca temperatura.', revisar: 'Ciclo de desescarche, sonda exterior, válvula de 4 vías.' },
  { id: 'no_llega', nombre: 'El local no alcanza la consigna', nivel: 'aviso', retardo: 1800, sirena: false,
    cond: ({ est, ent }) => (ent.modo === 'frio' ? est.tInt > ent.consigna + 2.5 : est.tInt < ent.consigna - 2.5), causa: 'La potencia no cubre la carga o la máquina está parada.', revisar: 'Potencia, carga térmica, filtros, gas, seguridades.' },
  { id: 'desescarche', nombre: 'Desescarche de la exterior en curso', nivel: 'info', retardo: 0, parada: [],
    cond: ({ est }) => est.desc.activo, causa: 'Inversión de ciclo para fundir el hielo.', revisar: '' },
  ...alarmasElectricas(['compresor', 'vent_cond', 'vent_evap'], { mando: false }),
];

export function nuevoEstadoClima(ent = ENTRADAS_CLIMA) {
  return { t: 0, perdido: 0, tInt: ent.tInt, hielo: 0, marcha: false, pedido: false, sinMarcha: 999, alarmas: {}, log: [], hist: [], ultHist: -999,
    desc: { activo: false, durada: 0 }, sirenaSilenciada: false };
}

export function pasoClima(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_CLIMA;
  const calor = ent.modo === 'calor';
  const { paradas } = calcularParadas(est, defs, ent.matriz);
  if (!solo && calor) {
    if (!est.desc.activo && est.hielo > 0.8) { est.desc.activo = true; est.desc.durada = 0; est.log.unshift({ t: est.t, texto: 'Comienza el desescarche de la exterior', nivel: 'info', tipo: 'info' }); }
    if (est.desc.activo) { est.desc.durada += dt; est.hielo = Math.max(0, est.hielo - dt / 300); if (est.hielo <= 0) { est.desc.activo = false; est.log.unshift({ t: est.t, texto: 'Fin del desescarche', nivel: 'info', tipo: 'info' }); } }
  }
  // Termostato
  let quiere = est.pedido;
  const tLeida = est.tInt + (ent.sondaOffset || 0);
  const e = calor ? ent.consigna - tLeida : tLeida - ent.consigna; // >0: hace falta
  if (e > ent.difTermostato / 2) quiere = true; else if (e < -ent.difTermostato / 2) quiere = false;
  est.pedido = quiere;
  const red = efectoRed(ent); const txv = efectoTXV(ent);
  const marcha = ent.contactor === 'abierto' || red.noArranca || red.sinTension ? false : ((ent.contactor === 'pegado' && !paradas.has('compresor')) || (est.pedido && !paradas.has('compresor') && (est.marcha || est.sinMarcha >= 180)));
  const estadoMotor = ent.compEstado === 'ok' ? red.motor : ent.compEstado === 'falta_fase' ? 'monofasico' : ent.compEstado;
  const marchaFisica = marcha ? estadoMotor : 'parado';
  const ventInt = paradas.has('vent_evap') ? 'parado' : ent.ventInt;
  const ventExt = paradas.has('vent_cond') ? 'parado' : ent.ventExt;
  const fInt = FAN[ventInt] * (ent.velocidadInt / 100) * (1 - 0.6 * ent.filtroSucio / 100);
  const fExt = FAN[ventExt] * (1 - 0.0);
  const inv = calor && est.desc.activo; // desescarche: ciclo invertido, la exterior hace de condensador
  const c = resolverCiclo({
    gas: ent.gas, tFuente: inv ? est.tInt : calor ? ent.tExt : est.tInt, tSumidero: inv ? ent.tExt : calor ? est.tInt : ent.tExt,
    UAe: 0.2 * (ent.qNom / 3.5), UAc: 0.28 * (ent.qNom / 3.5), qRef: ent.qNom * (calor ? 1.0 : 1), wRef: ent.wNom, ratioRef: 3.3, teRef: calor ? 0 : 7, tcRef: 45,
    rend: ent.rendimiento / 100 * red.rendF, carga: cargaEfectiva(est, ent), inundacion: txv.inundacion, obstruccion: limita(ent.obstruccion / 100 + txv.cierre, 0, 1), shAjuste: ent.shAjuste,
    fe: inv ? 1 : calor ? fExt : fInt, fc: inv ? 1 : calor ? fInt : fExt, hielo: calor && !inv ? est.hielo : 0, suciedad: ent.suciedadExt / 100, incond: 0, marcha: marchaFisica,
  });
  const fv = ent.valvula4v === 'atascada' ? 0.25 : 1;
  const Qutil = (calor ? c.Q + c.W : c.Q) * fv;
  if (!solo) {
    est.marcha = marcha; est.sinMarcha = marcha ? 0 : est.sinMarcha + dt; avanzaFuga(est, ent, dt);
    const flujo = est.desc.activo ? -Math.min(c.Q, 1.5) : Qutil;
    const carga = calor ? ent.cargaLocal * limita((est.tInt - ent.tExt) / Math.max(5, 20 - ent.tExt), 0, 2.5)
      : ent.cargaLocal * limita((ent.tExt - est.tInt + 8) / Math.max(4, ent.tExt - 24 + 8), 0, 2.5);
    est.tInt = limita(est.tInt + dt * (calor ? (flujo - carga) : (carga - flujo)) / ent.capTermica, -5, 50);
    if (calor && marcha && c.Te < 0.5 && ent.tExt < 7 && !est.desc.activo) est.hielo = Math.min(1, est.hielo + dt * 1.4e-4 * (1 + (7 - ent.tExt) / 7));
    est.t += dt;
  }
  const I0 = c.W > 0 ? ent.inom * c.W / ent.wNom * red.fI : 0;
  const I = marchaFisica === 'gripado' ? ent.inom * 5 : marchaFisica === 'motor_quemado' ? 0 : marchaFisica === 'monofasico' ? I0 * 2.6 : I0;
  const caudalRel = fInt;
  const dtAire = caudalRel > 0.02 ? Qutil / (0.2171 * (ent.caudalNom / 650) * caudalRel * 1.006) : 0;
  const m = {
    ...c, red, fugaPPM: ppmFuga(est, ent), cargaEf: cargaEfectiva(est, ent), I, I0, tInt: est.tInt, hielo: est.hielo, marcha: est.marcha, pedido: est.pedido, desescarche: est.desc.activo, ventInt, ventExt,
    Qutil: inv ? 0 : Qutil, eer: c.W > 0 ? Qutil / c.W : 0, dtAire, tImpulsion: calor ? est.tInt + dtAire : est.tInt - dtAire, caudal: Math.round(ent.caudalNom * caudalRel),
    dtCond: calor ? c.Tc - est.tInt : c.Tc - ent.tExt, condensados: calor ? 0 : Math.round(c.Q * 0.25 * (ent.hrInt / 50) * 100) / 100,
  };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = r.ventEmergencia;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.tInt, te: c.Te, pAlta: c.pAlta, pBaja: c.pBaja }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarClima(est, ent) { const m = pasoClima(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_CLIMA, { m, ent, est }); }

export function validarClima(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A).`);
  if (ent.cargaLocal > ent.qNom) add('aviso', `La carga del local (${ent.cargaLocal} kW) es mayor que la potencia nominal (${ent.qNom} kW): no llegará a consigna en los días fuertes.`);
  if (ent.cargaLocal < ent.qNom * 0.25) add('info', 'Equipo muy sobredimensionado: hará ciclos cortos.');
  if (ent.modo === 'frio' && ent.consigna < 20) add('aviso', 'Consigna de frío por debajo de 20 °C: riesgo de hielo en la evaporadora y poco confort.');
  if (ent.modo === 'frio' && ent.consigna > 28) add('info', 'Consigna de frío por encima de 28 °C.');
  if (ent.modo === 'calor' && ent.consigna > 24) add('aviso', 'Consigna de calor por encima de 24 °C: consumo alto.');
  if (ent.modo === 'calor' && ent.tExt < -7) add('aviso', 'Con menos de -7 °C exterior muchos equipos pierden gran parte de su potencia.');
  if (['R-32', 'R-290'].includes(ent.gas)) add('info', `${ent.gas} es inflamable: respetar la carga máxima y la ventilación del local (RSIF / EN 378).`);
  if (ent.apCorte > 45) add('mal', 'Presostato de alta por encima de lo normal para el gas elegido.');
  return v;
}
