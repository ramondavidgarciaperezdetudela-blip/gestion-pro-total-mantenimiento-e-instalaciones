/**
 * planoCad.js — herramientas de dibujo tipo CAD para el editor de planos.
 *
 * Sin React ni DOM: solo geometría, para poder comprobarla aparte.
 * Todo va en PÍXELES del plano (como paredes y equipos); `scale` = px por metro.
 *
 * Una forma CAD es un elemento del plano con type 'cad':
 *   datos.forma = 'linea' | 'polilinea' | 'rect' | 'arco' | 'circulo'
 *   datos.points = [{x,y}, …]   (absolutos)
 *   linea: 2 puntos · polilinea: n puntos (+ datos.cerrada) · rect: 4 esquinas
 *   arco: 3 puntos (inicio, punto intermedio, fin) · circulo: centro + punto del borde
 * `cat` decide la capa (frío, ventilación, eléctrico, seguridad, estructura).
 */

export const FORMAS_CAD = ['linea', 'polilinea', 'rect', 'arco', 'circulo'];
export const NOMBRE_FORMA = { linea: 'Línea', polilinea: 'Polilínea', rect: 'Rectángulo', arco: 'Arco', circulo: 'Círculo' };
export const esCad = (el) => !!el && el.type === 'cad' && Array.isArray(el.datos?.points);

const r3 = (n) => Math.round(n * 1000) / 1000;
const pt = (x, y) => ({ x: r3(x), y: r3(y) });

/** Elemento CAD nuevo. */
export function crearFormaCad(forma, puntos, { cat = 'estructura', color = '#7C3AED', id, cerrada } = {}) {
  let pts = puntos.map((p) => pt(p.x, p.y));
  if (forma === 'rect' && pts.length >= 2) {
    const [a, b] = pts;
    pts = [pt(a.x, a.y), pt(b.x, a.y), pt(b.x, b.y), pt(a.x, b.y)];
  }
  return {
    id: id || (globalThis.crypto?.randomUUID?.() ?? `cad-${Math.random().toString(36).slice(2)}`),
    type: 'cad', cat, label: NOMBRE_FORMA[forma] || 'Forma', glyph: '', color,
    datos: { forma, points: pts, ...(forma === 'rect' ? { cerrada: true } : cerrada ? { cerrada: true } : {}) },
    x: pts[0]?.x ?? 0, y: pts[0]?.y ?? 0, w_m: 0.2, h_m: 0.2, qty: 1,
  };
}

// ── Arco por tres puntos ───────────────────────────────────────────────────

/** Centro, radio y ángulos de la circunferencia por tres puntos; null si están alineados. */
export function arcoPorTresPuntos(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-9) return null;
  const a2 = a.x ** 2 + a.y ** 2, b2 = b.x ** 2 + b.y ** 2, c2 = c.x ** 2 + c.y ** 2;
  const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  const radio = Math.hypot(a.x - cx, a.y - cy);
  const ang = (p) => Math.atan2(p.y - cy, p.x - cx);
  const a0 = ang(a), am = ang(b), a1 = ang(c);
  // Sentido: el que pasa por el punto intermedio.
  const norm = (v) => ((v % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const ccw = norm(am - a0) < norm(a1 - a0);
  const barrido = ccw ? norm(a1 - a0) : -norm(a0 - a1);
  return { cx, cy, radio, a0, a1, barrido, ccw };
}

/** Puntos de un arco (por 3 puntos) para dibujarlo o exportarlo. */
export function discretizarArco(a, b, c, pasos = 32) {
  const g = arcoPorTresPuntos(a, b, c);
  if (!g) return [a, c];
  const out = [];
  for (let i = 0; i <= pasos; i++) {
    const t = g.a0 + (g.barrido * i) / pasos;
    out.push({ x: g.cx + Math.cos(t) * g.radio, y: g.cy + Math.sin(t) * g.radio });
  }
  return out;
}

export function discretizarCirculo(c, borde, pasos = 48) {
  const r = Math.hypot(borde.x - c.x, borde.y - c.y);
  const out = [];
  for (let i = 0; i < pasos; i++) {
    const t = (2 * Math.PI * i) / pasos;
    out.push({ x: c.x + Math.cos(t) * r, y: c.y + Math.sin(t) * r });
  }
  return out;
}

/** Trazado de la forma como lista de puntos (curvas ya discretizadas) y si va cerrada. */
export function trazadoCad(el) {
  const { forma, points: p = [], cerrada } = el.datos || {};
  if (forma === 'arco' && p.length >= 3) return { pts: discretizarArco(p[0], p[1], p[2]), cerrada: false };
  if (forma === 'circulo' && p.length >= 2) return { pts: discretizarCirculo(p[0], p[1]), cerrada: true };
  return { pts: p, cerrada: !!cerrada || forma === 'rect' };
}

/** Segmentos [a,b] de la forma. */
export function segmentosCad(el) {
  const { pts, cerrada } = trazadoCad(el);
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) out.push([pts[i], pts[i + 1]]);
  if (cerrada && pts.length > 2) out.push([pts[pts.length - 1], pts[0]]);
  return out;
}

