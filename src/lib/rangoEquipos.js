// Utilidades de los equipos frigoríficos sin dependencias (evita ciclos de importación).

/** Cuántos equipos se recomiendan como mínimo. */
export const MIN_RECOMENDADOS = 5;

/** «-5/+10°C» → { min: -5, max: 10 }. */
export function rangoTemperatura(txt) {
  const m = String(txt || '').match(/(-?\+?\d+(?:[.,]\d+)?)\s*\/\s*(-?\+?\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const a = parseFloat(m[1].replace(',', '.'));
  const b = parseFloat(m[2].replace(',', '.'));
  return { min: Math.min(a, b), max: Math.max(a, b) };
}


/**
 * Los mejores equipos para una carga: siempre al menos `n` (si el catálogo los
 * tiene), de más ajustado a menos. Los que no son del todo adecuados se
 * marcan con `aviso` para que se vea por qué están.
 */
export function elegirEquipos(catalogo, cargaW, tCamara, gas, n = MIN_RECOMENDADOS) {
  const carga = Math.max(cargaW || 0, 1);
  const filas = catalogo.map((e) => {
    const r = rangoTemperatura(e.temp_range);
    const rangoOk = !Number.isFinite(tCamara) || !r || (tCamara >= r.min && tCamara <= r.max);
    const potenciaOk = e.power_kw * 1000 >= carga * 0.9;
    const paralelo = !potenciaOk && e.power_kw * 2000 >= carga * 0.9;
    const ratio = (e.power_kw * 1000) / carga;
    const gasBonus = gas && e.gas === gas ? 0.15 : 0;
    const puntos = (rangoOk ? 0 : 1000) + (potenciaOk ? 0 : paralelo ? 100 : 500)
      + Math.abs(Math.log(potenciaOk ? Math.max(ratio, 1) : ratio)) * 10 - gasBonus;
    const avisos = [];
    if (!rangoOk) avisos.push(`Rango ${e.temp_range} no cubre ${tCamara} °C`);
    if (!potenciaOk) avisos.push(paralelo ? 'Pequeño: montar 2 unidades en paralelo' : 'Potencia insuficiente');
    return { ...e, aviso: avisos.join(' · ') || undefined, _p: puntos };
  });
  filas.sort((a, b) => a._p - b._p);
  return filas.slice(0, n).map(({ _p, ...e }) => e);
}

