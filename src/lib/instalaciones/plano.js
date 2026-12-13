// Plano 2D (SVG) de cada instalación sobre la planta de la vivienda. Sirve para pantalla, impresión A4, PDF y DXF (CADCraft).
import { ESTILO as E, NOMBRES, NORMA } from './estilo.js';
import { simbolo, nombreSimbolo } from './simbolos.js';
import { disponer, APARATOS, TIPOS_ESTANCIA, APARATOS_GAS, num } from './modelo.js';
import { dxfDeSvg } from '../dxfEsquemas.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f = (n) => Number(n).toFixed(1);
export const W = 1100; export const H = 760;
const AREA = { x: 40, y: 86, w: 760, h: 500 };

/** Punto de colocación del elemento i de n dentro de la estancia (pegado a la pared superior). */
export const puntoEn = (r, i, n, dy = 0.45) => ({ x: r.x + (r.w * (i + 1)) / (n + 1), y: r.y + dy });

export function svgPlanoInstalacion(tipo, m, res, o = {}) {
  const d = disponer(m.estancias); const k = Math.min(AREA.w / d.ancho, AREA.h / d.alto);
  const ox = AREA.x + (AREA.w - d.ancho * k) / 2; const oy = AREA.y + (AREA.h - d.alto * k) / 2;
  const P = (x, y) => [ox + x * k, oy + y * k];
  let s = ''; const t = (x, y, txt, op = {}) => { s += `<text x="${f(x)}" y="${f(y)}" font-size="${op.size || 11}" fill="${op.c || E.tinta}" text-anchor="${op.a || 'middle'}" font-family="${E.fuente}"${op.b ? ' font-weight="700"' : ''}>${esc(txt)}</text>`; };
  // Línea de instalación al estilo BIM: borde oscuro + relleno claro (conducto o tubo) + eje de trazos.
  const linea = (pts, tipoL, off = 0, ancho) => {
    const L = E.linea[tipoL]; if (!L || pts.length < 2) return;
    const q = pts.map(([x, y]) => P(x + off, y + off)).map((p) => `${f(p[0])},${f(p[1])}`).join(' ');
    const w = ancho ? Math.max(L.w, Math.min(34, ancho)) : L.w;
    s += `<polyline points="${q}" fill="none" stroke="${L.c}" stroke-width="${f(w + 2.4)}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
    s += `<polyline points="${q}" fill="none" stroke="${L.fill}" stroke-width="${f(w)}" stroke-linejoin="miter" stroke-linecap="butt"/>`;
    s += `<polyline points="${q}" fill="none" stroke="${L.c}" stroke-width="0.9" stroke-dasharray="${L.dash || '10 3 2 3'}"/>`;
  };
  // Etiqueta con flecha de llamada (azul cian): «DN 125» y un dato debajo.
  const etiquetaRuta = (pts, txt, _c, dato) => {
    let mejor = -1; let a = pts[0]; let b = pts[1];
    pts.slice(1).forEach((p, i) => { const vert = Math.abs(p[0] - pts[i][0]) < 0.05; const l = Math.abs(p[0] - pts[i][0]) + Math.abs(p[1] - pts[i][1]) + (vert ? 100 : 0); if (l > mejor) { mejor = l; a = pts[i]; b = p; } });
    const [x, y] = P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); const vert = Math.abs(a[0] - b[0]) < 0.05;
    const lx = vert ? x + 34 : x + 8; const ly = vert ? y - 6 : y - 30;
    s += `<line x1="${f(lx - (vert ? 3 : -2))}" y1="${f(ly + (vert ? 2 : 4))}" x2="${f(x)}" y2="${f(y)}" stroke="${E.etiqueta}" stroke-width="1"/><circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="${E.etiqueta}"/>`;
    t(lx, ly, txt, { a: 'start', size: 11, c: E.etiqueta, b: 1 }); if (dato) t(lx, ly + 11, dato, { a: 'start', size: 9, c: E.tintaSuave });
  };

  // fondo y rejilla técnica
  s += `<rect width="${W}" height="${H}" fill="${E.papel}"/>`;
  for (let x = 40; x < W - 40; x += 40) s += `<line x1="${x}" y1="${AREA.y - 10}" x2="${x}" y2="${AREA.y + AREA.h + 10}" stroke="${E.rejilla}" stroke-width="1"/>`;
  for (let y = AREA.y - 10; y < AREA.y + AREA.h + 10; y += 40) s += `<line x1="40" y1="${y}" x2="${AREA.x + AREA.w}" y2="${y}" stroke="${E.rejilla}" stroke-width="1"/>`;
  if (E.marco) s += `<rect x="12" y="12" width="${W - 24}" height="${H - 24}" fill="none" stroke="${E.tinta}" stroke-width="2"/><rect x="20" y="20" width="${W - 40}" height="${H - 40}" fill="none" stroke="${E.tinta}" stroke-width="0.8"/>`;
  t(40, 52, `${NOMBRES[tipo]} — ${o.nombre || m.nombre || 'Vivienda'}`, { size: 20, a: 'start', b: 1, c: E.acento });
  t(40, 72, `Planta esquemática a escala · cotas en metros · ${NORMA[tipo]}`, { a: 'start', c: E.tintaSuave, size: 11 });

  // estancias y muros
  for (const e of m.estancias) {
    const r = d.rects.find((q) => q.id === e.id); const [x, y] = P(r.x, r.y);
    s += `<rect x="${f(x)}" y="${f(y)}" width="${f(r.w * k)}" height="${f(r.h * k)}" fill="${E.estancia[e.tipo] || '#f7f7f7'}" stroke="${E.muro}" stroke-width="${E.muroGrosor}"/>`;
    const der = e.tipo === 'pasillo'; const lx0 = der ? x + r.w * k - 6 : x + 6; const an = der ? 'end' : 'start';
    t(x + (r.w * k) / 2, y + (r.h * k) / 2 + 7, e.nombre.toUpperCase(), { size: Math.min(26, Math.max(13, r.w * k / (e.nombre.length * 0.8))), c: E.nombreEstancia, b: 1 });
    t(lx0, y + r.h * k - 22, e.nombre, { a: an, size: 11, b: 1 });
    t(lx0, y + r.h * k - 8, `${num(e.largo)}×${num(e.ancho)} m · ${(num(e.largo) * num(e.ancho)).toFixed(1)} m²`, { a: an, size: 9.5, c: E.tintaSuave });
  }
  const [tx, ty] = P(d.tecnico.x, d.tecnico.y);

  if (tipo === 'calefaccion') {
    res.salas.filter((q) => q.emite).forEach((q) => { linea(q.ruta, 'ida', -0.05); linea(q.ruta, 'retorno', 0.05); });
    res.salas.filter((q) => q.emite).forEach((q) => {
      const r = d.rects.find((z) => z.id === q.id); const p = puntoEn(r, 0, 1, 0.3); const [x, y] = P(p.x, p.y);
      if (res.par.sistema === 'suelo') { s += `<path d="M ${f(x - 30)} ${f(y + 14)} h60 v14 h-60 v14 h60" fill="none" stroke="#d62828" stroke-width="2"/>`; } else s += simbolo('radiador', x, y, Math.max(14, Math.min(34, q.elementos * 2.4)));
      etiquetaRuta(q.ruta, `DN ${q.ramal.dn}`, null, `${q.potencia} W`);
      t(x, y + (res.par.sistema === 'suelo' ? 60 : 24), res.par.sistema === 'suelo' ? `${q.suelo.wm2} W/m² · ${q.suelo.tubo} m tubo` : `${q.elementos} elem.`, { size: 9.5, c: '#d62828' });
    });
    s += simbolo('caldera', tx, ty, 16); t(tx + 6, ty + 32, `Caldera ${res.caldera} kW`, { size: 10, b: 1 });
  }
  if (tipo === 'ventilacion') {
    res.salas.filter((q) => q.q > 0).forEach((q) => linea(q.ruta, q.modo === 'extraccion' ? 'extraccion' : 'admision', 0, (q.conducto.di / 1000) * k));
    res.salas.filter((q) => q.q > 0).forEach((q) => {
      const r = d.rects.find((z) => z.id === q.id); const p = puntoEn(r, 0, 1, 0.3); const [x, y] = P(p.x, p.y);
      s += simbolo('rejilla', x, y, 18); etiquetaRuta(q.ruta, `DN ${q.conducto.di}`, null, `${q.q} l/s`);
    });
    s += simbolo('extractor', tx, ty, 14); t(tx, ty + 28, `Extractor ${res.extractor} m³/h`, { size: 10, b: 1 });
  }
  if (tipo === 'agua') {
    res.salas.forEach((q) => { linea(q.ruta, 'fria', -0.05); linea(q.ruta, 'acs', 0.05); });
    res.salas.forEach((q) => {
      const r = d.rects.find((z) => z.id === q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.45); const [x, y] = P(p.x, p.y); s += simbolo(ap.k || (Object.entries(APARATOS).find(([, v]) => v.nombre === ap.nombre) || ['grifo'])[0], x, y, 10); } });
      etiquetaRuta(q.ruta, `DN ${q.ramal.dn}`, null, `${q.qCalc} l/s`);
    });
    s += simbolo('contador', tx, ty, 11); t(tx, ty + 24, `General Ø${res.general.dn} · ${res.presionFinal} kPa`, { size: 10, b: 1 });
    s += simbolo('acumulador', tx + 38, ty, 12); t(tx + 38, ty + 30, `${res.acumulador} l`, { size: 10, b: 1, c: '#e4572e' });
  }
  if (tipo === 'desague') {
    res.salas.forEach((q) => linea(q.ruta, 'desague'));
    res.salas.forEach((q) => {
      const r = d.rects.find((z) => z.id === q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.45); const [x, y] = P(p.x, p.y); s += simbolo((Object.entries(APARATOS).find(([, v]) => v.nombre === ap.nombre) || ['grifo'])[0], x, y, 10); } });
      etiquetaRuta(q.ruta, `DN ${q.dn}`, null, `${q.ud} UD`);
    });
    s += simbolo('bajante', tx, ty, 12); t(tx, ty + 26, `Bajante Ø${res.bajante} · ${res.ud} UD`, { size: 10, b: 1, c: '#7a4b22' });
    t(tx, ty + 40, `Colector Ø${res.colector} · pend. ${res.par.pendiente} %`, { size: 9.5, c: '#7a4b22' });
  }
  if (tipo === 'gas') {
    res.salas.forEach((q) => linea(q.ruta, 'gas'));
    res.salas.forEach((q) => {
      const r = d.rects.find((z) => z.id === q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.5); const [x, y] = P(p.x, p.y); s += simbolo(ap.k, x, y, 12); s += simbolo('llave', x, y + 22, 6); } });
      etiquetaRuta(q.ruta, `DN ${q.dn}`, null, `${q.kw} kW`);
    });
    s += simbolo('contador', tx, ty, 11); t(tx, ty + 24, `${res.combustible.nombre} · Ø${res.general.dn} · ${res.kw} kW`, { size: 10, b: 1 });
  }

  // Norte
  if (E.norte) { const nx = AREA.x + AREA.w + 50; const ny = 110; s += `<path d="M ${nx} ${ny - 24} L ${nx - 9} ${ny + 6} L ${nx} ${ny} L ${nx + 9} ${ny + 6} Z" fill="${E.tinta}"/>`; t(nx, ny + 22, 'N', { b: 1, size: 13 }); }
  // Leyenda
  const lx = AREA.x + AREA.w + 30; let ly = 160; t(lx, ly, 'LEYENDA', { a: 'start', b: 1, c: E.acento, size: 12 }); ly += 14;
  const tiposL = { calefaccion: ['ida', 'retorno'], ventilacion: ['extraccion', 'admision'], agua: ['fria', 'acs'], desague: ['desague'], gas: ['gas'] }[tipo];
  tiposL.forEach((kl) => { const L = E.linea[kl]; ly += 20; s += `<line x1="${lx}" y1="${ly - 4}" x2="${lx + 36}" y2="${ly - 4}" stroke="${L.c}" stroke-width="${L.w}"/>`; t(lx + 46, ly, L.nombre, { a: 'start', size: 10.5 }); });
  const simb = { calefaccion: ['radiador', 'caldera', 'colector'], ventilacion: ['rejilla', 'extractor'], agua: ['contador', 'acumulador', 'lavabo', 'ducha', 'inodoro', 'fregadero', 'lavadora'], desague: ['bajante', 'lavabo', 'ducha', 'inodoro', 'fregadero'], gas: ['contador', 'caldera', 'placa', 'llave'] }[tipo];
  simb.forEach((ks) => { ly += 26; s += simbolo(ks, lx + 14, ly - 4, ks === 'radiador' ? 11 : 9); t(lx + 46, ly, nombreSimbolo[ks] || ks, { a: 'start', size: 10.5 }); });

  // Cajetín
  if (E.cajetin) {
    const cy = 612; s += `<rect x="40" y="${cy}" width="${W - 80}" height="108" fill="none" stroke="${E.tinta}" stroke-width="1.4"/><line x1="${W - 360}" y1="${cy}" x2="${W - 360}" y2="${cy + 108}" stroke="${E.tinta}"/><line x1="40" y1="${cy + 54}" x2="${W - 40}" y2="${cy + 54}" stroke="${E.tinta}" stroke-width="0.6"/>`;
    t(54, cy + 22, 'PROYECTO', { a: 'start', size: 9, c: E.tintaSuave }); t(54, cy + 42, o.nombre || m.nombre || 'Vivienda', { a: 'start', size: 15, b: 1 });
    t(54, cy + 74, 'INSTALACIÓN', { a: 'start', size: 9, c: E.tintaSuave }); t(54, cy + 94, NOMBRES[tipo], { a: 'start', size: 14, b: 1 });
    t(420, cy + 22, 'CLIENTE', { a: 'start', size: 9, c: E.tintaSuave }); t(420, cy + 42, o.cliente || '—', { a: 'start', size: 13, b: 1 });
    t(420, cy + 74, 'NORMATIVA', { a: 'start', size: 9, c: E.tintaSuave }); t(420, cy + 94, NORMA[tipo], { a: 'start', size: 12, b: 1 });
    t(W - 346, cy + 22, 'ESCALA', { a: 'start', size: 9, c: E.tintaSuave }); { const N = 1000 / (k * 0.2518); const esc5 = N < 100 ? Math.round(N / 5) * 5 : Math.round(N / 25) * 25; t(W - 346, cy + 42, `~1:${esc5}`, { a: 'start', size: 13, b: 1 }); }
    t(W - 220, cy + 22, 'FECHA', { a: 'start', size: 9, c: E.tintaSuave }); t(W - 220, cy + 42, o.fecha || new Date().toLocaleDateString('es-ES'), { a: 'start', size: 13, b: 1 });
    t(W - 346, cy + 74, 'Gestión Pro Total', { a: 'start', size: 12, b: 1, c: E.acento }); t(W - 346, cy + 94, 'Plano orientativo; comprobar en obra', { a: 'start', size: 10, c: E.tintaSuave });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${E.fuente}">${s}</svg>`;
}
export const planoInstalacionADxf = (tipo, m, res, o) => dxfDeSvg(svgPlanoInstalacion(tipo, m, res, o));