/** Longitud (m) del perímetro de la forma. */
export function longitudCad(el, scale = 50) {
  return segmentosCad(el).reduce((s, [a, b]) => s + Math.hypot(b.x - a.x, b.y - a.y), 0) / scale;
}

/** Superficie (m²) si la forma es cerrada; 0 si no. */
export function areaCad(el, scale = 50) {
  const { pts, cerrada } = trazadoCad(el);
  if (!cerrada || pts.length < 3) return 0;
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
  return Math.abs(s) / 2 / (scale * scale);
}

// ── Imán a objetos (extremo, punto medio, centro, perpendicular, intersección) ─

/** Puntos de imán de las formas CAD: vértices, medios y centros de arco/círculo. */
export function puntosImanCad(elements = []) {
  const out = [];
  for (const el of elements) {
    if (!esCad(el)) continue;
    const p = el.datos.points;
    if (el.datos.forma === 'circulo') { out.push({ x: p[0].x, y: p[0].y, tipo: 'centro' }); continue; }
    if (el.datos.forma === 'arco') {
      const g = arcoPorTresPuntos(p[0], p[1], p[2]);
      if (g) out.push({ x: g.cx, y: g.cy, tipo: 'centro' });
      out.push({ ...pt(p[0].x, p[0].y), tipo: 'extremo' }, { ...pt(p[2].x, p[2].y), tipo: 'extremo' });
      continue;
    }
    for (const q of p) out.push({ x: q.x, y: q.y, tipo: 'extremo' });
    for (const [a, b] of segmentosCad(el)) out.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, tipo: 'medio' });
  }
  return out;
}

/** Pie de la perpendicular desde `p` al segmento ab (limitado al segmento), con su distancia. */
export function pieSegmento(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  if (!l2) return { x: a.x, y: a.y, d: Math.hypot(p.x - a.x, p.y - a.y), t: 0 };
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  const x = a.x + t * dx, y = a.y + t * dy;
  return { x, y, d: Math.hypot(p.x - x, p.y - y), t };
}

/** Intersección de dos segmentos (o null). */
export function interseccion(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
  const den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den;
  const u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a.x + t * r.x, y: a.y + t * r.y };
}

/**
 * Imán CAD completo: primero puntos de objeto (extremo/medio/centro), luego intersecciones y,
 * si no hay nada, perpendicular al segmento más próximo. `radio` en píxeles del plano.
 * @param segmentos lista de [a,b] (paredes + formas CAD)
 * @param puntos puntos ya imantables (paredes, formas…)
 */
export function imanCad(p, { puntos = [], segmentos = [], radio = 12 } = {}) {
  let mejor = null, d2 = radio * radio;
  for (const q of puntos) {
    const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
    if (d <= d2) { d2 = d; mejor = { x: q.x, y: q.y, tipo: q.tipo }; }
  }
  if (mejor) return mejor;
  // Intersecciones (limitadas para no ahogar el ratón con planos enormes).
  const cerca = segmentos.filter(([a, b]) => pieSegmento(p, a, b).d <= radio * 3).slice(0, 40);
  for (let i = 0; i < cerca.length; i++) {
    for (let j = i + 1; j < cerca.length; j++) {
      const x = interseccion(cerca[i][0], cerca[i][1], cerca[j][0], cerca[j][1]);
      if (x && Math.hypot(x.x - p.x, x.y - p.y) <= radio) return { x: x.x, y: x.y, tipo: 'interseccion' };
    }
  }
  let mp = null, dm = radio;
  for (const [a, b] of cerca) {
    const f = pieSegmento(p, a, b);
    if (f.d <= dm) { dm = f.d; mp = { x: f.x, y: f.y, tipo: 'perpendicular' }; }
  }
  return mp;
}

