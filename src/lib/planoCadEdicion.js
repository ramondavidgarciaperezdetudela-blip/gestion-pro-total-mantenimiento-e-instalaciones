/**
 * planoCadEdicion.js — órdenes de edición CAD sobre la selección del plano: mover, copiar, girar,
 * simetría, escalar y matriz (rectangular y polar). Puro (sin React): recibe el plano y devuelve el nuevo.
 *
 * Qué se puede seleccionar: un elemento (equipo, forma CAD, cota…), una pared suelta o una sala/cámara
 * entera (todas sus paredes). Las salas solo admiten mover, copiar y matriz rectangular (llevan su
 * suelo y sus medidas ligadas a la posición); el resto de órdenes avisan.
 */
import {
  trasladarElemento, trasladarPared, girarElemento, girarPared, reflejarElemento, reflejarPared, escalarElemento,
  esCad, trazadoCad, matrizRectangular, matrizPolar,
} from './planoCad.js';

const uid = () => globalThis.crypto?.randomUUID?.() ?? `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;

/** Lo seleccionado: { elementos[], paredes[], sala } o null. */
export function seleccionDe({ walls = [], elements = [] }, selectedId) {
  if (!selectedId) return null;
  const el = elements.find((e) => e.id === selectedId);
  if (el) return { elementos: [el], paredes: [], sala: false };
  const w = walls.find((x) => x.id === selectedId);
  if (!w) return null;
  if (w.room_id) return { elementos: [], paredes: walls.filter((x) => x.room_id === w.room_id), sala: true, roomId: w.room_id };
  return { elementos: [], paredes: [w], sala: false };
}

/** Centro de la selección en píxeles. */
export function centroSeleccion(sel, scale = 50) {
  const pts = [];
  sel.paredes.forEach((w) => pts.push({ x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 }));
  sel.elementos.forEach((e) => {
    if (esCad(e)) trazadoCad(e).pts.forEach((p) => pts.push(p));
    else if (e.type === 'cota') pts.push({ x: e.x, y: e.y }, { x: e.datos?.x2 ?? e.x, y: e.datos?.y2 ?? e.y });
    else if (e.type === 'trazo' && e.datos?.points) e.datos.points.forEach((p) => pts.push(p));
    else pts.push({ x: e.x, y: e.y });
  });
  if (!pts.length) return { x: 0, y: 0 };
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, scale };
}

function trasladarSala(paredes, dx, dy, roomNuevo) {
  return paredes.map((w) => ({
    ...trasladarPared(w, dx, dy),
    ...(w.room_x !== undefined ? { room_x: w.room_x + dx, room_y: w.room_y + dy } : {}),
    ...(roomNuevo ? { id: uid(), room_id: roomNuevo } : {}),
  }));
}

/**
 * @param plan {walls, elements}
 * @param cmd 'mover'|'copiar'|'girar'|'simetria'|'escalar'|'matriz'|'matriz_polar'
 * @param p parámetros: mover/copiar {dx_m, dy_m}; girar {grados, copiar}; simetria {eje:'vertical'|'horizontal', distancia_m, copiar};
 *          escalar {factor}; matriz {filas, columnas, dx_m, dy_m}; matriz_polar {n, total, radio_m}
 * @returns {{walls, elements, aviso?:string, error?:string, nuevosIds:string[]}}
 */
export function editarSeleccion(plan, selectedId, cmd, p = {}, scale = 50) {
  const walls = plan.walls || [], elements = plan.elements || [];
  const sel = seleccionDe(plan, selectedId);
  if (!sel) return { walls, elements, error: 'Selecciona primero un elemento, una pared o una forma.', nuevosIds: [] };
  const c = centroSeleccion(sel, scale);
  const num = (v, d = 0) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const idsSel = new Set([...sel.elementos.map((e) => e.id), ...sel.paredes.map((w) => w.id)]);
  const sustituir = (fe, fw) => ({
    elements: elements.map((e) => (idsSel.has(e.id) ? fe(e) : e)),
    walls: walls.map((w) => (idsSel.has(w.id) ? fw(w) : w)),
  });
  const sinSala = (nombre) => (sel.sala ? `«${nombre}» no se puede aplicar a una sala o cámara entera (mueve, copia o haz una matriz de ella; las paredes sueltas sí se pueden ${nombre === 'Girar' ? 'girar' : 'reflejar'}).` : null);
  const nuevosIds = [];

  if (cmd === 'mover') {
    const dx = num(p.dx_m) * scale, dy = num(p.dy_m) * scale;
    if (sel.sala) return { elements, walls: walls.map((w) => (idsSel.has(w.id) ? trasladarSala([w], dx, dy)[0] : w)), nuevosIds };
    return { ...sustituir((e) => trasladarElemento(e, dx, dy), (w) => trasladarPared(w, dx, dy)), nuevosIds };
  }
  if (cmd === 'copiar') {
    const dx = num(p.dx_m, 1) * scale, dy = num(p.dy_m) * scale;
    if (sel.sala) {
      const rid = uid();
      const copia = trasladarSala(sel.paredes, dx, dy, rid);
      return { elements, walls: [...walls, ...copia], nuevosIds: copia.map((w) => w.id) };
    }
    const ce = sel.elementos.map((e) => ({ ...trasladarElemento(e, dx, dy), id: uid() }));
    const cw = sel.paredes.map((w) => ({ ...trasladarPared(w, dx, dy), id: uid() }));
    nuevosIds.push(...ce.map((e) => e.id), ...cw.map((w) => w.id));
    return { elements: [...elements, ...ce], walls: [...walls, ...cw], nuevosIds };
  }
  if (cmd === 'girar') {
    const err = sinSala('Girar'); if (err) return { walls, elements, error: err, nuevosIds };
    const g = num(p.grados, 90);
    if (p.copiar) {
      const ce = sel.elementos.map((e) => ({ ...girarElemento(e, g, c), id: uid() }));
      const cw = sel.paredes.map((w) => ({ ...girarPared(w, g, c), id: uid() }));
      nuevosIds.push(...ce.map((e) => e.id), ...cw.map((w) => w.id));
      return { elements: [...elements, ...ce], walls: [...walls, ...cw], nuevosIds };
    }
    return { ...sustituir((e) => girarElemento(e, g, c), (w) => girarPared(w, g, c)), nuevosIds };
  }
  if (cmd === 'simetria') {
    const err = sinSala('Simetría'); if (err) return { walls, elements, error: err, nuevosIds };
    const d = num(p.distancia_m) * scale;
    const e1 = p.eje === 'horizontal' ? { x: c.x, y: c.y + d } : { x: c.x + d, y: c.y };
    const e2 = p.eje === 'horizontal' ? { x: c.x + 100, y: c.y + d } : { x: c.x + d, y: c.y + 100 };
    if (p.copiar !== false) {
      const ce = sel.elementos.map((e) => ({ ...reflejarElemento(e, e1, e2), id: uid() }));
      const cw = sel.paredes.map((w) => ({ ...reflejarPared(w, e1, e2), id: uid() }));
      nuevosIds.push(...ce.map((e) => e.id), ...cw.map((w) => w.id));
      return { elements: [...elements, ...ce], walls: [...walls, ...cw], nuevosIds };
    }
    return { ...sustituir((e) => reflejarElemento(e, e1, e2), (w) => reflejarPared(w, e1, e2)), nuevosIds };
  }
  if (cmd === 'escalar') {
    const f = num(p.factor, 1);
    if (!(f > 0.01 && f < 100) || f === 1) return { walls, elements, error: 'Escribe un factor de escala válido (por ejemplo 2 o 0,5).', nuevosIds };
    const err = sel.sala ? 'Una sala o cámara se redimensiona desde su ficha (ancho y largo).' : null;
    if (err) return { walls, elements, error: err, nuevosIds };
    const escW = (w) => ({ ...w, x1: c.x + (w.x1 - c.x) * f, y1: c.y + (w.y1 - c.y) * f, x2: c.x + (w.x2 - c.x) * f, y2: c.y + (w.y2 - c.y) * f });
    return { ...sustituir((e) => escalarElemento(e, f, c), escW), nuevosIds };
  }
  if (cmd === 'matriz') {
    const filas = Math.max(1, Math.min(50, Math.round(num(p.filas, 1)))), cols = Math.max(1, Math.min(50, Math.round(num(p.columnas, 3))));
    const dx = num(p.dx_m, 1) * scale, dy = num(p.dy_m, 1) * scale;
    if (filas * cols <= 1) return { walls, elements, error: 'La matriz necesita más de una fila o columna.', nuevosIds };
    if (sel.sala) {
      const copias = [];
      for (let f = 0; f < filas; f++) for (let k = 0; k < cols; k++) { if (!f && !k) continue; copias.push(...trasladarSala(sel.paredes, k * dx, f * dy, uid())); }
      return { elements, walls: [...walls, ...copias], nuevosIds: copias.map((w) => w.id) };
    }
    const ce = matrizRectangular(sel.elementos, filas, cols, dx, dy, uid);
    const cw = matrizRectangular(sel.paredes, filas, cols, dx, dy, uid, trasladarPared);
    nuevosIds.push(...ce.map((e) => e.id), ...cw.map((w) => w.id));
    return { elements: [...elements, ...ce], walls: [...walls, ...cw], nuevosIds };
  }
  if (cmd === 'matriz_polar') {
    const err = sinSala('Matriz polar'); if (err) return { walls, elements, error: err, nuevosIds };
    const n = Math.max(2, Math.min(200, Math.round(num(p.n, 6)))), total = num(p.total, 360) || 360;
    const centro = { x: c.x + num(p.radio_m, 1) * scale, y: c.y };
    const ce = matrizPolar(sel.elementos, n, total, centro, uid, girarElemento);
    const cw = matrizPolar(sel.paredes, n, total, centro, uid, girarPared);
    nuevosIds.push(...ce.map((e) => e.id), ...cw.map((w) => w.id));
    return { elements: [...elements, ...ce], walls: [...walls, ...cw], nuevosIds };
  }
  return { walls, elements, error: 'Orden desconocida', nuevosIds };
}
