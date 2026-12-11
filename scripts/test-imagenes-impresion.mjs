// Las imágenes salen pequeñas al imprimir y las que no deben encogerse se respetan. Se comprueba con un Chromium real.
import assert from 'node:assert/strict';
import { conImagenesPequenas, CSS_IMAGENES_IMPRESION, MAX_ANCHO_MM, MAX_ALTO_MM } from '../src/lib/imagenesImpresion.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

// Inserción del HTML
const a = conImagenesPequenas('<html><head><title>x</title></head><body><img src="a"></body></html>');
ok(a.includes('data-imprimir-imagenes') && a.indexOf('data-imprimir-imagenes') < a.indexOf('</head>'), 'dentro del head');
ok(conImagenesPequenas(a) === a, 'una sola vez');
ok(conImagenesPequenas('<img src="a">').startsWith('<style'), 'fragmento sin html');
ok(conImagenesPequenas('<html><body></body></html>').includes('<head>'), 'html sin head');
ok(conImagenesPequenas(123) === 123 && conImagenesPequenas(null) === null, 'no texto: se deja');

// Medición real en el navegador
let chromium;
try { ({ chromium } = (await import('node:module')).createRequire(import.meta.url)('playwright')); } catch { console.log('test:imagenes-impresion OK (sin navegador: %d comprobaciones)', n); process.exit(0); }
const b = await chromium.launch();
const p = await b.newPage();
const gran = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4000" height="3000"><rect width="4000" height="3000" fill="red"/></svg>')}`;
const peque = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="blue"/></svg>')}`;
const html = conImagenesPequenas(`<!doctype html><html><head><style>body{margin:0}</style></head><body>
<img id="foto" src="${gran}">
<img id="ancha" src="${gran}" style="width:100%">
<img id="icono" src="${peque}">
<img id="logo" class="logo-empresa" src="${gran}" style="width:150mm">
<img id="firma" alt="Firma del cliente" src="${gran}" style="width:150mm">
<img id="plano" alt="Plano de la instalación" src="${gran}" style="width:180mm">
<img id="libre" data-imprimir-completo src="${gran}" style="width:120mm">
<img id="ampliable" data-no-ampliar src="${gran}" style="width:120mm">
</body></html>`);
await p.setContent(html);
await p.waitForTimeout(300);
const mm = (px) => px * 25.4 / 96;
const medir = async (id) => p.evaluate((i) => { const r = document.getElementById(i).getBoundingClientRect(); return { w: r.width, h: r.height }; }, id);
// En pantalla no cambia nada: la foto se ve entera.
await p.emulateMedia({ media: 'screen' });
const pantalla = await medir('foto');
ok(pantalla.w > 500, `en pantalla grande (${Math.round(pantalla.w)} px)`);
await p.emulateMedia({ media: 'print' });
for (const id of ['foto', 'ancha']) {
  const m = await medir(id);
  ok(mm(m.w) <= MAX_ANCHO_MM + 0.5 && mm(m.h) <= MAX_ALTO_MM + 0.5, `${id} en papel ${mm(m.w).toFixed(0)}×${mm(m.h).toFixed(0)} mm`);
  ok(m.w > 40 && m.h > 40, `${id} no desaparece`);
}
const ico = await medir('icono');
ok(Math.round(ico.w) === 40 && Math.round(ico.h) === 30, 'una imagen pequeña no se agranda ni se cambia');
for (const [id, mmEsperado] of [['logo', 150], ['firma', 150], ['plano', 180], ['libre', 120], ['ampliable', 120]]) {
  const m = await medir(id);
  ok(Math.abs(mm(m.w) - mmEsperado) < 1, `${id} se respeta (${mm(m.w).toFixed(0)} mm)`);
}
await b.close();
console.log(`test:imagenes-impresion OK (${n} comprobaciones)`);
