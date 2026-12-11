// Pruebas de las herramientas CAD del plano: formas, imán, edición, cotas, DXF a escala (ida y vuelta) y escena 3D real.
import assert from 'node:assert/strict';
import {
  crearFormaCad, arcoPorTresPuntos, discretizarArco, longitudCad, areaCad, segmentosCad, puntosImanCad, imanCad, segmentosImanes,
  interseccion, pieSegmento, ortogonal, girarElemento, reflejarElemento, trasladarElemento, medirEntre, cotasAutomaticas, cotasAuto, esCad,
} from '../src/lib/planoCad.js';
import { editarSeleccion, seleccionDe } from '../src/lib/planoCadEdicion.js';
import { construirDXFModelo } from '../src/lib/planoCadDxf.js';
import { parsearDXF, dxfAParedes } from '../src/lib/planoDxfImport.js';
import { construirEscena3D } from '../src/lib/plano3DReal.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const cerca = (a, b, t = 0.01, m = '') => { assert.ok(Math.abs(a - b) <= t, `${m} ${a} ≠ ${b}`); n++; };
const S = 50;
let idc = 0; const nuevoId = () => `t${++idc}`;

// ── Formas ──
const rect = crearFormaCad('rect', [{ x: 0, y: 0 }, { x: 100, y: 50 }], { id: 'r' });
ok(rect.datos.points.length === 4 && rect.datos.cerrada, 'rect 4 esquinas');
cerca(longitudCad(rect, S), 6, 1e-6, 'perímetro rect 2x1');
cerca(areaCad(rect, S), 2, 1e-6, 'área rect 2 m²');
const circ = crearFormaCad('circulo', [{ x: 100, y: 100 }, { x: 150, y: 100 }], { id: 'c' });
cerca(areaCad(circ, S), Math.PI, 0.05, 'área círculo r=1');
const g = arcoPorTresPuntos({ x: 0, y: 0 }, { x: 50, y: -50 }, { x: 100, y: 0 });
cerca(g.radio, 50, 1e-6, 'radio arco'); cerca(g.cx, 50, 1e-6); cerca(g.cy, 0, 1e-6);
const pa = discretizarArco({ x: 0, y: 0 }, { x: 50, y: -50 }, { x: 100, y: 0 }, 16);
cerca(pa[0].x, 0, 1e-6); cerca(pa[16].x, 100, 1e-6); ok(pa.some((p) => p.y < -45), 'el arco pasa por el punto intermedio');
ok(arcoPorTresPuntos({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }) === null, 'puntos alineados no hacen arco');

// ── Imán ──
const poli = crearFormaCad('polilinea', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], { id: 'p' });
const puntos = puntosImanCad([poli]);
ok(puntos.some((q) => q.tipo === 'medio' && q.x === 50 && q.y === 0), 'punto medio');
ok(imanCad({ x: 52, y: 3 }, { puntos, radio: 8 }).tipo === 'medio', 'imán a medio');
const walls = [{ id: 'w', x1: 0, y1: 50, x2: 200, y2: 50 }];
const seg = segmentosImanes(walls, [poli]);
const ix = imanCad({ x: 98, y: 52 }, { puntos: [], segmentos: seg, radio: 10 });
ok(ix && ix.tipo === 'interseccion' && Math.abs(ix.x - 100) < 1e-6 && Math.abs(ix.y - 50) < 1e-6, 'intersección');
const pe = imanCad({ x: 150, y: 55 }, { puntos: [], segmentos: seg, radio: 10 });
ok(pe && pe.tipo === 'perpendicular' && Math.abs(pe.y - 50) < 1e-6, 'perpendicular');
ok(imanCad({ x: 500, y: 500 }, { puntos, segmentos: seg, radio: 10 }) === null, 'sin imán lejos');
ok(interseccion({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: -5 }, { x: 5, y: 5 }).x === 5, 'interseccion simple');
cerca(pieSegmento({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 }).d, 3, 1e-9);
const o = ortogonal({ x: 0, y: 0 }, { x: 100, y: 10 }, 45);
cerca(o.y, 0, 1e-6, 'orto horizontal'); cerca(o.x, Math.hypot(100, 10), 1e-6);

