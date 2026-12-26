// Los enlaces de presupuesto y SAT llevan una clave secreta que el servidor comprueba.
import { readFileSync } from 'node:fs';
import { parametroClave, claveDe, registrarGuardado, anadirEntrada } from '../src/lib/clavePublica.js';

let fallos = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'MAL'} ${m}`); if (!c) fallos++; };
const guardadas = [];
registrarGuardado((entidad, id, e) => guardadas.push([entidad, id, e]));

const doc = { id: 'abc123' };
const p1 = parametroClave(doc, 'Invoice');
ok(/^&k=[a-f0-9]{32}$/.test(p1), 'el enlace lleva una clave de 128 bits');
ok(parametroClave(doc, 'Invoice') === p1 && guardadas.length === 1, 'la clave se crea una vez y se reutiliza');
ok(claveDe({ id: 'otro', public_token: doc.public_token }) === '', 'una copia del documento no hereda la clave');
ok(anadirEntrada('a,b,c,d,e', 'f') === 'b,c,d,e,f', 'se guardan como mucho cinco claves');

const lee = (f) => readFileSync(`base44/functions/${f}/entry.ts`, 'utf8');
let hayFunciones = true;
try { lee('getSATPublico'); } catch { hayFunciones = false; } // la versión sin Base44 no las lleva
if (hayFunciones) {
  for (const f of ['getPresupuestoPublico', 'getSATPublico', 'aceptarPresupuesto', 'aceptarSAT', 'enviarCopiaFirmada']) {
    ok(/!claveCorrecta\((doc|order), clave\)/.test(lee(f)), `${f} exige la clave`);
  }
  // La comprobación del servidor, ejecutada de verdad.
  const ts = readFileSync('base44/shared/seguridadPublica.ts', 'utf8');
  const { transformSync } = await import('esbuild');
  const js = transformSync(ts, { loader: 'ts', format: 'esm' }).code;
  const m = await import(`data:text/javascript,${encodeURIComponent(js)}`);
  const k = p1.slice(3);
  ok(m.claveCorrecta(doc, k), 'servidor: la clave buena abre');
  ok(!m.claveCorrecta(doc, 'f'.repeat(32)) && !m.claveCorrecta(doc, '') && !m.claveCorrecta(doc, undefined), 'servidor: sin clave o con otra no abre');
  ok(!m.claveCorrecta({ id: 'otro', public_token: doc.public_token }, k), 'servidor: la clave no sirve para otro documento');

  // Las funciones de verdad, con una base de datos simulada.
  const { build } = await import('esbuild');
  const orden = { id: 'ord1', order_number: '7', contact_name: 'Cliente de prueba' };
  orden.public_token = `ord1.${'a'.repeat(32)}`;
  globalThis.__db = { SATOrder: [orden], Invoice: [{ ...doc, contact_name: 'Cliente de prueba' }], CompanySettings: [{ company_name: 'Empresa' }] };
  const falso = `export const createClientFromRequest = () => { const t = (n) => ({ filter: async (q) => (globalThis.__db[n] || []).filter((r) => r.id === q.id), list: async () => globalThis.__db[n] || [], update: async () => { globalThis.__escrituras = (globalThis.__escrituras || 0) + 1; } }); return { asServiceRole: { entities: new Proxy({}, { get: (_, n) => t(n) }) } }; };`;
  const llamar = async (f, cuerpo) => {
    const r = await build({ entryPoints: [`base44/functions/${f}/entry.ts`], bundle: true, write: false, format: 'esm', plugins: [{ name: 'falso', setup(b) {
      b.onResolve({ filter: /^npm:@base44/ }, () => ({ path: 'sdk', namespace: 'falso' }));
      b.onLoad({ filter: /.*/, namespace: 'falso' }, () => ({ contents: falso }));
    } }] });
    let manejador; globalThis.Deno = { serve: (h) => { manejador = h; } };
    await import(`data:text/javascript,${encodeURIComponent(r.outputFiles[0].text)}#${Math.random()}`);
    const res = await manejador(new Request('http://x', { method: 'POST', body: JSON.stringify(cuerpo) }));
    if (process.env.VER) console.log(f, res.status, await res.clone().text());
    return res.status;
  };
  for (const [f, base, buena] of [['getPresupuestoPublico', { doc_id: doc.id }, k], ['getSATPublico', { order_id: 'ord1' }, 'a'.repeat(32)],
    ['aceptarPresupuesto', { doc_id: doc.id, action: 'rechazar' }, null], ['aceptarSAT', { order_id: 'ord1', action: 'rechazar' }, null]]) {
    const sin = await llamar(f, base);
    const mala = await llamar(f, { ...base, clave: 'b'.repeat(32) });
    ok(sin === 404 && mala === 404, `${f}: sin clave o con clave falsa responde 404`);
    if (buena) ok((await llamar(f, { ...base, clave: buena })) === 200, `${f}: con la clave buena abre`);
  }
  ok(!globalThis.__escrituras, 'ningún intento sin clave ha escrito en la base de datos');
}
if (fallos) { console.log(`\n${fallos} fallos`); process.exit(1); }
console.log('\nTODO OK');
