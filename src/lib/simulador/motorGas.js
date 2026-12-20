// Instalación receptora de gas natural: acometida, regulador, contador, llave, electroválvula de corte, aparatos, detector y ventilación.
import { limita } from './ciclo.js';
import { actualizarAlarmas, calcularParadas, rearmar as rearmarAlarmas } from './alarmas.js';

export const ENTRADAS_GAS = {
  presionRed: 22, regulador: 'ok', llaveGeneral: 'abierta', diametro: 100, volumen: 45, ventilacionPct: 100,
  fugaLh: 0, fugaLugar: 'enlace', cocina: true, caldera: true, calentador: false, tiroCaldera: 'ok',
  termopar: 'ok', electrovalvula: 'ok', detector: 'ok', diferencial: 'ok', redFallo: 'ok', seta: false, matriz: {},
};
export const OPC_FUGA_GAS = [['enlace', 'Enlace flexible de la cocina'], ['llave', 'Llave de aparato'], ['contador', 'Racores del contador'], ['empotrada', 'Tubería empotrada'], ['regulador', 'Membrana del regulador']];

export const ALARMAS_GAS = [
  { id: 'seta', nombre: 'Paro de emergencia', nivel: 'disparo', retardo: 0, parada: ['electrovalvula'], sirena: true, cond: ({ ent }) => ent.seta, causa: 'Seta pulsada.', revisar: 'Comprobar el motivo y rearmar.' },
  { id: 'sin_alimentacion', nombre: 'Sin tensión: la electroválvula normalmente cerrada corta el gas', nivel: 'disparo', retardo: 0, parada: ['electrovalvula'], cond: ({ ent }) => ent.redFallo === 'sin_tension', causa: 'Sin 230 V el detector y la electroválvula no funcionan.', revisar: 'Cuadro y diferencial.' },
  { id: 'gas_aviso', nombre: 'Gas en el ambiente: más del 10 % del LIE', nivel: 'aviso', retardo: 0, cond: ({ m }) => m.lie > 10, causa: 'Hay una fuga de gas.', revisar: 'Ventilar, no accionar interruptores y localizar la fuga con detector y espuma.' },
  { id: 'gas_corte', nombre: 'Corte automático de gas: más del 20 % del LIE', nivel: 'disparo', retardo: 0, enclava: true, parada: ['electrovalvula'], sirena: true, ventEmergencia: true, cond: ({ m }) => m.lie > 20, rearmar: ({ m }) => m.lie < 5, causa: 'El detector manda cerrar la electroválvula.', revisar: 'Localizar y reparar la fuga, ventilar y rearmar.' },
  { id: 'co_aviso', nombre: 'CO alto: más de 35 ppm', nivel: 'aviso', retardo: 5, cond: ({ m }) => m.co > 35, causa: 'Combustión incompleta de un aparato.', revisar: 'Ventilación, tiro y estado de los quemadores.' },
  { id: 'co_alto', nombre: 'CO peligroso: más de 100 ppm', nivel: 'disparo', retardo: 0, enclava: true, rearmar: ({ m }) => m.co < 35, parada: ['electrovalvula'], sirena: true, cond: ({ m }) => m.co > 100, causa: 'Riesgo de intoxicación.', revisar: 'Evacuar, ventilar y revisar cada aparato.' },
  { id: 'presion_baja', nombre: 'Presión de gas baja en los aparatos', nivel: 'aviso', retardo: 10, cond: ({ m, ent }) => ent.llaveGeneral === 'abierta' && !m.cierre && m.presionApar < 17, causa: 'Llegan menos de 17 mbar: llamas pequeñas y apagados.', revisar: 'Regulador, tubería de poco diámetro, llaves a medio cerrar, red.' },
  { id: 'presion_alta', nombre: 'Presión de gas alta (regulador bloqueado)', nivel: 'disparo', retardo: 0, enclava: true, parada: ['electrovalvula'], sirena: true, cond: ({ m }) => m.presionApar > 30, rearmar: ({ ent }) => ent.regulador !== 'bloqueado_alto', causa: 'El regulador no reduce la presión: llamas largas y riesgo de fuga.', revisar: 'Sustituir el regulador y revisar los aparatos.' },
  { id: 'sin_gas', nombre: 'Sin suministro de gas', nivel: 'aviso', retardo: 5, cond: ({ m, ent }) => ent.llaveGeneral === 'cerrada' || (!m.cierre && m.presionApar < 4), causa: 'Llave general cerrada o red sin presión.', revisar: 'Llave de contador y de acometida, corte de la distribuidora.' },
  { id: 'detector_averiado', nombre: 'Detector de gas averiado', nivel: 'aviso', retardo: 10, cond: ({ ent }) => ent.detector !== 'ok', causa: 'No avisa aunque haya gas.', revisar: 'Sustituir el detector, comprobar caducidad del sensor.' },
  { id: 'electrovalvula_no_cierra', nombre: 'La electroválvula no cierra', nivel: 'aviso', retardo: 20, cond: ({ ent, m }) => ent.electrovalvula === 'no_cierra' && m.ordenCierre, causa: 'Hay orden de cierre pero sigue pasando gas.', revisar: 'Sustituir la electroválvula.' },
  { id: 'estanqueidad', nombre: 'Caída de presión en la prueba de estanqueidad', nivel: 'info', retardo: 0, cond: ({ m }) => m.caidaPrueba > 0.5, causa: 'La instalación pierde presión: hay fuga.', revisar: 'Prueba por tramos y espuma en cada unión.' },
  { id: 'termopar', nombre: 'Seguridad de llama de la cocina (termopar)', nivel: 'aviso', retardo: 5, cond: ({ ent }) => ent.termopar === 'fallo' && ent.cocina, causa: 'El quemador se apaga al soltar el mando y deja pasar gas sin llama.', revisar: 'Termopar, electroválvula de la cocina.' },
  { id: 'tiro', nombre: 'Mal tiro del calentador o la caldera de cámara abierta', nivel: 'aviso', retardo: 10, cond: ({ ent }) => ent.tiroCaldera === 'obstruido' && (ent.caldera || ent.calentador), causa: 'Los humos vuelven al local.', revisar: 'Conducto de evacuación, rejillas y pruebas de tiro.' },
];

