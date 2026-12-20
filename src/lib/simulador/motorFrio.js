// Simulador de una cámara frigorífica: ciclo, cámara, desescarche, protecciones y paradas de emergencia.
import { resolverCiclo, limita } from './ciclo.js';
import { ENTRADAS_ELEC, efectoRed, efectoTXV, avanzaFuga, cargaEfectiva, ppmFuga, alarmasElectricas } from './electrico.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const GASES_FRIO = ['R-404A', 'R-448A', 'R-449A', 'R-134a', 'R-407F', 'R-290', 'R-507A', 'R-744'];

export const ENTRADAS_FRIO = {
  gas: 'R-404A', tAmb: 32, tConsigna: -20, tIni: -12, difTermostato: 2, cargaTermica: 1.0, capTermica: 800, puerta: false, descarcheCadaH: 8,
  qRef: 3.5, wRef: 1.6, inom: 3.4, ith: 4.2, rendimiento: 100, compEstado: 'ok', aceite: 100,
  condFan: 'ok', suciedad: 0, incond: 0, evapFan: 'ok',
  carga: 100, shAjuste: 7, obstruccionTXV: 0, filtroSec: 0, solenoide: true,
  apCorte: 26, bpCorte: 0.2, bpDif: 0.8, aceiteMin: 0.65, tDescargaMax: 130, alarmaAlta: 6, alarmaBaja: 5, alarmaPuertaMin: 3,
  fugaPPM: 0, fugaUmbral: 500, seta: false, matriz: {},
  // Elementos que pueden fallar y que antes no se podían tocar
  resistencias: 'ok', sondaDesc: 'ok', sondaOffset: 0, contactor: 'ok',
  ...ENTRADAS_ELEC,
};

const FAN = { ok: 1, lento: 0.55, parado: 0.1 };
const ES_PARADO = (v) => v === 'parado';

