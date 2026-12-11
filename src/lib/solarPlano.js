// Plano en planta del simulador: casa, placas (con sus celdas iluminadas o en sombra), obstáculos, sombras en el suelo
// y trayectoria del Sol. Devuelve SVG como texto (sirve para la pantalla interactiva y para la memoria impresa).
import { posicionSol, DIA_MEDIO, solarAReloj, fmtHora } from './solarSim.js';

const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const NM = 4;

export function svgPlano(sim, ev, sombras, { seleccionado = null, ancho = 900, alto = 640, conSol = true } = {}) {
  const pts = []; // para el encuadre
  ev.ocl.forEach((o) => o.verts.forEach((v) => pts.push([v[0], v[1]])));
  ev.paneles.forEach((p) => p.esq.forEach((v) => pts.push([v[0], v[1]])));
  sombras.forEach((sb) => sb.puntos.forEach((v) => pts.push(v)));
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  let x0 = Math.min(...xs) - 6; let x1 = Math.max(...xs) + 6; let y0 = Math.min(...ys) - 6; let y1 = Math.max(...ys) + 6;
  // el encuadre se limita para que una sombra larguísima (sol rasante) no aplaste el dibujo
  const base = pts.filter((_, i) => i < ev.ocl.reduce((a, o) => a + o.verts.length, 0) + ev.paneles.length * 4);
  const bx = base.map((p) => p[0]); const by = base.map((p) => p[1]);
  x0 = Math.max(x0, Math.min(...bx) - 30); x1 = Math.min(x1, Math.max(...bx) + 30); y0 = Math.max(y0, Math.min(...by) - 30); y1 = Math.min(y1, Math.max(...by) + 30);
  const R0 = Math.max(x1 - x0, (y1 - y0) * (ancho / alto), 36); const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
  const W = R0; const H = R0 * (alto / ancho); const vx = cx - W / 2; const vy = -(cy + H / 2);
  const P = (x, y) => `${(x).toFixed(2)},${(-y).toFixed(2)}`;
  const poly = (pp) => pp.map((p) => P(p[0], p[1])).join(' ');
  const k = W / ancho; // metros por píxel
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx.toFixed(2)} ${vy.toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}" width="${ancho}" height="${alto}" font-family="Arial, Helvetica, sans-serif" data-plano="1" style="touch-action:none;max-width:100%;height:auto">`;
  s += `<rect x="${vx - 500}" y="${vy - 500}" width="${W + 1000}" height="${H + 1000}" fill="#e9f1df"/>`;
  const paso = W > 120 ? 20 : 5;
  for (let g = Math.ceil(vx / paso) * paso; g < vx + W; g += paso) s += `<line x1="${g}" y1="${vy}" x2="${g}" y2="${vy + H}" stroke="#d3e0c4" stroke-width="${0.12 * k * 3}"/>`;
  for (let g = Math.ceil(vy / paso) * paso; g < vy + H; g += paso) s += `<line x1="${vx}" y1="${g}" x2="${vx + W}" y2="${g}" stroke="#d3e0c4" stroke-width="${0.12 * k * 3}"/>`;
  const fs = 12 * k;
  // Trayectoria del Sol (proyección azimutal) sobre el plano
  const Rsol = Math.min(W, H) * 0.46; const pr = (az, el) => { const r = Rsol * (1 - Math.max(0, el) / 90); const a = (az * Math.PI) / 180; return [cx + r * Math.sin(a), cy + r * Math.cos(a)]; };
  if (conSol) {
    s += `<circle cx="${cx}" cy="${-cy}" r="${Rsol}" fill="none" stroke="#b9c9a6" stroke-width="${k * 1.2}" stroke-dasharray="${k * 6} ${k * 5}"/>`;
    [[172, '#e8890c'], [80, '#c9a400'], [355, '#3b73c4']].forEach(([d, col]) => {
      const arr = []; for (let h = 3; h <= 21; h += 0.25) { const q = posicionSol(sim.lat, d, h); if (q.el > 0) arr.push(pr(q.az, q.el)); }
      if (arr.length > 1) s += `<polyline points="${poly(arr)}" fill="none" stroke="${col}" stroke-width="${k * 1.8}" opacity=".85"/>`;
      for (let h = 6; h <= 20; h += 2) { const q = posicionSol(sim.lat, d, h); if (q.el > 0) { const [px, py] = pr(q.az, q.el); s += `<circle cx="${px}" cy="${-py}" r="${k * 2.2}" fill="${col}"/>`; if (d === 80) s += `<text x="${px + k * 4}" y="${-py - k * 3}" font-size="${fs * 0.8}" fill="#6a5a00">${h}h</text>`; } }
    });
  }
  // Sombras de los obstáculos en el suelo
  for (const sb of sombras) if (sb.puntos.length > 2) s += `<polygon points="${poly(sb.puntos)}" fill="#1b2433" opacity="${(0.18 + 0.2 * (sb.opac ?? 1)).toFixed(2)}" stroke="none"/>`;
  // Casa
  const casa = ev.ocl.find((o) => o.id === 'casa'); const base0 = casa.verts.filter((v) => v[2] === 0); const hull = [...base0].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  s += `<polygon points="${poly(hull)}" fill="#e6d8c3" stroke="#6b5a45" stroke-width="${k * 2}"/>`;
  const cum = casa.verts.filter((v) => v[2] > 0 && Math.abs(v[0]) < 1e5 && casa.alturaCumbrera && Math.abs(v[2] - casa.alturaCumbrera) < 1e-6);
  if (cum.length === 2) s += `<line x1="${cum[0][0]}" y1="${-cum[0][1]}" x2="${cum[1][0]}" y2="${-cum[1][1]}" stroke="#8a6d4a" stroke-width="${k * 2.5}"/>`;
  // Obstáculos
  for (const o of ev.ocl) {
    if (o.id === 'casa') continue; const sel = o.id === seleccionado; const ob = sim.obstaculos.find((x) => x.id === o.id);
    if (o.tipo === 'arbol') s += `<g data-obs="${esc(o.id)}" style="cursor:grab"><circle cx="${ob.x}" cy="${-ob.y}" r="${o.esfera.r}" fill="#3f8a3f" opacity=".72" stroke="${sel ? '#0b4a99' : '#2c622c'}" stroke-width="${k * (sel ? 3 : 1.5)}"/><circle cx="${ob.x}" cy="${-ob.y}" r="${k * 3}" fill="#6a4a2b"/><text x="${ob.x}" y="${-ob.y - o.esfera.r - k * 3}" text-anchor="middle" font-size="${fs}" fill="#1f4a1f">Árbol ${ob.h} m</text></g>`;
    else { const bb = o.verts.filter((v) => v[2] === 0).sort((a, b) => Math.atan2(a[1] - ob.y, a[0] - ob.x) - Math.atan2(b[1] - ob.y, b[0] - ob.x)); s += `<g data-obs="${esc(o.id)}" style="cursor:grab"><polygon points="${poly(bb)}" fill="${o.tipo === 'muro' ? '#b9b2a8' : '#c8c2bb'}" stroke="${sel ? '#0b4a99' : '#6e6a64'}" stroke-width="${k * (sel ? 3 : 1.6)}"/><text x="${ob.x}" y="${-ob.y}" text-anchor="middle" font-size="${fs}" fill="#333">${esc(o.tipo === 'muro' ? 'Muro' : 'Edificio')} ${ob.h} m</text></g>`; }
  }
  // Placas con sus celdas
  for (const p of ev.paneles) {
    const A = p.esq[0]; const B = p.esq[1]; const D = p.esq[3];
    s += `<g data-panel="${p.id}"><polygon points="${poly(p.esq)}" fill="#1b3a6b" stroke="#c9d3df" stroke-width="${k * 1.4}"/>`;
    for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) {
      const c = (u, v) => [A[0] + (B[0] - A[0]) * u + (D[0] - A[0]) * v, A[1] + (B[1] - A[1]) * u + (D[1] - A[1]) * v];
      const u0 = i / NM; const u1 = (i + 1) / NM; const v0 = j / NM; const v1 = (j + 1) / NM; const lit = p.celdas[i * NM + j] ?? 0;
      const col = lit > 0.5 ? '#3d7fe0' : lit > 0 ? '#6a7f9c' : '#2a2f38';
      s += `<polygon points="${poly([c(u0, v0), c(u1, v0), c(u1, v1), c(u0, v1)])}" fill="${col}" stroke="#0d1f3f" stroke-width="${k * 0.35}"/>`;
    }
    s += '</g>';
  }
  // Sol actual
  if (conSol && ev.el > 0) { const [sx, sy] = pr(ev.az, ev.el); s += `<line x1="${cx}" y1="${-cy}" x2="${sx}" y2="${-sy}" stroke="#f5a300" stroke-width="${k * 1.4}" stroke-dasharray="${k * 5} ${k * 4}"/><circle cx="${sx}" cy="${-sy}" r="${k * 11}" fill="#ffd54a" stroke="#e08a00" stroke-width="${k * 2}"/><text x="${sx}" y="${-sy + k * 4}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#7a4a00">☀</text>`; }
  // Norte y escala
  s += `<g transform="translate(${vx + W - k * 46} ${vy + k * 52})"><circle r="${k * 30}" fill="#fff" opacity=".85" stroke="#9fb3cc" stroke-width="${k * 1.5}"/><path d="M0 ${-k * 24} L${k * 7} ${k * 4} L0 0 L${-k * 7} ${k * 4}Z" fill="#b00020"/><text y="${k * 22}" text-anchor="middle" font-size="${fs * 1.2}" font-weight="700" fill="#b00020">N</text></g>`;
  const L = W > 100 ? 20 : W > 40 ? 10 : 5;
  s += `<g transform="translate(${vx + k * 20} ${vy + H - k * 22})"><line x1="0" y1="0" x2="${L}" y2="0" stroke="#222" stroke-width="${k * 3}"/><text x="0" y="${-k * 6}" font-size="${fs}" fill="#222">${L} m</text></g>`;
  return s + '</svg>';
}
export { DIA_MEDIO, solarAReloj, fmtHora };
