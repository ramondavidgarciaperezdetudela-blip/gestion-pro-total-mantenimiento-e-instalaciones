// Catálogo completo, protecciones con características y tamaño de desagüe.
import assert from 'node:assert/strict';
import { ELEMENTOS, APARTADOS, apartadoDe, elementoDe, pideFichaAlColocar } from '../src/lib/planoFrigorificoCatalogo.js';
import { COMPLETOS } from '../src/lib/planoCatalogoCompleto.js';
import { build } from 'esbuild';
import { unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { TIENE_DIBUJO_CAD } from '../src/lib/planoBloquesCad.js';
import { resumenProteccion, avisosProteccion } from '../src/lib/planoProtecciones.js';
import { etiquetaDesague, DESAGUE_POR_EQUIPO } from '../src/lib/planoDesagues.js';
import { claseDe } from '../src/lib/planoVista3D.js';

// Los dibujos son JSX: se empaquetan un momento para poder comprobar que cada equipo nuevo tiene el suyo.
const salida = path.resolve('scripts/.tmp-completos.mjs');
await build({ entryPoints: ['src/components/plano_frigorifico/simbolosCompletos.jsx'], bundle: true, format: 'esm', outfile: salida, loader: { '.jsx': 'jsx' }, jsx: 'automatic', logLevel: 'silent', alias: { '@': path.resolve('src') } });
const { TIPOS_COMPLETOS } = await import(pathToFileURL(salida).href);
unlinkSync(salida);

const ids = ELEMENTOS.map((e) => e.id);
assert.equal(new Set(ids).size, ids.length, 'sin ids repetidos');
for (const [id, apartado] of COMPLETOS.map((c) => [c[0], c[1]])) {
  assert.ok(elementoDe(id), `${id} está en el catálogo`);
  assert.equal(apartadoDe(elementoDe(id)), apartado, `${id} en su apartado`);
  assert.ok(TIPOS_COMPLETOS.includes(id), `${id} tiene dibujo realista`);
  assert.ok(TIENE_DIBUJO_CAD(elementoDe(id)), `${id} tiene bloque CAD`);
  assert.notEqual(claseDe(id), undefined);
}
for (const a of APARTADOS.filter((x) => x.id !== 'ia')) assert.ok(ids.filter((i) => apartadoDe(elementoDe(i)) === a.id).length >= 5, `${a.id} completo`);
for (const k of ['luz_camara_fluorescente', 'luz_camara_bombilla', 'interruptor_luz_camara', 'sirena_flash', 'sensor_presion_camara', 'alarma_encerrado']) assert.ok(elementoDe(k), k);

// Protecciones: características completas
const mg = elementoDe('magnetotermico').campos.map((c) => c.id);
for (const k of ['intensidad_a', 'curva', 'polos', 'poder_corte_ka', 'tension_v', 'norma', 'clase_limitacion', 'circuito']) assert.ok(mg.includes(k), `magnetotérmico ${k}`);
const df = elementoDe('diferencial').campos.map((c) => c.id);
for (const k of ['sensibilidad_ma', 'clase', 'polos', 'retardo', 'poder_corte_ka', 'rearme_automatico']) assert.ok(df.includes(k), `diferencial ${k}`);
const sp = elementoDe('spd_transitorias').campos.map((c) => c.id);
for (const k of ['tipo_spd', 'uc_v', 'up_kv', 'in_ka', 'imax_ka', 'iimp_ka', 'proteccion_previa', 'cartucho_enchufable']) assert.ok(sp.includes(k), `SPD ${k}`);
assert.ok(pideFichaAlColocar(elementoDe('magnetotermico')) && pideFichaAlColocar(elementoDe('diferencial')) && pideFichaAlColocar(elementoDe('spd_tipo2')));
assert.equal(resumenProteccion('magnetotermico', { curva: 'C', intensidad_a: '16', polos: '1P+N', poder_corte_ka: '6' }), 'C 16 A 1P+N 6 kA');
assert.equal(resumenProteccion('diferencial', { intensidad_a: '40', sensibilidad_ma: '30', clase: 'A', polos: '2P' }), '40 A 30 mA A 2P');
assert.ok(avisosProteccion('magnetotermico', { intensidad_a: '32', seccion_cable_mm2: '2.5' }).length === 1);
assert.ok(avisosProteccion('spd_tipo1', {}).length === 0 && avisosProteccion('spd_transitorias', { tipo_spd: 'Tipo 1' }).length === 1);

// Desagües con tamaño
assert.equal(etiquetaDesague('inodoro', {}), 'Ø110');
assert.equal(etiquetaDesague('lavabo', { diametro_desague_mm: '50' }), 'Ø50');
assert.equal(etiquetaDesague('compresor'), '');
for (const id of Object.keys(DESAGUE_POR_EQUIPO)) { const e = elementoDe(id); if (e) assert.ok(e.campos.some((c) => c.id === 'diametro_desague_mm'), `${id} pide el diámetro del desagüe`); }
console.log(`Catálogo completo: ${ids.length} equipos, protecciones y desagües correctos`);
