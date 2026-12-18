// Iconos realistas de refrigeración, climatización, ventilación, conductos, seguridad y obra civil.
// Mismo estilo que simbolosRealistas.jsx (aparato real visto de frente o de planta, con materiales y rotulado).
import React from 'react';
import { NEGRO, g, Lin, Rad, Rc, Ci, Ln, Tx, Tornillo, Brillo, armario, MAPA_PLUS } from './simbolosRealistas';

export const COBRE = '#d97706';
// Cuerpo con degradado (vertical u horizontal) y contorno.
export const Cu = (id, n, x, y, w, h, r, c, horiz = false, st = '#475569', sw = 1.1) => (
  <g><defs><Lin id={id} n={n} c={c} h={horiz} /></defs>{Rc(x, y, w, h, r, g(id, n), st, sw)}</g>
);
export const Cil = (id, n, x, y, w, h, c, st = '#334155') => (  // cilindro horizontal con degradado vertical
  <g><defs><Lin id={id} n={n} c={c} /></defs>{Rc(x, y, w, h, Math.min(w, h) * 0.22, g(id, n), st, 1)}</g>
);
export const CilV = (id, n, x, y, w, h, c, st = '#334155') => (
  <g><defs><Lin id={id} n={n} c={c} h /></defs>{Rc(x, y, w, h, Math.min(w, h) * 0.3, g(id, n), st, 1)}</g>
);
export const Tubo = (x1, y1, x2, y2, col = COBRE, sw = 3) => <g>{Ln(x1, y1, x2, y2, '#78350f', sw + 1.2)}{Ln(x1, y1, x2, y2, col, sw)}</g>;
// Ventilador axial con rejilla protectora.
export function Fan(cx, cy, r, tono = '#1f2937') {
  const aspas = [0, 72, 144, 216, 288].map((a) => (
    <path key={a} transform={`rotate(${a} ${cx} ${cy})`} d={`M ${cx} ${cy} C ${cx + r * 0.1} ${cy - r * 0.3} ${cx + r * 0.55} ${cy - r * 0.7} ${cx + r * 0.2} ${cy - r * 0.86} C ${cx - r * 0.1} ${cy - r * 0.6} ${cx - r * 0.05} ${cy - r * 0.3} ${cx} ${cy} z`} fill="#64748b" stroke="#0f172a" strokeWidth="0.5" />
  ));
  return (
    <g>
      {Ci(cx, cy, r, tono, NEGRO, 1)}
      {Ci(cx, cy, r * 0.9, '#111827', '#374151', 0.6)}
      {aspas}
      {Ci(cx, cy, r * 0.17, '#94a3b8', NEGRO, 0.7)}
      {[0.35, 0.6, 0.85].map((k) => Ci(cx, cy, r * k, 'none', '#9ca3af', 0.5))}
      {[0, 45, 90, 135].map((a) => <line key={a} x1={cx - r * Math.cos((a * Math.PI) / 180)} y1={cy - r * Math.sin((a * Math.PI) / 180)} x2={cx + r * Math.cos((a * Math.PI) / 180)} y2={cy + r * Math.sin((a * Math.PI) / 180)} stroke="#9ca3af" strokeWidth="0.5" />)}
    </g>
  );
}
export const Aletas = (x, y, w, h, n, col = '#94a3b8', vertical = true) => Array.from({ length: n }).map((_, i) => (vertical
  ? <line key={i} x1={x + (w * (i + 0.5)) / n} y1={y} x2={x + (w * (i + 0.5)) / n} y2={y + h} stroke={col} strokeWidth="0.9" />
  : <line key={i} x1={x} y1={y + (h * (i + 0.5)) / n} x2={x + w} y2={y + (h * (i + 0.5)) / n} stroke={col} strokeWidth="0.9" />));
export const Etiqueta = (x, y, w, h, t, size = 7, bg = '#f8fafc') => <g>{Rc(x, y, w, h, 1.2, bg, '#94a3b8', 0.6)}{Tx(x + w / 2, y + h * 0.7, size, t, NEGRO)}</g>;
export const dim = ({ W, H }, mw = 100, mh = 100) => { const a = Math.min(W * 0.97, mw); const b = Math.min(H * 0.97, mh); return [a, b, -a / 2, -b / 2]; };

// ── Unidades exteriores / condensadoras ─────────────────────────────────
export function unidadExterior({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const n = o.n || 1;
  const zonaV = a * (o.bobina ?? 0.2);
  const ancho = a - zonaV;
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, [o.c1 || '#f1f5f9', o.c2 || '#94a3b8'])}
      {Rc(x + a - zonaV, y + 2, zonaV - 2, b - 4, 2, '#cbd5e1', '#64748b', 0.7)}
      {Aletas(x + a - zonaV + 1, y + 4, zonaV - 4, b - 8, 7, '#64748b')}
      {Array.from({ length: n }).map((_, i) => <g key={i}>{Fan(x + (ancho * (i + 0.5)) / n, y + b * 0.5, Math.min(ancho / n * 0.44, b * 0.42))}</g>)}
      {Rc(x + 3, y + b - 7, ancho - 6, 4, 1, '#64748b', 'none', 0)}
      {o.valvulas !== false && <g>{Tubo(x + a - 6, y + b - 3, x + a + 0, y + b - 3, COBRE, 2.2)}{Ci(x + a - 5, y + b - 3, 2.4, '#fbbf24', '#78350f', 0.6)}</g>}
      {o.rotulo && Etiqueta(x + 4, y + 3, 24, 8, o.rotulo, 5.5)}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}
const condensadoraAire = (p) => unidadExterior(p, { n: 2, rotulo: 'COND', bobina: 0.14 });
const condensador = (p) => unidadExterior(p, { n: 1, rotulo: 'COND' });
const exteriorClima = (p) => unidadExterior(p, { n: 1, c1: '#ffffff', c2: '#cbd5e1', rotulo: 'INV' });
const condensadoraSeca = (p) => unidadExterior(p, { n: 3, c1: '#e2e8f0', c2: '#64748b', bobina: 0.08, rotulo: 'DRY' });

