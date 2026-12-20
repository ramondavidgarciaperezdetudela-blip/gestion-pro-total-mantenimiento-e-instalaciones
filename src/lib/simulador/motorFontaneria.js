// Fontanería: acometida, contador, depósito, grupo de presión con vaso, red de consumo y agua caliente sanitaria.
import { limita } from './ciclo.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

const BOMBA = { ok: 1, lento: 0.6, parado: 0 };

export const ENTRADAS_FONT = {
  presionRed: 3.5, llaveGeneral: 'abierta', filtroSucio: 0, deposito0: 80, consumoLmin: 12, consumoAcs: 0.4,
  bombaEstado: 'ok', pArranque: 2.5, pParo: 4.5, presostato: 'ok', vaso: 'ok', flotador: 'ok',
  fugaLh: 0, fugaLugar: 'empotrada', reductora: 3.5,
  tAcsCons: 55, resistencia: 'ok', termostatoAcs: 'ok', recirculacion: 'ok', tFria: 14, acumuladoL: 200,
  redFallo: 'ok', diferencial: 'ok', seta: false, matriz: {},
};
export const OPC_FUGA_AGUA = [['empotrada', 'Tubería empotrada'], ['grifo', 'Grifo que gotea'], ['llave', 'Llave de corte'], ['cisterna', 'Cisterna del inodoro'], ['deposito', 'Depósito o flotador']];

