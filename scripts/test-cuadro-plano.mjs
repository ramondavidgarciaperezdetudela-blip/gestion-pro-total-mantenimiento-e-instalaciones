// Cuadro eléctrico del plano: elementos a instalar con características, dibujo y esquema unifilar.
import assert from 'node:assert/strict';
import { montajeTipico, repartirFilas, tablaElementos, resumenMontaje, svgUnifilarPlano, estructuraUnifilar, caracteristicas, camposDe, lista } from '../src/lib/planoCuadro.js';
import { svgCuadro, TIPOS } from '../src/lib/cuadroElectrico.js';

const mods = montajeTipico('camara', true);
const cuadro = repartirFilas(mods, 'Cuadro de cámara 1');
assert.ok(cuadro.filas.length >= 1 && lista(cuadro).length === mods.length, 'todos los elementos repartidos en filas');
const tabla = tablaElementos(cuadro);
assert.equal(tabla.length, mods.length);
assert.ok(tabla.some((f) => /D 25 A/.test(f.carac) && /3P/.test(f.carac)), 'magnetotérmico D con intensidad y polos');
assert.ok(tabla.some((f) => /300 mA/.test(f.carac)), 'diferencial con sensibilidad');
assert.ok(tabla.some((f) => /Tipo 2/.test(f.carac) && /Up 1.5 kV/.test(f.carac)), 'protector de sobretensiones con Up');
assert.ok(tabla.some((f) => f.tipo === 'contactor' && /AC-3/.test(f.carac)), 'contactor con categoría');
assert.ok(tabla.some((f) => f.tipo === 'sonda' && /NTC/.test(f.carac)), 'sonda con su tipo');
const r = resumenMontaje(cuadro, 12);
assert.ok(r.avisos.some((a) => /módulos/.test(a)), 'avisa si no caben en el cuadro previsto');
assert.equal(resumenMontaje(cuadro, 0).avisos.filter((a) => /diferencial|general/.test(a)).length, 0);

const est = estructuraUnifilar(cuadro);
assert.equal(est.cab.length, 2, 'cabecera: general y protector');
assert.equal(est.grupos.length, 2, 'dos diferenciales');
assert.equal(est.grupos[0].salidas.length, 2, 'dos salidas bajo el primer diferencial');
assert.equal(est.grupos[0].salidas[0].cadena.length, 2, 'el compresor lleva contactor y guardamotor');
assert.equal(est.mando.length, 4, 'fuente, controlador y dos sondas');

const uni = svgUnifilarPlano(cuadro, { nombre: 'Cuadro de cámara 1' });
assert.ok(uni.startsWith('<svg') && uni.includes('ESQUEMA UNIFILAR') && uni.includes('Compresor') && uni.includes('MANDO Y CONTROL'));
assert.ok(!/NaN|undefined/.test(uni), 'sin NaN ni undefined en el dibujo');
const dib = svgCuadro(cuadro);
assert.ok(dib.includes('<svg') && !/NaN/.test(dib), 'dibujo del cuadro');
for (const t of ['guardamotor', 'rele_termico', 'sonda', 'controlador', 'fuente', 'seccionador', 'fusible', 'rele_aux', 'arrancador']) {
  assert.ok(TIPOS[t], t); assert.ok(camposDe(t).length >= 1, `campos de ${t}`);
}
assert.equal(caracteristicas({ tipo: 'magneto', curva: 'C', amp: '16', polos: '1P+N', poder_corte: '6' }), 'C 16 A · 1P+N · 6 kA');
const vacio = svgUnifilarPlano({ filas: [{ modulos: [] }] });
assert.ok(vacio.startsWith('<svg'));
console.log(`Cuadro del plano: ${mods.length} elementos, ${est.grupos.length} grupos, unifilar y dibujo correctos`);