function condensadoraCentrifugo({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, ['#e2e8f0', '#64748b'])}
      <defs><Rad id={id} n="v" c={['#e2e8f0', '#64748b', '#1e293b']} /></defs>
      {Ci(x + a * 0.34, y + b * 0.5, b * 0.4, g(id, 'v'), NEGRO, 1)}
      {Array.from({ length: 14 }).map((_, i) => <line key={i} x1={x + a * 0.34} y1={y + b * 0.5} x2={x + a * 0.34 + Math.cos((i * 2 * Math.PI) / 14) * b * 0.38} y2={y + b * 0.5 + Math.sin((i * 2 * Math.PI) / 14) * b * 0.38} stroke="#0f172a" strokeWidth="1.1" />)}
      {Ci(x + a * 0.34, y + b * 0.5, b * 0.09, '#94a3b8', NEGRO, 0.8)}
      {Rc(x + a * 0.62, y + b * 0.14, a * 0.34, b * 0.72, 2, '#cbd5e1', '#475569', 0.9)}
      {Aletas(x + a * 0.64, y + b * 0.17, a * 0.3, b * 0.66, 9, '#64748b')}
      {Etiqueta(x + 4, y + 3, 24, 8, 'CENTR.', 5.5)}{Brillo(x, y, a, b, 4)}
    </g>
  );
}
function condensadoraAgua({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cil(id, 'c', x + a * 0.08, y + b * 0.22, a * 0.84, b * 0.56, ['#bfdbfe', '#2563eb', '#1e3a8a'])}
      {[0.08, 0.9].map((k) => <g key={k}>{Rc(x + a * k - 3, y + b * 0.16, 6, b * 0.68, 1, '#94a3b8', NEGRO, 0.8)}</g>)}
      {[0.28, 0.5, 0.72].map((k) => Ln(x + a * k, y + b * 0.22, x + a * k, y + b * 0.78, '#1e3a8a', 0.7))}
      {Tubo(x + a * 0.25, y + b * 0.22, x + a * 0.25, y + b * 0.02, '#38bdf8', 4)}{Tubo(x + a * 0.75, y + b * 0.78, x + a * 0.75, y + b * 0.98, '#ef4444', 4)}
      {Tubo(x + a * 0.5, y + b * 0.22, x + a * 0.5, y + b * 0.06, COBRE, 3)}
      {Etiqueta(x + a * 0.38, y + b * 0.42, a * 0.24, b * 0.16, 'H2O', 6)}
    </g>
  );
}
function condensadoraEvaporativa({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y + b * 0.18, a, b * 0.82, 3, ['#e2e8f0', '#94a3b8'])}
      {Rc(x + a * 0.12, y + b * 0.02, a * 0.76, b * 0.18, 3, '#64748b', NEGRO, 0.9)}
      {Fan(0, y + b * 0.11, Math.min(a * 0.3, b * 0.09))}
      {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={x + 4} y1={y + b * 0.38 + i * (b * 0.045)} x2={x + a - 4} y2={y + b * 0.38 + i * (b * 0.045)} stroke="#64748b" strokeWidth="1.4" />)}
      {Rc(x + 3, y + b * 0.82, a - 6, b * 0.14, 2, '#7dd3fc', '#0369a1', 0.8)}
      {Etiqueta(x + a * 0.34, y + b * 0.24, a * 0.32, b * 0.09, 'EVAP', 5.5)}{Brillo(x, y + b * 0.18, a, b * 0.82, 3)}
    </g>
  );
}

// ── Compresor, grupo y central ──────────────────────────────────────────
export function compresor({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x + a * 0.08, y + b * 0.9, a * 0.84, b * 0.08, 1, '#334155', NEGRO, 0.7)}
      {Cil(id, 'm', x + a * 0.06, y + b * 0.3, a * 0.5, b * 0.6, [o.c1 || '#86efac', o.c2 || '#15803d', '#14532d'])}
      {Cil(id, 'k', x + a * 0.5, y + b * 0.38, a * 0.42, b * 0.5, ['#cbd5e1', '#64748b', '#334155'])}
      {[0.58, 0.7, 0.82].map((k) => Rc(x + a * k, y + b * 0.3, a * 0.07, b * 0.14, 1, '#94a3b8', NEGRO, 0.7))}
      {Rc(x + a * 0.14, y + b * 0.12, a * 0.3, b * 0.2, 2, '#1e293b', NEGRO, 0.8)}{Tornillo(x + a * 0.18, y + b * 0.17, 2)}
      {Ci(x + a * 0.31, y + b * 0.62, b * 0.1, '#bae6fd', '#0369a1', 0.9)}
      {Tubo(x + a * 0.68, y + b * 0.38, x + a * 0.68, y + b * 0.08)}{Tubo(x + a * 0.82, y + b * 0.38, x + a * 0.82, y + b * 0.18)}
      {Etiqueta(x + a * 0.1, y + b * 0.76, a * 0.34, b * 0.1, 'COMP', 5.5)}
    </g>
  );
}
function grupoFrio({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y + b * 0.88, a, b * 0.1, 1, '#334155', NEGRO, 0.8)}
      {Cu(id, 'p', x + a * 0.02, y + b * 0.06, a * 0.96, b * 0.82, 3, ['#f1f5f9', '#94a3b8'])}
      {Cil(id, 'c', x + a * 0.06, y + b * 0.34, a * 0.34, b * 0.44, ['#86efac', '#15803d', '#14532d'])}
      {Rc(x + a * 0.1, y + b * 0.16, a * 0.2, b * 0.16, 2, '#1e293b', NEGRO, 0.8)}
      {Rc(x + a * 0.5, y + b * 0.12, a * 0.14, b * 0.66, 2, '#cbd5e1', '#475569', 0.8)}{Aletas(x + a * 0.51, y + b * 0.14, a * 0.12, b * 0.62, 5, '#64748b')}
      {Fan(x + a * 0.8, y + b * 0.3, b * 0.2)}
      {Cil(id, 'r', x + a * 0.68, y + b * 0.58, a * 0.28, b * 0.18, ['#bfdbfe', '#2563eb', '#1e3a8a'])}
      {Tubo(x + a * 0.4, y + b * 0.5, x + a * 0.5, y + b * 0.5)}{Tubo(x + a * 0.64, y + b * 0.66, x + a * 0.68, y + b * 0.66)}
      {Etiqueta(x + a * 0.08, y + b * 0.8, a * 0.3, b * 0.07, 'GRUPO', 5)}
    </g>
  );
}
function centralFrio({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 3, '#475569', NEGRO, 1.1)}
      {Rc(x + a * 0.02, y + b * 0.04, a * 0.96, b * 0.92, 2, '#e2e8f0', '#64748b', 0.7)}
      {Tubo(x + a * 0.06, y + b * 0.12, x + a * 0.94, y + b * 0.12, COBRE, 3.2)}{Tubo(x + a * 0.06, y + b * 0.2, x + a * 0.94, y + b * 0.2, '#38bdf8', 3.2)}
      {[0, 1, 2].map((i) => <g key={i}>{Cil(id, `c${i}`, x + a * (0.06 + i * 0.22), y + b * 0.3, a * 0.18, b * 0.34, ['#86efac', '#15803d', '#14532d'])}{Tubo(x + a * (0.15 + i * 0.22), y + b * 0.3, x + a * (0.15 + i * 0.22), y + b * 0.2, '#38bdf8', 2)}</g>)}
      {Cil(id, 'r', x + a * 0.72, y + b * 0.3, a * 0.24, b * 0.34, ['#bfdbfe', '#2563eb', '#1e3a8a'])}
      {Rc(x + a * 0.06, y + b * 0.72, a * 0.88, b * 0.2, 2, '#334155', NEGRO, 0.8)}
      {Array.from({ length: 6 }).map((_, i) => Rc(x + a * (0.09 + i * 0.14), y + b * 0.76, a * 0.1, b * 0.12, 1, i % 2 ? '#22c55e' : '#f59e0b', 'none', 0))}
    </g>
  );
}
function camara({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 3, ['#ffffff', '#cbd5e1'], false, '#64748b', 1.4)}
      {Array.from({ length: 6 }).map((_, i) => Ln(x + (a * (i + 1)) / 7, y, x + (a * (i + 1)) / 7, y + b, '#94a3b8', 0.8))}
      {Rc(x + a * 0.34, y + b * 0.28, a * 0.3, b * 0.68, 1.5, '#f1f5f9', '#475569', 1.1)}
      {Rc(x + a * 0.6, y + b * 0.55, 3, b * 0.16, 1, '#111827', 'none', 0)}
      {Rc(x + a * 0.4, y + b * 0.4, a * 0.18, b * 0.12, 1, '#bae6fd', '#0369a1', 0.7)}
      {Etiqueta(x + a * 0.08, y + b * 0.08, a * 0.3, b * 0.1, 'CÁMARA', 6)}{Brillo(x, y, a, b, 3)}
    </g>
  );
}