export const ALARMAS_FONT = [
  { id: 'seta', nombre: 'Paro de emergencia', nivel: 'disparo', retardo: 0, parada: ['bomba_pres', 'resistencia'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'sin_alimentacion', nombre: 'Sin tensión en el grupo de presión', nivel: 'disparo', retardo: 0, parada: ['bomba_pres', 'resistencia'], cond: ({ ent }) => ent.redFallo === 'sin_tension', causa: 'No llega corriente a la bomba ni al termo.', revisar: 'Cuadro, térmico, contactor.' },
  { id: 'diferencial', nombre: 'Diferencial disparado', nivel: 'disparo', retardo: 0, enclava: true, parada: ['bomba_pres', 'resistencia'], cond: ({ ent }) => ent.diferencial === 'salta', rearmar: ({ ent }) => ent.diferencial === 'ok', causa: 'Derivación a tierra en la bomba o en la resistencia.', revisar: 'Aislamiento de motor y resistencia.' },
  { id: 'sin_agua_red', nombre: 'Sin agua en la acometida', nivel: 'aviso', retardo: 5, cond: ({ ent, m }) => ent.llaveGeneral === 'cerrada' || m.presionRedEf < 0.3, causa: 'Llave general cerrada o corte de suministro.', revisar: 'Llave de paso, contador y corte de la compañía.' },
  { id: 'deposito_vacio', nombre: 'Depósito vacío: protección de marcha en seco', nivel: 'disparo', retardo: 3, parada: ['bomba_pres'], cond: ({ est }) => est.deposito < 3, causa: 'La bomba no tiene agua que aspirar.', revisar: 'Flotador, llave de entrada, filtro y acometida.' },
  { id: 'rebose', nombre: 'Depósito rebosando: flotador sin cerrar', nivel: 'aviso', retardo: 10, cond: ({ ent }) => ent.flotador === 'no_cierra', causa: 'La llave de flotador no corta la entrada.', revisar: 'Sustituir el flotador.' },
  { id: 'termico_bomba', nombre: 'Térmico de la bomba disparado', nivel: 'disparo', retardo: 3, enclava: true, parada: ['bomba_pres'], cond: ({ ent, m }) => ent.bombaEstado === 'gripada' || m.ciclosH > 220, rearmar: ({ ent, m }) => ent.bombaEstado !== 'gripada' && m.ciclosH <= 220, causa: 'Bomba gripada o demasiados arranques por hora.', revisar: 'Rodamientos, condensador, vaso de expansión.' },
  { id: 'presion_baja', nombre: 'Presión baja en la red (menos de 1,5 bar)', nivel: 'aviso', retardo: 20, cond: ({ m }) => m.presion < 1.5, causa: 'Los grifos altos casi no sacan agua.', revisar: 'Bomba, presostato, filtros obstruidos, fugas grandes.' },
  { id: 'presion_alta', nombre: 'Presión alta (más de 5 bar)', nivel: 'aviso', retardo: 5, cond: ({ m }) => m.presion > 5, causa: 'Riesgo para llaves y termo.', revisar: 'Presostato pegado, reductora mal tarada.' },
  { id: 'ciclos_cortos', nombre: 'Ciclos cortos de la bomba (golpes de arranque)', nivel: 'aviso', retardo: 60, cond: ({ m }) => m.ciclosH > 60, causa: 'Más de 60 arranques por hora: el vaso de expansión no tiene aire.', revisar: 'Precarga del vaso (0,2 bar menos que el arranque) y membrana.' },
  { id: 'fuga', nombre: 'Posible fuga: el contador gira con todo cerrado', nivel: 'aviso', retardo: 120, cond: ({ ent }) => ent.fugaLh > 2, causa: 'Hay consumo continuo sin que nadie use agua.', revisar: 'Cierra todo y mira el contador; cierra llaves por tramos.' },
  { id: 'filtro', nombre: 'Filtro de acometida obstruido', nivel: 'aviso', retardo: 30, cond: ({ ent }) => ent.filtroSucio >= 70, causa: 'El filtro retiene suciedad y baja el caudal.', revisar: 'Limpiar el filtro de entrada.' },
  { id: 'acs_fria', nombre: 'Agua caliente fría (menos de 45 °C)', nivel: 'aviso', retardo: 900, cond: ({ est, ent }) => est.tAcs < 45 && ent.tAcsCons >= 50, causa: 'El termo no calienta lo suficiente.', revisar: 'Resistencia, termostato, nivel del ánodo, consumo excesivo.' },
  { id: 'legionela', nombre: 'Riesgo de legionela: acumulador por debajo de 50 °C', nivel: 'aviso', retardo: 1800, cond: ({ est, ent }) => est.tAcs < 50 && ent.tAcsCons >= 50 && ent.recirculacion !== 'ok', causa: 'Agua tibia y recirculación parada: crece la bacteria.', revisar: 'Subir a 60 °C, tratamiento térmico semanal y bomba de retorno.' },
  { id: 'sobretemp_acs', nombre: 'Termostato de seguridad del termo', nivel: 'disparo', retardo: 0, enclava: true, parada: ['resistencia'], sirena: true, cond: ({ est }) => est.tAcs > 80, rearmar: ({ est }) => est.tAcs < 65, causa: 'El agua supera los 80 °C: termostato de regulación pegado.', revisar: 'Termostato de regulación y válvula de seguridad.' },
];

export function nuevoEstadoFont(ent = ENTRADAS_FONT) { return { t: 0, p: 3.5, deposito: ent.deposito0, bomba: false, arr: [], tAcs: ent.tAcsCons, volCont: 0, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoFont(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_FONT; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const presionRedEf = ent.llaveGeneral === 'cerrada' ? 0 : ent.presionRed * (1 - 0.7 * ent.filtroSucio / 100);
  const bombaOn = !paradas.has('bomba_pres') && ent.redFallo === 'ok';
  const fb = bombaOn ? BOMBA[ent.bombaEstado] ?? 0 : 0;
  const consTot = ent.consumoLmin + ent.consumoAcs + ent.fugaLh / 60;
  const vgas = ent.vaso === 'ok' ? 60 : 1.5;
  const sub = solo ? 0 : Math.max(1, Math.round(dt));
  const h = sub ? dt / sub : 0;
  for (let i = 0; i < sub; i++) {
    const hayAgua = est.deposito > 3;
    const arranca = ent.presostato === 'pegado' ? true : est.p < ent.pArranque;
    const para = ent.presostato === 'abierto' ? true : ent.presostato === 'pegado' ? false : est.p > ent.pParo;
    if (!est.bomba && arranca && fb > 0 && hayAgua) { est.bomba = true; est.arr.push(est.t); }
    if (est.bomba && (para || fb === 0 || !hayAgua)) est.bomba = false;
    const q = est.bomba ? 80 * fb : 0;
    const salida = est.p > 0.1 ? consTot : 0;
    est.p = limita(est.p + h * (q - salida) / 60 * (est.p + 1) / vgas, 0, 9);
    if (est.p < 0.05 && salida > 0) est.p = 0;
    // Depósito: entra de la red (si no hay flotador roto) y sale por la bomba
    const entra = ent.llaveGeneral === 'cerrada' ? 0 : 60 * limita(presionRedEf / 3.5, 0, 1.2) * (est.deposito < 95 || ent.flotador === 'no_cierra' ? 1 : 0);
    est.deposito = limita(est.deposito + h * (entra - (est.bomba ? q : 0)) / 60 / 10, 0, ent.flotador === 'no_cierra' ? 100 : 100);
    // Agua caliente
    const resOn = !paradas.has('resistencia') && ent.resistencia === 'ok' && ent.redFallo === 'ok' && ent.diferencial === 'ok';
    const reg = ent.termostatoAcs === 'pegado' ? true : est.tAcs < ent.tAcsCons - 3 ? true : est.tAcs > ent.tAcsCons ? false : (est.resOn ?? false);
    est.resOn = resOn && reg;
    const qacs = (est.resOn ? 3 : 0) - ent.consumoAcs / 60 * 4.18 * (est.tAcs - ent.tFria) - 0.0035 * (est.tAcs - 20) - (ent.recirculacion === 'ok' ? 0.02 : 0) * (est.tAcs - 20);
    est.tAcs = limita(est.tAcs + h * qacs / (ent.acumuladoL * 4.18), 8, 99);
    est.t += h;
    est.volCont += h * salida / 60;
  }
  const hist1h = est.arr.filter((x) => x > est.t - 3600);
  est.arr = hist1h;
  const horas = Math.max(est.t, 1) / 3600;
  const ciclosH = hist1h.length * (horas < 1 ? 1 / horas : 1);
  const m = { presion: est.p, presionRedEf, deposito: est.deposito, bomba: est.bomba ? 'marcha' : 'parada', bombaEstado: ent.bombaEstado, fb, ciclosH: est.t > 120 ? ciclosH : 0, consTot, tAcs: est.tAcs, resOn: !!est.resOn, volCont: est.volCont, paradas, sirena: false, fugaPPM: 0, I: est.bomba ? 6.5 * fb : 0 };
  if (!solo) actualizarAlarmas(est, defs, { m, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  m.paradas = r.paradas; m.sirena = r.sirena && !est.sirenaSilenciada;
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.p, te: est.tAcs, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return m;
}
export function rearmarFont(est, ent) { const m = pasoFont(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_FONT, { m, ent, est }); }
export function validarFont(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.pArranque >= ent.pParo) add('mal', 'La presión de arranque debe ser menor que la de paro.');
  if (ent.pParo > 5) add('aviso', 'Presión de paro por encima de 5 bar: sobrepasa lo recomendado en vivienda.');
  if (ent.tAcsCons < 55) add('aviso', 'Con acumulador por debajo de 55 °C hay riesgo de legionela (RD 487/2022).');
  return v;
}
