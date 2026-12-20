// Prueba de la lectura de copias por flujo: formatos distintos, textos con comillas y llaves, tildes y registros que cruzan trozos.
import { indexarFlujo, leerRegistros, leerValor } from '../src/lib/copiaFlujo.js';
import assert from 'node:assert/strict';

const raro = 'Ca\u00f1er\u00eda "doble" con {llaves} y [corchetes], coma, \\ barra \\\\ y emoji \u{1F600} \n salto';
const clientes = Array.from({ length: 3000 }, (_, i) => ({ id: `c${i}`, name: `Cliente ${i} ${raro}`, nota: 'x'.repeat(i % 97), n: i, ok: i % 2 === 0, lista: [1, 2, { a: ']' }] }));
const planes = Array.from({ length: 40 }, (_, i) => ({ id: `p${i}`, imagen: 'A'.repeat(200000 + i), t: raro })); // registros grandes que cruzan varios trozos
const vacia = [];
const base = { exported_at: '2026-12-20T10:00:00Z', version: '3.0', app: 'TechManager Pro', config_local: { a: '1', b: '{"x":[1,2]}' }, Contact: clientes, RefrigerationPlan: planes, Vacia: vacia, ultimo: 7 };

async function comprobar(texto, nombre) {
  const file = new Blob([texto]);
  const idx = await indexarFlujo(file);
  const por = Object.fromEntries(idx.claves.map((c) => [c.nombre, c]));
  assert.deepEqual(Object.keys(por).sort(), Object.keys(base).sort(), `${nombre}: claves`);
  assert.equal(por.Contact.tipo, 'lista'); assert.equal(por.config_local.tipo, 'objeto');
  assert.equal(await leerValor(file, por.ultimo.ini, por.ultimo.fin), 7, `${nombre}: valor suelto`);
  assert.equal((await leerValor(file, por.version.ini, por.version.fin)), '3.0');
  assert.deepEqual(await leerValor(file, por.config_local.ini, por.config_local.fin), base.config_local);
  for (const [clave, lista] of [['Contact', clientes], ['RefrigerationPlan', planes], ['Vacia', vacia]]) {
    const leidos = []; let lotes = 0;
    const n = await leerRegistros(file, por[clave].ini, por[clave].fin, async (l) => { lotes++; assert.ok(l.length <= 200); leidos.push(...l); });
    assert.equal(n, lista.length, `${nombre}: ${clave} cuenta`);
    assert.deepEqual(leidos, lista, `${nombre}: ${clave} contenido`);
    if (clave === 'Contact') assert.ok(lotes >= 15, 'lotes pequeños');
  }
}
await comprobar(JSON.stringify(base), 'una linea');
await comprobar(JSON.stringify(base, null, 2), 'con sangrias');
await comprobar('\ufeff' + JSON.stringify(base).replace(/,"/g, ',\r\n"'), 'BOM y CRLF');
// Formato propio de la copia: cada seccion tras ",\n"
const claves = Object.keys(base);
await comprobar('{\n' + claves.map((k) => `${JSON.stringify(k)}:${JSON.stringify(base[k])}`).join(',\n') + '\n}\n', 'formato de copia');
// Copia rota al final: lo entero se lee igual
{
  const t = JSON.stringify({ A: [{ id: 1 }, { id: 2 }, { id: 3 }] }); const file = new Blob([t.slice(0, t.length - 12)]);
  const idx = await indexarFlujo(file); const a = idx.claves.find((c) => c.nombre === 'A');
  const l = []; await leerRegistros(file, a.ini, a.fin, async (x) => l.push(...x)); assert.ok(l.length >= 1 && l.every((r) => r.id));
}
console.log('Copia por flujo OK');
