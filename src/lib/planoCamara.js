// Plano de la cámara frigorífica (planta a escala) y su situación (nave, condensador, tubería).
// Se genera como SVG (pantalla, impresión, PDF) y se convierte a DXF para CADCraft.
import { dxfDeSvg } from './dxfEsquemas.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (v, d = 0) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
const f = (v) => Number(v).toFixed(1);
const m2 = (v) => num(v).toLocaleString('es-ES', { maximumFractionDigits: 2 });

export const LADOS = { N: 'Norte (arriba)', S: 'Sur (abajo)', E: 'Este (derecha)', O: 'Oeste (izquierda)' };
const OPUESTO = { N: 'S', S: 'N', E: 'O', O: 'E' };

/** Valores por defecto de la ubicación (puerta, evaporador, condensador). */
export const SITUACION_DEF = { puerta: 'S', condensador: 'E', puertaAncho: 1.0, evaporador: '', nombre: '' };

/**
 * @param {object} d {largo, ancho, alto, espesor(mm), tCamara, tipo, gas, tuberia, cargaW, equipoKw, nombre, puerta, condensador, puertaAncho, evaporador}
 */
export function svgPlanoCamara(d) {
  const L = Math.max(0.5, num(d.largo, 3)); const A = Math.max(0.5, num(d.ancho, 2.5)); const H = num(d.alto, 2.4);
  const esp = Math.max(40, num(String(d.espesor || '80').replace(/\D/g, ''), 80)) / 1000;
  const puerta = LADOS[d.puerta] ? d.puerta : 'S'; const cond = LADOS[d.condensador] ? d.condensador : 'E';
  const evapLado = LADOS[d.evaporador] ? d.evaporador : OPUESTO[puerta];
  const pw = Math.min(Math.max(0.6, num(d.puertaAncho, 1)), (puerta === 'N' || puerta === 'S' ? L : A) - 0.2);
  const tub = num(d.tuberia, 0);

  // ── Planta a escala: el rectángulo de la cámara ocupa como mucho 560 x 360 px.
  const k = Math.min(540 / L, 290 / A);
  const w = L * k; const h = A * k; const e = Math.max(4, esp * k);
  const x0 = 80 + (540 - w) / 2; const y0 = 125 + (290 - h) / 2;
  const x1 = x0 + w; const y1 = y0 + h;
  let s = '';
  const t = (x, y, txt, o = {}) => { s += `<text x="${f(x)}" y="${f(y)}" font-size="${o.size || 12}" fill="${o.c || '#1a2433'}" text-anchor="${o.a || 'middle'}" font-family="Arial" ${o.b ? 'font-weight="700"' : ''}>${esc(txt)}</text>`; };
  const ln = (a, b, c, dd, col = '#1a2433', sw = 1.2, da = '') => { s += `<line x1="${f(a)}" y1="${f(b)}" x2="${f(c)}" y2="${f(dd)}" stroke="${col}" stroke-width="${sw}"${da ? ` stroke-dasharray="${da}"` : ''}/>`; };
  const rc = (x, y, ww, hh, col = '#1a2433', fill = 'none', sw = 1.2) => { s += `<rect x="${f(x)}" y="${f(y)}" width="${f(ww)}" height="${f(hh)}" fill="${fill}" stroke="${col}" stroke-width="${sw}"/>`; };

  t(40, 36, d.nombre ? `Cámara frigorífica — ${d.nombre}` : 'Cámara frigorífica', { size: 20, a: 'start', b: 1, c: '#0b4a99' });
  t(40, 56, `Plano de planta y situación · ${d.tipo || 'positiva'} · ${m2(d.tCamara)} °C · panel ${Math.round(esp * 1000)} mm`, { a: 'start', c: '#6a7686' });
  t(70, 104, 'PLANTA (cotas en metros)', { a: 'start', b: 1, c: '#0b4a99' });

  // Paredes (panel sándwich): rectángulo exterior relleno y hueco interior.
  rc(x0 - e, y0 - e, w + 2 * e, h + 2 * e, '#1a2433', '#dfe7f3', 1.5);
  rc(x0, y0, w, h, '#1a2433', '#ffffff', 1.2);
  // Puerta: hueco en la pared + hoja abierta 90°.
  const pwp = Math.min(pw * k, 90); let cx; let cy;
  if (puerta === 'S' || puerta === 'N') {
    cx = x0 + w / 2 - pwp / 2; cy = puerta === 'S' ? y1 : y0 - e;
    rc(cx, cy, pwp, e, '#2e8b3d', '#ffffff', 1.5);
    const yy = puerta === 'S' ? y1 + e : y0 - e; const dir = puerta === 'S' ? 1 : -1;
    ln(cx, yy, cx, yy + dir * pwp, '#2e8b3d', 2);
    s += `<path d="M ${f(cx)} ${f(yy + dir * pwp)} A ${f(pwp)} ${f(pwp)} 0 0 ${puerta === 'S' ? 0 : 1} ${f(cx + pwp)} ${f(yy)}" fill="none" stroke="#2e8b3d" stroke-width="1" stroke-dasharray="4 3"/>`;
  } else {
    cy = y0 + h / 2 - pwp / 2; cx = puerta === 'E' ? x1 : x0 - e;
    rc(cx, cy, e, pwp, '#2e8b3d', '#ffffff', 1.5);
    const xx = puerta === 'E' ? x1 + e : x0 - e; const dir = puerta === 'E' ? 1 : -1;
    ln(xx, cy, xx + dir * pwp, cy, '#2e8b3d', 2);
    s += `<path d="M ${f(xx + dir * pwp)} ${f(cy)} A ${f(pwp)} ${f(pwp)} 0 0 ${puerta === 'E' ? 1 : 0} ${f(xx)} ${f(cy + pwp)}" fill="none" stroke="#2e8b3d" stroke-width="1" stroke-dasharray="4 3"/>`;
  }
  const px = { S: [x0 + w / 2 + pwp / 2 + 40, y1 + e + pwp * 0.5], N: [x0 + w / 2, y0 - e - pwp - 8], E: [x1 + e + pwp * 0.5, cy + pwp + 14], O: [x0 - e - pwp * 0.5, cy + pwp + 14] }[puerta];
  t(px[0], px[1], `Puerta ${m2(pw)} m`, { size: 11, c: '#2e8b3d', a: 'middle' });

  // Evaporador: caja en el lado indicado (junto a la pared, centrado).
  const ev = Math.min(w, h) * 0.32; const evT = Math.min(h, w) * 0.12 + 8;
  let ex; let ey; let ew; let eh;
  if (evapLado === 'N' || evapLado === 'S') { ew = Math.max(ev, 30); eh = evT; ex = x0 + w / 2 - ew / 2; ey = evapLado === 'N' ? y0 + 6 : y1 - 6 - eh; } else { ew = evT; eh = Math.max(ev, 30); ey = y0 + h / 2 - eh / 2; ex = evapLado === 'O' ? x0 + 6 : x1 - 6 - ew; }
  rc(ex, ey, ew, eh, '#0b4a99', '#dbe9ff', 1.5);
  ln(ex, ey, ex + ew, ey + eh, '#0b4a99', 1); ln(ex + ew, ey, ex, ey + eh, '#0b4a99', 1);
  t(x0 + w / 2, y0 + h / 2 + 4, 'EVAPORADOR en ' + { N: 'pared norte', S: 'pared sur', E: 'pared este', O: 'pared oeste' }[evapLado], { size: 11, c: '#0b4a99' });
  t(x0 + w / 2, y0 + h / 2 + 22, `${m2(L)} × ${m2(A)} × ${m2(H)} m · ${m2(L * A)} m² · ${m2(L * A * H)} m³`, { size: 12, b: 1 });

  // Cotas
  const yc = y1 + e + 30 + (puerta === 'S' ? pwp : 0);
  ln(x0, yc, x1, yc, '#6a7686', 1);
  t(x0 + w / 2, yc + 16, `${m2(L)} m`, { size: 12, c: '#6a7686' });
  const cxl = x0 - e - 30 - (puerta === 'O' ? pwp : 0);
  ln(cxl, y0, cxl, y1, '#6a7686', 1);
  s += `<text x="${f(cxl - 6)}" y="${f(y0 + h / 2)}" font-size="12" fill="#6a7686" text-anchor="middle" font-family="Arial" transform="rotate(-90 ${f(cxl - 6)} ${f(y0 + h / 2)})">${esc(m2(A))} m</text>`;

  // ── Situación: nave / local con la cámara dentro y el condensador fuera.
  const sx = 690; const sy = 190; const sw = 230; const sh = 220;
  t(sx, 104 + 0, 'SITUACIÓN (esquemática)', { a: 'start', b: 1, c: '#0b4a99' });
  rc(sx, sy, sw, sh, '#6a7686', '#f4f6f9', 1.2);
  t(sx + 8, sy + 14, 'Local / nave', { size: 10, a: 'start', c: '#6a7686' });
  const kk = Math.min((sw * 0.55) / L, (sh * 0.5) / A); const cw = L * kk; const ch = A * kk;
  const bx = sx + (sw - cw) / 2 - 18; const by = sy + (sh - ch) / 2;
  rc(bx, by, cw, ch, '#1a2433', '#dfe7f3', 1.5);
  t(bx + cw / 2, by + ch / 2 + 4, 'CÁMARA', { size: 11, b: 1 });
  // Puerta en la situación
  const pm = { S: [bx + cw / 2, by + ch], N: [bx + cw / 2, by], E: [bx + cw, by + ch / 2], O: [bx, by + ch / 2] }[puerta];
  s += `<circle cx="${f(pm[0])}" cy="${f(pm[1])}" r="5" fill="#ffffff" stroke="#2e8b3d" stroke-width="2"/>`;
  // Condensador fuera de la nave
  const cs = 34; let kx; let ky;
  if (cond === 'E') { kx = sx + sw + 16; ky = sy + sh / 2 - cs / 2; } else if (cond === 'O') { kx = sx - 16 - cs; ky = sy + sh / 2 - cs / 2; } else if (cond === 'N') { kx = sx + sw / 2 - cs / 2; ky = sy - 16 - cs; } else { kx = sx + sw / 2 - cs / 2; ky = sy + sh + 16; }
  // Se estrecha el área del dibujo para que el condensador quepa: se dibuja dentro del lienzo
  rc(kx, ky, cs, cs, '#c0392b', '#fde8e6', 1.5);
  s += `<circle cx="${f(kx + cs / 2)}" cy="${f(ky + cs / 2)}" r="11" fill="none" stroke="#c0392b" stroke-width="1.5"/>`;
  ln(kx + cs / 2 - 8, ky + cs / 2, kx + cs / 2 + 8, ky + cs / 2, '#c0392b', 1.2); ln(kx + cs / 2, ky + cs / 2 - 8, kx + cs / 2, ky + cs / 2 + 8, '#c0392b', 1.2);
  t(kx + cs / 2, ky + (cond === 'N' ? -6 : cs + 14), 'COND.', { size: 10, c: '#c0392b' });
  const ex2 = { E: [bx + cw, by + ch / 2], O: [bx, by + ch / 2], N: [bx + cw / 2, by], S: [bx + cw / 2, by + ch] }[cond];
  const cc = { E: [kx, ky + cs / 2], O: [kx + cs, ky + cs / 2], N: [kx + cs / 2, ky + cs], S: [kx + cs / 2, ky] }[cond];
  ln(ex2[0], ex2[1], cc[0], cc[1], '#c0392b', 1.6, '6 4');
  t((ex2[0] + cc[0]) / 2, (ex2[1] + cc[1]) / 2 - 8, tub > 0 ? `Tubería ${m2(tub)} m` : 'Tubería', { size: 11, c: '#c0392b' });
  // Norte
  const nx = sx + sw - 24; const ny = sy + 38;
  s += `<path d="M ${f(nx)} ${f(ny - 20)} L ${f(nx - 7)} ${f(ny + 4)} L ${f(nx)} ${f(ny - 2)} L ${f(nx + 7)} ${f(ny + 4)} Z" fill="#1a2433"/>`;
  t(nx, ny + 17, 'N', { b: 1 });

  // ── Datos
  const yd = 610;
  rc(40, yd, 930, 108, '#1a2433', 'none', 1.2);
  const col = (x, a, b) => { t(x, yd + 24, a, { a: 'start', b: 1, size: 12 }); t(x, yd + 42, b, { a: 'start', size: 12 }); };
  col(52, 'Dimensiones interiores', `${m2(L)} × ${m2(A)} × ${m2(H)} m`);
  col(262, 'Superficie / volumen', `${m2(L * A)} m² · ${m2(L * A * H)} m³`);
  col(492, 'Cerramiento', `Panel ${Math.round(esp * 1000)} mm`);
  col(692, 'Temperatura', `${m2(d.tCamara)} °C (${d.tipo || 'positiva'})`);
  t(52, yd + 70, `Gas: ${d.gas || '—'}   ·   Carga frigorífica: ${m2(d.cargaW)} W   ·   Equipo sugerido: ${m2(d.equipoKw)} kW`, { a: 'start', size: 12 });
  t(52, yd + 90, 'Plano orientativo para el cálculo; las medidas reales se comprueban en obra.', { a: 'start', size: 10, c: '#6a7686' });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 730" width="1000" height="730" font-family="Arial">${s}</svg>`;
}

/** DXF listo para CADCraft (1 px = 0,28 mm; la cámara queda como esquema, las cotas reales van en los textos). */
export const planoCamaraADxf = (d) => dxfDeSvg(svgPlanoCamara(d));
