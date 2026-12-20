// Calefacción: caldera de gas de condensación, circuito de radiadores con bomba, vaso de expansión y seguridades.
import { limita } from './ciclo.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

const BOMBA = { ok: 1, lento: 0.6, parado: 0 };

export const ENTRADAS_CALEF = {
  tExt: 3, tConsigna: 21, tLocalIni: 14, uaCasa: 0.45, capLocal: 9000,
  potKW: 24, tIda: 65, bombaEstado: 'ok', llavesCerradas: 0, lodos: 0, aireCircuito: 0,
  presionFria: 1.5, vaso: 'ok', fugaAgua: 0, valvulaSeg: 'ok',
  gas: 'ok', ionizacion: 'ok', tiro: 'ok', condensados: 'ok', termostato: 'ok', sondaIdaOffset: 0, termostatoSeg: 'ok',
  redFallo: 'ok', diferencial: 'ok', seta: false, matriz: {},
};

export const ALARMAS_CALEF = [
  { id: 'seta', nombre: 'Paro de emergencia', nivel: 'disparo', retardo: 0, parada: ['quemador', 'bomba_circ'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'sin_alimentacion', nombre: 'Caldera sin tensión', nivel: 'disparo', retardo: 0, parada: ['quemador', 'bomba_circ'], cond: ({ ent }) => ent.redFallo === 'sin_tension', causa: 'No llega 230 V a la caldera.', revisar: 'Cuadro, magnetotérmico, interruptor de la caldera, fusible de la placa.' },
  { id: 'diferencial', nombre: 'Diferencial disparado', nivel: 'disparo', retardo: 0, enclava: true, parada: ['quemador', 'bomba_circ'], cond: ({ ent }) => ent.diferencial === 'salta', rearmar: ({ ent }) => ent.diferencial === 'ok', causa: 'Derivación a tierra en bomba, resistencia o cableado.', revisar: 'Aislamiento de la bomba y del cableado de la caldera.' },
  { id: 'polaridad', nombre: 'Fase y neutro invertidos: no ioniza la llama', nivel: 'disparo', retardo: 0, parada: ['quemador'], cond: ({ ent }) => ent.redFallo === 'fase_neutro', causa: 'La electrónica no detecta la llama si la polaridad está cambiada.', revisar: 'Enchufe o regleta: fase y neutro en su sitio.' },
  { id: 'presion_baja', nombre: 'Presión de agua baja (menos de 0,8 bar)', nivel: 'disparo', retardo: 3, parada: ['quemador'], cond: ({ m }) => m.presion < 0.8, causa: 'Falta agua en el circuito: fuga o vaso de expansión descargado.', revisar: 'Fugas en radiadores, llaves y purgadores; presión del vaso; rellenar.' },
  { id: 'presion_alta', nombre: 'Presión demasiado alta: abre la válvula de seguridad', nivel: 'aviso', retardo: 5, cond: ({ m }) => m.presion > 2.8, causa: 'Con el agua caliente el vaso de expansión no absorbe la dilatación.', revisar: 'Precarga del vaso (1 bar en frío) y membrana.' },
  { id: 'sobretemp', nombre: 'Termostato de seguridad (sobretemperatura)', nivel: 'disparo', retardo: 0, enclava: true, parada: ['quemador'], sirena: true, cond: ({ m }) => m.tCal > 95, rearmar: ({ m }) => m.tCal < 80, causa: 'El agua de la caldera supera los 95 °C.', revisar: 'Bomba parada, llaves cerradas, lodos, aire en el circuito, sonda de ida.' },
  { id: 'sin_llama', nombre: 'Bloqueo: sin llama (no hay ionización)', nivel: 'disparo', retardo: 0, enclava: true, parada: ['quemador'], cond: ({ m, ent }) => m.demanda && (ent.ionizacion === 'fallo' && ent.gas === 'ok' && ent.redFallo === 'ok'), rearmar: ({ ent }) => ent.ionizacion !== 'fallo' && ent.gas === 'ok', causa: 'El quemador enciende, no detecta llama y se bloquea.', revisar: 'Electrodo de ionización, chispa, presión de gas, polaridad.' },
  { id: 'ionizacion_sucia', nombre: 'Electrodo de ionización sucio: llama inestable', nivel: 'aviso', retardo: 30, cond: ({ ent }) => ent.ionizacion === 'sucia', causa: 'Depósitos en el electrodo: apagados intermitentes.', revisar: 'Limpiar el electrodo y la distancia a la llama.' },
  { id: 'sin_gas', nombre: 'Sin gas en la caldera', nivel: 'disparo', retardo: 5, parada: ['quemador'], enclava: true, rearmar: ({ ent }) => ent.gas === 'ok', cond: ({ m, ent }) => m.demanda && ent.gas !== 'ok', causa: 'La llave de gas está cerrada o la presión es muy baja.', revisar: 'Llave de la caldera, contador, regulador, electroválvula.' },
  { id: 'tiro', nombre: 'Presostato de humos: tiro insuficiente', nivel: 'disparo', retardo: 5, enclava: true, parada: ['quemador'], sirena: true, cond: ({ ent }) => ent.tiro === 'obstruido', rearmar: ({ ent }) => ent.tiro === 'ok', causa: 'La evacuación está obstruida o el ventilador de humos falla: riesgo de CO.', revisar: 'Chimenea o tubo de humos, ventilador, presostato, sifón.' },
  { id: 'condensados', nombre: 'Condensados obstruidos', nivel: 'disparo', retardo: 10, parada: ['quemador'], cond: ({ ent }) => ent.condensados === 'obstruido', causa: 'El sifón o el desagüe de condensados está tapado.', revisar: 'Limpiar el sifón y comprobar el desagüe.' },
  { id: 'bomba', nombre: 'Circulador parado: no hay caudal', nivel: 'aviso', retardo: 20, cond: ({ m }) => m.bomba === 'parado' || m.caudalRel < 0.15, causa: 'No circula el agua por los radiadores.', revisar: 'Bomba, condensador, aire, llaves de los radiadores.' },
  { id: 'lodos', nombre: 'Lodos en el circuito: poco caudal y radiadores fríos abajo', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.lodos >= 50, causa: 'Óxido acumulado en radiadores y tuberías.', revisar: 'Limpieza química del circuito y filtro magnético.' },
  { id: 'aire', nombre: 'Aire en el circuito', nivel: 'aviso', retardo: 60, cond: ({ ent }) => ent.aireCircuito >= 40, causa: 'Ruidos y radiadores fríos arriba.', revisar: 'Purgar radiadores y purgador de la caldera.' },
  { id: 'termostato', nombre: 'Termostato ambiente sin respuesta', nivel: 'aviso', retardo: 600, cond: ({ ent, est }) => ent.termostato !== 'ok' && est.tLocal < ent.tConsigna - 3, causa: 'El termostato no da orden de marcha aunque el local esté frío.', revisar: 'Pilas, cableado, bornes y reloj de programación.' },
  { id: 'co', nombre: 'CO alto en el local', nivel: 'disparo', retardo: 5, enclava: true, rearmar: ({ ent }) => ent.tiro === 'ok', parada: ['quemador'], sirena: true, cond: ({ m }) => m.co > 100, causa: 'Mala combustión o evacuación de humos.', revisar: 'Analizar la combustión, tiro y ventilación del local.' },
  { id: 'fuga_agua', nombre: 'Fuga de agua: la presión baja cada día', nivel: 'aviso', retardo: 30, cond: ({ ent }) => ent.fugaAgua > 0.5, causa: 'Pierde agua el circuito.', revisar: 'Racores, válvulas de radiador, purgadores, tuberías empotradas.' },
];

export function nuevoEstadoCalef(ent = ENTRADAS_CALEF) { return { t: 0, tLocal: ent.tLocalIni, tCal: ent.tLocalIni + 6, q: false, perdidoL: 0, intentos: 0, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoCalef(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_CALEF; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const bombaOn = !paradas.has('bomba_circ') && ent.redFallo !== 'sin_tension';
  const bomba = bombaOn ? ent.bombaEstado : 'parado';
  const caudalRel = BOMBA[bomba] * (1 - ent.llavesCerradas / 100) * (1 - 0.6 * ent.lodos / 100) * (1 - 0.35 * ent.aireCircuito / 100);
  const mcp = 1.2 * limita(caudalRel, 0, 1);
  const tLeido = est.tLocal;
  const demanda = ent.termostato === 'abierto' ? false : ent.termostato === 'cortocircuito' ? true : (est.demanda ?? true);
  const tIdaLeida = est.tCal + (ent.sondaIdaOffset || 0);
  const quemOrden = demanda && !paradas.has('quemador');
  const gasOk = ent.gas === 'ok'; const ionOk = ent.ionizacion !== 'fallo';
  const enciende = quemOrden && gasOk && ionOk && ent.redFallo === 'ok';
  const potencia = enciende ? ent.potKW * (ent.ionizacion === 'sucia' ? (Math.floor(est.t / 20) % 2 ? 1 : 0.3) : 1) : 0;
  const eff = mcp > 0.02 ? 1 - Math.exp(-0.9 / mcp) : 0;
  const Qloop = mcp * eff * (est.tCal - est.tLocal) * (1 - 0.4 * ent.aireCircuito / 100);
  const perdidas = ent.uaCasa * (est.tLocal - ent.tExt);
  const presion = Math.max(0, ent.presionFria - 0.05 * est.perdidoL + (ent.vaso === 'ok' ? 0.008 : 0.04) * Math.max(0, est.tCal - 20));
  const co = ent.tiro === 'obstruido' && enciende ? 900 : enciende ? 18 : 3;
  if (!solo) {
    // Termostato modulante: histéresis de la caldera sobre la temperatura de ida
    if (tIdaLeida > ent.tIda + 3) est.q = false; else if (tIdaLeida < ent.tIda - 6) est.q = true;
    const pq = enciende && est.q ? potencia : 0;
    est.tCal = limita(est.tCal + dt * (pq - Qloop - 0.05) / 75, 5, 130);
    est.tLocal = limita(est.tLocal + dt * (Qloop - perdidas) / ent.capLocal, -10, 40);
    if (demanda) { if (est.tLocal > ent.tConsigna + 0.5) est.demanda = false; } else if (est.tLocal < ent.tConsigna - 0.5) est.demanda = true;
    if (est.demanda === undefined) est.demanda = est.tLocal < ent.tConsigna;
    est.perdidoL += ent.fugaAgua * dt / 3600;
    est.pq = pq;
    est.intentos = demanda && !(gasOk && ionOk) ? Math.min(3, est.intentos + dt / 5) : 0;
    est.t += dt;
  }
  const m = { tCal: est.tCal, tLocal: est.tLocal, tRet: est.tCal - (mcp > 0.02 ? Qloop / mcp : 0), presion, bomba, caudalRel, mcp, Qloop, perdidas, quem: (est.pq || 0) > 0, quemOrden, potencia: est.pq || 0, co, demanda,
    intentos: Math.floor(est.intentos), paradas, sirena: false, fugaPPM: 0, tAmb: ent.tExt, rendimiento: est.pq > 0 ? limita(1.06 - 0.0045 * (est.tCal - 30), 0.8, 1.06) : 0 };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.tLocal, te: est.tCal, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarCalef(est, ent) { const m = pasoCalef(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_CALEF, { m, ent, est }); }
export function validarCalef(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.tIda > 75) add('aviso', 'Con ida por encima de 75 °C la caldera de condensación no condensa y pierde rendimiento.');
  if (ent.presionFria < 1) add('mal', 'Presión en frío por debajo de 1 bar: la caldera se bloqueará.');
  if (ent.presionFria > 2) add('aviso', 'Presión en frío alta: con el calor abrirá la válvula de seguridad.');
  if (ent.potKW < ent.uaCasa * (ent.tConsigna + 5)) add('aviso', 'La potencia de la caldera es corta para la pérdida de la casa con ese frío.');
  return v;
}
