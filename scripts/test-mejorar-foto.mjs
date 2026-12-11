// La mejora de fotos sin internet: foto oscura, azulada, borrosa y con ruido → más clara, equilibrada y nítida.
import assert from 'node:assert/strict';
import { mejorarPixeles, nitidez, mejoraActivada, fijarMejora } from '../src/lib/mejorarFoto.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

let sem = 7; const rnd = () => { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
function escena(w = 160, h = 120) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // cuadro claro sobre fondo, con borde desenfocado, muy oscuro y con dominante azul
    const t = Math.min(1, Math.max(0, (x - 70) / 14)); // borde borroso de 14 px
    const base = 40 + 150 * t * (y > 30 && y < 90 ? 1 : 0.2);
    const ruido = (rnd() - 0.5) * 10;
    const o = (y * w + x) * 4;
    d[o] = Math.max(0, base * 0.30 + ruido * 0.3); d[o + 1] = Math.max(0, base * 0.34 + ruido * 0.3); d[o + 2] = Math.max(0, base * 0.55 + ruido * 0.3); d[o + 3] = 255;
  }
  return { data: d, width: w, height: h };
}
const medias = (im) => { let r = 0, g = 0, b = 0; const c = im.width * im.height; for (let i = 0; i < c; i++) { r += im.data[i*4]; g += im.data[i*4+1]; b += im.data[i*4+2]; } return [r / c, g / c, b / c]; };
const brillo = (m) => 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2];

const a = escena(); const antes = medias(a); const nitAntes = nitidez(a);
const resumen = mejorarPixeles(a);
const despues = medias(a); const nitDespues = nitidez(a);
ok(brillo(despues) > brillo(antes) * 1.8, `más luz (${brillo(antes).toFixed(0)} → ${brillo(despues).toFixed(0)})`);
ok(brillo(despues) > 80 && brillo(despues) < 170, 'luz razonable');
const dispersion = (m) => (Math.max(...m) - Math.min(...m)) / brillo(m);
ok(dispersion(despues) < dispersion(antes) * 0.6, `color más equilibrado (${dispersion(antes).toFixed(0)} → ${dispersion(despues).toFixed(0)})`);
ok(nitDespues > nitAntes, `más nítida (${nitAntes.toFixed(1)} → ${nitDespues.toFixed(1)})`);
ok(resumen.gamma <= 1.8 && resumen.gamma >= 0.6, 'gamma acotado');

// una foto ya buena no se destroza
const b = escena(); for (let i = 0; i < b.data.length; i += 4) { b.data[i] = Math.min(255, b.data[i] * 3.2); b.data[i+1] = Math.min(255, b.data[i+1] * 2.9); b.data[i+2] = Math.min(255, b.data[i+2] * 1.8); }
const antesB = brillo(medias(b)); mejorarPixeles(b); const despuesB = brillo(medias(b));
ok(Math.abs(despuesB - antesB) < 70, 'una foto ya clara no cambia de golpe');
// imagen plana y vacía: sin errores
mejorarPixeles({ data: new Uint8ClampedArray(16 * 16 * 4).fill(128), width: 16, height: 16 });
mejorarPixeles({ data: new Uint8ClampedArray(0), width: 0, height: 0 });
ok(true, 'plana y vacía sin error');
// ajuste
const alm = { v: null, getItem() { return this.v; }, setItem(k, v) { this.v = v; } };
ok(mejoraActivada(alm) === true, 'encendida de serie');
fijarMejora(false, alm); ok(mejoraActivada(alm) === false, 'se puede apagar');
console.log(`test:mejorar-foto OK (${n} comprobaciones)`);