export const ALARMAS_FRIO = [
  { id: 'seta', nombre: 'Parada de emergencia (seta pulsada)', nivel: 'disparo', retardo: 0, parada: ['compresor', 'vent_cond', 'vent_evap', 'solenoide', 'resistencias'], sirena: true,
    cond: ({ ent }) => ent.seta, causa: 'Se ha pulsado la seta de emergencia del cuadro.', revisar: 'Comprobar el motivo y rearmar la seta.' },
  { id: 'fuga_gas', nombre: 'Detector de fugas: refrigerante en sala', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor', 'solenoide', 'resistencias'], sirena: true, ventEmergencia: true,
    cond: ({ m, ent }) => m.fugaPPM >= ent.fugaUmbral, rearmar: ({ m, ent }) => m.fugaPPM < ent.fugaUmbral * 0.5,
    causa: 'La concentración de gas supera el umbral del detector.', revisar: 'Ventilar la sala, localizar la fuga con detector electrónico antes de rearmar.' },
  { id: 'falta_fase', nombre: 'Relé de fases: falta de fase o secuencia', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent, est }) => (ent.compEstado === 'falta_fase' || (ent.releFases && m.red.faltaFase)) && est.pedido, rearmar: ({ m, ent }) => ent.compEstado !== 'falta_fase' && !m.red.faltaFase,
    causa: 'Falta una fase en la alimentación del compresor.', revisar: 'Medir tensión en cada fase, fusibles, contactor y bornes.' },
  { id: 'presostato_alta', nombre: 'Presostato de alta presión disparado', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.pAlta >= ent.apCorte, rearmar: ({ m, ent }) => m.pAlta < ent.apCorte - 3,
    causa: 'La presión de alta ha llegado al valor de corte.', revisar: 'Ventilador del condensador, suciedad de la batería, incondensables, exceso de carga.' },
  { id: 'presostato_baja', nombre: 'Presostato de baja presión', nivel: 'disparo', retardo: 6, parada: ['compresor'],
    cond: ({ m, ent, est }, act) => (est.marcha && m.pBaja <= ent.bpCorte) || (act && m.pBaja < ent.bpCorte + ent.bpDif),
    causa: 'La presión de aspiración ha bajado del valor de corte.', revisar: 'Falta de gas, válvula obstruida, filtro secador, ventilador del evaporador, hielo.' },
  { id: 'presostato_aceite', nombre: 'Presostato diferencial de aceite', nivel: 'disparo', retardo: 120, enclava: true, parada: ['compresor'],
    cond: ({ m, ent, est }) => est.marcha && m.difAceite < ent.aceiteMin, rearmar: ({ ent }) => ent.aceite >= 50,
    causa: 'La presión de aceite es insuficiente para lubricar el compresor.', revisar: 'Nivel de aceite, bomba, filtro de aceite, dilución por refrigerante.' },
  { id: 'termico_compresor', nombre: 'Térmico del compresor disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.I > ent.ith, rearmar: ({ ent, m }) => ent.compEstado !== 'gripado' && ent.compEstado !== 'falta_fase' && !m.red.faltaFase && m.I0 <= ent.ith,
    causa: 'La intensidad supera el ajuste del térmico.', revisar: 'Compresor gripado, falta de fase, alta presión, tensión baja, ajuste del térmico.' },
  { id: 'fallo_motor', nombre: 'Fallo del motor del compresor', nivel: 'disparo', retardo: 5, enclava: true, parada: ['compresor'],
    cond: ({ ent, est }) => ent.compEstado === 'motor_quemado' && est.pedido, rearmar: ({ ent }) => ent.compEstado !== 'motor_quemado',
    causa: 'El contactor cierra y no circula corriente: bobinado abierto o quemado.', revisar: 'Medir resistencia y aislamiento del bobinado; sustituir el compresor si está quemado.' },
  { id: 'descarga_alta', nombre: 'Temperatura de descarga excesiva', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
    cond: ({ m, ent }) => m.Td >= ent.tDescargaMax, rearmar: ({ m, ent }) => m.Td < ent.tDescargaMax - 20,
    causa: 'La descarga supera el máximo admisible del aceite.', revisar: 'Falta de gas, relación de compresión alta, recalentamiento excesivo, condensador sucio.' },
  { id: 'golpe_liquido', nombre: 'Riesgo de golpe de líquido', nivel: 'aviso', retardo: 30,
    cond: ({ m, est }) => est.marcha && m.SH < 1.5, causa: 'El recalentamiento es casi nulo: puede llegar líquido al compresor.', revisar: 'Reglar la válvula de expansión, ventilador del evaporador, exceso de carga.' },
  { id: 'falta_gas', nombre: 'Posible falta de refrigerante', nivel: 'aviso', retardo: 60,
    cond: ({ m, est }) => est.marcha && m.SH > 18 && m.SC < 1.5, causa: 'Recalentamiento alto y subenfriamiento casi nulo.', revisar: 'Buscar fugas, visor de líquido con burbujas, completar carga.' },
  { id: 'vent_evap', nombre: 'Ventilador del evaporador parado', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ES_PARADO(ent.evapFan) || ent.cableVentEvap === 'cortado', causa: 'No hay circulación de aire por el evaporador.', revisar: 'Motor, condensador de arranque, aspas, protección térmica.' },
  { id: 'vent_cond', nombre: 'Ventilador del condensador parado', nivel: 'aviso', retardo: 5,
    cond: ({ ent }) => ES_PARADO(ent.condFan), causa: 'El condensador no evacua el calor.', revisar: 'Motor, regulador de velocidad, presostato de ventilador.' },
  { id: 'camara_alta', nombre: 'Temperatura de cámara alta', nivel: 'aviso', retardo: 600, sirena: true,
    cond: ({ est, ent }) => est.tCam > ent.tConsigna + ent.alarmaAlta, causa: 'La cámara está por encima del margen de alarma.', revisar: 'Capacidad del equipo, puerta, desescarche, carga térmica.' },
  { id: 'camara_baja', nombre: 'Temperatura de cámara demasiado baja', nivel: 'aviso', retardo: 300, sirena: true,
    cond: ({ est, ent }) => est.tCam < ent.tConsigna - ent.alarmaBaja, causa: 'Riesgo de congelación del producto o termostato descalibrado.', revisar: 'Sonda de termostato, contactor pegado.' },
  { id: 'puerta', nombre: 'Puerta de cámara abierta', nivel: 'aviso', retardo: 0, parada: ['vent_evap'],
    cond: ({ ent, est }) => ent.puerta && est.puertaSeg >= ent.alarmaPuertaMin * 60, causa: 'La puerta lleva abierta más del tiempo permitido.', revisar: 'Cerrar la puerta, comprobar el cierre y la cortina.' },
  { id: 'hielo', nombre: 'Evaporador con exceso de hielo', nivel: 'aviso', retardo: 0,
    cond: ({ est }) => est.hielo > 0.6, causa: 'El hielo tapa la batería y reduce el caudal de aire.', revisar: 'Desescarche, resistencias, sonda de fin de desescarche.' },
  { id: 'cond_alta', nombre: 'Condensación alta', nivel: 'aviso', retardo: 20,
    cond: ({ m, ent }) => m.Tc - ent.tAmb > 22, causa: 'La temperatura de condensación está muy por encima del aire.', revisar: 'Batería sucia, ventilador, incondensables, exceso de carga.' },
  { id: 'filtro_sec', nombre: 'Filtro secador obstruido', nivel: 'aviso', retardo: 10,
    cond: ({ ent }) => ent.filtroSec >= 40, causa: 'Caída de temperatura en el filtro y líquido que se evapora antes de la válvula.', revisar: 'Medir ΔT entre entrada y salida del filtro y sustituirlo.' },
  { id: 'incond', nombre: 'Posibles incondensables (aire en el circuito)', nivel: 'aviso', retardo: 10,
    cond: ({ ent }) => ent.incond >= 1.5, causa: 'Presión de alta superior a la de saturación a la temperatura de condensación.', revisar: 'Recuperar gas, hacer vacío y recargar.' },
  { id: 'resist_quemadas', nombre: 'Resistencias de desescarche sin calentar', nivel: 'aviso', retardo: 90,
    cond: ({ ent, est }) => est.desc.activo && ent.resistencias === 'quemadas', causa: 'Durante el desescarche el hielo no se funde: las resistencias no consumen.', revisar: 'Medir resistencia (ohmios) y consumo de cada una, contactor de desescarche, fusibles.' },
  { id: 'desc_largo', nombre: 'Desescarche demasiado largo (terminó por tiempo)', nivel: 'aviso', retardo: 0,
    cond: ({ est }) => est.desc.largo, causa: 'El desescarche no ha terminado por temperatura: sonda de fin averiada o resistencias insuficientes.', revisar: 'Sonda de fin de desescarche, resistencias, reloj de desescarche.' },
  { id: 'sin_arranque', nombre: 'Orden de marcha pero el compresor no arranca (contactor)', nivel: 'aviso', retardo: 240,
    cond: ({ ent, est }) => est.pedido && ent.contactor === 'abierto', causa: 'El termostato pide frío pero el contactor no cierra.', revisar: 'Bobina del contactor, contactos, circuito de mando y seguridades en serie.' },
  { id: 'contactor_pegado', nombre: 'Compresor que no para (contactor pegado)', nivel: 'aviso', retardo: 600,
    cond: ({ ent, est }) => ent.contactor === 'pegado' && est.marcha && est.tCam < ent.tConsigna - 2, causa: 'La cámara baja por debajo de la consigna y el compresor sigue en marcha.', revisar: 'Contactos soldados del contactor; cortar la alimentación y sustituirlo.' },
  { id: 'desescarche', nombre: 'Desescarche en curso', nivel: 'info', retardo: 0, parada: [],
    cond: ({ est }) => est.desc.activo, causa: 'Fase de desescarche programada.', revisar: '' },
  ...alarmasElectricas(['compresor', 'vent_cond', 'vent_evap', 'solenoide', 'resistencias']),
];