// ── Edición ──
const t = trasladarElemento(rect, 10, 20);
ok(t.datos.points[0].x === 10 && t.x === 10 && t.y === 20, 'mover forma');
const rot = girarElemento(crearFormaCad('linea', [{ x: 0, y: 0 }, { x: 100, y: 0 }]), 90, { x: 0, y: 0 });
cerca(rot.datos.points[1].x, 0, 1e-6); cerca(rot.datos.points[1].y, 100, 1e-6, 'girar 90° horario en pantalla');
const ref = reflejarElemento(crearFormaCad('linea', [{ x: 10, y: 0 }, { x: 20, y: 5 }]), { x: 0, y: 0 }, { x: 0, y: 10 });
cerca(ref.datos.points[0].x, -10, 1e-6, 'simetría eje vertical');
const eq = { id: 'e', type: 'evaporador', cat: 'refrigeracion', x: 100, y: 100, w_m: 1, h_m: 0.5, rot: 0 };
const eqg = girarElemento(eq, 90, { x: 100, y: 100 });
ok(eqg.rot === 90 && eqg.x === 100, 'girar equipo sobre sí mismo');
let plan = { walls: [], elements: [rect, eq] };
let r = editarSeleccion(plan, 'r', 'copiar', { dx_m: 3, dy_m: 0 }, S);
ok(!r.error && r.elements.length === 3 && r.nuevosIds.length === 1, 'copiar forma');
ok(r.elements.find((e) => e.id === r.nuevosIds[0]).datos.points[0].x === 150, 'copia desplazada 3 m');
r = editarSeleccion(plan, 'r', 'matriz', { filas: 2, columnas: 3, dx_m: 3, dy_m: 2 }, S);
ok(r.elements.length === 2 + 5, 'matriz 2x3 = 5 copias');
r = editarSeleccion(plan, 'e', 'matriz_polar', { n: 4, total: 360, radio_m: 2 }, S);
ok(r.elements.length === 2 + 3, 'matriz polar 4 = 3 copias');
r = editarSeleccion(plan, 'e', 'simetria', { eje: 'vertical', distancia_m: 1, copiar: true }, S);
const esp = r.elements.find((e) => e.id === r.nuevosIds[0]);
ok(esp.x === 200 && esp.flip_x === true, 'simetría de equipo a 1 m del eje');
r = editarSeleccion(plan, 'r', 'escalar', { factor: 2 }, S);
cerca(longitudCad(r.elements.find((e) => e.id === 'r'), S), 12, 1e-6, 'escalar x2');
r = editarSeleccion(plan, null, 'mover', {}, S);
ok(r.error, 'sin selección da error');
// sala entera
const sala = [0, 1, 2, 3].map((i) => ({ id: `s${i}`, x1: i * 10, y1: 0, x2: i * 10 + 10, y2: 0, room_id: 'R', room_x: 0, room_y: 0, room_w_m: 2, room_h_m: 2 }));
let rs = editarSeleccion({ walls: sala, elements: [] }, 's0', 'copiar', { dx_m: 4, dy_m: 0 }, S);
ok(rs.walls.length === 8 && new Set(rs.walls.map((w) => w.room_id)).size === 2 && rs.walls[4].room_x === 200, 'copiar sala = 4 paredes nuevas con otro room_id');
rs = editarSeleccion({ walls: sala, elements: [] }, 's0', 'girar', { grados: 90 }, S);
ok(rs.error, 'girar sala avisa');
ok(seleccionDe({ walls: sala, elements: [] }, 's2').sala, 'sala seleccionada');

// ── Medir ──
const me = medirEntre({ x: 0, y: 0 }, { x: 150, y: -150 }, S);
cerca(me.distancia, Math.hypot(3, 3), 1e-6); cerca(me.angulo, 45, 1e-6, 'ángulo medido');

// ── Cotas automáticas ──
const wl = [0, 1, 2, 3].map((i) => ({ id: `q${i}`, x1: [0, 250, 250, 0][i], y1: [0, 0, 200, 200][i], x2: [250, 250, 0, 0][i], y2: [0, 200, 200, 0][i], room_id: 'Q', room_x: 0, room_y: 0, room_w_m: 5, room_h_m: 4 }));
const c1 = cotasAutomaticas({ walls: wl, elements: [], scale: S, nuevoId });
ok(c1.length === 2, `sala = 2 cotas (ancho y largo), salieron ${c1.length}`);
const largos = c1.map((c) => Math.hypot(c.datos.x2 - c.x, c.datos.y2 - c.y) / S).sort();
cerca(largos[0], 4, 1e-6); cerca(largos[1], 5, 1e-6, 'cotas 5 y 4 m');
ok(c1.every((c) => c.datos.auto && (c.datos.x2 > c.x || (c.datos.x2 === c.x && c.datos.y2 > c.y))), 'cotas de izquierda a derecha');
const c2 = cotasAutomaticas({ walls: wl, elements: c1, scale: S, nuevoId });
ok(c2.length === 0, 'no repite cotas');
ok(cotasAuto(c1).length === 2, 'identifica las automáticas');
const c3 = cotasAutomaticas({ walls: [], elements: [rect, circ, poli], scale: S, nuevoId });
ok(c3.length >= 3 && c3.length <= 4, `rect 2 + tramos de polilínea (sin repetir iguales); el círculo no se acota: ${c3.length}`);

