// Alarmas y seguridades del simulador: retardos, enclavamientos con rearme manual y paradas de emergencia.

export const OBJETIVOS = {
  compresor: 'Compresor', vent_cond: 'Ventilador del condensador', vent_evap: 'Ventiladores del evaporador',
  solenoide: 'Válvula solenoide de líquido', resistencias: 'Resistencias de desescarche', ventilador: 'Ventilador de aire',
  compuerta: 'Compuerta motorizada', climatizadora: 'Unidad de climatización',
  bomba_evap: 'Bomba de agua fría', quemador: 'Quemador de la caldera', bomba_circ: 'Circulador de calefacción', electrovalvula: 'Electroválvula de corte de gas', bomba_pres: 'Bomba del grupo de presión', resistencia: 'Resistencia del termo', inversor: 'Inversor fotovoltaico', bomba_solar: 'Bomba del circuito solar', apoyo: 'Apoyo eléctrico del acumulador', bomba_cond: 'Bomba de condensación', torre: 'Ventilador de la torre', valvula_agua: 'Válvula de agua de la batería',
};

/**
 * Cada definición: { id, nombre, nivel: 'disparo'|'aviso'|'info', retardo (s simulados), enclava, parada: [objetivos],
 * sirena, ventEmergencia, cond(ctx, activa), rearmar(ctx) -> bool, causa, revisar }
 */
export function estadoAlarmas() { return {}; }

export function actualizarAlarmas(est, defs, ctx, dt) {
  const nuevas = [];
  for (const d of defs) {
    const e = est.alarmas[d.id] || (est.alarmas[d.id] = { activa: false, cuenta: 0, desde: null });
    const c = !!d.cond(ctx, e.activa);
    if (c) e.cuenta += dt; else if (!(d.enclava && e.activa)) e.cuenta = 0;
    if (!e.activa && c && e.cuenta >= (d.retardo || 0)) {
      e.activa = true; e.desde = est.t; nuevas.push(d);
      est.log.unshift({ t: est.t, id: d.id, texto: `${d.nombre}`, nivel: d.nivel, tipo: 'salta' });
    } else if (e.activa && !c && !d.enclava) {
      e.activa = false; est.log.unshift({ t: est.t, id: d.id, texto: `${d.nombre}: restablecida`, nivel: 'ok', tipo: 'fin' });
    }
  }
  if (est.log.length > 80) est.log.length = 80;
  return nuevas;
}

/** Rearme manual. Una protección enclavada solo se rearma si ya no persiste la causa. */
export function rearmar(est, defs, ctx) {
  const resultado = [];
  for (const d of defs) {
    const e = est.alarmas[d.id];
    if (!e || !e.activa || !d.enclava) continue;
    const sigue = d.rearmar ? !d.rearmar(ctx) : !!d.cond(ctx, false);
    if (sigue) { resultado.push({ id: d.id, ok: false }); est.log.unshift({ t: est.t, id: d.id, texto: `${d.nombre}: no se puede rearmar, persiste la causa`, nivel: 'aviso', tipo: 'noRearme' }); }
    else { e.activa = false; e.cuenta = 0; resultado.push({ id: d.id, ok: true }); est.log.unshift({ t: est.t, id: d.id, texto: `${d.nombre}: rearmada`, nivel: 'ok', tipo: 'rearme' }); }
  }
  return resultado;
}

/** Elementos que quedan parados según las alarmas activas y la matriz de emergencia que haya puesto el usuario. */
export function calcularParadas(est, defs, matriz = {}) {
  const paradas = new Set(); let sirena = false; let ventEmergencia = false;
  for (const d of defs) {
    const e = est.alarmas[d.id];
    if (!e || !e.activa) continue;
    (matriz[d.id] ?? d.parada ?? []).forEach((o) => paradas.add(o));
    if (d.sirena) sirena = true;
    if (d.ventEmergencia) ventEmergencia = true;
  }
  return { paradas, sirena, ventEmergencia };
}

export const activas = (est, defs) => defs.filter((d) => est.alarmas[d.id]?.activa)
  .map((d) => ({ ...d, desde: est.alarmas[d.id].desde }))
  .sort((a, b) => ({ disparo: 0, aviso: 1, info: 2 }[a.nivel] - { disparo: 0, aviso: 1, info: 2 }[b.nivel]));

export const fmtTiempo = (s) => { const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = Math.floor(s % 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
