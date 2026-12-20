// Ciclo frigorífico de compresión de una etapa, resuelto en régimen casi estacionario.
// Sirve para cámaras (el foco frío es el aire de la cámara) y para clima (aire del local, o el exterior en calor).
// No pretende sustituir al catálogo del fabricante: da tendencias coherentes (presiones, recalentamiento,
// subenfriamiento, temperatura de descarga, corriente) para ver qué pasa cuando algo se desajusta.
import { presionSaturacion, temperaturaSaturacion, ATM } from '../saturacion.js';

export const limita = (v, a, b) => Math.min(b, Math.max(a, v));
const T_MIN = -50; const T_MAX = 68;

/** Presión absoluta (bar) a una temperatura de saturación, sin salirse de la tabla del gas. */
export function pAbs(gas, t, punto = 'rocio') {
  const p = presionSaturacion(gas, limita(t, T_MIN, T_MAX), punto);
  if (p != null) return p;
  for (let k = 1; k < 30; k++) { const q = presionSaturacion(gas, limita(t, T_MIN + k, T_MAX - k), punto); if (q != null) return q; }
  return ATM;
}
export function tSat(gas, pAbsBar, punto = 'rocio') {
  const t = temperaturaSaturacion(gas, Math.max(0.2, pAbsBar), punto);
  return t == null ? 0 : t;
}

/**
 * @param {object} p
 *  gas, tFuente (°C del aire que se enfría), tSumidero (°C del aire/agua que recibe el calor),
 *  UAe, UAc (kW/K), qRef, wRef (kW a las condiciones de referencia teRef/tcRef), rend (0-1),
 *  carga (% de la carga correcta), obstruccion (0-1), shAjuste (K), fe, fc (0-1, caudal de aire efectivo),
 *  hielo (0-1), suciedad (0-1), incond (bar), marcha ('ok'|'parado'|'gripado'|'motor_quemado'|'monofasico')
 */
export function resolverCiclo(p) {
  const { gas, tFuente, tSumidero } = p;
  const teRef = p.teRef ?? -10; const tcRef = p.tcRef ?? 40;
  const carga = p.carga ?? 100;
  const starve = limita(Math.max((100 - carga) / 35, p.obstruccion ?? 0), 0, 1);
  const over = limita(Math.max((carga - 100) / 40, p.inundacion ?? 0), 0, 1);
  const rend = limita(p.rend ?? 1, 0.05, 1.1);
  const girando = p.marcha === 'ok' || p.marcha === 'monofasico';
  const fMono = p.marcha === 'monofasico' ? 0.35 : 1;
  const UAe = p.UAe * limita(p.fe ?? 1, 0.02, 1.2) * (1 - 0.7 * (p.hielo ?? 0));
  const UAc = p.UAc * limita(p.fc ?? 1, 0.02, 1.2) * (1 - 0.7 * (p.suciedad ?? 0)) * (1 - 0.35 * over);

  const r = { gas, marcha: girando, starve, over };
  if (!girando) {
    // Parado: las presiones se igualan hacia la temperatura ambiente del lado caliente.
    const te = tFuente * 0.3 + tSumidero * 0.7;
    r.Te = te; r.Tc = te; r.Q = 0; r.W = 0;
    r.pAltaAbs = pAbs(gas, te) + (p.incond ?? 0); r.pBajaAbs = pAbs(gas, te);
    r.SH = 0; r.SC = 0; r.Td = te; r.ratio = 1; r.pBaja = r.pBajaAbs - ATM; r.pAlta = r.pAltaAbs - ATM;
    return r;
  }
  let Tc = tSumidero + 12; let Te = tFuente - 8; let Q = 0; let W = 0;
  for (let it = 0; it < 30; it++) {
    const qc = (te) => p.qRef * rend * fMono * Math.exp(0.055 * (te - teRef)) * (1 - 0.011 * (Tc - tcRef)) * (1 - 0.65 * starve);
    let lo = tFuente - 60; let hi = tFuente - 0.05;
    for (let k = 0; k < 40; k++) { // la raíz de UAe·(Tf-Te) = qc(Te)
      const mid = (lo + hi) / 2; const f = UAe * (tFuente - mid) - Math.max(0, qc(mid));
      if (f > 0) lo = mid; else hi = mid;
    }
    Te = limita((lo + hi) / 2, T_MIN + 3, tFuente - 0.05); Q = Math.max(0, qc(Te));
    const ratioTent = pAbs(gas, Tc) / pAbs(gas, Te);
    W = p.wRef * Math.pow(Math.max(1, ratioTent) / (p.ratioRef ?? 5), 0.5) * (0.55 + 0.45 * limita(Q / p.qRef, 0, 1.6)) * (1 + (1 - rend) * 0.3);
    const Tc2 = limita(tSumidero + (Q + W) / UAc, tSumidero + 1, T_MAX);
    if (Math.abs(Tc2 - Tc) < 0.02) { Tc = Tc2; break; }
    Tc = Tc2;
  }
  // Evaporador mal alimentado: el compresor lo vacía y la presión de aspiración cae más de lo que da el balance de calor.
  const TeP = Math.max(T_MIN + 3, Te - 6 * starve);
  r.Te = TeP; r.Tc = Tc; r.Q = Q; r.W = W;
  r.pAltaAbs = pAbs(gas, Tc) + (p.incond ?? 0); r.pBajaAbs = pAbs(gas, TeP);
  r.pAlta = r.pAltaAbs - ATM; r.pBaja = r.pBajaAbs - ATM;
  r.ratio = r.pAltaAbs / Math.max(0.3, pAbs(gas, Te));
  const shAj = p.shAjuste ?? 7;
  r.SH = Math.max(0.2, shAj * (1 - over * 1.4) + 28 * starve);
  r.SC = Math.max(0, 5 - (100 - Math.min(100, carga)) * 0.2 + over * 26);
  r.Td = Tc + 22 + 1.5 * r.SH + 4 * (r.ratio - 3);
  return r;
}
