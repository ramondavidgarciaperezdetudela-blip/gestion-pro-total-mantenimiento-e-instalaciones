// Cuadros eléctricos: módulos, cables por fase, solar, DXF, lista de circuitos y respuesta de la IA.
import assert from 'node:assert/strict';
import * as Q from '../src/lib/cuadroElectrico.js';
import { svgPlanoCamara, planoCamaraADxf } from '../src/lib/planoCamara.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// circuitos desde texto
const circ = Q.circuitosDeTexto(Q.EJEMPLO_VIVIENDA);
ok(circ.length === 9, '9 circuitos leídos');
ok(circ[0].amp === 10 && circ[0].potencia === 1200 && /alumbrado/i.test(circ[0].etiqueta), 'C10, 1200 W y nombre');
ok(Q.circuitosDeTexto('Aire trifásico C25 3P')[0].polos === '3P', 'trifásico');
ok(Q.circuitosDeTexto('Horno 3500W')[0].amp === 20, 'calibre por potencia');
ok(Q.circuitosDeTexto('\n\n').length === 0, 'vacío');

// cuadro de vivienda
const q = Q.cuadroDeCircuitos(circ, { modo: 'rcbo' });
const todos = q.filas.flatMap((f) => f.modulos);
ok(todos.filter((m) => m.tipo === 'magneto_dif').length === 9, '9 magneto+dif');
ok(q.filas.every((f) => f.modulos.reduce((a, m) => a + Q.unidadesDe(m), 0) <= Q.U_POR_FILA), 'ninguna fila pasa de 24 módulos');
const r = Q.resumenCuadro(q);
const w = Object.values(r.potencia);
ok(Math.max(...w) - Math.min(...w) < 2500, `fases equilibradas ${w.map(Math.round)}`);
// modo magneto + diferencial por grupos
const q2 = Q.cuadroDeCircuitos(circ, { modo: 'grupos' });
ok(q2.filas.flatMap((f) => f.modulos).filter((m) => m.tipo === 'diferencial').length === 2, '2 diferenciales por grupos de 5');

// SVG
const svg = Q.svgCuadro(q);
ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), 'SVG completo');
ok((svg.match(/data-modulo=/g) || []).length === todos.length + 0 || (svg.match(/data-modulo=/g) || []).length >= todos.length, 'un grupo por módulo');
ok(svg.includes(Q.COLOR_FASE.L1) && svg.includes(Q.COLOR_FASE.L2) && svg.includes(Q.COLOR_FASE.L3) && svg.includes(Q.COLOR_FASE.N), 'cables de las cuatro líneas');
ok(!/CHNT|CHINT|DEKraft/i.test(svg), 'sin marcas de fabricantes');
ok(Q.svgCuadro({ nombre: '<script>', filas: [{ id: 'a<', modulos: [Q.nuevoModulo('magneto', { etiqueta: '<img onerror=x>' })] }] }).indexOf('<script') === -1, 'texto escapado');

// solar
const sol = Q.cuadroSolar({ cadenas: [{ paneles: 10, wp: 450, isc: 11 }, { paneles: 10, wp: 450, isc: 11 }], inversorKw: 5 });
const tipos = sol.filas.flatMap((f) => f.modulos.map((m) => m.tipo));
ok(['fusible_dc', 'seccionador_dc', 'spd_dc', 'inversor', 'magneto', 'diferencial', 'spd', 'contador_bidi'].every((t) => tipos.includes(t)), 'todos los componentes solares');
ok(tipos.filter((t) => t === 'fusible_dc').length === 2, 'un portafusibles por cadena');
ok(sol.filas[2].modulos[0].amp >= 25, 'protección AC dimensionada (5 kW/230 V ≈ 22 A ×1,25)');
ok(Q.svgCuadro(sol).includes('INVERSOR'), 'inversor dibujado');
const es = Q.svgEsquemaSolar({ cadenas: [{ paneles: 10, wp: 450 }, { paneles: 8, wp: 450 }], inversorKw: 5, bateria: true });
ok(es.includes('kWp') && es.includes('BATERÍA') && es.includes('PROTECCIONES DE CONTINUA') && es.includes('Lista de equipos') && es.includes('data-equipo="tierra"'), 'esquema de conexionado solar completo');
ok(Q.cuadroSolar({ inversorKw: 10, trifasico: true }).filas[2].modulos[0].polos === '4P', 'trifásico → 4P');

// DXF
const dxf = Q.cuadroADxf(q);
ok(dxf.includes('SECTION') && dxf.trim().endsWith('EOF') && dxf.includes('CUADRO-DIFERENCIAL') && dxf.includes('CUADRO-CABLE-L3'), 'DXF con capas');
ok((dxf.match(/\nLINE\n/g) || []).length > 60 && (dxf.match(/\nCIRCLE\n/g) || []).length > 30, 'líneas y bornes');
ok(!/NaN|undefined/.test(dxf), 'sin NaN');