/** Segmentos de las paredes y de las formas CAD (para el imán). */
export function segmentosImanes(walls = [], elements = []) {
  const s = walls.map((w) => [{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]);
  for (const el of elements) if (esCad(el)) s.push(...segmentosCad(el));
  return s;
}

/** Fuerza el ángulo a múltiplos de `paso` grados respecto a `desde` (modo ortogonal, tecla Mayús). */
export function ortogonal(desde, p, paso = 45) {
  const dx = p.x - desde.x, dy = p.y - desde.y;
  const l = Math.hypot(dx, dy);
  const a = Math.round(Math.atan2(dy, dx) / ((paso * Math.PI) / 180)) * ((paso * Math.PI) / 180);
  return { x: desde.x + Math.cos(a) * l, y: desde.y + Math.sin(a) * l };
}

// ── Edición: mover, copiar, girar, simetría, escala, matriz ───────────────

const mapPts = (el, f) => {
  const points = el.datos.points.map((q) => pt(...Object.values(f(q))));
  return { ...el, datos: { ...el.datos, points }, x: points[0].x, y: points[0].y };
};

/** Mueve cualquier elemento (también cotas y trazos, que llevan puntos propios). */
export function trasladarElemento(el, dx, dy) {
  if (esCad(el)) return mapPts(el, (q) => ({ x: q.x + dx, y: q.y + dy }));
  if (el.type === 'trazo' && el.datos?.points) {
    const points = el.datos.points.map((q) => pt(q.x + dx, q.y + dy));
    return { ...el, datos: { ...el.datos, points }, x: el.x + dx, y: el.y + dy };
  }
  if (el.type === 'cota') {
    return { ...el, x: el.x + dx, y: el.y + dy, datos: { ...el.datos, x2: (el.datos?.x2 ?? el.x) + dx, y2: (el.datos?.y2 ?? el.y) + dy } };
  }
  return { ...el, x: r3(el.x + dx), y: r3(el.y + dy) };
}

export function trasladarPared(w, dx, dy) {
  return { ...w, x1: r3(w.x1 + dx), y1: r3(w.y1 + dy), x2: r3(w.x2 + dx), y2: r3(w.y2 + dy) };
}

const rot = (p, c, a) => {
  const cos = Math.cos(a), sin = Math.sin(a);
  return { x: c.x + (p.x - c.x) * cos - (p.y - c.y) * sin, y: c.y + (p.x - c.x) * sin + (p.y - c.y) * cos };
};

/** Gira `grados` (sentido de las agujas del reloj en pantalla) alrededor de `c`. */
export function girarElemento(el, grados, c) {
  const a = (grados * Math.PI) / 180;
  if (esCad(el)) return mapPts(el, (q) => rot(q, c, a));
  if (el.type === 'trazo' && el.datos?.points) {
    const points = el.datos.points.map((q) => { const o = rot(q, c, a); return pt(o.x, o.y); });
    return { ...el, datos: { ...el.datos, points }, x: points[0].x, y: points[0].y };
  }
  if (el.type === 'cota') {
    const o1 = rot({ x: el.x, y: el.y }, c, a), o2 = rot({ x: el.datos?.x2 ?? el.x, y: el.datos?.y2 ?? el.y }, c, a);
    return { ...el, x: r3(o1.x), y: r3(o1.y), datos: { ...el.datos, x2: r3(o2.x), y2: r3(o2.y) } };
  }
  const o = rot({ x: el.x, y: el.y }, c, a);
  return { ...el, x: r3(o.x), y: r3(o.y), rot: (((Number(el.rot) || 0) + grados) % 360 + 360) % 360 };
}

export function girarPared(w, grados, c) {
  const a = (grados * Math.PI) / 180;
  const p = rot({ x: w.x1, y: w.y1 }, c, a), q = rot({ x: w.x2, y: w.y2 }, c, a);
  return { ...w, x1: r3(p.x), y1: r3(p.y), x2: r3(q.x), y2: r3(q.y) };
}

/** Simetría respecto al eje que pasa por `e1`–`e2`. */
export function reflejarPunto(p, e1, e2) {
  const dx = e2.x - e1.x, dy = e2.y - e1.y, l2 = dx * dx + dy * dy;
  if (!l2) return { ...p };
  const t = ((p.x - e1.x) * dx + (p.y - e1.y) * dy) / l2;
  const fx = e1.x + t * dx, fy = e1.y + t * dy;
  return { x: 2 * fx - p.x, y: 2 * fy - p.y };
}

export function reflejarElemento(el, e1, e2) {
  if (esCad(el)) return mapPts(el, (q) => reflejarPunto(q, e1, e2));
  if (el.type === 'trazo' && el.datos?.points) {
    const points = el.datos.points.map((q) => { const o = reflejarPunto(q, e1, e2); return pt(o.x, o.y); });
    return { ...el, datos: { ...el.datos, points }, x: points[0].x, y: points[0].y };
  }
  if (el.type === 'cota') {
    const o1 = reflejarPunto({ x: el.x, y: el.y }, e1, e2), o2 = reflejarPunto({ x: el.datos?.x2 ?? el.x, y: el.datos?.y2 ?? el.y }, e1, e2);
    return { ...el, x: r3(o1.x), y: r3(o1.y), datos: { ...el.datos, x2: r3(o2.x), y2: r3(o2.y) } };
  }
  const o = reflejarPunto({ x: el.x, y: el.y }, e1, e2);
  // Un equipo reflejado: se voltea y el giro cambia según el eje.
  const ejeGrados = (Math.atan2(e2.y - e1.y, e2.x - e1.x) * 180) / Math.PI;
  const nuevoRot = ((2 * ejeGrados - (Number(el.rot) || 0)) % 360 + 360) % 360;
  return { ...el, x: r3(o.x), y: r3(o.y), rot: nuevoRot, flip_x: !el.flip_x };
}

export function reflejarPared(w, e1, e2) {
  const p = reflejarPunto({ x: w.x1, y: w.y1 }, e1, e2), q = reflejarPunto({ x: w.x2, y: w.y2 }, e1, e2);
  return { ...w, x1: r3(p.x), y1: r3(p.y), x2: r3(q.x), y2: r3(q.y) };
}

/** Escala `f` la forma CAD respecto a `c`. */
export function escalarElemento(el, f, c) {
  if (esCad(el)) return mapPts(el, (q) => ({ x: c.x + (q.x - c.x) * f, y: c.y + (q.y - c.y) * f }));
  return { ...el, w_m: r3((el.w_m || 0.5) * f), h_m: r3((el.h_m || 0.5) * f) };
}

/** Matriz rectangular de copias (sin la original): filas×columnas con separación dx, dy en píxeles. */
export function matrizRectangular(items, filas, columnas, dx, dy, nuevoId, trasladar = trasladarElemento) {
  const out = [];
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      if (f === 0 && c === 0) continue;
      for (const it of items) out.push({ ...trasladar(it, c * dx, f * dy), id: nuevoId() });
    }
  }
  return out;
}