// ── Evaporadores y unidades interiores ──────────────────────────────────
export function evaporador({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const n = o.n || 2;
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 5, [o.c1 || '#ffffff', o.c2 || '#cbd5e1'])}
      {Rc(x + a * 0.04, y + b * 0.58, a * 0.92, b * 0.34, 2, '#e2e8f0', '#94a3b8', 0.6)}{Aletas(x + a * 0.05, y + b * 0.6, a * 0.9, b * 0.3, 26, '#94a3b8')}
      {Array.from({ length: n }).map((_, i) => <g key={i}>{Fan(x + (a * (i + 0.5)) / n, y + b * 0.3, Math.min(a / n * 0.36, b * 0.26))}</g>)}
      {Tubo(x + a * 0.92, y + b * 0.98, x + a * 0.92, y + b + 2, '#9ca3af', 2.2)}
      {Etiqueta(x + a * 0.4, y + b * 0.92, a * 0.2, b * 0.07, 'EVAP', 4.5)}{Brillo(x, y, a, b, 5)}
    </g>
  );
}
const fancoil = (p) => evaporador(p, { n: 3, c1: '#f8fafc', c2: '#cbd5e1' });
function cassette({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  const s = Math.min(a, b);
  const x0 = -s / 2; const y0 = -s / 2;
  return (
    <g>
      {Cu(id, 'c', x0, y0, s, s, 4, ['#ffffff', '#e2e8f0'], false, '#94a3b8', 1.3)}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`rotate(${i * 90})`}>
          {Rc(-s * 0.32, -s * 0.46, s * 0.64, s * 0.09, 1.5, '#cbd5e1', '#64748b', 0.7)}{Aletas(-s * 0.3, -s * 0.45, s * 0.6, s * 0.07, 9, '#64748b')}
        </g>
      ))}
      {Cu(id, 'i', -s * 0.3, -s * 0.3, s * 0.6, s * 0.6, 3, ['#f1f5f9', '#cbd5e1'], false, '#94a3b8', 0.8)}
      {Array.from({ length: 6 }).map((_, i) => Ln(-s * 0.26, -s * 0.22 + i * s * 0.088, s * 0.26, -s * 0.22 + i * s * 0.088, '#94a3b8', 1))}
      {Ci(s * 0.38, s * 0.38, s * 0.03, '#22c55e', '#166534', 0.5)}
    </g>
  );
}
function unidadConductos({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.1, y + b * 0.08, a * 0.8, b * 0.84, 3, ['#f1f5f9', '#94a3b8'])}
      {[0, 1].map((i) => <g key={i}>{Rc(x, y + b * 0.22, a * 0.12, b * 0.56, 1, '#cbd5e1', '#475569', 0.8)}{Rc(x + a * 0.88, y + b * 0.22, a * 0.12, b * 0.56, 1, '#cbd5e1', '#475569', 0.8)}</g>)}
      {Ln(x + a * 0.02, y + b * 0.4, x + a * 0.1, y + b * 0.4, '#475569', 0.8)}
      {Rc(x + a * 0.18, y + b * 0.2, a * 0.4, b * 0.34, 2, '#e2e8f0', '#94a3b8', 0.6)}{Aletas(x + a * 0.2, y + b * 0.22, a * 0.36, b * 0.3, 14, '#94a3b8')}
      {Fan(x + a * 0.72, y + b * 0.38, b * 0.2)}
      {Etiqueta(x + a * 0.2, y + b * 0.66, a * 0.3, b * 0.12, 'DUCT', 6)}
      {Tubo(x + a * 0.5, y + b * 0.96, x + a * 0.5, y + b + 1, '#9ca3af', 2)}{Brillo(x + a * 0.1, y + b * 0.08, a * 0.8, b * 0.84, 3)}
    </g>
  );
}
function consolaSuelo({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, ['#ffffff', '#cbd5e1'])}
      {Rc(x + a * 0.04, y + b * 0.12, a * 0.62, b * 0.32, 2, '#475569', NEGRO, 0.8)}{Aletas(x + a * 0.05, y + b * 0.14, a * 0.6, b * 0.28, 22, '#0f172a')}
      {Rc(x + a * 0.72, y + b * 0.18, a * 0.2, b * 0.3, 2, '#0f172a', NEGRO, 0.8)}{Tx(x + a * 0.82, y + b * 0.42, 6, '21°', '#4ade80')}
      {Rc(x + a * 0.04, y + b * 0.56, a * 0.92, b * 0.34, 2, '#e2e8f0', '#94a3b8', 0.7)}{Aletas(x + a * 0.06, y + b * 0.6, a * 0.88, b * 0.26, 30, '#94a3b8')}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}
function splitPared({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 6, ['#ffffff', '#e2e8f0', '#cbd5e1'], false, '#94a3b8', 1.2)}
      {Rc(x + a * 0.05, y + b * 0.62, a * 0.9, b * 0.22, 3, '#cbd5e1', '#64748b', 0.7)}
      {Aletas(x + a * 0.08, y + b * 0.66, a * 0.84, b * 0.14, 34, '#64748b')}
      {Rc(x + a * 0.76, y + b * 0.18, a * 0.16, b * 0.2, 1.5, '#0f172a', NEGRO, 0.6)}{Tx(x + a * 0.84, y + b * 0.34, Math.min(8, b * 0.15), '22', '#38bdf8')}
      {Ci(x + a * 0.72, y + b * 0.26, 1.4, '#22c55e', 'none', 0)}
      {Rc(x + a * 0.08, y + b * 0.18, a * 0.28, b * 0.1, 1, '#f1f5f9', '#cbd5e1', 0.5)}{Brillo(x, y, a, b, 6)}
    </g>
  );
}
function bombaCondensados({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y + b * 0.3, a * 0.6, b * 0.66, 3, ['#e5e7eb', '#6b7280'])}
      {Cil(id, 'm', x + a * 0.55, y + b * 0.36, a * 0.4, b * 0.5, ['#7dd3fc', '#0284c7', '#075985'])}
      {Ci(x + a * 0.75, y + b * 0.6, b * 0.12, '#0f172a', NEGRO, 0.7)}
      {Tubo(x + a * 0.2, y + b * 0.3, x + a * 0.2, y + b * 0.02, '#9ca3af', 3)}{Tubo(x + a * 0.9, y + b * 0.36, x + a * 0.96, y + b * 0.08, '#cbd5e1', 2.4)}
      {Rc(x + a * 0.1, y + b * 0.5, a * 0.4, b * 0.18, 2, '#bae6fd', '#0369a1', 0.7)}{Brillo(x, y + b * 0.3, a * 0.6, b * 0.66, 3)}
    </g>
  );
}

