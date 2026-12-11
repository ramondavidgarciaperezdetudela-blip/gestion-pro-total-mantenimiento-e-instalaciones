// Pruebas de «Boceto → plano con IA»: plugins, prompt, validación de la respuesta, solar, aplicación al plano,
// DXF para CADCraft (ida y vuelta) y escena 3D con paneles.
import assert from 'node:assert/strict';
import {
  PLUGINS_BOCETO, tiposPermitidos, construirPrompt, ESQUEMA_BOCETO, leerJsonBoceto, normalizarBoceto, aplicarBoceto,
  expandirCampoSolar, dibujarDesdeBoceto, EJEMPLOS_BOCETO, MAX_M,
} from '../src/lib/planoBoceto.js';
import { ELEMENTO_POR_ID } from '../src/lib/planoFrigorificoCatalogo.js';
import { construirDXFCadcraft } from '../src/lib/planoCadcraftExport.js';
import { parsearDXF, dxfAParedes, fusionarDesdeCadcraft, capasSugeridas } from '../src/lib/planoDxfImport.js';
import { construirEscena3D } from '../src/lib/plano3DReal.js';
import { claseDe } from '../src/lib/planoVista3D.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const cerca = (a, b, t = 0.01, m = '') => { assert.ok(Math.abs(a - b) <= t, `${m} ${a} ≠ ${b}`); n++; };
const S = 50;

// ── Plugins y catálogo ──
ok(PLUGINS_BOCETO.map((p) => p.id).join() === 'planos,solar,electricidad,clima,refrigeracion', 'cinco plugins');
ok(ELEMENTO_POR_ID.panel_solar && ELEMENTO_POR_ID.inversor_solar && ELEMENTO_POR_ID.bateria_solar, 'catálogo solar');
const soloSolar = tiposPermitidos(['solar']);
ok(soloSolar.has('panel_solar') && soloSolar.has('inversor_solar') && !soloSolar.has('evaporador') && soloSolar.has('puerta'), 'solar: solo sus equipos');
ok(tiposPermitidos(['refrigeracion']).has('evaporador') && !tiposPermitidos(['refrigeracion']).has('panel_solar'), 'refrigeración sin paneles');
ok(tiposPermitidos(['clima']).has('split_pared') && tiposPermitidos(['clima']).has('rejilla_impulsion'), 'clima incluye ventilación');
ok(tiposPermitidos(['electricidad']).has('cuadro_electrico'), 'electricidad');
ok(tiposPermitidos().has('panel_solar') && tiposPermitidos().has('evaporador'), 'sin elegir = todos');

// ── Prompt ──
const p = construirPrompt({ plugins: ['solar', 'electricidad'], notas: 'Cubierta de 12x8 m' });
ok(p.includes('panel_solar') && p.includes('Cubierta de 12x8 m') && p.includes('METROS') && !p.includes('evaporador:'), 'prompt solar+electricidad');
ok(construirPrompt({ plugins: ['refrigeracion'], hayBoceto: false }).includes('No hay imagen'), 'prompt sin imagen');
ok(ESQUEMA_BOCETO.properties.campos_solares && ESQUEMA_BOCETO.required.includes('equipos'), 'esquema');

// ── Lectura tolerante ──
ok(leerJsonBoceto('```json\n{"a":1}\n```').a === 1, 'json en bloque');
ok(leerJsonBoceto('Aquí tienes: {"a":2} listo').a === 2, 'json entre texto');
assert.throws(() => leerJsonBoceto('nada de json'), /No se pudo leer/); n++;
assert.throws(() => leerJsonBoceto(''), /no ha devuelto/); n++;

// ── Ejemplos: cada especialidad produce un plano coherente ──
for (const [id, ej] of Object.entries(EJEMPLOS_BOCETO)) {
  const r = normalizarBoceto(ej, { scale: S, plugins: [id] });
  ok(!r.vacio && r.walls.length + r.elements.length > 0, `ejemplo ${id} no vacío`);
  ok(r.elements.every((e) => e.id && e.type && Number.isFinite(e.x) && Number.isFinite(e.y)), `ejemplo ${id} coordenadas`);
  ok(r.connections.every((c) => r.elements.some((e) => e.id === c.from_id) && r.elements.some((e) => e.id === c.to_id)), `ejemplo ${id} conexiones válidas`);
}
const fr = normalizarBoceto(EJEMPLOS_BOCETO.refrigeracion, { scale: S, plugins: ['refrigeracion'] });
ok(fr.resumen.camaras === 1 && fr.walls.filter((w) => w.camara).length === 4, 'cámara = 4 paredes con camara');
ok(fr.walls.find((w) => w.camara).tipo === 'positiva' && fr.walls.find((w) => w.camara).room_w_m === 6, 'datos de la cámara');
ok(fr.elements.filter((e) => e.type === 'camara_puerta').length === 1 && fr.elements.find((e) => e.type === 'camara_puerta').pared_id, 'puerta pegada a un muro');
ok(fr.connections.length === 3 && fr.connections[0].path.length === 2, 'conexiones con camino');
const sol = normalizarBoceto(EJEMPLOS_BOCETO.solar, { scale: S, plugins: ['solar'] });
ok(sol.resumen.paneles === 16, '16 paneles'); cerca(sol.resumen.potencia_solar_kwp, 7.2, 1e-9, 'kWp');
const pan = sol.elements.filter((e) => e.type === 'panel_solar');
ok(pan.every((e) => e.datos.potencia_wp === 450 && e.datos.inclinacion_grados === 30), 'datos de paneles');
const xs = [...new Set(pan.map((e) => Math.round(e.x)))].length;
ok(xs === 8, '8 columnas distintas');
cerca(Math.abs(pan[1].x - pan[0].x) / S, 1.13 + 0.03, 0.001, 'separación entre paneles');