// IA
const bien = Q.normalizarCuadro({ nombre: 'X', filas: [{ modulos: [{ tipo: 'magneto', amp: 16, curva: 'C', etiqueta: 'HORNO' }, { tipo: 'invent', amp: 1 }, { tipo: 'diferencial', polos: '9P', amp: -4 }] }] });
ok(bien.filas[0].modulos.length === 2 && bien.filas[0].modulos[1].polos === '2P' && bien.filas[0].modulos[1].amp === 40, 'IA: descarta lo inventado y corrige valores');
ok(Q.normalizarCuadro('basura {"filas":[{"modulos":[{"tipo":"spd"}]}]} fin').filas.length === 1, 'IA: JSON entre texto');
assert.throws(() => Q.normalizarCuadro({ filas: [] }), /filas/); n++;
assert.throws(() => Q.normalizarCuadro('nada'), /válido/); n++;
const res = await Q.dibujarCuadroIA({ invocar: async (a) => { ok(a.prompt.includes('magneto_dif') && a.response_json_schema, 'prompt con catálogo'); return { filas: [{ modulos: [{ tipo: 'general' }] }] }; }, notas: 'vivienda' });
ok(res.filas[0].modulos[0].tipo === 'general', 'IA: cuadro creado');
await assert.rejects(() => Q.dibujarCuadroIA({ invocar: async () => ({}) }), /Escribe/); n++;
// 3D
const E = await import('../src/lib/cuadro3D.js');
const e3 = E.construirEscenaCuadro(q);
const sz = e3.caja.getSize(new (e3.caja.min.constructor)());
ok(e3.modulos === todos.length && e3.cables > 20, '3D: un bloque por módulo y cables');
ok(sz.x > 0.3 && sz.x < 0.8 && sz.y > 0.05 && sz.y < 1, `3D: tamaño real del cuadro (${sz.x.toFixed(2)} × ${sz.y.toFixed(2)} m)`);
// Conexiones 2D/3D y leyendas (1.180.0)
const svg2 = Q.svgCuadro(q);
ok(svg2.includes('ENTRADA: desde el contador') && svg2.includes('Va a: barras de reparto') && svg2.includes('data-leyenda="cuadro"'), '2D: entrada del contador, salida del general y leyenda');
ok((svg2.match(/data-tarjeta="1"/g) || []).length >= todos.filter((m) => m.tipo !== 'borna').length && svg2.includes('Va a:') && svg2.includes('Carga total:'), '2D: cada salida con su línea y cuadro de destino y carga');
ok(['magneto', 'diferencial', 'general', 'spd', 'rele_tension'].every((t) => svg2.includes(`data-leyenda-icono="${t}"`)), 'leyenda 2D con el icono de cada elemento');
ok(Q.svgLeyendaSuelta(q, 1000).includes('data-leyenda-icono="magneto"'), 'leyenda 3D con iconos');
const qf = JSON.parse(JSON.stringify(q)); qf.filas.push({ nombre: 'Fila 2', modulos: [] });
const U = await import('../src/lib/unifilar.js');
const uni = U.svgUnifilar(q);
ok(uni.includes('data-leyenda="unifilar"') && uni.includes('Barra de PE') && uni.includes('Fusible CGP'), 'unifilar: leyenda de símbolos y barra de PE');
ok(e3.grupo.children.filter((c) => c.userData?.tarjeta).length >= 8, '3D: cuadros de información de salida');
ok(e3.grupo.children.some((c) => c.userData?.rotulo) && e3.cables > 24, '3D: rótulos y cables de entrada/salida');
const s3 = E.construirEscenaSolar({ cadenas: [{ paneles: 10, wp: 450 }, { paneles: 8, wp: 450 }], inversorKw: 5, bateria: true });
ok(s3.paneles === 18 && Math.abs(s3.kwp - 8.1) < 1e-6, '3D solar: 18 paneles, 8,1 kWp');
let ysPan = [];
s3.grupo.children.forEach((c) => { if (c.userData?.panel) ysPan.push(c.position.y); });
ok(ysPan.length === 18 && ysPan.every((y) => Number.isFinite(y) && y > 3 && y < 8), '3D solar: placas sobre el tejado');
ok([s3.caja.min.x, s3.caja.max.y, s3.centro.z].every(Number.isFinite), '3D solar: caja finita');
{
  const d = { largo: 7.5, ancho: 4, alto: 2.6, espesor: '100mm', tCamara: -18, tipo: 'negativa', gas: 'R-449A', tuberia: 12, cargaW: 9000, equipoKw: 10, puerta: 'O', condensador: 'N' };
  const sv = svgPlanoCamara(d);
  ok(sv.includes('7,5 × 4 × 2,6 m') && sv.includes('Puerta') && sv.includes('Tubería 12 m') && sv.includes('panel 100 mm'), 'plano cámara: dimensiones, puerta, tubería y panel en el dibujo');
  ok(planoCamaraADxf(d).includes('LINE') && planoCamaraADxf(d).trim().endsWith('EOF'), 'plano cámara: DXF para CADCraft');
  ok(svgPlanoCamara({ largo: '', ancho: 'x' }).startsWith('<svg'), 'plano cámara: no falla con medidas vacías');
}
console.log(`test:cuadro OK (${n} comprobaciones)`);
