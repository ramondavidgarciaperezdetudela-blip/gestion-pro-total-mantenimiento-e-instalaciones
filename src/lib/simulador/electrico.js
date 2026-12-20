// Parte eléctrica y de fugas común a los simuladores: red (mono o trifásica), fallos de fase, tensión, diferencial,
// cables de mando entre unidades, apertura de la válvula de expansión y fugas de refrigerante.
import { limita } from './ciclo.js';

export const ENTRADAS_ELEC = {
  alimentacion: 'trifasica', tensionPct: 100, redFallo: 'ok', releFases: true, diferencial: 'ok',
  cableMando: 'ok', cableVentEvap: 'ok',
  aperturaTXV: 100, fugaCircuito: 0, fugaLugar: 'evaporador',
};

export const OPC_ALIMENTACION = [['trifasica', 'Trifásica 400 V'], ['monofasica', 'Monofásica 230 V']];
export const OPC_RED = [['ok', 'Sin fallo'], ['falta_R', 'Falta la fase R (L1)'], ['falta_S', 'Falta la fase S (L2)'], ['falta_T', 'Falta la fase T (L3)'],
  ['secuencia', 'Secuencia de fases invertida'], ['neutro', 'Neutro cortado'], ['sin_tension', 'Sin tensión (corte general)']];
export const OPC_MANDO = [['ok', 'Correcto'], ['cortado', 'Cortado (el termostato no llega a la condensadora)'], ['cortocircuito', 'En cortocircuito (funde el fusible de mando)']];
export const OPC_FUGA_LUGAR = [['evaporador', 'Evaporador (dentro de la sala)'], ['condensador', 'Condensador (en el exterior)'], ['soldadura', 'Soldadura de la línea'], ['schrader', 'Válvula de servicio (obús Schrader)'], ['visor', 'Junta del visor o del filtro']];
const LUGAR_EN_SALA = new Set(['evaporador', 'visor']);

/** Qué le hace a la unidad exterior la red que le llega. */
export function efectoRed(ent) {
  const tri = ent.alimentacion !== 'monofasica';
  const f = ent.redFallo || 'ok';
  const V = ent.tensionPct ?? 100;
  const r = { tri, motor: 'ok', faltaFase: false, invertida: false, sinTension: false, noArranca: false, rendF: 1, fI: 1, tensionFuera: V < 90 || V > 108, V };
  if (f === 'sin_tension' || f === 'neutro') r.sinTension = true;
  else if (tri && (f === 'falta_R' || f === 'falta_S' || f === 'falta_T')) { r.motor = 'monofasico'; r.faltaFase = true; }
  else if (tri && f === 'secuencia') { r.invertida = true; r.rendF = 0.4; r.fI = 0.7; }
  else if (!tri && f === 'falta_R') r.sinTension = true;
  if (V < 75) r.noArranca = true;
  else if (V < 90) { r.rendF *= Math.pow(V / 100, 1.5); r.fI *= 100 / V; }
  else if (V > 108) r.fI *= 1 + (V - 108) / 100 * 1.6;
  return r;
}

/** Obstrucción añadida e inundación según la apertura de la válvula de expansión (100 % = bien ajustada). */
export function efectoTXV(ent) {
  const a = limita(ent.aperturaTXV ?? 100, 10, 160);
  return { cierre: a < 100 ? limita((100 - a) / 100 * 0.9, 0, 0.9) : 0, inundacion: a > 100 ? limita((a - 100) / 60, 0, 1) : 0 };
}

/** Pérdida acumulada de carga (en % de la carga) y ppm que llegan a la sala. */
export function avanzaFuga(est, ent, dt) {
  est.perdido = Math.min(ent.carga ?? 100, (est.perdido || 0) + (ent.fugaCircuito || 0) * dt / 3600);
}
export const cargaEfectiva = (est, ent) => Math.max(0, (ent.carga ?? 100) - (est.perdido || 0));
export function ppmFuga(est, ent) {
  const extra = LUGAR_EN_SALA.has(ent.fugaLugar) && (est.perdido || 0) > 0 ? Math.min(3000, est.perdido * 70) : 0;
  return (ent.fugaPPM || 0) + extra;
}

/** Alarmas eléctricas y de fugas que se añaden a las de cada sistema. `n` indica los objetivos que existen. */
export function alarmasElectricas(todos, { mando = true } = {}) {
  const l = [
    { id: 'sin_alimentacion', nombre: 'Sin tensión en la unidad exterior', nivel: 'disparo', retardo: 0, parada: todos,
      cond: ({ m }) => m.red.sinTension, causa: 'No llega tensión a la condensadora: falta una fase o el neutro, o se ha cortado la línea.', revisar: 'Medir tensión en el interruptor general, en los bornes del contactor y en la regleta de la unidad.' },
    { id: 'diferencial', nombre: 'Diferencial disparado (derivación a tierra)', nivel: 'disparo', retardo: 0, enclava: true, parada: todos,
      cond: ({ ent }) => ent.diferencial === 'salta', rearmar: ({ ent }) => ent.diferencial !== 'salta',
      causa: 'Hay una derivación a tierra en algún elemento de la instalación.', revisar: 'Medir aislamiento con megóhmetro: bobinado del compresor, resistencias, motores de ventiladores, cables.' },
    { id: 'secuencia_fases', nombre: 'Relé de fases: secuencia incorrecta', nivel: 'disparo', retardo: 2, enclava: true, parada: ['compresor'],
      cond: ({ m, ent, est }) => ent.releFases && m.red.invertida && est.pedido, rearmar: ({ m }) => !m.red.invertida,
      causa: 'Las fases llegan al compresor en orden contrario: un scroll girando al revés no comprime.', revisar: 'Intercambiar dos fases en la entrada y comprobar el sentido de giro con el manómetro de baja.' },
    { id: 'tension_fuera', nombre: 'Tensión de red fuera de rango', nivel: 'aviso', retardo: 10,
      cond: ({ m }) => m.red.tensionFuera, causa: 'La tensión está por debajo del 90 % o por encima del 108 % de la nominal.', revisar: 'Medir tensión con el equipo en marcha, sección del cable y caída de tensión.' },
    { id: 'mando_cortado', nombre: 'Orden de marcha que no llega a la condensadora', nivel: 'aviso', retardo: 120,
      cond: ({ ent, est }) => ent.cableMando === 'cortado' && est.pedido, causa: 'El termostato pide frío pero la señal no llega por el cable entre unidades.', revisar: 'Continuidad del cable de mando, regleta y bornes entre la unidad interior y la exterior.' },
    { id: 'fusible_mando', nombre: 'Fusible del circuito de mando fundido', nivel: 'disparo', retardo: 0, enclava: true, parada: ['compresor', 'solenoide', 'resistencias'],
      cond: ({ ent }) => ent.cableMando === 'cortocircuito', rearmar: ({ ent }) => ent.cableMando !== 'cortocircuito',
      causa: 'Un cortocircuito en el cable entre unidades ha fundido el fusible de mando.', revisar: 'Buscar el tramo pelado o aplastado del cable, cambiar el fusible solo después de reparar.' },
    { id: 'fuga_circuito', nombre: 'Pérdida de refrigerante en el circuito', nivel: 'aviso', retardo: 30,
      cond: ({ ent }) => ent.fugaCircuito > 0, causa: 'La carga baja con el tiempo: hay una fuga.', revisar: 'Detector electrónico, espuma jabonosa, prueba de estanquidad con nitrógeno.' },
  ];
  return mando ? l : l.filter((a) => a.id !== 'mando_cortado' && a.id !== 'fusible_mando');
}
