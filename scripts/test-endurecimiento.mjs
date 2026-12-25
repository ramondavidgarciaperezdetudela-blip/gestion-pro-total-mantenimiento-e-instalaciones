// Comprueba que las protecciones de la auditoría de seguridad siguen puestas.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

let fallos = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'MAL'} ${m}`); if (!c) fallos++; };
const lee = (p) => readFileSync(p, 'utf8');
const ficheros = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? ficheros(p) : /\.(jsx?|ts)$/.test(n) ? [p] : [];
});

const sinFiltro = ficheros('src').filter((p) => !p.endsWith('sanitizeHtml.js'))
  .filter((p) => /\.document\.write\(|\bdoc\.write\((?!limpiarDocumento)/.test(lee(p)));
ok(sinFiltro.length === 0, `ninguna ventana escribe HTML sin filtrar ${sinFiltro.join(' ')}`);

const crudo = /\$\{\s*(doc|order|company|contact|apt|machine|f|a)(\?)?\.(contact_name|description|notes|title|address|name|company_name|email|phone|doc_number|order_number)\s*(\|\|[^}]*)?\}/;
const conFunciones = existsSync('base44/functions'); // la versión sin Base44 no las lleva
const correos = (conFunciones ? ficheros('base44/functions') : []).flatMap((p) => lee(p).split('\n')
  .filter((l) => /<\/?[a-z][a-z0-9]*[\s>/]/.test(l) && !/^\s*subject\s*:/.test(l) && crudo.test(l))
  .map((l) => `${p}: ${l.trim().slice(0, 80)}`));
ok(correos.length === 0, `los correos HTML escapan los datos de clientes ${correos.join(' | ')}`);

if (conFunciones) ok(/Sistema_RecordatorioCitas/.test(lee('base44/functions/appointmentReminder/entry.ts')), 'el recordatorio de citas solo se lanza una vez al día');

const fuente = lee('servidor-datos/servidor.mjs').match(/const esPrivada = [\s\S]*?\n};/)[0];
const net = (await import('node:net')).default;
const esPrivada = new Function('net', `${fuente}; return esPrivada;`)(net);
for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.5', '169.254.169.254', '::1', '::ffff:172.16.0.1', '::ffff:169.254.169.254', '::ffff:7f00:1', 'fd00::1']) {
  ok(esPrivada(ip), `servidor: ${ip} se trata como red interna`);
}
ok(!esPrivada('8.8.8.8') && !esPrivada('2a00:1450:4003:80f::200e'), 'servidor: las direcciones públicas siguen pasando');
ok((lee('electron/main.cjs').match(/direccionDeDocumentoValida\(resp\.url\)/g) || []).length === 2, 'escritorio: las redirecciones se vuelven a comprobar');

if (fallos) { console.log(`\n${fallos} fallos`); process.exit(1); }
console.log('\nTODO OK');