export function nuevoEstadoGas() { return { t: 0, lie: 0, co: 0, cierre: false, alarmas: {}, log: [], hist: [], ultHist: -999, sirenaSilenciada: false }; }

export function pasoGas(est, ent, dt, { solo = false } = {}) {
  const defs = ALARMAS_GAS; const { paradas } = calcularParadas(est, defs, ent.matriz);
  const cierre = paradas.has('electrovalvula') && ent.electrovalvula !== 'no_cierra';
  const tapada = ent.llaveGeneral === 'cerrada' || cierre || ent.electrovalvula === 'no_abre';
  const preReg = ent.regulador === 'bloqueado_alto' ? 55 : ent.regulador === 'baja' ? 12 : ent.presionRed;
  const consumoKW = (ent.cocina ? 6 : 0) + (ent.caldera ? 24 : 0) + (ent.calentador ? 20 : 0);
  const perdidaTub = consumoKW * 0.12 * Math.pow(100 / Math.max(30, ent.diametro), 2.2);
  const presionApar = tapada ? 0 : Math.max(0, preReg - perdidaTub);
  const fugaEf = tapada ? 0 : ent.fugaLh;
  const caidaPrueba = ent.fugaLh > 0 ? Math.min(20, ent.fugaLh * 0.35 + 0.4) : 0;
  const ach = 0.2 + 3.2 * limita(ent.ventilacionPct, 0, 100) / 100;
  const lieSat = 100;
  const aparatosGas = presionApar > 8 && !tapada;
  const coRate = (aparatosGas ? ((ent.caldera ? 1 : 0) * (ent.tiroCaldera === 'obstruido' ? 70 : 0.3) + (ent.calentador ? 1 : 0) * (ent.tiroCaldera === 'obstruido' ? 90 : 0.6) + (ent.cocina ? 0.8 : 0)) : 0) * (1 + (100 - ent.ventilacionPct) / 40);
  if (!solo) {
    const m3h = fugaEf / 1000; // m³/h de gas
    est.lie = limita(est.lie + dt * ((m3h / ent.volumen * 100 / 4.4 * 100) - ach * est.lie) / 3600, 0, lieSat);
    est.co = limita(est.co + dt * (coRate * 6 - ach * est.co) / 3600 * 1.5, 0, 800);
    est.t += dt;
  }
  const m = { lie: est.lie, co: est.co, presionApar, preReg, caidaPrueba, cierre, tapada, consumoKW, ach, ordenCierre: paradas.has('electrovalvula'), fugaEf, paradas, sirena: false, fugaPPM: 0, detOk: ent.detector === 'ok' };
  // Un detector averiado no ve el gas: no actúa la alarma de corte
  if (ent.detector !== 'ok') { m.lieVisto = 0; } else m.lieVisto = est.lie;
  const mm = { ...m, lie: m.lieVisto, lieReal: est.lie };
  if (!solo) actualizarAlarmas(est, defs, { m: mm, ent, est }, dt);
  const r = calcularParadas(est, defs, ent.matriz);
  mm.paradas = r.paradas; mm.sirena = r.sirena && !est.sirenaSilenciada; mm.ventEmergencia = r.ventEmergencia;
  mm.cierre = r.paradas.has('electrovalvula') && ent.electrovalvula !== 'no_cierra';
  if (!solo && est.t - est.ultHist >= 20) { est.ultHist = est.t; est.hist.push({ t: est.t, tCam: est.lie, te: est.co, pAlta: 0, pBaja: 0 }); if (est.hist.length > 360) est.hist.shift(); }
  return mm;
}
export function rearmarGas(est, ent) { const m = pasoGas(est, ent, 0, { solo: true }); return rearmarAlarmas(est, ALARMAS_GAS, { m, ent, est }); }
export function validarGas(ent) {
  const v = []; const add = (nivel, texto) => v.push({ nivel, texto });
  if (ent.ventilacionPct < 40) add('aviso', 'Poca ventilación: el CO y el gas se acumulan (UNE 60670 exige rejillas de ventilación).');
  if (ent.diametro < 60) add('aviso', 'Tubería de poco diámetro: los aparatos reciben poca presión.');
  if (ent.calentador && ent.tiroCaldera === 'obstruido') add('mal', 'Calentador con evacuación obstruida: riesgo de intoxicación por CO.');
  return v;
}
