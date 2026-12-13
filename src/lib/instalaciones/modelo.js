// Modelo común de la vivienda/local para las instalaciones (calefacción, ventilación, agua, desagüe y gas).
// Las estancias se colocan en una planta esquemática (en metros) que usan los cálculos, los planos 2D y las vistas 3D.

export const TIPOS_ESTANCIA = {
  salon: 'Salón / comedor', dormitorio: 'Dormitorio', cocina: 'Cocina', bano: 'Baño', aseo: 'Aseo',
  pasillo: 'Pasillo / distribuidor', trastero: 'Trastero', lavadero: 'Lavadero', otra: 'Otra estancia',
};
export const T_INTERIOR = { salon: 21, dormitorio: 21, cocina: 20, bano: 24, aseo: 22, pasillo: 19, trastero: 15, lavadero: 18, otra: 20 };
export const HUMEDA = { cocina: true, bano: true, aseo: true, lavadero: true };

export const APARATOS = {
  lavabo: { nombre: 'Lavabo', qAFS: 0.10, qACS: 0.065, ud: 1, dnDesague: 32, dnAgua: 12 },
  bide: { nombre: 'Bidé', qAFS: 0.10, qACS: 0.065, ud: 2, dnDesague: 32, dnAgua: 12 },
  ducha: { nombre: 'Ducha', qAFS: 0.20, qACS: 0.10, ud: 2, dnDesague: 40, dnAgua: 12 },
  banera: { nombre: 'Bañera', qAFS: 0.30, qACS: 0.20, ud: 3, dnDesague: 40, dnAgua: 20 },
  inodoro: { nombre: 'Inodoro (cisterna)', qAFS: 0.10, qACS: 0, ud: 4, dnDesague: 100, dnAgua: 12 },
  fregadero: { nombre: 'Fregadero', qAFS: 0.20, qACS: 0.10, ud: 3, dnDesague: 40, dnAgua: 12 },
  lavavajillas: { nombre: 'Lavavajillas', qAFS: 0.15, qACS: 0.10, ud: 3, dnDesague: 40, dnAgua: 12 },
  lavadora: { nombre: 'Lavadora', qAFS: 0.20, qACS: 0.15, ud: 3, dnDesague: 40, dnAgua: 20 },
  grifo: { nombre: 'Grifo aislado', qAFS: 0.15, qACS: 0, ud: 1, dnDesague: 40, dnAgua: 12 },
};
export const APARATOS_GAS = {
  caldera: { nombre: 'Caldera mixta', kw: 24 }, calentador: { nombre: 'Calentador', kw: 20 },
  cocina: { nombre: 'Cocina / placa', kw: 8 }, estufa: { nombre: 'Estufa / chimenea', kw: 5 }, horno: { nombre: 'Horno', kw: 3 },
};

let _id = 1;
export const nuevaEstancia = (o = {}) => ({
  id: o.id || `e${_id++}${Math.random().toString(36).slice(2, 5)}`, nombre: 'Estancia', tipo: 'otra', largo: 3, ancho: 3, alto: 2.5,
  fachadas: 1, ocupantes: 0, calefaccion: true, aparatos: {}, gas: {}, ...o,
});

export const MODELO_DEF = () => ({
  nombre: 'Vivienda de ejemplo', plantas: 2, planta: 1, ultimaPlanta: true, uso: 'vivienda',
  estancias: [
    nuevaEstancia({ id: 'salon', nombre: 'Salón-comedor', tipo: 'salon', largo: 5, ancho: 4, fachadas: 2, ocupantes: 4 }),
    nuevaEstancia({ id: 'cocina', nombre: 'Cocina', tipo: 'cocina', largo: 3.2, ancho: 2.8, fachadas: 1, aparatos: { fregadero: 1, lavavajillas: 1, lavadora: 1 }, gas: { caldera: 1, cocina: 1 } }),
    nuevaEstancia({ id: 'pasillo', nombre: 'Pasillo', tipo: 'pasillo', largo: 4, ancho: 1.2, fachadas: 0 }),
    nuevaEstancia({ id: 'd1', nombre: 'Dormitorio principal', tipo: 'dormitorio', largo: 4, ancho: 3.2, fachadas: 2, ocupantes: 2 }),
    nuevaEstancia({ id: 'd2', nombre: 'Dormitorio 2', tipo: 'dormitorio', largo: 3.2, ancho: 3, fachadas: 1, ocupantes: 1 }),
    nuevaEstancia({ id: 'd3', nombre: 'Dormitorio 3', tipo: 'dormitorio', largo: 2.8, ancho: 2.8, fachadas: 1, ocupantes: 1 }),
    nuevaEstancia({ id: 'b1', nombre: 'Baño', tipo: 'bano', largo: 2.5, ancho: 2, fachadas: 1, aparatos: { lavabo: 1, ducha: 1, inodoro: 1, bide: 1 } }),
    nuevaEstancia({ id: 'b2', nombre: 'Aseo', tipo: 'aseo', largo: 1.6, ancho: 1.5, fachadas: 0, calefaccion: false, aparatos: { lavabo: 1, inodoro: 1 } }),
  ],
});