export function nuevoEstadoFrio(ent = ENTRADAS_FRIO) {
  return { t: 0, perdido: 0, tCam: ent.tIni, hielo: 0, marcha: false, pedido: false, sinMarcha: 999, puertaSeg: 0, alarmas: {}, log: [], hist: [], ultHist: -999,
    desc: { activo: false, desdeUlt: 0, manual: false, durada: 0, largo: false }, sirenaSilenciada: false };
}

/** Variables físicas con lo que hay ahora (sin avanzar el tiempo). */
function fisica(est, ent, paradas, marchaFisica) {
  const evapFan = paradas.has('vent_evap') || est.desc.activo || ent.cableVentEvap === 'cortado' ? 'parado' : ent.evapFan;
  const condFan = paradas.has('vent_cond') ? 'parado' : ent.condFan;
  const txv = efectoTXV(ent); const red = efectoRed(ent);
  const obst = limita(Math.max(ent.obstruccionTXV, ent.filtroSec * 0.6) / 100 + txv.cierre, 0, 1) + (ent.solenoide && !paradas.has('solenoide') ? 0 : 1);
  const c = resolverCiclo({
    gas: ent.gas, tFuente: est.tCam, tSumidero: ent.tAmb, UAe: 0.2 * ent.qRef / 3.5, UAc: 0.25 * ent.qRef / 3.5, qRef: ent.qRef, wRef: ent.wRef, ratioRef: 5,
    rend: ent.rendimiento / 100 * red.rendF, carga: cargaEfectiva(est, ent), inundacion: txv.inundacion, obstruccion: limita(obst, 0, 1), shAjuste: ent.shAjuste,
    fe: FAN[evapFan], fc: FAN[condFan], hielo: est.hielo, suciedad: ent.suciedad / 100, incond: ent.incond, marcha: marchaFisica,
  });
  return { c, evapFan, condFan };
}

