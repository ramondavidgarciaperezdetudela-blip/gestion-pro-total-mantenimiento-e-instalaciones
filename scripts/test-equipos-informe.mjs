// Equipos recomendados (≥5), evaporador de cada equipo y datos completos del cliente.
import assert from 'node:assert/strict';
import { elegirEquipos, rangoTemperatura, MIN_RECOMENDADOS } from '../src/lib/rangoEquipos.js';
import { elegirEvaporador, esMonobloc } from '../src/lib/evaporadorCamara.js';
import { filasCliente, htmlDatosCliente, nombreCliente } from '../src/lib/datosCliente.js';

assert.deepEqual(rangoTemperatura('-5/+10°C'), { min: -5, max: 10 });
assert.deepEqual(rangoTemperatura('-15/0°C'), { min: -15, max: 0 });

const cat = [
  { brand: 'A', model: 'a1', power_kw: 1.5, gas: 'R-449A', temp_range: '0/+10°C', type: 'Monobloc' },
  { brand: 'A', model: 'a2', power_kw: 3, gas: 'R-449A', temp_range: '-5/+10°C', type: 'Split' },
  { brand: 'A', model: 'a3', power_kw: 5, gas: 'R-449A', temp_range: '-10/+5°C', type: 'Split' },
  { brand: 'B', model: 'b1', power_kw: 6, gas: 'R-452A', temp_range: '-10/+5°C', type: 'Split' },
  { brand: 'B', model: 'b2', power_kw: 8, gas: 'R-452A', temp_range: '-15/0°C', type: 'Split' },
  { brand: 'B', model: 'b3', power_kw: 10, gas: 'R-452A', temp_range: '-20/-5°C', type: 'Split' },
  { brand: 'C', model: 'c1', power_kw: 4, gas: 'R-290', temp_range: '-5/+5°C', type: 'Monobloc' },
];
for (const [carga, t] of [[1000, 2], [4760, -18], [9000, 0], [20000, -18]]) {
  const r = elegirEquipos(cat, carga, t, 'R-449A');
  assert.equal(r.length, MIN_RECOMENDADOS, `5 equipos para ${carga} W a ${t} °C`);
  assert.equal(new Set(r.map((e) => e.model)).size, 5, 'sin repetidos');
}
// Para -18 °C el primero cubre la temperatura y la potencia; el que no cubre el rango lleva aviso.
const frio = elegirEquipos(cat, 4760, -18, 'R-449A');
assert.equal(frio[0].model, 'b3');
assert.ok(frio.slice(1).every((e) => e.aviso), 'los que no cubren -18 °C llevan aviso');

// Evaporador: monobloc = todo junto; split = capacidad ≥ la del equipo.
assert.equal(esMonobloc({ type: 'Monobloc' }), true);
assert.equal(elegirEvaporador({ equipo: { type: 'Monobloc', power_kw: 2 }, cargaW: 1500, tCamara: 2 }).integrado, true);
const ev = elegirEvaporador({ equipo: { type: 'Split', power_kw: 5 }, cargaW: 4000, tCamara: -18, largo: 4, alto: 2.5 });
assert.equal(ev.integrado, false);
assert.ok(ev.capacidadKw >= 5, 'capacidad del evaporador ≥ la del equipo');
assert.match(ev.desescarche, /Resistencias/);
assert.match(ev.pasoAleta, /7|9|10|12/);
const evPos = elegirEvaporador({ equipo: { type: 'Split', power_kw: 3 }, cargaW: 2000, tCamara: 2, largo: 3, alto: 2.4 });
assert.equal(evPos.pasoAleta, '4 mm');

// Datos del cliente: todos, no solo el nombre.
const c = { name: 'María', surname: 'López', company_name: 'Bar La Plaza S.L.', nif: 'B123', phone: '971', mobile: '600', email: 'm@x.es', address: 'C/ Mayor 1', postal_code: '07001', city: 'Palma' };
const filas = Object.fromEntries(filasCliente(c));
for (const k of ['Cliente', 'NIF / CIF', 'Dirección', 'Teléfono', 'Móvil', 'Correo']) assert.ok(filas[k], k);
assert.match(filas['Dirección'], /Palma/);
assert.equal(nombreCliente(c), 'María López (Bar La Plaza S.L.)');
assert.match(htmlDatosCliente(c), /B123/);
assert.deepEqual(filasCliente({ contact_name: 'Solo nombre' }), [['Cliente', 'Solo nombre']]);
assert.equal(htmlDatosCliente(null), '');

console.log('Equipos recomendados, evaporador y datos de cliente: todas las pruebas correctas');