// ── Ventiladores y ventilación ──────────────────────────────────────────
export function ventiladorAxial({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const r = Math.min(a, b) / 2;
  return (
    <g>
      {Rc(-r, -r, 2 * r, 2 * r, r * 0.16, '#cbd5e1', '#475569', 1.1)}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j], k) => <g key={k}>{Tornillo(i * r * 0.84, j * r * 0.84, 2.2)}</g>)}
      {Fan(0, 0, r * 0.82, o.tono || '#374151')}
      {o.flecha && <path d={o.flecha === 'sale' ? `M ${r * 0.55} ${-r * 0.95} l ${r * 0.18} ${-r * 0.1} l ${-r * 0.18} ${-r * 0.1} z` : `M ${r * 0.55} ${-r * 1.05} l ${r * 0.18} ${r * 0.1} l ${-r * 0.18} ${r * 0.1} z`} fill="#2563eb" stroke="none" />}
    </g>
  );
}
const ventilador = (p) => ventiladorAxial(p, {});
const ventImpulsion = (p) => ventiladorAxial(p, { flecha: 'sale' });
const ventExtraccion = (p) => ventiladorAxial(p, { flecha: 'entra', tono: '#4b5563' });
function recuperador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.08, y + b * 0.12, a * 0.84, b * 0.76, 3, ['#f8fafc', '#94a3b8'])}
      {[[0.04, 0.2, '#22c55e'], [0.04, 0.62, '#3b82f6'], [0.96, 0.2, '#ef4444'], [0.96, 0.62, '#f59e0b']].map(([k, m, col], i) => <g key={i}>{Rc(x + a * k - 5, y + b * m, 10, b * 0.18, 1.5, '#cbd5e1', '#475569', 0.8)}{Ci(x + a * k, y + b * (m + 0.09), 2, col, 'none', 0)}</g>)}
      <path d={`M ${x + a * 0.2} ${y + b * 0.3} L ${x + a * 0.8} ${y + b * 0.7} M ${x + a * 0.2} ${y + b * 0.7} L ${x + a * 0.8} ${y + b * 0.3}`} stroke="#94a3b8" strokeWidth="2" />
      {Rc(x + a * 0.34, y + b * 0.34, a * 0.32, b * 0.32, 2, '#e2e8f0', '#94a3b8', 0.9)}{Aletas(x + a * 0.36, y + b * 0.36, a * 0.28, b * 0.28, 8, '#94a3b8')}
      {Etiqueta(x + a * 0.3, y + b * 0.76, a * 0.4, b * 0.1, 'HRV', 6)}{Brillo(x + a * 0.08, y + b * 0.12, a * 0.84, b * 0.76, 3)}
    </g>
  );
}
function uvt({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y + b * 0.1, a, b * 0.8, 4, ['#e2e8f0', '#64748b'])}
      {[0.14, 0.5].map((k, i) => <g key={i}>{Rc(x + a * k, y + b * 0.18, a * 0.34, b * 0.64, 2, '#f1f5f9', '#94a3b8', 0.8)}</g>)}
      {Fan(x + a * 0.31, y + b * 0.5, b * 0.24)}{Fan(x + a * 0.67, y + b * 0.5, b * 0.24)}
      {Rc(x + a * 0.9, y + b * 0.18, a * 0.08, b * 0.64, 1, '#cbd5e1', '#475569', 0.7)}{Aletas(x + a * 0.91, y + b * 0.2, a * 0.06, b * 0.6, 5, '#64748b')}
      {Rc(x + a * 0.04, y + b * 0.02, a * 0.92, b * 0.08, 1, '#475569', NEGRO, 0.6)}{Etiqueta(x + a * 0.04, y + b * 0.84, a * 0.3, b * 0.08, 'UVT', 5.5)}{Brillo(x, y + b * 0.1, a, b * 0.8, 4)}
    </g>
  );
}
function extractorEolico({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  const r = Math.min(a, b) / 2;
  return (
    <g>
      <defs><Rad id={id} n="s" c={['#f1f5f9', '#94a3b8', '#334155']} /></defs>
      {Ci(0, 0, r * 0.95, '#cbd5e1', '#475569', 1)}
      {Ci(0, 0, r * 0.75, g(id, 's'), NEGRO, 0.8)}
      {Array.from({ length: 12 }).map((_, i) => <path key={i} transform={`rotate(${i * 30})`} d={`M 0 0 Q ${r * 0.35} ${-r * 0.2} ${r * 0.74} ${-r * 0.06}`} fill="none" stroke="#0f172a" strokeWidth="1.3" />)}
      {Ci(0, 0, r * 0.1, '#e2e8f0', NEGRO, 0.8)}
    </g>
  );
}

// ── Conductos y difusión ────────────────────────────────────────────────
export function rejillaAire({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const s = Math.min(a, b); const x0 = -s / 2; const y0 = -s / 2;
  return (
    <g>
      {Cu(id, 'c', x0, y0, s, s, 2, [o.c1 || '#f8fafc', o.c2 || '#cbd5e1'], false, '#64748b', 1.2)}
      {Rc(x0 + s * 0.1, y0 + s * 0.1, s * 0.8, s * 0.8, 1, '#1e293b', '#334155', 0.7)}
      {Array.from({ length: 7 }).map((_, i) => <g key={i}>{Ln(x0 + s * 0.1, y0 + s * (0.16 + i * 0.11), x0 + s * 0.9, y0 + s * (0.16 + i * 0.11) + (o.inclina || 0), '#e2e8f0', 2.2)}</g>)}
      {o.cruz && <g>{Ln(x0 + s * 0.1, y0 + s * 0.1, x0 + s * 0.9, y0 + s * 0.9, '#ef4444', 1.2)}{Ln(x0 + s * 0.9, y0 + s * 0.1, x0 + s * 0.1, y0 + s * 0.9, '#ef4444', 1.2)}</g>}
      
    </g>
  );
}
const rejImp = (p) => rejillaAire(p, { rotulo: 'IMPULSIÓN', inclina: 2 });
const rejRet = (p) => rejillaAire(p, { rotulo: 'RETORNO', c1: '#e0f2fe', c2: '#7dd3fc' });
const rejExt = (p) => rejillaAire(p, { rotulo: 'EXTRACCIÓN', c1: '#fef3c7', c2: '#fbbf24', cruz: false });
export function difusorCircular({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      <defs><Rad id={id} n="d" c={['#ffffff', '#cbd5e1', '#94a3b8']} /></defs>
      {Ci(0, 0, r * 0.97, g(id, 'd'), '#64748b', 1.2)}
      {[0.78, 0.6, 0.42, 0.24].map((k, i) => Ci(0, 0, r * k, i % 2 ? '#f8fafc' : '#cbd5e1', '#64748b', 0.8))}
      {Ci(0, 0, r * 0.1, '#94a3b8', NEGRO, 0.7)}
      {[0, 90, 180, 270].map((t) => <circle key={t} cx={Math.cos((t * Math.PI) / 180) * r * 0.9} cy={Math.sin((t * Math.PI) / 180) * r * 0.9} r={1.4} fill="#475569" />)}
    </g>
  );
}
function difusorLineal({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 2, ['#f1f5f9', '#94a3b8'], false, '#64748b', 1.1)}
      {[0.22, 0.52].map((k) => Rc(x + 3, y + b * k, a - 6, b * 0.2, 1, '#0f172a', NEGRO, 0.5))}
      {Array.from({ length: 5 }).map((_, i) => Ln(x + 3 + (a - 6) * ((i + 1) / 6), y + b * 0.2, x + 3 + (a - 6) * ((i + 1) / 6), y + b * 0.76, '#cbd5e1', 0.8))}
    </g>
  );
}
export function bocaAire({ id, W, H }, o = {}) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.97, o.col || '#e2e8f0', '#475569', 1.1)}
      {Ci(0, 0, r * 0.7, '#0f172a', NEGRO, 0.7)}
      {Ci(0, 0, r * 0.55, '#f1f5f9', '#94a3b8', 0.7)}
      {Ci(0, 0, r * 0.3, '#cbd5e1', '#475569', 0.7)}
      {Ln(-r * 0.9, 0, r * 0.9, 0, '#64748b', 0.6)}{Ln(0, -r * 0.9, 0, r * 0.9, '#64748b', 0.6)}
      {o.cruz && <g>{Ln(-r * 0.4, -r * 0.4, r * 0.4, r * 0.4, '#ef4444', 1)}</g>}
    </g>
  );
}
const bocaImp = (p) => bocaAire(p, {});
const bocaRet = (p) => bocaAire(p, { col: '#bae6fd' });
function compuertaCortafuego({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y + b * 0.14, a, b * 0.72, 2, ['#fecaca', '#dc2626', '#991b1b'])}
      {Rc(x - 2, y + b * 0.08, 6, b * 0.84, 1, '#94a3b8', NEGRO, 0.7)}{Rc(x + a - 4, y + b * 0.08, 6, b * 0.84, 1, '#94a3b8', NEGRO, 0.7)}
      {Array.from({ length: 5 }).map((_, i) => Ln(x + a * 0.14, y + b * (0.24 + i * 0.13), x + a * 0.86, y + b * (0.2 + i * 0.13), '#f8fafc', 2))}
      {Rc(x + a * 0.55, y + b * 0.02, a * 0.3, b * 0.14, 2, '#111827', NEGRO, 0.7)}{Etiqueta(x + a * 0.1, y + b * 0.84, a * 0.34, b * 0.12, 'EI 120', 5.5, '#fef08a')}
    </g>
  );
}
function silenciador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + 3, y + b * 0.1, a - 6, b * 0.8, 2, ['#e2e8f0', '#94a3b8'])}
      {Rc(x, y + b * 0.04, 6, b * 0.92, 1, '#94a3b8', NEGRO, 0.7)}{Rc(x + a - 6, y + b * 0.04, 6, b * 0.92, 1, '#94a3b8', NEGRO, 0.7)}
      {[0.22, 0.38, 0.54, 0.7].map((k, i) => <g key={i}>{Rc(x + a * 0.12, y + b * k - 3, a * 0.76, b * 0.1, 1, '#fde68a', '#a16207', 0.7)}</g>)}
      <path d={`M ${x + a * 0.3} ${y + b * 0.5} h ${a * 0.4} l -5 -4 m 5 4 l -5 4`} stroke="#2563eb" strokeWidth="1.4" fill="none" />
    </g>
  );
}
export function plenum({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y + b * 0.18, a, b * 0.82, 3, ['#e2e8f0', '#94a3b8'])}
      {Cil(id, 't', -a * 0.18, y, a * 0.36, b * 0.22, ['#f1f5f9', '#94a3b8', '#475569'])}
      {Rc(x + 3, y + b * 0.4, a - 6, b * 0.5, 2, '#334155', NEGRO, 0.7)}{Aletas(x + 5, y + b * 0.43, a - 10, b * 0.44, 9, '#94a3b8')}
      {Brillo(x, y + b * 0.18, a, b * 0.82, 3)}
    </g>
  );
}

