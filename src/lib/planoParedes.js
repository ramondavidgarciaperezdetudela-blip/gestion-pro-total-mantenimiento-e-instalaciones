// Tipos de pared y ajuste de medidas de una pared ya dibujada.

export const MATERIALES_PARED = [
  { id: 'ladrillo_visto', etiqueta: 'Ladrillo visto', color: '#dc2626', espesor_mm: 115, textura: 'ladrillo' },
  { id: 'ladrillo', etiqueta: 'Ladrillo (revestido)', color: '#ea580c', espesor_mm: 110, textura: 'ladrillo' },
  { id: 'bloque_visto', etiqueta: 'Bloque de hormigón visto', color: '#64748b', espesor_mm: 200, textura: 'bloque' },
  { id: 'bloque_hormigon', etiqueta: 'Bloque de hormigón', color: '#475569', espesor_mm: 200, textura: 'bloque' },
  { id: 'hormigon', etiqueta: 'Hormigón armado', color: '#1f2937', espesor_mm: 200 },
  { id: 'cemento', etiqueta: 'Cemento / mortero', color: '#a16207', espesor_mm: 150 },
  { id: 'yeso', etiqueta: 'Yeso / tabique de yeso', color: '#f5f5f4', espesor_mm: 70 },
  { id: 'pladur', etiqueta: 'Pladur', color: '#a78bfa', espesor_mm: 78 },
  { id: 'panel_sandwich', etiqueta: 'Panel sándwich (cámara)', color: '#38bdf8', espesor_mm: 80 },
  { id: 'madera', etiqueta: 'Madera', color: '#92400e', espesor_mm: 80 },
  { id: 'cristal', etiqueta: 'Cristal', color: '#22d3ee', espesor_mm: 20 },
  { id: 'otro', etiqueta: 'Otro', color: '#94a3b8', espesor_mm: 100 },
];

/** Cámara de aire: hueco entre dos hojas. Espesor por defecto 50 mm. */
export const tieneCamaraAire = (w) => !!w?.camara_aire;
export const grosorCamaraAire = (w) => { const v = Number(w?.camara_aire_mm); return Number.isFinite(v) && v > 0 ? v : 50; };

export const materialDe = (w) => MATERIALES_PARED.find((x) => x.id === w?.material) || null;

/** Espesor en metros: el que tenga la pared, el de su material o 0,10 m. */
export function espesorPared(w) {
  const e = Number(w?.espesor_mm);
  const aire = tieneCamaraAire(w) ? grosorCamaraAire(w) : 0;
  if (Number.isFinite(e) && e > 0) return (e + (w?.espesor_incluye_aire ? 0 : aire)) / 1000;
  const mat = materialDe(w);
  return ((mat ? mat.espesor_mm : 100) + aire) / 1000;
}

/** Longitud en metros. */
export const largoPared = (w, scale) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / scale;

/**
 * Cambia el largo de una pared moviendo su extremo final en su misma dirección.
 * Las paredes encadenadas que empezaban o acababan en ese punto lo siguen, para
 * que el contorno no se abra. Devuelve la nueva lista de paredes.
 */
export function cambiarLargoPared(walls, id, largoM, scale) {
  const w = walls.find((x) => x.id === id);
  if (!w || !(largoM > 0) || w.room_id) return walls;
  const actual = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  if (actual < 0.0001) return walls;
  const k = (largoM * scale) / actual;
  const nx = w.x1 + (w.x2 - w.x1) * k, ny = w.y1 + (w.y2 - w.y1) * k;
  const cerca = (x, y) => Math.hypot(x - w.x2, y - w.y2) < 1;
  return walls.map((p) => {
    if (p.id === id) return { ...p, x2: nx, y2: ny };
    if (p.room_id) return p;
    const o = { ...p };
    if (cerca(p.x1, p.y1)) { o.x1 = nx; o.y1 = ny; }
    if (cerca(p.x2, p.y2)) { o.x2 = nx; o.y2 = ny; }
    return o;
  });
}