/** Matriz polar: `n` copias en total (incluida la original) alrededor de `c` repartidas en `total` grados. */
export function matrizPolar(items, n, total, c, nuevoId, girar = girarElemento) {
  const out = [];
  const paso = total >= 360 ? total / n : total / Math.max(1, n - 1);
  for (let i = 1; i < n; i++) for (const it of items) out.push({ ...girar(it, paso * i, c), id: nuevoId() });
  return out;
}

/** Copia con id nuevo y desplazada. */
export function copiarElemento(el, dx, dy, nuevoId) {
  return { ...trasladarElemento(el, dx, dy), id: nuevoId() };
}

// ── Medir ──────────────────────────────────────────────────────────────────

/** Distancia (m), ángulo (grados, 0 = derecha, positivo hacia arriba) y componentes entre dos puntos. */
export function medirEntre(a, b, scale = 50) {
  const dx = (b.x - a.x) / scale, dy = (b.y - a.y) / scale;
  const ang = (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI;
  return { distancia: Math.hypot(dx, dy), angulo: (ang + 360) % 360, dx: Math.abs(dx), dy: Math.abs(dy) };
}

// ── Cotas automáticas ──────────────────────────────────────────────────────

/** Elemento cota (el mismo que dibuja la herramienta Cota) entre dos puntos. */
export function crearCota(a, b, { id, color = '#64748b', auto = true } = {}) {
  return {
    id: id || (globalThis.crypto?.randomUUID?.() ?? `cota-${Math.random().toString(36).slice(2)}`),
    type: 'cota', cat: 'estructura', label: 'Cota', glyph: '', color,
    datos: { x2: r3(b.x), y2: r3(b.y), ...(auto ? { auto: true } : {}) },
    x: r3(a.x), y: r3(a.y), w_m: 0.2, h_m: 0.2, qty: 1,
  };
}

const claveCota = (a, b) => {
  const k = (p) => `${Math.round(p.x)},${Math.round(p.y)}`;
  const ka = k(a), kb = k(b);
  return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
};

/**
 * Cotas automáticas, como las pondría un delineante:
 *  - Cada sala/cámara (y cada rectángulo CAD) lleva DOS cotas: ancho (arriba) y largo (a la izquierda).
 *  - Las paredes sueltas y los tramos de polilíneas llevan una cota cada uno, hacia fuera del dibujo.
 *  - Los arcos y círculos no se acotan (llevan su medida al seleccionarlos).
 * Se saltan tramos menores de `minM` y las cotas que ya existen. Siempre van de izquierda a derecha
 * (o de arriba abajo) para que el texto se lea del derecho.
 */
export function cotasAutomaticas({ walls = [], elements = [], scale = 50, separacion = 26, minM = 0.3, nuevoId } = {}) {
  const existentes = new Set(elements.filter((e) => e.type === 'cota').map((e) => claveCota({ x: e.x, y: e.y }, { x: e.datos?.x2 ?? e.x, y: e.datos?.y2 ?? e.y })));
  const nuevas = [];
  const poner = (a, b) => {
    if (Math.hypot(b.x - a.x, b.y - a.y) / scale < minM) return;
    // Lectura natural: de izquierda a derecha; si es vertical, de arriba abajo.
    if (a.x > b.x + 0.5 || (Math.abs(a.x - b.x) <= 0.5 && a.y > b.y)) [a, b] = [b, a];
    const k = claveCota(a, b);
    if (existentes.has(k)) return;
    existentes.add(k);
    nuevas.push(crearCota(a, b, { id: nuevoId?.() }));
  };
  const caja = (pts) => {
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  };
  const dosCotas = ({ x0, y0, x1, y1 }) => {
    poner({ x: x0, y: y0 - separacion }, { x: x1, y: y0 - separacion });   // ancho, por encima
    poner({ x: x0 - separacion, y: y0 }, { x: x0 - separacion, y: y1 });   // largo, a la izquierda
  };

  // Salas y cámaras: una caja por room_id.
  const salas = new Map();
  walls.filter((w) => w.room_id).forEach((w) => { if (!salas.has(w.room_id)) salas.set(w.room_id, []); salas.get(w.room_id).push({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }); });
  salas.forEach((pts) => dosCotas(caja(pts)));

  // Rectángulos CAD.
  elements.forEach((e) => { if (esCad(e) && e.datos.forma === 'rect') dosCotas(caja(e.datos.points)); });

  // Resto: paredes sueltas y tramos de líneas/polilíneas, hacia fuera del conjunto.
  const sueltos = [];
  walls.filter((w) => !w.room_id).forEach((w) => sueltos.push([{ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }]));
  elements.forEach((e) => { if (esCad(e) && ['linea', 'polilinea'].includes(e.datos.forma)) sueltos.push(...segmentosCad(e)); });
  if (sueltos.length) {
    const pts = sueltos.flat();
    const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    for (const [a, b] of sueltos) {
      const largo = Math.hypot(b.x - a.x, b.y - a.y);
      if (largo / scale < minM) continue;
      const nx = -(b.y - a.y) / largo, ny = (b.x - a.x) / largo;
      const signo = ((a.x + b.x) / 2 - cx) * nx + ((a.y + b.y) / 2 - cy) * ny >= 0 ? 1 : -1;
      poner({ x: a.x + nx * signo * separacion, y: a.y + ny * signo * separacion }, { x: b.x + nx * signo * separacion, y: b.y + ny * signo * separacion });
    }
  }
  return nuevas;
}

/** Ids de las cotas generadas automáticamente. */
export const cotasAuto = (elements = []) => elements.filter((e) => e.type === 'cota' && e.datos?.auto).map((e) => e.id);
