// Paredes (material, cámara de aire), líneas nuevas y apartados del plano.
import assert from 'node:assert/strict';
import { MATERIALES_PARED, materialDe, espesorPared, tieneCamaraAire, grosorCamaraAire } from '../src/lib/planoParedes.js';
import { LINEAS, esLineaAgua, TIPOS_TUBERIA_AGUA } from '../src/lib/planoLineas.js';
import { APARTADOS, elementoDe, ELEMENTOS } from '../src/lib/planoFrigorificoCatalogo.js';
import { presupuestoAproximado } from '../src/lib/instalacionCalculos.js';

const cols = MATERIALES_PARED.map((m) => m.color);
assert.equal(new Set(cols).size, cols.length, 'cada material tiene un color distinto');
assert.ok(MATERIALES_PARED.some((m) => m.id === 'ladrillo_visto') && MATERIALES_PARED.some((m) => m.id === 'bloque_visto'));
const base = { thickness: 20 };
const sin = espesorPared({ ...base, material: 'ladrillo_visto' });
const con = espesorPared({ ...base, material: 'ladrillo_visto', camara_aire: true, camara_aire_mm: 80 });
assert.ok(con > sin, 'la cámara de aire suma espesor');
assert.equal(tieneCamaraAire({ camara_aire: true }), true);
assert.equal(tieneCamaraAire({}), false);
assert.equal(grosorCamaraAire({ camara_aire: true }), 50);
assert.ok(materialDe({ material: 'bloque_visto' }).id === 'bloque_visto');

assert.deepEqual(TIPOS_TUBERIA_AGUA.sort(), ['acs', 'agua_fria', 'calefaccion', 'gas', 'retorno_acs', 'solar_ida', 'solar_retorno']);
assert.ok(esLineaAgua('acs') && !esLineaAgua('electrica'));
assert.ok(Object.values(LINEAS).every((l) => l.color && l.precioM > 0));

assert.ok(APARTADOS.some((a) => a.id === 'sanitaria'));
assert.ok(ELEMENTOS.length >= 250, 'catálogo ampliado');
assert.ok(elementoDe('camara_frigorifica'));

const plan = { scale: 50, elements: [{ id: 'a', type: 'camara_frigorifica', x: 0, y: 0 }, { id: 'b', type: 'camara_frigorifica', x: 500, y: 0 }],
  connections: [{ id: 'c1', type: 'acs', from_id: 'a', to_id: 'b' }, { id: 'c2', type: 'agua_fria', from_id: 'a', to_id: 'b' }] };
const p = presupuestoAproximado(plan, () => null);
assert.ok(p.lineas.some((l) => l.concepto.startsWith('Agua caliente')) && p.lineas.some((l) => l.concepto.startsWith('Agua fría')));
console.log('Paredes, líneas y apartados: todas las pruebas correctas');