export function pasoFrio(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_FRIO;
  const { paradas, sirena, ventEmergencia } = calcularParadas(est, defs, ent.matriz);
  // Desescarche (por reloj o manual)
  if (!solo) {
    est.desc.desdeUlt += dt;
    if (!est.desc.activo && (est.desc.manual || est.desc.desdeUlt >= ent.descarcheCadaH * 3600) && !paradas.has('compresor_bloq')) { est.desc.activo = true; est.desc.manual = false; est.desc.durada = 0; est.log.unshift({ t: est.t, texto: 'Comienza el desescarche', nivel: 'info', tipo: 'info' }); }
    if (est.desc.activo) {
      const resistOk = ent.resistencias === 'ok' && !paradas.has('resistencias');
      est.desc.durada += dt; est.hielo = Math.max(0, est.hielo - dt * (resistOk ? 1 / 1200 : 1 / 24000));
      const finPorTemp = est.hielo <= 0 && ent.sondaDesc === 'ok' && est.desc.durada > 420;
      const finPorTiempo = est.desc.durada >= 2400 || (est.hielo <= 0 && est.desc.durada > 420 && ent.sondaDesc !== 'ok' && est.desc.durada >= 1500);
      if (finPorTemp || finPorTiempo) { est.desc.largo = !finPorTemp; est.desc.activo = false; est.desc.desdeUlt = 0; est.log.unshift({ t: est.t, texto: finPorTemp ? 'Fin del desescarche' : 'Fin del desescarche por tiempo máximo', nivel: finPorTemp ? 'info' : 'aviso', tipo: 'info' }); }
    }
  }
  // Termostato con histéresis y retardo anticorto
  const puedeArrancar = !paradas.has('compresor') && !est.desc.activo;
  let quiere = est.pedido;
  const tLeida = est.tCam + (ent.sondaOffset || 0);
  if (tLeida > ent.tConsigna + ent.difTermostato) quiere = true; else if (tLeida < ent.tConsigna) quiere = false;
  est.pedido = quiere && !est.desc.activo;
  const quedaPegado = ent.contactor === 'pegado' && !paradas.has('compresor') && !est.desc.activo;
  const red = efectoRed(ent);
  const sinMando = ent.cableMando !== 'ok' || red.noArranca || red.sinTension;
  const marcha = ent.contactor === 'abierto' || sinMando ? false : (quedaPegado || (est.pedido && puedeArrancar && (est.marcha || est.sinMarcha >= 180)));
  const estadoMotor = ent.compEstado === 'ok' ? red.motor : ent.compEstado === 'falta_fase' ? 'monofasico' : ent.compEstado;
  const marchaFisica = marcha ? estadoMotor : 'parado';
  const { c, evapFan, condFan } = fisica(est, ent, paradas, marchaFisica);
  if (!solo) {
    est.marcha = marcha; est.sinMarcha = marcha ? 0 : est.sinMarcha + dt; avanzaFuga(est, ent, dt);
    const resist = est.desc.activo && !paradas.has('resistencias') && ent.resistencias === 'ok';
    const carga = ent.cargaTermica + (ent.puerta ? 2.5 : 0) + (evapFan !== 'parado' ? 0.25 : 0) + (resist ? 0.8 : 0);
    est.tCam = limita(est.tCam + dt * (carga - c.Q) / ent.capTermica, -45, ent.tAmb + 8);
    if (marcha && c.Te < -1 && evapFan !== 'parado') est.hielo = Math.min(1, est.hielo + dt * 2.5e-5 * (1 + (ent.puerta ? 2 : 0)));
    est.puertaSeg = ent.puerta ? est.puertaSeg + dt : 0;
    est.t += dt;
  }
  const I0 = c.W > 0 ? ent.inom * c.W / ent.wRef * red.fI : 0;
  const I = marchaFisica === 'gripado' ? ent.inom * 5 : marchaFisica === 'motor_quemado' ? 0 : marchaFisica === 'monofasico' ? I0 * 2.6 : I0;
  const difAceite = marcha ? 3.2 * limita((ent.aceite - 15) / 70, 0, 1) : 0;
  const m = {
    ...c, red, fugaPPM: ppmFuga(est, ent), cargaEf: cargaEfectiva(est, ent), I, I0, difAceite, tCam: est.tCam, hielo: est.hielo, evapFan, condFan, marcha: est.marcha, pedido: est.pedido,
    desescarche: est.desc.activo, descDurada: est.desc.durada, SHok: c.SH, dtCond: c.Tc - ent.tAmb, dtFiltro: ent.filtroSec * 0.08, cargaTermicaTotal: ent.cargaTermica,
    paradas, sirena: sirena && !est.sirenaSilenciada, ventEmergencia,
  };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  else { /* lectura sin avanzar */ }
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada; m.ventEmergencia = r.ventEmergencia;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.tCam, te: c.Te, pAlta: c.pAlta, pBaja: c.pBaja }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}

