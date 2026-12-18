// Precio orientativo del plano sacado de la tarifa del proveedor elegido.
import assert from 'node:assert/strict';
import { indexar } from '../src/lib/buscarArticulos.js';
import { precioEnTarifa, proveedoresConTarifa, consultasDe } from '../src/lib/precioProveedorPlano.js';
import { elementoDe } from '../src/lib/planoFrigorificoCatalogo.js';
import { presupuestoAproximado } from '../src/lib/instalacionCalculos.js';

const art = (proveedor, nombre, precio, ref = '') => ({ ref, nombre, extra: '', proveedor, precio, origen: 'Tarifa de proveedor' });
const indice = indexar([
  art('Zanotti', 'Unidad condensadora Zanotti GMP 2 HP', 1200, 'GMP2'), art('Zanotti', 'Unidad condensadora Zanotti GMP 3 HP', 1500, 'GMP3'), art('Zanotti', 'Evaporador cubico FNH', 420, 'FNH1'),
  art('KIDE', 'Unidad condensadora KIDE 2 HP', 1100, 'K2'), art('KIDE', 'Magnetotermico 2P 16A', 14, 'MT16'),
  { ref: 'X', nombre: 'Condensadora mia', extra: '', proveedor: 'Mia', precio: 1, origen: 'Mi base de datos' },
]);
assert.deepEqual(proveedoresConTarifa(indice).map((p) => p.nombre).sort(), ['KIDE', 'Zanotti']);
const z = precioEnTarifa(indice, 'Zanotti', elementoDe('condensadora_aire'));
assert.ok(z && z.precio === 1350 && z.proveedor === 'Zanotti', 'mediana de las condensadoras de Zanotti');
const k = precioEnTarifa(indice, 'KIDE', elementoDe('condensadora_aire'));
assert.equal(k.precio, 1100);
assert.equal(precioEnTarifa(indice, 'KIDE', elementoDe('evaporador')), null, 'KIDE no tiene evaporadores: no se inventa');
assert.equal(precioEnTarifa(indice, 'Mia', elementoDe('condensadora_aire')), null, 'solo tarifas de proveedor');
assert.ok(consultasDe(elementoDe('lavabo')).includes('lavabo'));

const plan = { scale: 50, elements: [{ id: 'a', type: 'condensadora_aire' }, { id: 'b', type: 'condensadora_aire' }, { id: 'c', type: 'magnetotermico' }], connections: [] };
const precioDe = (t) => precioEnTarifa(indice, 'KIDE', elementoDe(t))?.precio ?? null;
precioDe.detalle = (t) => (precioEnTarifa(indice, 'KIDE', elementoDe(t)) ? 'tarifa KIDE' : '');
const p = presupuestoAproximado(plan, precioDe);
const l = p.lineas.find((x) => x.concepto.startsWith('Condensadora aire'));
assert.equal(l.unidades, 2); assert.equal(l.precioUnidad, 1100); assert.ok(l.concepto.includes('tarifa KIDE'));
console.log('Precio orientativo desde la tarifa del proveedor: todas las pruebas correctas');