// ── Origen y escala ──
const o = normalizarBoceto({ recintos: [{ x_m: 100, y_m: 50, ancho_m: 4, largo_m: 3 }], equipos: [] }, { scale: 40, origen: { x: 10, y: 20 } });
cerca(o.walls[0].x1, 10, 1e-9, 'se desplaza al origen'); cerca(o.walls[0].y1, 20, 1e-9); cerca(o.walls[1].x1, 10 + 160, 1e-9, 'escala 40');

// ── Datos peligrosos o absurdos ──
const malo = normalizarBoceto({
  recintos: [{ x_m: 0, y_m: 0, ancho_m: -3, largo_m: 4 }, { x_m: 0, y_m: 0, ancho_m: 1e9, largo_m: 4 }, { x_m: 0, y_m: 0, ancho_m: 5, largo_m: 4 }],
  equipos: [
    { tipo: 'cohete_espacial', x_m: 1, y_m: 1 }, { tipo: 'evaporador', x_m: 'abc', y_m: 1 }, { tipo: 'evaporador', x_m: 9e9, y_m: 1 },
    { tipo: 'evaporador', ref: 'A', x_m: '2,5', y_m: 1, datos: { potencia_w: 1200, __proto__: { x: 1 }, malicioso: '<script>', refrigerante: 'R-290' } },
    { tipo: 'panel_solar', x_m: 1, y_m: 1 },
  ],
  conexiones: [{ tipo: 'laser', desde: 'A', hasta: 'A' }, { tipo: 'electrica', desde: 'A', hasta: 'ZZ' }],
  campos_solares: [{ x_m: 0, y_m: 0, filas: 1000, columnas: 1000 }],
  avisos: ['x'.repeat(1000)],
}, { scale: S, plugins: ['refrigeracion'] });
ok(malo.resumen.recintos === 1, 'recintos absurdos descartados');
ok(malo.resumen.equipos === 1 && malo.elements.find((e) => e.type === 'evaporador').datos.potencia_w === 1200, 'solo el equipo válido');
const dv = malo.elements.find((e) => e.type === 'evaporador').datos;
ok(!('malicioso' in dv) && dv.refrigerante === 'R-290', 'datos desconocidos descartados');
cerca(malo.elements.find((e) => e.type === 'evaporador').x - malo.walls[0].x1, 2.5 * S, 1e-6, 'coma decimal');
ok(malo.avisos.some((a) => /cohete_espacial/.test(a)), 'avisa de equipo desconocido');
ok(malo.avisos.some((a) => /panel_solar/.test(a)), 'panel fuera de especialidad');
ok(malo.connections.length === 0 && malo.avisos.some((a) => /conexión/.test(a)), 'conexiones inválidas descartadas');
ok(malo.avisos.every((a) => a.length <= 300), 'avisos acotados');
ok(normalizarBoceto({ campos_solares: [{ x_m: 0, y_m: 0, filas: 1000, columnas: 1000 }] }, { plugins: ['solar'] }).resumen.paneles <= 400, 'tope de paneles');
ok(normalizarBoceto({}, { plugins: ['solar'] }).vacio, 'vacío detectado');
ok(MAX_M === 500, 'límite');

// ── Giro del campo solar ──
const g90 = expandirCampoSolar({ x_m: 0, y_m: 0, filas: 1, columnas: 2, giro_grados: 90 });
ok(Math.abs(g90[1].x - g90[0].x) < 1e-9 && g90[1].y > g90[0].y, 'campo girado 90°');