// ── Elementos de la línea frigorífica ───────────────────────────────────
function recibidor({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x + a * 0.14, y + b * 0.88, a * 0.14, b * 0.1, 1, '#334155', NEGRO, 0.6)}{Rc(x + a * 0.72, y + b * 0.88, a * 0.14, b * 0.1, 1, '#334155', NEGRO, 0.6)}
      {CilV(id, 'c', x + a * 0.2, y + b * 0.1, a * 0.6, b * 0.8, ['#93c5fd', '#2563eb', '#1e3a8a'])}
      {Ci(0, y + b * 0.5, a * 0.09, '#bae6fd', '#0369a1', 0.8)}
      {Tubo(0, y + b * 0.1, 0, y + b * 0.0, COBRE, 3)}{Tubo(x + a * 0.2, y + b * 0.7, x + a * 0.04, y + b * 0.7, COBRE, 3)}
      {Etiqueta(x + a * 0.3, y + b * 0.62, a * 0.4, b * 0.12, 'REC', 5.5)}
    </g>
  );
}
function separadorAceite({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'c', x + a * 0.25, y + b * 0.08, a * 0.5, b * 0.84, ['#e2e8f0', '#64748b', '#1e293b'])}
      {Ci(0, y + b * 0.62, a * 0.1, '#fde68a', '#a16207', 0.8)}
      {Tubo(0, y + b * 0.08, 0, y, COBRE, 3)}{Tubo(x + a * 0.25, y + b * 0.3, x + a * 0.05, y + b * 0.3, COBRE, 3)}{Tubo(0, y + b * 0.92, 0, y + b, '#78350f', 2.4)}
      {Etiqueta(x + a * 0.3, y + b * 0.3, a * 0.4, b * 0.1, 'OIL', 5)}
    </g>
  );
}
function filtroDeshidratador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Tubo(x, 0, x + a * 0.2, 0, COBRE, 3.5)}{Tubo(x + a * 0.8, 0, x + a, 0, COBRE, 3.5)}
      {Cil(id, 'c', x + a * 0.16, y + b * 0.14, a * 0.68, b * 0.72, ['#fcd34d', COBRE, '#78350f'])}
      {[0.16, 0.8].map((k) => <g key={k}>{Rc(x + a * k, y + b * 0.1, a * 0.04, b * 0.8, 1, '#b45309', NEGRO, 0.6)}</g>)}
      {Etiqueta(x + a * 0.28, y + b * 0.34, a * 0.44, b * 0.3, 'FD', Math.min(8, b * 0.28))}
    </g>
  );
}
function visorLiquido({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Tubo(-r, 0, r, 0, COBRE, 4)}
      <defs><Rad id={id} n="b" c={['#fde68a', '#d97706', '#78350f']} /></defs>
      {Ci(0, 0, r * 0.86, g(id, 'b'), '#451a03', 1)}
      {Ci(0, 0, r * 0.55, '#bae6fd', '#0369a1', 0.9)}{Ci(0, 0, r * 0.28, '#ffffff', 'none', 0)}
      {Ci(-r * 0.2, -r * 0.2, r * 0.1, '#ffffff', 'none', 0)}
    </g>
  );
}
function valvulaSolenoide({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Tubo(x, y + b * 0.7, x + a * 0.3, y + b * 0.7, COBRE, 3)}{Tubo(x + a * 0.7, y + b * 0.7, x + a, y + b * 0.7, COBRE, 3)}
      {Cu(id, 'b', x + a * 0.26, y + b * 0.5, a * 0.48, b * 0.4, 3, ['#fcd34d', COBRE, '#78350f'], false, '#451a03')}
      {Cil(id, 'bo', x + a * 0.3, y + b * 0.06, a * 0.4, b * 0.46, ['#374151', '#0f172a'], '#000')}
      {Rc(x + a * 0.4, y + b * 0.02, a * 0.2, b * 0.08, 1, '#94a3b8', NEGRO, 0.6)}{Ci(x + a * 0.5, y + b * 0.3, 2.4, '#22c55e', 'none', 0)}
    </g>
  );
}
function valvulaExpansion({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Tubo(x, y + b * 0.72, x + a * 0.3, y + b * 0.72, COBRE, 3)}{Tubo(x + a * 0.7, y + b * 0.72, x + a, y + b * 0.72, COBRE, 3)}
      {Cu(id, 'b', x + a * 0.28, y + b * 0.52, a * 0.44, b * 0.4, 3, ['#fcd34d', COBRE, '#78350f'], false, '#451a03')}
      <defs><Rad id={id} n="h" c={['#e5e7eb', '#9ca3af', '#4b5563']} /></defs>
      {Ci(0, y + b * 0.3, a * 0.2, g(id, 'h'), NEGRO, 1)}{Ci(0, y + b * 0.3, a * 0.08, '#111827', 'none', 0)}
      <path d={`M ${a * 0.18} ${y + b * 0.3} q ${a * 0.2} ${-b * 0.2} ${a * 0.3} ${b * 0.2}`} fill="none" stroke={COBRE} strokeWidth="1.4" />
      {Ci(x + a * 0.96, y + b * 0.5, a * 0.04, '#cbd5e1', NEGRO, 0.6)}
    </g>
  );
}
export function tuberiaRefrigerante({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x + a * 0.1, y + b * 0.18, a * 0.8, b * 0.64, b * 0.3, '#1f2937', '#000', 0.9)}
      {[0.2, 0.4, 0.6, 0.8].map((k) => Ln(x + a * k, y + b * 0.2, x + a * k, y + b * 0.8, '#374151', 0.8))}
      {Tubo(x, 0, x + a * 0.14, 0, COBRE, 4)}{Tubo(x + a * 0.86, 0, x + a, 0, COBRE, 4)}
      <path d={`M ${-a * 0.12} 0 h ${a * 0.24} l -4 -3 m 4 3 l -4 3`} stroke="#38bdf8" strokeWidth="1.3" fill="none" />
    </g>
  );
}
function deshumidificador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.08, y + b * 0.04, a * 0.84, b * 0.84, 6, ['#f8fafc', '#94a3b8'])}
      {Rc(x + a * 0.16, y + b * 0.12, a * 0.68, b * 0.24, 2, '#0f172a', NEGRO, 0.6)}{Tx(0, y + b * 0.3, b * 0.16, '55%', '#4ade80')}
      {Rc(x + a * 0.16, y + b * 0.44, a * 0.68, b * 0.3, 2, '#cbd5e1', '#64748b', 0.7)}{Aletas(x + a * 0.18, y + b * 0.47, a * 0.64, b * 0.24, 16, '#475569')}
      {Ci(x + a * 0.2, y + b * 0.94, b * 0.06, '#111827', NEGRO, 0.6)}{Ci(x + a * 0.8, y + b * 0.94, b * 0.06, '#111827', NEGRO, 0.6)}
      <path d={`M ${a * 0.1} ${y + b * 0.8} q ${a * 0.06} ${b * 0.12} 0 ${b * 0.14} q ${-a * 0.06} ${-b * 0.02} 0 ${-b * 0.14}`} fill="#38bdf8" stroke="#0369a1" strokeWidth="0.6" />
      {Brillo(x + a * 0.08, y + b * 0.04, a * 0.84, b * 0.84, 6)}
    </g>
  );
}

