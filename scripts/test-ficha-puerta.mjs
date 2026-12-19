// Ficha técnica al colocar equipos, puerta de cámara y gas refrigerante.
import assert from 'node:assert/strict';
import { elementoDe, pideFichaAlColocar, GASES_REFRIGERANTES, CAMPOS_PUERTA_CAMARA, TIPOS_PUERTA_CAMARA } from '../src/lib/planoFrigorificoCatalogo.js';

for (const id of ['compresor', 'grupo_frio', 'evaporador', 'evaporador_zapatilla', 'condensadora_agua', 'puerta_camara', 'control_temperatura', 'central_frigorifica']) {
  assert.ok(elementoDe(id), `existe ${id}`);
  assert.ok(pideFichaAlColocar(elementoDe(id)), `${id} pide la ficha al colocarlo`);
}
assert.ok(!pideFichaAlColocar(elementoDe('texto') || { id: 'texto' }));
for (const id of ['compresor', 'grupo_frio', 'evaporador', 'evaporador_zapatilla', 'condensadora_agua']) {
  const g = elementoDe(id).campos.find((c) => c.id === 'refrigerante');
  assert.ok(g && g.opciones.includes('R-449A'), `${id} pide el gas refrigerante`);
}
assert.ok(GASES_REFRIGERANTES.length >= 10);
assert.deepEqual(TIPOS_PUERTA_CAMARA, ['Pivotante sin rampa', 'Pivotante con rampa', 'Corredera sin rampa', 'Corredera con rampa']);
const ids = CAMPOS_PUERTA_CAMARA.map((c) => c.id);
for (const k of ['ancho_cm', 'alto_cm', 'espesor_hoja_mm', 'tipo_puerta', 'hacha_seguridad', 'cuadro_electrico', 'extractor_calor', 'sonda_ambiente', 'sonda_desescarche', 'sonda_producto']) assert.ok(ids.includes(k), k);
assert.equal(elementoDe('puerta_camara').campos.length, CAMPOS_PUERTA_CAMARA.length);
console.log('Ficha técnica, puerta de cámara y gas: todas las pruebas correctas');
