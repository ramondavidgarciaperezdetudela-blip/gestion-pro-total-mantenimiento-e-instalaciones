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

// Líneas de líquido y de gas independientes, presiones del compresor e instrumentos.
import { lineaDeAccesorio, lineaSugerida, LINEAS_FRIGO } from '../src/lib/planoLineas.js';
import { crearConexion } from '../src/lib/planoCalculo.js';
assert.equal(lineaDeAccesorio('valvula_expansion'), 'liquido');
assert.equal(lineaDeAccesorio('visor_liquido'), 'liquido');
assert.equal(lineaDeAccesorio('recibidor'), 'liquido');
assert.equal(lineaDeAccesorio('valvula_solenoide'), 'liquido');
assert.equal(lineaDeAccesorio('separador_aceite'), 'gas');
assert.equal(lineaDeAccesorio('acumulador_aspiracion'), 'gas');
assert.equal(lineaDeAccesorio('compresor'), null);
assert.equal(lineaSugerida('compresor', 'visor_liquido', 'ambas'), 'liquido');
assert.equal(lineaSugerida('compresor', 'separador_aceite', 'ambas'), 'gas');
assert.equal(lineaSugerida('compresor', 'evaporador', 'gas'), 'gas');
assert.equal(crearConexion('refrigerante', 'a', 'b').linea, 'ambas');
assert.equal(Object.keys(LINEAS_FRIGO).length, 3);
const cc = elementoDe('compresor').campos.map((c) => c.id);
assert.ok(cc.includes('presion_alta_bar') && cc.includes('presion_baja_bar'));
for (const id of ['higrometro', 'termometro_camara', 'termometro_reloj']) assert.ok(elementoDe(id), id);
console.log('Líneas de líquido y gas, presiones e instrumentos: correctas');
