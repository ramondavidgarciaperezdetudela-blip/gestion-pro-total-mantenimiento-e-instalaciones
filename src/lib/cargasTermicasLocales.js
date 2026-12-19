/**
 * cargasTermicasLocales.js - cargas térmicas por local para la pantalla
 * «Cargas térmicas sobre plano» (CargasTermicasPlano).
 * Funciones puras, sin React ni Base44: se prueban con scripts/test-cargas-termicas.mjs.
 */
// Cálculo simplificado de cargas térmicas por local.
// Verano: transmisión, radiación solar, ventilación (sensible y latente),
// ocupantes (sensible y latente), iluminación y equipos.
// Invierno: transmisión y ventilación, con suplemento por intermitencia.
// Método orientativo para predimensionado; el informe final debe seguir
// el procedimiento completo (RITE, CTE DB-HE, UNE-EN 12831).

// Radiación solar máxima a través de vidrio por orientación, en W/m2 (valores orientativos de verano).
export const RADIACION_SOLAR = { N: 45, NE: 380, E: 500, SE: 420, S: 300, SO: 420, O: 500, NO: 380 };

// Calor por ocupante con actividad ligera (W/persona).
export const OCUPANTE = { sensible: 75, latente: 55 };

// Coeficientes del aire: 0,34 Wh/(m3·K) sensible y 0,83 Wh/(m3·g/kg) latente.
const C_SENSIBLE = 0.34;
const C_LATENTE = 0.83;

export const superficieLocal = (local) => +(local.ancho * local.fondo).toFixed(2);

function transmision(local, dT) {
  const muros = (local.muro?.area ?? 0) * (local.muro?.U ?? 0);
  const cubierta = (local.cubierta?.area ?? 0) * (local.cubierta?.U ?? 0);
  const vidrios = (local.ventanas ?? []).reduce((s, v) => s + v.area * (v.U ?? 2.6), 0);
  return (muros + cubierta + vidrios) * dT;
}

export function cargasVerano(local, cond) {
  if (!local.climatizado) return vacio('verano');
  const dT = cond.verano.ext - cond.verano.int;
  const dW = Math.max(0, cond.verano.wExt - cond.verano.wInt);
  const area = superficieLocal(local);
  const partes = {
    solar: (local.ventanas ?? []).reduce((s, v) => s + v.area * (RADIACION_SOLAR[v.orientacion] ?? 0) * v.g, 0),
    transmision: transmision(local, dT),
    ocupantesSensible: local.ocupantes * OCUPANTE.sensible,
    ventilacionSensible: C_SENSIBLE * local.ventilacion * dT,
    ocupantesLatente: local.ocupantes * OCUPANTE.latente,
    ventilacionLatente: C_LATENTE * local.ventilacion * dW,
    iluminacion: local.iluminacion * area,
    equipos: local.equiposW,
  };
  return resumen('verano', partes, area, ['ocupantesLatente', 'ventilacionLatente']);
}

export function cargasInvierno(local, cond) {
  if (!local.climatizado) return vacio('invierno');
  const dT = cond.invierno.int - cond.invierno.ext;
  const area = superficieLocal(local);
  const base = transmision(local, dT) + C_SENSIBLE * local.ventilacion * dT;
  const partes = {
    transmision: transmision(local, dT),
    ventilacionSensible: C_SENSIBLE * local.ventilacion * dT,
    intermitencia: base * (cond.invierno.suplemento ?? 0),
  };
  return resumen('invierno', partes, area, []);
}

function resumen(estacion, partes, area, latentes) {
  const redondeadas = Object.fromEntries(Object.entries(partes).map(([k, v]) => [k, Math.round(v)]));
  const total = Object.values(redondeadas).reduce((a, b) => a + b, 0);
  const latente = latentes.reduce((s, k) => s + redondeadas[k], 0);
  const sensible = total - latente;
  return {
    estacion,
    partes: redondeadas,
    total,
    sensible,
    latente,
    ratio: area > 0 ? Math.round(total / area) : 0,
    fcs: total > 0 ? +(sensible / total).toFixed(2) : 1,
  };
}

function vacio(estacion) {
  return { estacion, partes: {}, total: 0, sensible: 0, latente: 0, ratio: 0, fcs: 1 };
}

export function cargasProyecto(locales, cond) {
  const filas = locales.map((l) => ({ local: l, verano: cargasVerano(l, cond), invierno: cargasInvierno(l, cond) }));
  const suma = (k) => filas.reduce((s, f) => s + f[k].total, 0);
  const area = locales.reduce((s, l) => s + superficieLocal(l), 0);
  const verano = suma('verano');
  return {
    filas,
    area: +area.toFixed(1),
    verano,
    invierno: suma('invierno'),
    sensibleVerano: filas.reduce((s, f) => s + f.verano.sensible, 0),
    latenteVerano: filas.reduce((s, f) => s + f.verano.latente, 0),
    ratio: area > 0 ? Math.round(verano / area) : 0,
  };
}

// Potencias comerciales habituales (kW) para proponer equipos.
const GAMA_INTERIOR = [2.0, 2.5, 3.5, 5.0, 7.1];
const GAMA_EXTERIOR = [2.5, 3.5, 5.0, 6.8, 8.5, 10.0, 12.5, 14.0];

export function potenciaComercial(w, gama = GAMA_INTERIOR) {
  const kw = w / 1000;
  return gama.find((p) => p >= kw) ?? null;
}

export const potenciaExterior = (w) => potenciaComercial(w, GAMA_EXTERIOR);

// Formato español: coma decimal.
export const kW = (w, dec = 2) => (w / 1000).toFixed(dec).replace('.', ',');
export const num = (n, dec = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