// ── DXF a escala: exportar → importar ──
const arco = crearFormaCad('arco', [{ x: 300, y: 300 }, { x: 350, y: 250 }, { x: 400, y: 300 }], { id: 'a' });
const eqs = [eq, rect, circ, arco, poli, ...c1];
const dxf = construirDXFModelo({ walls: [...wl, { id: 'sw', x1: 500, y1: 0, x2: 600, y2: 0 }], elements: eqs, connections: [], scale: S });
ok(dxf.capas.includes('CAMARAS') || dxf.capas.includes('MUROS'), 'capa de muros');
ok(dxf.capas.includes('COTAS') && dxf.capas.some((c) => c.startsWith('EQUIPOS_')), 'capas de cotas y equipos');
ok(/\nARC\n/.test(dxf.texto) && /\nCIRCLE\n/.test(dxf.texto), 'ARC y CIRCLE en el DXF');
const parsed = parsearDXF(dxf.texto);
ok(parsed.valido && parsed.unidadDxf === 'mm', 'DXF en milímetros');
ok(parsed.formas.length === 2, `1 arco + 1 círculo, hay ${parsed.formas.length}`);
const imp = dxfAParedes(parsed, { capas: Object.keys(parsed.capas), escala: S, tal_cual: true, uid: nuevoId });
const ci = imp.formas.find((f) => f.datos.forma === 'circulo');
cerca(ci.datos.points[0].x, 100, 0.5, 'centro del círculo vuelve a su sitio X'); cerca(ci.datos.points[0].y, 100, 0.5, 'centro Y');
cerca(Math.hypot(ci.datos.points[1].x - ci.datos.points[0].x, ci.datos.points[1].y - ci.datos.points[0].y), 50, 0.5, 'radio');
const ar = imp.formas.find((f) => f.datos.forma === 'arco');
const ga = arcoPorTresPuntos(...ar.datos.points);
cerca(ga.radio, g.radio, 0.5, 'radio del arco importado');
cerca(ga.cx, 350, 1, 'centro X arco'); cerca(ga.cy, 300, 1, 'centro Y arco');
ok(esCad(ar), 'arco importado es forma CAD');
// la longitud real del muro de 5 m sale como 5000 mm
const lineas = parsed.segmentos.map((s2) => Math.hypot(s2.x2 - s2.x1, s2.y2 - s2.y1));
ok(lineas.some((l) => Math.abs(l - 5000) < 1), 'pared de 5 m = 5000 mm (escala real)');

// ── Escena 3D real ──
const walls3 = [
  { id: 'a', x1: 0, y1: 0, x2: 250, y2: 0, room_id: 'r', room_x: 0, room_y: 0, room_w_m: 5, room_h_m: 4, camara: true, tipo: 'positiva' },
  { id: 'b', x1: 250, y1: 0, x2: 250, y2: 200, room_id: 'r' }, { id: 'c', x1: 250, y1: 200, x2: 0, y2: 200, room_id: 'r' }, { id: 'd', x1: 0, y1: 200, x2: 0, y2: 0, room_id: 'r' },
];
const els3 = [
  { id: 'e1', type: 'evaporador', cat: 'refrigeracion', x: 125, y: 50, w_m: 1.2, h_m: 0.5 },
  { id: 'p', type: 'camara_puerta', x: 125, y: 0, w_m: 1, h_m: 0.2, cat: 'estructura' },
  { id: 's', type: 'split_pared', x: 20, y: 100, w_m: 0.9, h_m: 0.25, cat: 'clima' },
  { id: 'k', type: 'condensadora_aire', x: 300, y: 100, w_m: 1, h_m: 0.5, cat: 'refrigeracion' },
  rect,
];
const esc = construirEscena3D({ walls: walls3, elements: els3, connections: [{ id: 'c1', type: 'refrigerante', from_id: 'e1', to_id: 'k' }], scale: S });
ok(esc.stats.muros === 4 && esc.stats.equipos === 3 && esc.stats.conexiones === 1 && esc.stats.formas === 1, 'escena: 4 muros, 3 equipos (la puerta no cuenta), 1 conexión, 1 forma');
let mallas = 0; esc.grupo.traverse((m) => { if (m.isMesh) mallas++; });
ok(mallas > 40, `hay mallas (${mallas})`);
cerca(esc.caja.max.y, 2.5, 0.3, 'alto de la cámara 2,5 m');
const esc2 = construirEscena3D({ walls: walls3, elements: els3, scale: S, techo: true });
let m2 = 0; esc2.grupo.traverse((m) => { if (m.isMesh) m2++; });
const esc1b = construirEscena3D({ walls: walls3, elements: els3, scale: S, techo: false });
let m1b = 0; esc1b.grupo.traverse((m) => { if (m.isMesh) m1b++; });
ok(m2 === m1b + 1, 'con techo hay una malla más (el techo de la cámara)');
const vacia = construirEscena3D({});
ok(vacia.caja && !vacia.caja.isEmpty(), 'plano vacío no rompe');
// puerta: el muro con hueco se parte en tramos
const sinPuerta = construirEscena3D({ walls: walls3, elements: [], scale: S });
let m3 = 0; sinPuerta.grupo.traverse((m) => { if (m.isMesh) m3++; });
ok(mallas - m3 > 5, 'la puerta añade marco y hoja');
console.log(`OK  ${n} comprobaciones de CAD y 3D real`);
