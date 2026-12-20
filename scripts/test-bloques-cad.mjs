// Apartados separados del plano y bloques CAD reales para todo el catálogo.
import assert from 'node:assert/strict';
import { ELEMENTOS, APARTADOS, apartadoDe, elementosDeApartado } from '../src/lib/planoFrigorificoCatalogo.js';
import { primitivasBloque, TIENE_DIBUJO_CAD } from '../src/lib/planoBloquesCad.js';
import { construirDXFCadcraft } from '../src/lib/planoCadcraftExport.js';

const ids = new Set(APARTADOS.map((a) => a.id));
for (const sep of [['hidraulica', 'calefaccion', 'acs'], ['ventilacion', 'conductos'], ['electricidad', 'aparamenta']]) {
  for (const a of sep) assert.ok(ids.has(a), `falta el apartado ${a}`);
}
let total = 0;
for (const a of APARTADOS) total += elementosDeApartado(a.id).length;
// Las protecciones y el mando de cuadro (aparamenta) salen además dentro de Electricidad.
const aparamenta = elementosDeApartado('aparamenta').length;
// Los menús de aerotermia, solar térmica, UTA, VRF, gas y fontanería enseñan también equipos de otros menús (se cuentan aparte).
let repetidos = 0;
for (const a of ['aerotermia', 'solar_termica', 'uta', 'vrf', 'gas', 'fontaneria']) repetidos += elementosDeApartado(a).filter((e) => apartadoDe(e) !== a).length;
assert.equal(total, ELEMENTOS.length + aparamenta + repetidos, 'todo equipo está en su apartado (y la aparamenta también en Electricidad)');
assert.ok(elementosDeApartado('electricidad').some((e) => e.id === 'magnetotermico') && elementosDeApartado('electricidad').some((e) => e.id === 'contactor'), 'magnetotérmicos y contactores en Electricidad');
for (const e of ELEMENTOS) assert.ok(ids.has(apartadoDe(e)), `${e.id} sin apartado`);
assert.ok(elementosDeApartado('aparamenta').some((e) => e.id === 'magnetotermico'));
assert.ok(elementosDeApartado('acs').some((e) => e.id === 'acumulador_acs'));
assert.ok(elementosDeApartado('conductos').some((e) => e.id === 'rejilla_impulsion'));

for (const e of ELEMENTOS) {
  assert.ok(TIENE_DIBUJO_CAD(e), `${e.id} sin dibujo CAD propio`);
  const p = primitivasBloque(e);
  assert.ok(p.length >= 2, `${e.id}: dibujo demasiado pobre`);
  for (const [t, ...q] of p) {
    assert.ok('LRCAT'.includes(t), `${e.id}: primitiva ${t}`);
    q.slice(0, t === 'T' ? 3 : q.length).forEach((v) => assert.ok(typeof v === 'number' && Number.isFinite(v), `${e.id}: valor ${v}`));
  }
}
const els = ELEMENTOS.map((e, i) => ({ id: `e${i}`, type: e.id, x: i * 60, y: 0, rot: 0 }));
const r = construirDXFCadcraft({ elements: els });
assert.equal(r.equipos, ELEMENTOS.length, 'todos los equipos salen al DXF (incluida hidráulica)');
assert.ok(r.texto.includes('EQUIPO-ACS') && r.texto.includes('EQUIPO-APARAMENTA'), 'capas por apartado');
assert.ok((r.texto.match(/\nCIRCLE\n/g) || []).length > 50 && (r.texto.match(/\nARC\n/g) || []).length > 10, 'bloques con círculos y arcos');
console.log(`Bloques CAD y apartados: todas las pruebas correctas (${ELEMENTOS.length} equipos)`);
