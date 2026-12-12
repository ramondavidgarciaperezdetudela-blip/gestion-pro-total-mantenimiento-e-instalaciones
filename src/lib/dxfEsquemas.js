// DXF de los esquemas para CADCraft: el unifilar (de cuadro y solar) y cualquier SVG de líneas/rectángulos/círculos/trazos/textos.
import { svgUnifilar } from './unifilar.js';
import { aAscii } from './cuadroElectrico.js';

const ACI = { '#c0392b': 1, '#0b4a99': 5, '#2e8b3d': 3, '#1a2433': 7, '#111': 7, '#111111': 7, '#44505f': 8, '#6a7686': 8, '#b8c4d6': 8, '#e3262e': 1, '#fff': 7, '#ffffff': 7 };
const CAPA = { 1: 'ESQUEMA-PROTECCION-DIFERENCIAL', 5: 'ESQUEMA-TITULOS', 3: 'ESQUEMA-TIERRA', 7: 'ESQUEMA-TRAZO', 8: 'ESQUEMA-DATOS' };
const attr = (t, n) => { const m = t.match(new RegExp(`(?:^|[\\s"'])${n}="([^"]*)"`)); return m ? m[1] : null; };
const num = (t, n, d = 0) => { const v = attr(t, n); return v == null || v === '' ? d : Number(v); };
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
function matriz(tr) {
  let m = [1, 0, 0, 1, 0, 0]; if (!tr) return m;
  for (const [, f, a] of tr.matchAll(/(rotate|translate|scale)\(([^)]*)\)/g)) {
    const v = a.split(/[\s,]+/).filter(Boolean).map(Number);
    if (f === 'translate') m = mul(m, [1, 0, 0, 1, v[0] || 0, v[1] || 0]);
    else if (f === 'scale') m = mul(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else { const r = ((v[0] || 0) * Math.PI) / 180; const c = Math.cos(r); const s = Math.sin(r); const cx = v[1] || 0; const cy = v[2] || 0; m = mul(m, [1, 0, 0, 1, cx, cy]); m = mul(m, [c, s, -s, c, 0, 0]); m = mul(m, [1, 0, 0, 1, -cx, -cy]); }
  }
  return m;
}
const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Convierte las primitivas de un SVG a entidades DXF (mm; 1 px = `escala` mm). */
export function svgADxf(svg, { escala = 0.28, prefijo = '' } = {}) {
  const ent = []; const capas = new Set(['0']); const f2 = (v) => Number(v).toFixed(3);
  const pila = [[1, 0, 0, 1, 0, 0]]; const cur = () => pila[pila.length - 1];
  const colorDe = (t) => { const c = (attr(t, 'stroke') || attr(t, 'fill') || '#1a2433').toLowerCase(); return ACI[c] || 7; };
  const capaDe = (aci) => { const c = prefijo + (CAPA[aci] || 'ESQUEMA-TRAZO'); capas.add(c); return [c, aci]; };
  const X = (x) => f2(x * escala); const Yy = (y) => f2(-y * escala);
  const linea = (t, x1, y1, x2, y2) => { const [a, b] = ap(cur(), x1, y1); const [c, d] = ap(cur(), x2, y2); const [capa] = capaDe(colorDe(t)); ent.push(['0', 'LINE', '8', capa, '10', X(a), '20', Yy(b), '30', '0', '11', X(c), '21', Yy(d), '31', '0'].join('\n')); };
  for (const [tag] of svg.matchAll(/<\/?(?:g|line|rect|circle|path|text)\b[^>]*>(?:[^<]*<\/text>)?/g)) {
    if (/^<g\b/.test(tag)) { pila.push(mul(cur(), matriz(attr(tag, 'transform')))); continue; }
    if (/^<\/g>/.test(tag)) { if (pila.length > 1) pila.pop(); continue; }
    if (/^<line\b/.test(tag)) linea(tag, num(tag, 'x1'), num(tag, 'y1'), num(tag, 'x2'), num(tag, 'y2'));
    else if (/^<rect\b/.test(tag)) { const x = num(tag, 'x'); const y = num(tag, 'y'); const w = num(tag, 'width'); const h = num(tag, 'height'); if (w > 1500) continue; linea(tag, x, y, x + w, y); linea(tag, x + w, y, x + w, y + h); linea(tag, x + w, y + h, x, y + h); linea(tag, x, y + h, x, y); }
    else if (/^<circle\b/.test(tag)) { const [a, b] = ap(cur(), num(tag, 'cx'), num(tag, 'cy')); const [capa] = capaDe(colorDe(tag)); ent.push(['0', 'CIRCLE', '8', capa, '10', X(a), '20', Yy(b), '30', '0', '40', f2(num(tag, 'r') * escala)].join('\n')); }
    else if (/^<path\b/.test(tag)) {
      const d = attr(tag, 'd') || ''; let x = 0; let y = 0; let x0 = 0; let y0 = 0;
      for (const [, c, a] of d.matchAll(/([MmLlHhVvZzQq])([^MmLlHhVvZzQq]*)/g)) {
        const v = a.split(/[\s,]+/).filter(Boolean).map(Number); const rel = c === c.toLowerCase(); let nx = x; let ny = y;
        if (/m/i.test(c)) { nx = rel ? x + v[0] : v[0]; ny = rel ? y + v[1] : v[1]; x0 = nx; y0 = ny; }
        else if (/l/i.test(c)) { nx = rel ? x + v[0] : v[0]; ny = rel ? y + v[1] : v[1]; linea(tag, x, y, nx, ny); }
        else if (/h/i.test(c)) { nx = rel ? x + v[0] : v[0]; linea(tag, x, y, nx, y); }
        else if (/v/i.test(c)) { ny = rel ? y + v[0] : v[0]; linea(tag, x, y, x, ny); }
        else if (/q/i.test(c)) { nx = rel ? x + v[2] : v[2]; ny = rel ? y + v[3] : v[3]; linea(tag, x, y, nx, ny); }
        else if (/z/i.test(c)) { linea(tag, x, y, x0, y0); nx = x0; ny = y0; }
        x = nx; y = ny;
      }
    } else if (/^<text\b/.test(tag)) {
      const txt = (tag.match(/>([^<]*)<\/text>/) || [])[1]; if (!txt) continue;
      const t = txt.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      const size = num(tag, 'font-size', 11); const anc = attr(tag, 'text-anchor'); const ancho = t.length * size * 0.56; let x = num(tag, 'x'); const y = num(tag, 'y');
      const trTxt = attr(tag, 'transform'); const m = mul(cur(), matriz(trTxt)); const giro = trTxt && /rotate\(-90/.test(trTxt) ? 90 : 0;
      const desde = anc === 'middle' ? -ancho / 2 : anc === 'end' ? -ancho : 0;
      const [px, py] = giro ? ap(m, x, y + (-desde)) : ap(m, x + desde, y); // en vertical el texto sube desde su punto
      const aci = colorDe(tag.replace(/stroke="[^"]*"/, '')); const capa = prefijo + (aci === 5 ? 'ESQUEMA-TITULOS' : aci === 1 ? 'ESQUEMA-PROTECCION-DIFERENCIAL' : aci === 3 ? 'ESQUEMA-TIERRA' : 'ESQUEMA-TEXTO'); capas.add(capa);
      const e = ['0', 'TEXT', '8', capa, '10', X(px), '20', Yy(py), '30', '0', '40', f2(size * escala * 0.95), '1', aAscii(t)]; if (giro) e.push('50', '90'); ent.push(e.join('\n'));
      x += 0;
    }
  }
  return { ent, capas: [...capas] };
}
const COLOR_CAPA = { 'ESQUEMA-PROTECCION-DIFERENCIAL': 1, 'ESQUEMA-TITULOS': 5, 'ESQUEMA-TIERRA': 3, 'ESQUEMA-TRAZO': 7, 'ESQUEMA-DATOS': 8, 'ESQUEMA-TEXTO': 2 };
export function dxfDeSvg(svg, opts) {
  const { ent, capas } = svgADxf(svg, opts);
  const tabla = capas.map((c) => ['0', 'LAYER', '2', c, '70', '0', '62', String(COLOR_CAPA[c.replace(/^.*?(ESQUEMA-)/, '$1')] || 7), '6', 'CONTINUOUS'].join('\n')).join('\n');
  return ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(capas.length), tabla, '0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ent.join('\n'), '0', 'ENDSEC', '0', 'EOF'].join('\n') + '\n';
}
/** Esquema unifilar completo del cuadro o de la instalación solar, listo para abrir en CADCraft. */
export const unifilarADxf = (cuadro) => dxfDeSvg(svgUnifilar(cuadro));
