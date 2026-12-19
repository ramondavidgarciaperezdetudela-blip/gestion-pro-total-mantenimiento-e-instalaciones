// Tuberías: longitud con subidas, diámetros y curvas 3D.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { longitudConexion } from '../src/lib/planoCalculo.js';
import { diametroMm, redondearRuta } from '../src/lib/plano3DReal.js';

const els = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 500, y: 0 }];
const conn = { from_id: 'a', to_id: 'b', path: [{ x: 250, y: 0, dz: 0.5 }, { x: 400, y: 0, dz: -0.5 }] };
assert.equal(Math.round(longitudConexion(conn, els, 50) * 100) / 100, 11);
assert.equal(Math.round(longitudConexion({ ...conn, path: [] }, els, 50) * 100) / 100, 10);
assert.equal(Math.round(diametroMm('5/8"')), 16);
assert.equal(Math.round(diametroMm('3/8"')), 10);
assert.equal(diametroMm('22 mm'), 22);
assert.equal(diametroMm(''), null);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const recta = redondearRuta([V(0, 0, 0), V(1, 0, 0), V(1, 1, 0)], 0.1, 6);
assert.ok(recta.length > 5, 'la esquina se redondea');
assert.ok(recta.every((p) => p.x <= 1.0001 && p.y >= -0.0001));
assert.ok(!recta.some((p) => Math.abs(p.x - 1) < 1e-9 && Math.abs(p.y) < 1e-9), 'no pasa por la esquina viva');
console.log('Tuberías con curvas y subidas: todas las pruebas correctas');
import { CAMPOS_CONTROL_TEMPERATURA, avisosControl } from '../src/lib/planoControlTemperatura.js';
import { elementoDe } from '../src/lib/planoFrigorificoCatalogo.js';
const ids = elementoDe('control_temperatura').campos.map((c) => c.id);
for (const k of ['marca', 'modelo', 'temp_min_c', 'temp_max_c', 'histeresis_k', 'descarche_cada_h', 'descarche_duracion_min']) assert.ok(ids.includes(k), k);
assert.equal(CAMPOS_CONTROL_TEMPERATURA.length, ids.length);
assert.equal(avisosControl({ consigna_c: 2, temp_min_c: -2, temp_max_c: 8, histeresis_k: 2, alarma_alta_c: 10, alarma_baja_c: -4 }).length, 0);
assert.ok(avisosControl({ temp_min_c: 9, temp_max_c: 8 }).length >= 1);
console.log('Termostato configurable: pruebas correctas');
import { construirEscena3D } from '../src/lib/plano3DReal.js';
for (const salida of ['superior', 'lateral']) {
  const elementos = [{ id: 'a', type: 'compresor', x: 100, y: 100, w_m: 1, h_m: 1, datos: {} }, { id: 'b', type: 'evaporador', x: 600, y: 140, w_m: 1, h_m: 1, datos: {} }];
  const esc = construirEscena3D({ walls: [], elements: elementos, scale: 50,
    connections: [{ id: 'c', type: 'refrigerante', from_id: 'a', to_id: 'b', salida, gas_diameter: '5/8"', liquid_diameter: '3/8"', path: [{ x: 300, y: 100, dz: 0.6 }, { x: 450, y: 100 }, { x: 500, y: 140, dz: -0.6 }] }] });
  assert.equal(esc.stats.conexiones, 1);
  let mallas = 0; esc.grupo.traverse((o) => { if (o.isMesh) mallas++; });
  assert.ok(mallas > 30, `tubería 3D (${salida}) con curvas: ${mallas} piezas`);
}
console.log('Escena 3D con tuberías que suben y bajan: correcta');