export const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
export const r1 = (v) => Math.round(v * 10) / 10;
export const r2 = (v) => Math.round(v * 100) / 100;

/**
 * Coloca las estancias en filas (planta esquemática). Devuelve rectángulos en metros: {id, x, y, w, h}.
 * Cada fila usa el fondo de su estancia más profunda; el pasillo se estira para unir las filas.
 */
export function disponer(estancias) {
  const lista = estancias.map((e) => ({ e, w: Math.max(1, num(e.largo, 3)), h: Math.max(1, num(e.ancho, 3)) }));
  const pasillos = lista.filter((r) => r.e.tipo === 'pasillo'); const resto = lista.filter((r) => r.e.tipo !== 'pasillo');
  // Reparto en dos filas con un pasillo en medio (o en una sola fila si no hay pasillo).
  const totalW = resto.reduce((s, r) => s + r.w, 0); const filas = [[], []]; let acum = 0;
  resto.forEach((r) => { (acum < totalW / 2 || !filas[0].length ? filas[0] : filas[1]).push(r); acum += r.w; });
  if (!filas[1].length) filas.pop();
  const anchoFila = (f) => f.reduce((s, r) => s + r.w, 0); const W = Math.max(...filas.map(anchoFila), 4);
  const rects = []; let y = 0;
  const poner = (f) => { if (!f.length) return; const hFila = Math.max(...f.map((r) => r.h)); let x = 0; const extra = (W - anchoFila(f)) / f.length; f.forEach((r) => { const w = r.w + extra; rects.push({ id: r.e.id, x, y, w, h: hFila, hReal: r.h }); x += w; }); y += hFila; };
  poner(filas[0]);
  pasillos.forEach((r) => { const h = Math.min(Math.max(1.1, r.h), 1.6); rects.push({ id: r.e.id, x: 0, y, w: W, h, hReal: r.h }); y += h; });
  if (filas[1]) poner(filas[1]);
  const Hh = y;
  const centro = (r) => ({ x: r.x + r.w / 2, y: r.h > 2 ? r.y + 0.5 : r.y + r.h / 2 });
  const pas = rects.find((r) => (estancias.find((e) => e.id === r.id) || {}).tipo === 'pasillo');
  const tec = pas ? { x: pas.x + Math.min(1.2, pas.w / 4), y: pas.y + pas.h / 2 } : { x: W / 2, y: Hh / 2 };
  return { rects, ancho: W, alto: Hh, tecnico: tec, centro };
}

/** Recorrido ortogonal (primero en horizontal por el pasillo, luego en vertical) entre dos puntos. */
export const ruta = (a, b) => {
  const pts = [[a.x, a.y]];
  if (Math.abs(a.y - b.y) > 0.05 && Math.abs(a.x - b.x) > 0.05) pts.push([b.x, a.y]);
  pts.push([b.x, b.y]);
  return pts;
};
export const longitudRuta = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]), 0);

export const personasVivienda = (est) => {
  const dorm = est.filter((e) => e.tipo === 'dormitorio').length;
  const t = { 1: 1.5, 2: 3, 3: 4, 4: 5, 5: 6, 6: 6 };
  return dorm === 0 ? Math.max(1, est.reduce((s, e) => s + num(e.ocupantes, 0), 0)) : (t[dorm] || dorm);
};

export function validarModelo(m) {
  const av = [];
  if (!m.estancias.length) av.push('No hay estancias.');
  m.estancias.forEach((e) => { if (num(e.largo) < 0.8 || num(e.ancho) < 0.8) av.push(`«${e.nombre}»: dimensiones demasiado pequeñas.`); });
  return av;
}