// ── Muebles frigoríficos ────────────────────────────────────────────────
export function vitrina({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 3, [o.c1 || '#e2e8f0', o.c2 || '#475569'])}
      <defs><Lin id={id} n="v" c={['#bae6fd', '#e0f2fe']} /></defs>
      {Rc(x + a * 0.04, y + b * 0.1, a * 0.92, b * 0.6, 2, g(id, 'v'), '#0369a1', 0.8)}
      {[0.28, 0.46, 0.64].map((k, i) => <g key={i}>{Ln(x + a * 0.04, y + b * k, x + a * 0.96, y + b * k, '#64748b', 1)}
        {Array.from({ length: 9 }).map((_, j) => Rc(x + a * (0.07 + j * 0.1), y + b * (k - 0.1), a * 0.07, b * 0.09, 1, ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6'][(i + j) % 4], 'none', 0))}</g>)}
      {Rc(x + a * 0.04, y + b * 0.76, a * 0.92, b * 0.18, 1, '#334155', NEGRO, 0.6)}{Aletas(x + a * 0.06, y + b * 0.78, a * 0.88, b * 0.14, 30, '#94a3b8')}
      {Rc(x, y, a, b * 0.07, 2, '#fef08a', '#ca8a04', 0.7)}
    </g>
  );
}
const mural = (p) => vitrina(p, { c1: '#cbd5e1', c2: '#1e3a8a' });
function arcon({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 6, ['#ffffff', '#cbd5e1'], false, '#94a3b8', 1.2)}
      {Rc(x + a * 0.06, y + b * 0.12, a * 0.88, b * 0.76, 4, '#e2e8f0', '#94a3b8', 0.8)}
      {Rc(x + a * 0.08, y + b * 0.16, a * 0.84, b * 0.68, 3, '#dbeafe', '#93c5fd', 0.6)}
      {Rc(x + a * 0.42, y + b * 0.02, a * 0.16, b * 0.07, 2, '#475569', NEGRO, 0.6)}
      {Ln(x + a * 0.08, y + b * 0.5, x + a * 0.92, y + b * 0.5, '#bfdbfe', 0.8)}{Tx(0, y + b * 0.64, b * 0.2, '*  *  *', '#2563eb')}
      {Brillo(x, y, a, b, 6)}
    </g>
  );
}
function abatidor({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.06, y, a * 0.88, b, 4, ['#f1f5f9', '#94a3b8', '#64748b'], true, '#475569', 1.2)}
      {Rc(x + a * 0.14, y + b * 0.18, a * 0.72, b * 0.7, 2, '#e2e8f0', '#64748b', 0.9)}
      {Rc(x + a * 0.14, y + b * 0.04, a * 0.72, b * 0.1, 1.5, '#0f172a', NEGRO, 0.6)}{Tx(0, y + b * 0.12, b * 0.08, '-18°', '#38bdf8')}
      {Rc(x + a * 0.78, y + b * 0.5, a * 0.05, b * 0.14, 1, '#111827', 'none', 0)}
      {[0.28, 0.44, 0.6, 0.76].map((k) => Ln(x + a * 0.2, y + b * k, x + a * 0.8, y + b * k, '#cbd5e1', 1.4))}
      {Brillo(x + a * 0.06, y, a * 0.88, b, 4)}
    </g>
  );
}
function botellero({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, ['#334155', '#0f172a'], false, '#000', 1.2)}
      <defs><Lin id={id} n="v" c={['#bae6fd', '#e0f2fe']} /></defs>
      {Rc(x + a * 0.06, y + b * 0.08, a * 0.88, b * 0.78, 2, g(id, 'v'), '#0369a1', 0.8)}
      {Array.from({ length: 8 }).map((_, i) => <g key={i}>{Rc(x + a * (0.1 + i * 0.105), y + b * 0.16, a * 0.06, b * 0.6, a * 0.03, ['#166534', '#78350f', '#1e3a8a'][i % 3], '#0f172a', 0.5)}{Rc(x + a * (0.115 + i * 0.105), y + b * 0.1, a * 0.03, b * 0.1, 1, '#94a3b8', 'none', 0)}</g>)}
      {Ln(x + a * 0.96, y + b * 0.3, x + a * 0.96, y + b * 0.6, '#94a3b8', 2)}{Brillo(x, y, a, b, 4)}
    </g>
  );
}
function bombaFrio(p) { return bombaCondensados(p); }
function presostato({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.1, y + b * 0.06, a * 0.8, b * 0.66, 4, ['#e5e7eb', '#6b7280'])}
      {Ci(0, y + b * 0.34, Math.min(a, b) * 0.26, '#f8fafc', '#334155', 0.9)}
      <path d={`M 0 ${y + b * 0.34} L ${a * 0.16} ${y + b * 0.2}`} stroke="#dc2626" strokeWidth="1.4" />
      {Rc(x + a * 0.2, y + b * 0.6, a * 0.2, b * 0.08, 1, '#facc15', '#a16207', 0.5)}
      {Tubo(0, y + b * 0.72, 0, y + b * 0.96, COBRE, 2)}{Tubo(0, y + b * 0.96, a * 0.3, y + b * 0.96, COBRE, 2)}
    </g>
  );
}
function controlTemperatura({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, ['#374151', '#111827'], false, '#000')}
      {Rc(x + a * 0.1, y + b * 0.12, a * 0.8, b * 0.4, 2, '#052e16', '#14532d', 0.8)}{Tx(0, y + b * 0.44, b * 0.3, '-18.5', '#4ade80')}
      {[0.2, 0.4, 0.6, 0.8].map((k, i) => Ci(x + a * k, y + b * 0.76, a * 0.06, ['#ef4444', '#f59e0b', '#94a3b8', '#94a3b8'][i], '#0f172a', 0.5))}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}

