// Mete los símbolos nuevos (src/lib/planoSimbolosExtra.js) en CADCraft: ramas de dibujo en hvac-simbolos.lsp y trazos de los
// iconos del menú. Se puede repetir sin duplicar nada. Antes hay que haber pasado scripts/gen-cadcraft-hvac.mjs (lista y biblioteca).
import fs from 'node:fs';
import { SIMBOLOS_EXTRA } from '../src/lib/planoSimbolosExtra.js';

const nombre = (id) => 'EQ-' + id.toUpperCase().replace(/[^A-Z0-9]/g, '_');
const f = (v) => Number(v).toFixed(4);
const ini = ';;; EXTRA-INICIO (generado por scripts/gen-cadcraft-simbolos.mjs, no editar a mano)';
const fin = ';;; EXTRA-FIN';

// ---- LISP ----
const rama = ([id, , , , , , , dib]) => {
  const e = (p) => {
    const [t, ...a] = p;
    if (t === 'L') return `(gs-l (* ${f(a[0])} hx) (* ${f(a[1])} hy) (* ${f(a[2])} hx) (* ${f(a[3])} hy))`;
    if (t === 'R') return `(gs-r (* ${f(a[0])} hx) (* ${f(a[1])} hy) (* ${f(a[2])} hx) (* ${f(a[3])} hy))`;
    if (t === 'C') return `(gs-c (* ${f(a[0])} hx) (* ${f(a[1])} hy) (* ${f(a[2])} (min hx hy)))`;
    if (t === 'A') return `(gs-a (* ${f(a[0])} hx) (* ${f(a[1])} hy) (* ${f(a[2])} (min hx hy)) ${f(a[3])} ${f(a[4])})`;
    return `(gs-t (* ${f(a[0])} hx) (* ${f(a[1])} hy) (* ${f(a[2])} (min hx hy)) "${String(a[3]).replace(/"/g, "'")}")`;
  };
  return `    ((= id "${nombre(id)}")\n     ${dib.map(e).join('\n     ')})`;
};
const ruta = 'cadcraft-hvac/support/hvac-simbolos.lsp';
let lsp = fs.readFileSync(ruta, 'utf8');
const a = lsp.indexOf(ini); if (a >= 0) { const b = lsp.indexOf(fin); lsp = lsp.slice(0, a) + lsp.slice(b + fin.length + 1); }
const ancla = '    ;; Cualquier otro (por si se añade al catálogo)';
if (!lsp.includes(ancla)) throw new Error('No encuentro el punto de inserción en hvac-simbolos.lsp');
lsp = lsp.replace(ancla, `${ini}\n${SIMBOLOS_EXTRA.map(rama).join('\n')}\n${fin}\n${ancla}`);
fs.writeFileSync(ruta, lsp);

// ---- iconos ----
const r3 = (v) => String(Math.round(v * 1000) / 1000);
const icono = ([id, , , w, h, , , dib]) => {
  const k = Math.max(1, 0.6 / Math.max(w, h)); const hx = (w * k) / 2; const hy = (h * k) / 2; const m = Math.min(hx, hy); const out = [];
  for (const [t, ...a] of dib) {
    if (t === 'L') out.push(`L,${r3(a[0] * hx)},${r3(a[1] * hy)},${r3(a[2] * hx)},${r3(a[3] * hy)}`);
    else if (t === 'R') out.push(`P,1,${r3(a[0] * hx)},${r3(a[1] * hy)},${r3(a[2] * hx)},${r3(a[1] * hy)},${r3(a[2] * hx)},${r3(a[3] * hy)},${r3(a[0] * hx)},${r3(a[3] * hy)}`);
    else if (t === 'C') out.push(`C,${r3(a[0] * hx)},${r3(a[1] * hy)},${r3(a[2] * m)}`);
    else if (t === 'A') out.push(`A,${r3(a[0] * hx)},${r3(a[1] * hy)},${r3(a[2] * m)},${a[3]},${a[4]}`);
  }
  return `${nombre(id)}\t${out.join(';')}`;
};
const ids = new Set(SIMBOLOS_EXTRA.map((s) => nombre(s[0])));
const rutaI = 'cadcraft-hvac/iconos.tsv';
const previas = fs.readFileSync(rutaI, 'utf8').split('\n').filter((l) => l && !ids.has(l.split('\t')[0]));
fs.writeFileSync(rutaI, [...previas, ...SIMBOLOS_EXTRA.map(icono)].join('\n') + '\n');
fs.mkdirSync('cadcraft/crates/ui-egui/src/hvac', { recursive: true });
fs.copyFileSync(rutaI, 'cadcraft/crates/ui-egui/src/hvac/iconos.tsv');
console.log(SIMBOLOS_EXTRA.length, 'símbolos nuevos en CADCraft');