export function rearmarFrio(est, ent) {
  const m = pasoFrio(est, ent, 0, { solo: true });
  return rearmarAlarmas(est, ALARMAS_FRIO, { m, ent, est });
}

/** Avisos sobre los propios datos introducidos (antes de que ocurra nada en el circuito). */
export function validarFrio(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ith < ent.inom) add('mal', `El térmico (${ent.ith} A) está por debajo de la intensidad nominal (${ent.inom} A): saltará al arrancar.`);
  else if (ent.ith > ent.inom * 1.4) add('aviso', `El térmico (${ent.ith} A) está muy por encima de la nominal (${ent.inom} A): no protegerá el motor.`);
  if (ent.apCorte < 14) add('aviso', 'El presostato de alta está muy bajo: cortará con calor ambiente.');
  if (ent.apCorte > 30) add('mal', 'El presostato de alta supera lo habitual de un circuito de baja temperatura: comprobar la presión máxima de diseño.');
  if (ent.bpCorte < 0) add('aviso', 'El presostato de baja corta en vacío: no protegerá frente a entradas de aire.');
  if (ent.tConsigna > 5 && ent.gas === 'R-404A') add('info', 'Consigna de conservación en positivo con R-404A: lo normal es otro gas de menor PCA.');
  if (ent.tConsigna < -25 && ent.qRef < ent.cargaTermica * 3) add('aviso', 'Compresor justo para la carga a temperatura muy baja.');
  if (ent.qRef * 0.35 < ent.cargaTermica) add('aviso', `A la temperatura de trabajo el compresor da menos potencia que la carga térmica (${ent.cargaTermica} kW): no llegará a consigna.`);
  if (ent.shAjuste < 4 || ent.shAjuste > 12) add('aviso', `Recalentamiento ajustado a ${ent.shAjuste} K: lo normal es entre 4 y 10 K.`);
  if (ent.difTermostato < 1) add('aviso', 'Diferencial del termostato menor de 1 K: provocará ciclos cortos.');
  if (ent.descarcheCadaH > 24) add('aviso', 'Desescarche muy espaciado: se acumulará hielo.');
  if (ent.tAmb > 45) add('aviso', 'Temperatura ambiente fuera de lo habitual para un condensador de aire.');
  return v;
}