// ── Seguridad ───────────────────────────────────────────────────────────
function valvulaSeguridad({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Tubo(x, y + b * 0.8, x + a * 0.3, y + b * 0.8, COBRE, 3)}
      {Cu(id, 'b', x + a * 0.26, y + b * 0.56, a * 0.34, b * 0.34, 3, ['#fcd34d', COBRE, '#78350f'], false, '#451a03')}
      {Cu(id, 'r', x + a * 0.34, y + b * 0.1, a * 0.28, b * 0.5, 3, ['#fecaca', '#dc2626', '#7f1d1d'], true, '#450a0a')}
      {[0.3, 0.4, 0.5].map((k) => Ln(x + a * 0.34, y + b * k, x + a * 0.62, y + b * k, '#7f1d1d', 0.8))}
      {Tubo(x + a * 0.6, y + b * 0.76, x + a * 0.98, y + b * 0.76, '#cbd5e1', 3)}
    </g>
  );
}
function detectorFugas({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.14, y + b * 0.04, a * 0.72, b * 0.7, 5, ['#f8fafc', '#94a3b8'])}
      {Ci(0, y + b * 0.3, a * 0.2, '#1e293b', NEGRO, 0.8)}{Ci(0, y + b * 0.3, a * 0.1, '#64748b', 'none', 0)}
      {Ci(x + a * 0.26, y + b * 0.62, 2.2, '#22c55e', 'none', 0)}{Ci(x + a * 0.5, y + b * 0.62, 2.2, '#ef4444', 'none', 0)}
      {Tx(x + a * 0.7, y + b * 0.64, Math.min(7, b * 0.12), 'ppm', NEGRO)}
      {Tubo(0, y + b * 0.74, 0, y + b * 0.96, '#64748b', 2.4)}
    </g>
  );
}
function alarmaCamara({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.95, '#0f172a', NEGRO, 1)}
      <defs><Rad id={id} n="l" c={['#fecaca', '#ef4444', '#7f1d1d']} /></defs>
      {Ci(0, 0, r * 0.72, g(id, 'l'), '#450a0a', 0.9)}
      {[0, 60, 120, 180, 240, 300].map((t) => <line key={t} x1={Math.cos((t * Math.PI) / 180) * r * 0.76} y1={Math.sin((t * Math.PI) / 180) * r * 0.76} x2={Math.cos((t * Math.PI) / 180) * r * 1.0} y2={Math.sin((t * Math.PI) / 180) * r * 1.0} stroke="#f87171" strokeWidth="1.2" />)}
      {Ci(-r * 0.2, -r * 0.2, r * 0.14, '#ffffff', 'none', 0)}
    </g>
  );
}
export function setaEmergencia({ id, W, H }, o = {}) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Rc(-r, -r, 2 * r, 2 * r, r * 0.2, '#facc15', '#a16207', 1.1)}
      {Ci(0, 0, r * 0.76, '#111827', NEGRO, 0.8)}
      <defs><Rad id={id} n="s" c={['#fca5a5', '#dc2626', '#7f1d1d']} /></defs>
      {Ci(0, -r * 0.03, r * 0.62, g(id, 's'), '#450a0a', 1)}
      {Ci(-r * 0.2, -r * 0.24, r * 0.16, '#ffffff', 'none', 0)}
      {o.rotulo && Tx(0, r * 0.97, r * 0.2, o.rotulo, '#0f172a')}
    </g>
  );
}
const pulsadorEmergencia = (p) => setaEmergencia(p, {});
const paroEmergencia = (p) => setaEmergencia(p, { rotulo: 'STOP' });
function extintor({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'c', x + a * 0.22, y + b * 0.22, a * 0.56, b * 0.74, ['#fca5a5', '#dc2626', '#7f1d1d'], '#450a0a')}
      {Rc(x + a * 0.36, y + b * 0.1, a * 0.28, b * 0.14, 2, '#111827', NEGRO, 0.7)}
      <path d={`M ${a * 0.14} ${y + b * 0.14} q ${a * 0.3} ${-b * 0.16} ${a * 0.3} ${b * 0.16}`} stroke="#111827" strokeWidth="2.2" fill="none" />
      {Ci(a * 0.1, y + b * 0.2, 2, '#fbbf24', NEGRO, 0.5)}
      {Rc(x + a * 0.3, y + b * 0.46, a * 0.4, b * 0.26, 1, '#f8fafc', '#94a3b8', 0.6)}{Tx(0, y + b * 0.66, Math.min(9, b * 0.16), 'CO2', '#dc2626')}
      <path d={`M ${a * 0.3} ${y + b * 0.16} q ${a * 0.4} ${b * 0.1} ${a * 0.34} ${b * 0.34}`} stroke="#111827" strokeWidth="1.6" fill="none" />
    </g>
  );
}
function detectorHumo({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      <defs><Rad id={id} n="s" c={['#ffffff', '#e2e8f0', '#94a3b8']} /></defs>
      {Ci(0, 0, r * 0.96, g(id, 's'), '#64748b', 1.1)}
      {Ci(0, 0, r * 0.66, '#f1f5f9', '#94a3b8', 0.7)}
      {Array.from({ length: 8 }).map((_, i) => <path key={i} transform={`rotate(${i * 45})`} d={`M ${r * 0.2} -2 h ${r * 0.4} v 4 h ${-r * 0.4} z`} fill="#475569" />)}
      {Ci(0, 0, r * 0.14, '#cbd5e1', '#475569', 0.6)}{Ci(r * 0.78, 0, 1.8, '#ef4444', 'none', 0)}
    </g>
  );
}
function luzEmergencia({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 4, ['#f8fafc', '#94a3b8'])}
      {Rc(x + a * 0.06, y + b * 0.14, a * 0.62, b * 0.72, 2, '#16a34a', '#14532d', 0.7)}
      <g transform={`translate(${x + a * 0.37} ${y + b * 0.5})`} stroke="none" fill="#ffffff"><circle cx={0} cy={-b * 0.22} r={b * 0.07} /><path d={`M ${-b * 0.12} ${-b * 0.1} L ${b * 0.14} ${-b * 0.1} L ${b * 0.04} ${b * 0.08} L ${b * 0.14} ${b * 0.26} L ${b * 0.08} ${b * 0.26} L ${-b * 0.02} ${b * 0.1} L ${-b * 0.1} ${b * 0.26} L ${-b * 0.16} ${b * 0.26} L ${-b * 0.04} ${b * 0.0} z`} /></g>
      {Ci(x + a * 0.82, y + b * 0.3, b * 0.1, '#fef08a', '#a16207', 0.7)}{Ci(x + a * 0.82, y + b * 0.7, 2, '#22c55e', 'none', 0)}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}
