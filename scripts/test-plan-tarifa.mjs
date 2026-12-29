import assert from 'node:assert/strict';
import { leerDescuento, costeConDescuento, descuentoDe, planificarTarifa, mayoresCambios } from '../src/lib/planTarifa.js';
import { numeroTarifa } from '../src/lib/numeroTarifa.js';

assert.equal(numeroTarifa('.95'), 0.95, 'precio como texto sin cero');
for (const [v, e] of [['', 0], ['35', 35], ['35,5 %', 35.5], ['0', 0], ['100', null], ['-5', null], ['abc', null]]) assert.equal(leerDescuento(v), e, `descuento ${v}`);
assert.equal(costeConDescuento(15.15, 40), 9.09);
assert.equal(costeConDescuento(18.15, 50), 9.08, 'medio céntimo hacia arriba');
assert.equal(costeConDescuento(0.0345, 0), 0.0345, 'sin descuento no se toca');
assert.equal(costeConDescuento(0.01, 90), 0.01, 'nunca queda a cero');
const fam = [{ prefijo: 'AA', descuento: 50 }, { prefijo: 'aa01', descuento: 60 }];
assert.equal(descuentoDe('AA01031', 30, fam), 60, 'gana la familia más concreta');
assert.equal(descuentoDe('AA99', 30, fam), 50); assert.equal(descuentoDe('WE1', 30, fam), 30); assert.equal(descuentoDe('', 30, fam), 30);

const it = (c, p, n = `Artículo ${c}`) => ({ product_code: c, product_name: n, cost_price: p, unit: 'ud', notes: '', brand: '', image_url: '' });
const opc = { general: 40, margen: 30 };
const p1 = planificarTarifa([it('A1', 100), it('A2', 10)], [], opc);
assert.equal(p1.nuevos.length, 2);
assert.deepEqual(p1.nuevos[0].datos, { pvp_price: 100, discount: 40, cost_price: 60, sale_price: 78, margin: 30 });
const guardados = p1.nuevos.map((x, i) => ({ id: `id${i}`, ...x.item, ...x.datos }));
const p2 = planificarTarifa([it('A1', 100), it('A2', 10)], guardados, opc);
assert.deepEqual([p2.nuevos.length, p2.cambios.length, p2.iguales], [0, 0, 2], 'la misma tarifa no escribe nada');
guardados[0].discount = 55; guardados[0].margin = 20; // descuento y margen propios
const p3 = planificarTarifa([it('a1 ', 200), it('A3', 5)], guardados, opc);
assert.deepEqual([p3.nuevos.length, p3.cambios.length, p3.suben, p3.noVienen], [1, 1, 1, 1]);
assert.deepEqual([p3.cambios[0].id, p3.cambios[0].datos.cost_price, p3.cambios[0].datos.sale_price], ['id0', 90, 108], 'respeta lo propio');
assert.equal(planificarTarifa([it('A1', 200)], guardados, { ...opc, conservar: false }).cambios[0].datos.cost_price, 120, 'o aplica lo general');
const vieja = [{ id: 'v', product_code: 'A1', product_name: 'Artículo A1', cost_price: 100, sale_price: 130, margin: 30 }];
const p4 = planificarTarifa([it('A1', 100)], vieja, opc);
assert.deepEqual([p4.bajan, p4.cambios[0].datos.cost_price], [1, 60], 'corrige las que tenían el PVP como coste');
assert.equal(Math.round(mayoresCambios(p4.cambios)[0].pct), -40);
assert.equal(planificarTarifa([it('', 5, 'Válvula')], [{ id: 'n', product_name: 'valvula', cost_price: 4 }], {}).cambios.length, 1, 'sin referencia, por nombre');
console.log('Plan de tarifa y descuentos: OK');