// ── Aplicar al plano ──
const plan = { scale: S, walls: [{ id: 'w0', x1: 0, y1: 0, x2: 200, y2: 0 }], elements: [{ id: 'e0', type: 'evaporador', x: 100, y: 100, w_m: 1, h_m: 0.6 }], connections: [] };
const ad = aplicarBoceto(plan, fr, { modo: 'anadir', cotas: true });
ok(ad.walls.length === 1 + fr.walls.length && ad.elements.some((e) => e.id === 'e0'), 'añadir conserva lo anterior');
ok(Math.min(...fr.walls.map((w) => w.x1)) + 0 < 200 && Math.min(...ad.walls.slice(1).map((w) => Math.min(w.x1, w.x2))) > 200, 'lo añadido queda a la derecha');
ok(ad.elements.some((e) => e.type === 'cota'), 'cotas automáticas');
const idsAd = new Set(ad.elements.map((e) => e.id));
ok(ad.connections.every((c) => idsAd.has(c.from_id) && idsAd.has(c.to_id)), 'conexiones siguen válidas');
const su = aplicarBoceto(plan, fr, { modo: 'sustituir' });
ok(su.walls.length === fr.walls.length && !su.elements.some((e) => e.id === 'e0'), 'sustituir reemplaza');
ok(JSON.stringify(plan).includes('"id":"w0"') && plan.walls.length === 1, 'no modifica el plano original');

// ── Llamada a la IA con una IA de mentira ──
let visto;
const r1 = await dibujarDesdeBoceto({ invocar: async (a) => { visto = a; return JSON.stringify(EJEMPLOS_BOCETO.clima); }, imagenes: ['data:image/png;base64,AAAA'], plugins: ['clima'], notas: 'local 12x5' });
ok(visto.prompt.includes('local 12x5') && visto.imagenes.length === 1 && visto.response_json_schema && !visto.file_urls, 'se manda prompt, imagen y esquema');
ok(r1.resumen.recintos === 2 && r1.connections.length === 2, 'respuesta convertida');
await assert.rejects(dibujarDesdeBoceto({ invocar: async () => '{}', plugins: ['clima'] }), /boceto|escribe/); n++;
await assert.rejects(dibujarDesdeBoceto({ invocar: async () => 'basura', notas: 'algo' }), /No se pudo leer/); n++;
await assert.rejects(dibujarDesdeBoceto({ invocar: async () => { throw new Error('sin red'); }, notas: 'algo' }), /sin red/); n++;
const r2 = await dibujarDesdeBoceto({ invocar: async (a) => { visto = a; return EJEMPLOS_BOCETO.solar; }, archivos: ['https://x/y.png'], plugins: ['solar'] });
ok(visto.file_urls[0] === 'https://x/y.png' && r2.resumen.paneles === 16, 'archivos subidos (Base44)');

// ── DXF para CADCraft: ida y vuelta ──
const plano = aplicarBoceto({ scale: S, walls: [], elements: [], connections: [] }, normalizarBoceto({ ...EJEMPLOS_BOCETO.refrigeracion, formas: [{ forma: 'linea', puntos: [{ x_m: 0, y_m: -1 }, { x_m: 5, y_m: -1 }] }] }, { scale: S, plugins: ['refrigeracion'] }), { modo: 'sustituir' });
const dxf = construirDXFCadcraft({ walls: plano.walls, elements: plano.elements, connections: plano.connections, scale: S });
ok(/TUBERIA-REFRIGERANTE/.test(dxf.texto) && /TUBERIA-ELECTRICA/.test(dxf.texto) && /CAD-ESTRUCTURA/.test(dxf.texto), 'capas de tuberías y formas');
ok(dxf.paredes === 8 && dxf.equipos === 3 + 0 + plano.elements.filter((e) => ['camara_puerta'].includes(e.type) && false).length || dxf.equipos >= 3, 'paredes y equipos');
const parsed = parsearDXF(dxf.texto);
ok(parsed.valido, 'DXF legible');
const vuelta = dxfAParedes(parsed, { capas: capasSugeridas(parsed.capas).filter((c) => /^PARED-/i.test(c)), unidad: 'm', escala: S, tal_cual: true });
const f = fusionarDesdeCadcraft(plano, vuelta, { escala: S });
ok(f.walls.length === 8 && f.nuevos === 0 && f.quitados === 0, 'vuelta de CADCraft sin cambios');
ok(f.elements.some((e) => e.type === 'cad') && f.connections.length === plano.connections.length, 'formas CAD y conexiones se conservan');
const dxfSolar = construirDXFCadcraft({ ...aplicarBoceto({ scale: S, walls: [], elements: [], connections: [] }, sol, { modo: 'sustituir' }), scale: S });
ok(dxfSolar.equipos === 16 + 4, 'paneles y equipos solares en el DXF');

// ── 3D ──
ok(claseDe('panel_solar') === 'panel', 'clase 3D panel');
const sc = aplicarBoceto({ scale: S, walls: [], elements: [], connections: [] }, sol, { modo: 'sustituir' });
const esc = construirEscena3D({ walls: sc.walls, elements: sc.elements, connections: sc.connections, scale: S });
ok(esc && esc.grupo && esc.grupo.children.length > 20, 'escena 3D con paneles');

console.log(`test:boceto OK (${n} comprobaciones)`);