function senalizacion({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      <path d={`M 0 ${-r * 0.95} L ${r * 0.96} ${r * 0.8} L ${-r * 0.96} ${r * 0.8} z`} fill="#facc15" stroke="#111827" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={`M 0 ${-r * 0.7} L ${r * 0.74} ${r * 0.66} L ${-r * 0.74} ${r * 0.66} z`} fill="none" stroke="#111827" strokeWidth="0.8" />
      {Rc(-r * 0.07, -r * 0.3, r * 0.14, r * 0.5, 1, '#111827', 'none', 0)}{Ci(0, r * 0.42, r * 0.09, '#111827', 'none', 0)}
    </g>
  );
}
function extraccionEmergencia(p) { return ventiladorAxial(p, { tono: '#7f1d1d', flecha: 'sale' }); }

// ── Obra civil ──────────────────────────────────────────────────────────
function pilar({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 1, '#d1d5db', '#4b5563', 1.4)}
      {Rc(x + a * 0.14, y + b * 0.14, a * 0.72, b * 0.72, 1, '#9ca3af', '#6b7280', 0.8)}
      {[[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]].map(([i, j], k) => <g key={k}>{Ci(x + a * i, y + b * j, Math.min(a, b) * 0.06, '#374151', NEGRO, 0.5)}</g>)}
      {Ln(x, y, x + a, y + b, '#6b7280', 0.6)}{Ln(x + a, y, x, y + b, '#6b7280', 0.6)}
    </g>
  );
}
function puerta({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y + b * 0.66, a, b * 0.34, 1, '#e5e7eb', '#475569', 1)}
      {Rc(x + a * 0.02, y + b * 0.56, a * 0.05, b * 0.4, 1, '#92400e', '#451a03', 0.8)}
      <path d={`M ${x + a * 0.06} ${y + b * 0.6} A ${a * 0.9} ${a * 0.9} 0 0 1 ${x + a * 0.96} ${y + b * 0.66}`} fill="none" stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
      {Rc(x + a * 0.04, y + b * 0.58, a * 0.9, b * 0.06, 1, '#b45309', '#451a03', 0.7)}
    </g>
  );
}
function ventana({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 1, '#e5e7eb', '#475569', 1.2)}
      <defs><Lin id={id} n="v" c={['#bae6fd', '#7dd3fc']} /></defs>
      {Rc(x + a * 0.04, y + b * 0.3, a * 0.44, b * 0.4, 0.5, g(id, 'v'), '#0369a1', 0.7)}{Rc(x + a * 0.52, y + b * 0.3, a * 0.44, b * 0.4, 0.5, g(id, 'v'), '#0369a1', 0.7)}
    </g>
  );
}
function desague({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.97, '#9ca3af', '#374151', 1.2)}
      {Ci(0, 0, r * 0.82, '#1f2937', NEGRO, 0.8)}
      {[-0.5, -0.25, 0, 0.25, 0.5].map((k) => <line key={k} x1={-r * 0.7} y1={r * k} x2={r * 0.7} y2={r * k} stroke="#d1d5db" strokeWidth="2.4" />)}
      {Ci(0, 0, r * 0.1, '#6b7280', 'none', 0)}
    </g>
  );
}
const cuadroElectrico = (p) => armario(p, { rotulo: 'CGMP', filas: 2, modulos: 10, rayo: true });
function puestaTierra({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.1, y + b * 0.06, a * 0.8, b * 0.34, 2, ['#fde68a', '#b45309'], false, '#451a03')}
      {[0.22, 0.4, 0.58, 0.76].map((k) => Ci(x + a * k, y + b * 0.23, 2, '#e5e7eb', NEGRO, 0.5))}
      <path d={`M ${a * 0} ${y + b * 0.4} v ${b * 0.14}`} stroke="#16a34a" strokeWidth="3.2" /><path d={`M 0 ${y + b * 0.4} v ${b * 0.14}`} stroke="#facc15" strokeWidth="1.4" strokeDasharray="3 3" />
      {[0.54, 0.66, 0.78].map((k, i) => Ln(-a * (0.34 - i * 0.12), y + b * k, a * (0.34 - i * 0.12), y + b * k, '#111827', 2.6))}
    </g>
  );
}

const MAPA_FRIO = {
  condensadora_aire: condensadoraAire, condensador, exterior_clima: exteriorClima, condensadora_seca: condensadoraSeca,
  condensadora_centrifugo: condensadoraCentrifugo, condensadora_agua: condensadoraAgua, condensadora_evaporativa: condensadoraEvaporativa,
  compresor, grupo_frio: grupoFrio, central_frigorifica: centralFrio, camara_frigorifica: camara,
  evaporador, fancoil, cassette, conductos: unidadConductos, consola_suelo: consolaSuelo, split_pared: splitPared,
  bomba_condensados: bombaCondensados, bomba_condensados_ref: bombaFrio,
  ventilador, ventilador_impulsion: ventImpulsion, ventilador_extraccion: ventExtraccion, recuperador, uvt, extractor_eolico: extractorEolico,
  rejilla_impulsion: rejImp, rejilla_retorno: rejRet, rejilla_extraccion: rejExt, difusor_circular: difusorCircular, difusor_lineal: difusorLineal,
  boca_impulsion: bocaImp, boca_retorno: bocaRet, compuerta_cortafuego: compuertaCortafuego, silenciador, caja_toma: plenum,
  recibidor, separador_aceite: separadorAceite, filtro_deshidratador: filtroDeshidratador, visor_liquido: visorLiquido,
  valvula_solenoide: valvulaSolenoide, valvula_expansion: valvulaExpansion, tuberia_refrigerante: tuberiaRefrigerante, deshumidificador,
  vitrina, mural, arcon, abatidor, botellero, presostato, control_temperatura: controlTemperatura,
  valvula_seguridad: valvulaSeguridad, detector_fugas: detectorFugas, alarma_camara: alarmaCamara, pulsador_emergencia: pulsadorEmergencia,
  paro_emergencia: paroEmergencia, extraccion_emergencia: extraccionEmergencia, extintor, detector_humo: detectorHumo,
  luz_emergencia: luzEmergencia, senalizacion, pilar, puerta, ventana, desague, cuadro_electrico: cuadroElectrico, puesta_tierra: puestaTierra,
};
export const TIPOS_REALISTAS_FRIO = Object.keys(MAPA_FRIO);
Object.assign(MAPA_PLUS, MAPA_FRIO);
export { MAPA_FRIO };
