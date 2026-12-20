// Dibujos realistas de los equipos de planoCatalogoEnergia.js: aerotermia, solar térmica, UTA,
// VRV/VRF, gas y fontanería. Mismo estilo que el resto de iconos del plano (degradados, rotulado y conexiones).
import React from 'react';
import { NEGRO, Rc, Ci, Ln, Tx, Brillo, valvula, bomba, deposito, caldera, contador, MAPA, MAPA_PLUS } from './simbolosRealistas';
import { Cu, Fan, Cil, CilV, Tubo, Aletas, dim, unidadExterior } from './simbolosRealistasFrio';
import { cajita, redondo, sanit } from './simbolosCompletos';

// Reutiliza el dibujo de otro equipo (se busca al dibujar, así no importa el orden de carga).
const R = (k) => (p) => { const f = MAPA[k] || MAPA_PLUS[k]; return f ? f(p) : null; };
const C = (txt, c, extra = {}) => (p) => cajita(p, { txt, c, ...extra });
const O = (txt, extra = {}) => (p) => redondo(p, { txt, ...extra });
const V = (tipo) => (p) => valvula(p, { tipo });
const UE = (o) => (p) => unidadExterior(p, o);
const TQ = (o) => (p) => deposito(p, o);

// Módulo de unidad de tratamiento de aire (caja de chapa con su pieza interior vista en sección).
function moduloUTA({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const cx = 0; const cy = 0;
  return (
    <g>
      {Cu(id, 'u', x, y, a, b, 3, [o.c1 || '#f1f5f9', o.c2 || '#94a3b8'])}
      {Rc(x + a * 0.06, y + b * 0.08, a * 0.88, b * 0.84, 2, '#e2e8f0', '#64748b', 0.8)}
      {o.tipo === 'ventilador' && <g>{Ci(cx, cy, Math.min(a, b) * 0.34, '#475569', NEGRO, 1)}{[0, 40, 80, 120, 160, 200, 240, 280, 320].map((t) => <line key={t} x1={cx} y1={cy} x2={cx + Math.cos((t * Math.PI) / 180) * Math.min(a, b) * 0.32} y2={cy + Math.sin((t * Math.PI) / 180) * Math.min(a, b) * 0.32} stroke="#cbd5e1" strokeWidth="1.4" />)}{Ci(cx, cy, Math.min(a, b) * 0.08, '#0f172a', NEGRO, 0.6)}{Rc(x + a * 0.82, y + b * 0.35, a * 0.16, b * 0.3, 1, '#334155', NEGRO, 0.8)}</g>}
      {o.tipo === 'filtro' && <g>{[0.2, 0.42, 0.64].map((t) => <path key={t} d={`M ${x + a * t} ${y + b * 0.12} l ${a * 0.1} ${b * 0.19} l ${-a * 0.1} ${b * 0.19} l ${a * 0.1} ${b * 0.19} l ${-a * 0.1} ${b * 0.19}`} fill="none" stroke="#a16207" strokeWidth="1.6" />)}{Rc(x + a * 0.1, y + b * 0.1, a * 0.8, b * 0.05, 1, '#475569', NEGRO, 0.5)}</g>}
      {o.tipo === 'bateria' && <g>{Aletas(x + a * 0.15, y + b * 0.12, a * 0.7, b * 0.76, 9, o.aleta || '#475569')}{[0.2, 0.4, 0.6, 0.8].map((t) => Ln(x + a * 0.1, y + b * t, x + a * 0.9, y + b * t, o.tubo || '#b45309', 1.6))}{Rc(x + a * 0.82, y + b * 0.1, a * 0.1, b * 0.08, 1, o.col1 || '#3b82f6', '#1e3a8a', 0.6)}{Rc(x + a * 0.82, y + b * 0.82, a * 0.1, b * 0.08, 1, o.col2 || '#ef4444', '#7f1d1d', 0.6)}</g>}
      {o.tipo === 'electrica' && <g>{[0.25, 0.45, 0.65, 0.85].map((t) => <path key={t} d={`M ${x + a * 0.15} ${y + b * t} q ${a * 0.08} ${-b * 0.12} ${a * 0.16} 0 t ${a * 0.16} 0 t ${a * 0.16} 0 t ${a * 0.16} 0`} fill="none" stroke="#f97316" strokeWidth="1.5" />)}</g>}
      {o.tipo === 'rueda' && <g>{Ci(cx, cy, Math.min(a, b) * 0.36, '#fde68a', '#92400e', 1)}{Ci(cx, cy, Math.min(a, b) * 0.36, 'none', '#b45309', 3)}{Ci(cx, cy, Math.min(a, b) * 0.06, '#475569', NEGRO, 0.6)}{[0, 30, 60, 90, 120, 150].map((t) => <line key={t} x1={cx - Math.cos((t * Math.PI) / 180) * Math.min(a, b) * 0.36} y1={cy - Math.sin((t * Math.PI) / 180) * Math.min(a, b) * 0.36} x2={cx + Math.cos((t * Math.PI) / 180) * Math.min(a, b) * 0.36} y2={cy + Math.sin((t * Math.PI) / 180) * Math.min(a, b) * 0.36} stroke="#b45309" strokeWidth="0.8" />)}</g>}
      {o.tipo === 'placas' && <g>{Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M ${x + a * (0.15 + i * 0.09)} ${y + b * 0.15} l 0 ${b * 0.7}`} stroke={i % 2 ? '#38bdf8' : '#f97316'} strokeWidth="2" />)}<path d={`M ${x + a * 0.12} ${y + b * 0.5} l ${a * 0.76} 0`} stroke="#0f172a" strokeWidth="0.6" strokeDasharray="2 2" /></g>}
      {o.tipo === 'humidificador' && <g>{[0.3, 0.5, 0.7].map((t) => <path key={t} d={`M ${x + a * t} ${y + b * 0.3} q ${a * 0.06} ${b * 0.14} 0 ${b * 0.22} q ${-a * 0.06} ${-b * 0.08} 0 ${-b * 0.22}`} fill="#38bdf8" stroke="#0369a1" strokeWidth="0.8" />)}{Rc(x + a * 0.15, y + b * 0.75, a * 0.7, b * 0.1, 2, '#475569', NEGRO, 0.6)}</g>}
      {o.tipo === 'silenciador' && <g>{[0.2, 0.4, 0.6, 0.8].map((t) => Rc(x + a * (t - 0.06), y + b * 0.1, a * 0.12, b * 0.8, 1, '#facc15', '#a16207', 0.7))}</g>}
      {o.tipo === 'mezcla' && <g>{[0.2, 0.4, 0.6, 0.8].map((t) => <g key={t}>{Ln(x + a * 0.12, y + b * t, x + a * 0.6, y + b * (t - 0.08), '#475569', 2)}</g>)}{Ln(x + a * 0.7, y + b * 0.15, x + a * 0.7, y + b * 0.85, '#94a3b8', 1)}<path d={`M ${x + a * 0.76} ${y + b * 0.5} h ${a * 0.14} m ${-a * 0.04} ${-b * 0.06} l ${a * 0.04} ${b * 0.06} l ${-a * 0.04} ${b * 0.06}`} fill="none" stroke="#2563eb" strokeWidth="1.4" /></g>}
      {o.tipo === 'dx' && <g>{Aletas(x + a * 0.15, y + b * 0.12, a * 0.7, b * 0.76, 9, '#475569')}{[0.2, 0.4, 0.6, 0.8].map((t) => Ln(x + a * 0.1, y + b * t, x + a * 0.9, y + b * t, '#d97706', 1.6))}{Rc(x + a * 0.8, y + b * 0.45, a * 0.15, b * 0.1, 1, '#d97706', '#78350f', 0.6)}</g>}
      {o.rotulo && Tx(0, y + b * 0.97 - 1, Math.min(a * 0.14, 7), o.rotulo, NEGRO)}
      {Brillo(x, y, a, b, 3)}
    </g>
  );
}

// Compuerta motorizada con servomotor (aire exterior / recirculación / expulsión).
function compuertaServo({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'k', x, y + b * 0.15, a * 0.8, b * 0.7, 2, ['#e5e7eb', '#9ca3af'])}
      {[0.28, 0.42, 0.56, 0.7].map((t) => Ln(x + a * 0.06, y + b * t, x + a * 0.74, y + b * (t - 0.06), '#475569', 2.4))}
      {Rc(x + a * 0.78, y + b * 0.28, a * 0.2, b * 0.44, 2, '#1e293b', NEGRO, 0.8)}{Ci(x + a * 0.88, y + b * 0.5, b * 0.08, '#22c55e', '#14532d', 0.5)}
      {o.rotulo && Tx(x + a * 0.4, y + b * 0.1, Math.min(a * 0.13, 6), o.rotulo, NEGRO)}
    </g>
  );
}

// Captadores solares térmicos.
function captador({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  if (o.vacio) {
    const n = 8;
    return (
      <g>
        {Rc(x, y + b * 0.06, a, b * 0.12, 2, '#64748b', NEGRO, 0.8)}
        {Array.from({ length: n }).map((_, i) => <g key={i}>{Rc(x + a * (0.05 + (i * 0.9) / n), y + b * 0.17, (a * 0.8) / n, b * 0.75, a * 0.05, '#bfdbfe', '#1e3a8a', 0.8)}{Rc(x + a * (0.06 + (i * 0.9) / n), y + b * 0.2, (a * 0.8) / n - 2, b * 0.68, a * 0.04, '#1e3a8a', 'none', 0)}</g>)}
        {Rc(x, y + b * 0.92, a, b * 0.06, 1, '#475569', NEGRO, 0.6)}
        {Brillo(x, y, a, b, 2)}
      </g>
    );
  }
  return (
    <g>
      {Cu(id, 'cp', x, y, a, b, 3, ['#cbd5e1', '#64748b'])}
      {Cu(id, 'cv', x + a * 0.03, y + b * 0.06, a * 0.94, b * 0.88, 2, ['#1e3a8a', '#0f172a', '#1d4ed8'], false, '#0f172a', 0.6)}
      {Array.from({ length: 9 }).map((_, i) => Ln(x + a * (0.07 + i * 0.1), y + b * 0.08, x + a * (0.07 + i * 0.1), y + b * 0.92, '#93c5fd', 0.9))}
      {Ln(x + a * 0.05, y + b * 0.1, x + a * 0.95, y + b * 0.1, '#b45309', 2.4)}{Ln(x + a * 0.05, y + b * 0.9, x + a * 0.95, y + b * 0.9, '#b45309', 2.4)}
      {Rc(x + a * 0.92, y + b * 0.04, a * 0.07, b * 0.12, 1, '#ef4444', '#7f1d1d', 0.6)}{Rc(x + a * 0.92, y + b * 0.84, a * 0.07, b * 0.12, 1, '#3b82f6', '#1e3a8a', 0.6)}
      <path d={`M ${x + a * 0.05} ${y + b * 0.7} L ${x + a * 0.5} ${y + b * 0.1} L ${x + a * 0.6} ${y + b * 0.1} L ${x + a * 0.15} ${y + b * 0.7} Z`} fill="#ffffff" opacity="0.16" stroke="none" />
    </g>
  );
}

// Equipo compacto termosifón: captador inclinado con depósito encima.
function termosifon({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cil(id, 'td', x + a * 0.08, y, a * 0.84, b * 0.3, ['#f8fafc', '#94a3b8'])}
      {Tx(0, y + b * 0.19, Math.min(a * 0.12, 8), '150 L', NEGRO)}
      {Cu(id, 'tc', x + a * 0.04, y + b * 0.34, a * 0.92, b * 0.52, 3, ['#1e3a8a', '#0f172a'], false, '#64748b', 1)}
      {Array.from({ length: 8 }).map((_, i) => Ln(x + a * (0.1 + i * 0.11), y + b * 0.36, x + a * (0.1 + i * 0.11), y + b * 0.84, '#93c5fd', 0.8))}
      {Ln(x + a * 0.12, y + b * 0.86, x + a * 0.05, y + b, '#475569', 2.4)}{Ln(x + a * 0.88, y + b * 0.86, x + a * 0.95, y + b, '#475569', 2.4)}
      {Brillo(x, y, a, b, 3)}
    </g>
  );
}

// Estación solar (bomba + caudalímetro + manómetro + válvulas) con carcasa aislante.
function estacionSolar({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'es', x, y, a, b, 4, ['#1f2937', '#0f172a'], true, '#111827', 1)}
      {Ci(x + a * 0.3, y + b * 0.2, a * 0.14, '#f1f5f9', '#334155', 0.9)}{Ln(x + a * 0.3, y + b * 0.2, x + a * 0.38, y + b * 0.14, '#dc2626', 1.4)}
      {Rc(x + a * 0.62, y + b * 0.08, a * 0.22, b * 0.34, 2, '#e5e7eb', '#475569', 0.8)}{Ln(x + a * 0.73, y + b * 0.12, x + a * 0.73, y + b * 0.38, '#2563eb', 3)}
      {Ci(0, y + b * 0.64, a * 0.17, '#0369a1', '#0c4a6e', 1)}{Ci(0, y + b * 0.64, a * 0.08, '#7dd3fc', 'none', 0)}
      {Rc(x + a * 0.15, y + b * 0.88, a * 0.2, b * 0.1, 1, '#ef4444', '#7f1d1d', 0.6)}{Rc(x + a * 0.65, y + b * 0.88, a * 0.2, b * 0.1, 1, '#3b82f6', '#1e3a8a', 0.6)}
    </g>
  );
}

// Disipador de calor: aerotermo con ventilador y batería.
function disipador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'di', x, y, a, b, 3, ['#e2e8f0', '#64748b'])}
      {Aletas(x + a * 0.05, y + b * 0.1, a * 0.4, b * 0.8, 8, '#475569')}
      {Fan(x + a * 0.72, 0, Math.min(a * 0.22, b * 0.4))}
      {Rc(x - 2, y + b * 0.2, 3, b * 0.12, 1, '#ef4444', '#7f1d1d', 0.5)}{Rc(x - 2, y + b * 0.68, 3, b * 0.12, 1, '#3b82f6', '#1e3a8a', 0.5)}
    </g>
  );
}

// Elementos de gas: bombona, depósito de GLP, cocina, horno, detector, flexible.
function gasEq({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  switch (o.tipo) {
    case 'bombona': return <g>{Cil(id, 'bo', x + a * 0.12, y + b * 0.12, a * 0.76, b * 0.86, ['#fde047', '#ca8a04'])}{Rc(x + a * 0.3, y, a * 0.4, b * 0.16, 2, '#475569', NEGRO, 0.7)}{Ci(0, y + b * 0.02, a * 0.07, '#dc2626', '#7f1d1d', 0.6)}{Tx(0, y + b * 0.62, Math.min(a * 0.2, 9), 'GAS', '#7c2d12')}{Brillo(x + a * 0.12, y + b * 0.12, a * 0.76, b * 0.86, 5)}</g>;
    case 'glp': return <g>{Cil(id, 'gl', x + a * 0.06, y + b * 0.1, a * 0.88, b * 0.8, ['#f8fafc', '#94a3b8'])}{Rc(x + a * 0.44, y, a * 0.12, b * 0.14, 1, '#475569', NEGRO, 0.7)}{Rc(x + a * 0.12, y + b * 0.88, a * 0.08, b * 0.12, 1, '#475569', NEGRO, 0.5)}{Rc(x + a * 0.8, y + b * 0.88, a * 0.08, b * 0.12, 1, '#475569', NEGRO, 0.5)}{Tx(0, y + b * 0.58, Math.min(a * 0.14, 9), 'PROPANO', '#b91c1c')}{Brillo(x + a * 0.06, y + b * 0.1, a * 0.88, b * 0.8, 6)}</g>;
    case 'cocina': return <g>{Rc(x, y, a, b, 3, '#e5e7eb', '#475569', 1.2)}{[[0.28, 0.28, 0.17], [0.72, 0.28, 0.12], [0.28, 0.72, 0.12], [0.72, 0.72, 0.17]].map(([cx, cy, r], i) => <g key={i}>{Ci(x + a * cx, y + b * cy, Math.min(a, b) * r, '#1f2937', NEGRO, 1)}{Ci(x + a * cx, y + b * cy, Math.min(a, b) * r * 0.5, '#f97316', '#7c2d12', 0.6)}</g>)}{Brillo(x, y, a, b, 3)}</g>;
    case 'horno': return <g>{Cu(id, 'ho', x, y, a, b, 3, ['#e5e7eb', '#94a3b8'])}{Rc(x + a * 0.1, y + b * 0.3, a * 0.8, b * 0.6, 2, '#0f172a', NEGRO, 0.8)}{Rc(x + a * 0.14, y + b * 0.34, a * 0.72, b * 0.2, 1, '#475569', 'none', 0)}{[0.25, 0.5, 0.75].map((t) => Ci(x + a * t, y + b * 0.14, b * 0.07, '#cbd5e1', '#334155', 0.7))}</g>;
    case 'detector': return <g>{Rc(x + a * 0.05, y + b * 0.05, a * 0.9, b * 0.9, 5, '#f8fafc', '#475569', 1)}{[0.3, 0.5, 0.7].map((t) => Ln(x + a * 0.2, y + b * t, x + a * 0.8, y + b * t, '#cbd5e1', 1.2))}{Ci(x + a * 0.8, y + b * 0.17, b * 0.05, '#22c55e', '#14532d', 0.5)}{Ci(x + a * 0.2, y + b * 0.17, b * 0.05, o.led || '#ef4444', '#7f1d1d', 0.5)}{Tx(0, y + b * 0.88, Math.min(a * 0.18, 7), o.txt || 'GAS', NEGRO)}</g>;
    case 'flexible': return <g>{Tubo(x, 0, x + a, 0, '#facc15', 3.4)}{Array.from({ length: 14 }).map((_, i) => Ln(x + a * ((i + 0.5) / 14), -2.2, x + a * ((i + 0.5) / 14), 2.2, '#a16207', 0.7))}{Rc(x - 1, -3, 4, 6, 1, '#d97706', '#78350f', 0.6)}{Rc(x + a - 3, -3, 4, 6, 1, '#d97706', '#78350f', 0.6)}</g>;
    case 'erm': return <g>{Cu(id, 'er', x, y, a, b, 3, ['#facc15', '#a16207'])}{Ci(x + a * 0.25, y + b * 0.4, b * 0.2, '#f1f5f9', '#334155', 0.9)}{Ci(x + a * 0.7, y + b * 0.4, b * 0.2, '#f1f5f9', '#334155', 0.9)}{Ln(x + a * 0.25, y + b * 0.4, x + a * 0.31, y + b * 0.3, '#dc2626', 1.2)}{Ln(x + a * 0.7, y + b * 0.4, x + a * 0.76, y + b * 0.3, '#dc2626', 1.2)}{Rc(x + a * 0.1, y + b * 0.75, a * 0.8, b * 0.12, 1, '#475569', NEGRO, 0.6)}</g>;
    default: return null;
  }
}

// Conducto concéntrico de evacuación (tubo doble con sombrerete).
function humos({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'hm', x + a * 0.25, y + b * 0.18, a * 0.5, b * 0.82, ['#e5e7eb', '#6b7280', '#e5e7eb'])}
      {Rc(x + a * 0.35, y + b * 0.18, a * 0.3, b * 0.82, 2, '#9ca3af', 'none', 0)}
      {Rc(x + a * 0.1, y, a * 0.8, b * 0.18, 3, '#475569', NEGRO, 0.8)}
      {Rc(x + a * 0.2, y + b * 0.55, a * 0.6, b * 0.06, 1, '#64748b', NEGRO, 0.5)}
    </g>
  );
}

// Termo eléctrico (cilindro blanco con resistencia y termómetro).
function termo({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'tm', x + a * 0.08, y + b * 0.05, a * 0.84, b * 0.9, ['#ffffff', '#cbd5e1', '#f1f5f9'])}
      {Rc(x + a * 0.3, y + b * 0.72, a * 0.4, b * 0.1, 2, '#1f2937', NEGRO, 0.6)}{Ci(x + a * 0.5 + a * 0.12, y + b * 0.77, b * 0.025, '#22c55e', 'none', 0)}
      {Rc(x + a * 0.2, y + b * 0.95, a * 0.1, b * 0.05, 1, '#3b82f6', '#1e3a8a', 0.5)}{Rc(x + a * 0.7, y + b * 0.95, a * 0.1, b * 0.05, 1, '#ef4444', '#7f1d1d', 0.5)}
      {Tx(0, y + b * 0.32, Math.min(a * 0.2, 9), o.l || '80 L', '#475569')}
      {Brillo(x + a * 0.08, y + b * 0.05, a * 0.84, b * 0.9, 8)}
    </g>
  );
}

// Calentador eléctrico instantáneo.
function instantaneo({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'ci', x, y, a, b, 5, ['#ffffff', '#cbd5e1'])}
      {Rc(x + a * 0.15, y + b * 0.12, a * 0.7, b * 0.2, 2, '#0f172a', NEGRO, 0.6)}{Tx(0, y + b * 0.27, Math.min(a * 0.2, 8), '45°C', '#38bdf8')}
      {Ci(0, y + b * 0.58, a * 0.2, '#e2e8f0', '#475569', 0.8)}{Ln(0, y + b * 0.58, a * 0.1, y + b * 0.5, '#334155', 1.3)}
      {Rc(x + a * 0.2, y + b * 0.93, a * 0.15, b * 0.07, 1, '#3b82f6', '#1e3a8a', 0.5)}{Rc(x + a * 0.65, y + b * 0.93, a * 0.15, b * 0.07, 1, '#ef4444', '#7f1d1d', 0.5)}
      {Brillo(x, y, a, b, 5)}
    </g>
  );
}

// Hidroacumulador / vaso de presión (cilindro vertical azul con membrana).
function hidroacumulador({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'hd', x + a * 0.1, y + b * 0.04, a * 0.8, b * 0.84, o.col || ['#bfdbfe', '#2563eb', '#1e40af'])}
      {Rc(x + a * 0.36, y + b * 0.88, a * 0.28, b * 0.1, 1, '#94a3b8', '#475569', 0.7)}
      {Ci(0, y + b * 0.04, a * 0.06, '#475569', NEGRO, 0.5)}
      {Brillo(x + a * 0.1, y + b * 0.04, a * 0.8, b * 0.84, 8)}
    </g>
  );
}

// Resistencia de apoyo (brida con resistencias en U).
function resistencia({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'rs', x + a * 0.1, y, a * 0.8, b * 0.28, 2, ['#e5e7eb', '#64748b'])}
      {[0.28, 0.5, 0.72].map((t) => <path key={t} d={`M ${x + a * t} ${y + b * 0.28} v ${b * 0.55} q 0 ${b * 0.12} ${a * 0.08} 0 v ${-b * 0.55}`} fill="none" stroke="#f97316" strokeWidth="2.2" />)}
      {Rc(x + a * 0.34, y + b * 0.04, a * 0.32, b * 0.2, 1, '#1f2937', NEGRO, 0.6)}
    </g>
  );
}

// Separador hidráulico (botella de equilibrio).
function botella({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'bq', x + a * 0.25, y + b * 0.06, a * 0.5, b * 0.88, ['#f1f5f9', '#64748b', '#f1f5f9'])}
      {[[0.2, '#ef4444'], [0.7, '#3b82f6']].map(([t, c], i) => <g key={i}>{Rc(x, y + b * t, a * 0.28, b * 0.06, 1, c, '#1e293b', 0.6)}{Rc(x + a * 0.72, y + b * t, a * 0.28, b * 0.06, 1, c, '#1e293b', 0.6)}</g>)}
      {Rc(x + a * 0.4, y, a * 0.2, b * 0.08, 1, '#facc15', '#a16207', 0.6)}{Rc(x + a * 0.4, y + b * 0.92, a * 0.2, b * 0.08, 1, '#94a3b8', '#475569', 0.6)}
    </g>
  );
}

// Filtro magnético / desfangador.
function magnetico({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'mg', x + a * 0.2, y + b * 0.18, a * 0.6, b * 0.7, ['#e2e8f0', '#64748b', '#e2e8f0'])}
      {Rc(x + a * 0.32, y, a * 0.36, b * 0.2, 2, '#dc2626', '#7f1d1d', 0.7)}{Rc(x, y + b * 0.28, a * 0.22, b * 0.08, 1, '#94a3b8', '#475569', 0.6)}{Rc(x + a * 0.78, y + b * 0.28, a * 0.22, b * 0.08, 1, '#94a3b8', '#475569', 0.6)}
      {Rc(x + a * 0.4, y + b * 0.9, a * 0.2, b * 0.1, 1, '#475569', NEGRO, 0.6)}
    </g>
  );
}

// Unidad hidrónica interior de aerotermia split (armario colgado con pantalla y vaso).
function moduloHidraulico({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'mh', x, y, a, b, 4, ['#ffffff', '#cbd5e1'])}
      {Rc(x + a * 0.15, y + b * 0.06, a * 0.7, b * 0.14, 2, '#0f172a', NEGRO, 0.6)}{Tx(-a * 0.02, y + b * 0.16, Math.min(a * 0.12, 8), '35°C', '#38bdf8')}
      {Ci(x + a * 0.3, y + b * 0.42, a * 0.12, '#cbd5e1', '#475569', 0.8)}{Ci(x + a * 0.7, y + b * 0.42, a * 0.12, '#cbd5e1', '#475569', 0.8)}
      {Rc(x + a * 0.2, y + b * 0.6, a * 0.6, b * 0.18, 2, '#94a3b8', '#475569', 0.7)}
      {[0.15, 0.35, 0.55, 0.75].map((t, i) => Rc(x + a * t, y + b * 0.95, a * 0.1, b * 0.07, 1, ['#ef4444', '#3b82f6', '#94a3b8', '#facc15'][i], '#1e293b', 0.5))}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}

// Aerotermia compacta con depósito de ACS (torre).
function compactaACS({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'ca', x, y, a, b, 5, ['#ffffff', '#cbd5e1'])}
      {Rc(x + a * 0.1, y + b * 0.04, a * 0.8, b * 0.22, 3, '#bae6fd', '#0369a1', 0.8)}{Fan(0, y + b * 0.15, Math.min(a * 0.3, b * 0.09))}
      {Rc(x + a * 0.2, y + b * 0.32, a * 0.6, b * 0.07, 1, '#0f172a', NEGRO, 0.5)}{Tx(0, y + b * 0.375, Math.min(a * 0.14, 6), '55°C', '#38bdf8')}
      {Tx(0, y + b * 0.7, Math.min(a * 0.18, 8), 'ACS', '#475569')}
      {Rc(x + a * 0.2, y + b * 0.93, a * 0.14, b * 0.07, 1, '#3b82f6', '#1e3a8a', 0.5)}{Rc(x + a * 0.66, y + b * 0.93, a * 0.14, b * 0.07, 1, '#ef4444', '#7f1d1d', 0.5)}
      {Brillo(x, y, a, b, 5)}
    </g>
  );
}

// Derivación / colector de refrigerante VRF (tubos de cobre en Y).
function derivacionVRF({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {o.colector
        ? <g>{Tubo(x, 0, x + a, 0, '#d97706', 4)}{[0.2, 0.4, 0.6, 0.8].map((t) => <g key={t}>{Tubo(x + a * t, 0, x + a * t, y + b, '#d97706', 2.4)}</g>)}</g>
        : <g>{Tubo(x, 0, x + a * 0.45, 0, '#d97706', 3.6)}{Tubo(x + a * 0.45, 0, x + a, y + b * 0.1, '#d97706', 2.6)}{Tubo(x + a * 0.45, 0, x + a, -y - b * 0.1, '#d97706', 2.6)}</g>}
    </g>
  );
}

// Selector de ramal (BS / caja de recuperación de calor).
function cajaBS({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'bs', x, y, a, b, 3, ['#f1f5f9', '#94a3b8'])}
      {[0.2, 0.4, 0.6, 0.8].map((t) => <g key={t}>{Ln(x - 3, y + b * 0.5, x, y + b * 0.5, '#d97706', 3)}{Ln(x + a, y + b * (0.2 + (t - 0.2) * 0.5), x + a + 3, y + b * (0.2 + (t - 0.2) * 0.5), '#d97706', 2.4)}</g>)}
      {Tx(0, y + b * 0.62, Math.min(a * 0.2, 8), 'BS', NEGRO)}
      {Brillo(x, y, a, b, 3)}
    </g>
  );
}

// Pasarela / control centralizado con pantalla táctil.
function panelTactil({ W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 4, '#1f2937', '#0f172a', 1.2)}
      {Rc(x + a * 0.06, y + b * 0.1, a * 0.88, b * 0.8, 2, '#0f172a', '#475569', 0.6)}
      {[0.25, 0.5, 0.75].map((t) => Rc(x + a * (t - 0.1), y + b * 0.22, a * 0.2, b * 0.22, 1, '#0ea5e9', 'none', 0))}
      {[0.25, 0.5, 0.75].map((t) => Rc(x + a * (t - 0.1), y + b * 0.52, a * 0.2, b * 0.22, 1, '#22c55e', 'none', 0))}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}

const sanitario = (tipo) => (p) => sanit(p, { tipo });
const SA = (k) => R(k);

export const ENERGIA_DIBUJOS = {
  // ── Aerotermia ──
  aerotermia_monobloc: UE({ n: 2, c1: '#f8fafc', c2: '#94a3b8', rotulo: 'MONOBLOC' }),
  aerotermia_split_ext: UE({ n: 1, c1: '#ffffff', c2: '#cbd5e1', rotulo: 'SPLIT' }),
  aerotermia_modulo_int: moduloHidraulico,
  aerotermia_compacta_acs: compactaACS,
  interacumulador_aero: TQ({ serpentin: true, c1: '#ffffff', c2: '#94a3b8' }),
  resistencia_apoyo: resistencia,
  valvula_3v_acs_aero: V('tres'),
  circulador_modulante: (p) => bomba(p, {}),
  separador_hidraulico: botella,
  filtro_magnetico: magnetico,
  flujostato: V('zona'),
  controlador_aero: C('35°C', '#f8fafc', { tx: '#38bdf8', cable: false }),
  sonda_exterior_aero: O('Te', { aro: '#0ea5e9', c: '#e0f2fe', tx: '#0c4a6e' }),
  sonda_acs: O('Ts', { aro: '#dc2626', c: '#fee2e2', tx: '#7f1d1d' }),
  bancada_aero: R('bancada_antivibratoria'),
  kit_antihielo: R('bomba_condensados'),

  // ── Solar térmica ──
  captador_plano: (p) => captador(p, {}),
  captador_tubos_vacio: (p) => captador(p, { vacio: true }),
  termosifon_solar: termosifon,
  estructura_captador: R('estructura_solar'),
  bomba_solar: (p) => bomba(p, {}),
  estacion_solar: estacionSolar,
  centralita_solar: C('ΔT', '#fef3c7', { tx: '#fbbf24', pantalla: '#451a03', cable: false }),
  sonda_captador: O('Tc', { aro: '#ea580c', c: '#ffedd5', tx: '#7c2d12' }),
  sonda_acumulador: O('Ta', { aro: '#2563eb', c: '#dbeafe', tx: '#1e3a8a' }),
  vaso_expansion_solar: (p) => hidroacumulador(p, { col: ['#fecaca', '#dc2626', '#991b1b'] }),
  vaso_seguridad_solar: (p) => hidroacumulador(p, { col: ['#fed7aa', '#ea580c', '#9a3412'] }),
  purgador_solar: R('purgador_aire'),
  valvula_seguridad_solar: V('seguridad'),
  disipador_calor: disipador,
  intercambiador_solar_ext: R('intercambiador_placas'),
  mezcladora_termostatica_solar: V('termostatica'),
  deposito_acumulacion_solar: TQ({ c1: '#fef3c7', c2: '#b45309' }),
  llenado_glicol: (p) => bomba(p, {}),
  contador_energia_solar: (p) => contador(p, {}),

  // ── UTA ──
  uta_modulo_ventilador: (p) => moduloUTA(p, { tipo: 'ventilador', rotulo: 'IMPULSIÓN' }),
  uta_modulo_retorno: (p) => moduloUTA(p, { tipo: 'ventilador', rotulo: 'RETORNO', c1: '#e2e8f0' }),
  uta_modulo_mezcla: (p) => moduloUTA(p, { tipo: 'mezcla', rotulo: 'MEZCLA' }),
  uta_modulo_filtros: (p) => moduloUTA(p, { tipo: 'filtro', rotulo: 'FILTROS' }),
  uta_bateria_agua_fria: (p) => moduloUTA(p, { tipo: 'bateria', rotulo: 'FRÍO', c1: '#dbeafe', c2: '#60a5fa', col1: '#ef4444', col2: '#3b82f6', tubo: '#2563eb' }),
  uta_bateria_agua_caliente: (p) => moduloUTA(p, { tipo: 'bateria', rotulo: 'CALOR', c1: '#fee2e2', c2: '#f87171', col1: '#ef4444', col2: '#3b82f6', tubo: '#b45309' }),
  uta_bateria_electrica: (p) => moduloUTA(p, { tipo: 'electrica', rotulo: 'ELÉCT.' }),
  uta_bateria_expansion_directa: (p) => moduloUTA(p, { tipo: 'dx', rotulo: 'DX' }),
  uta_recuperador_rotativo: (p) => moduloUTA(p, { tipo: 'rueda', rotulo: 'ROTATIVO' }),
  uta_recuperador_placas: (p) => moduloUTA(p, { tipo: 'placas', rotulo: 'PLACAS' }),
  uta_humidificador_vapor: (p) => moduloUTA(p, { tipo: 'humidificador', rotulo: 'HUMID.' }),
  uta_silenciador: (p) => moduloUTA(p, { tipo: 'silenciador', rotulo: 'SILENC.' }),
  uta_compuerta_aire_exterior: (p) => compuertaServo(p, { rotulo: 'AE' }),
  uta_compuerta_recirculacion: (p) => compuertaServo(p, { rotulo: 'REC' }),
  uta_compuerta_expulsion: (p) => compuertaServo(p, { rotulo: 'EXP' }),
  uta_servomotor_compuerta: C('24V', '#1e293b', { tx: '#4ade80', pantalla: '#0f172a', cable: true }),
  uta_valvula_3v_modulante: V('tres'),
  uta_bomba_bateria: (p) => bomba(p, {}),
  uta_presostato_filtro: O('ΔP', { aro: '#a16207', c: '#fef9c3', tx: '#713f12' }),
  uta_presostato_ventilador: O('PV', { aro: '#475569', c: '#e2e8f0' }),
  uta_sonda_temp_impulsion: O('Ti', { aro: '#16a34a', c: '#dcfce7', tx: '#14532d' }),
  uta_sonda_temp_retorno: O('Tr', { aro: '#0d9488', c: '#ccfbf1', tx: '#134e4a' }),
  uta_sonda_temp_exterior: O('Te', { aro: '#0ea5e9', c: '#e0f2fe', tx: '#0c4a6e' }),
  uta_sonda_humedad: O('HR', { aro: '#2563eb', c: '#dbeafe', tx: '#1e3a8a' }),
  uta_termostato_antihielo: O('AH', { aro: '#38bdf8', c: '#ecfeff', tx: '#075985' }),
  uta_variador_ventilador: R('variador'),
  uta_cuadro_control: R('cuadro_electrico'),
  uta_junta_flexible: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y + b * 0.1, a, b * 0.8, 1, '#334155', NEGRO, 0.8)}{Array.from({ length: 6 }).map((_, i) => Ln(x + a * ((i + 0.5) / 6), y + b * 0.1, x + a * ((i + 0.5) / 6), y + b * 0.9, '#64748b', 0.8))}</g>; },
  uta_toma_exterior_louvre: R('rejilla_extraccion'),

  // ── VRV / VRF ──
  vrf_exterior_ciclo_dos_tubos: UE({ n: 2, c1: '#f1f5f9', c2: '#64748b', rotulo: 'VRF 2T' }),
  vrf_exterior_recuperacion: UE({ n: 3, c1: '#e2e8f0', c2: '#475569', rotulo: 'VRF 3T' }),
  vrf_exterior_modular: UE({ n: 4, c1: '#e2e8f0', c2: '#334155', rotulo: 'VRF MÓDULOS' }),
  vrf_cassette_4v: R('cassette'),
  vrf_cassette_2v: R('cassette_1via'),
  vrf_conductos_media: R('conductos'),
  vrf_conductos_alta: R('conductos'),
  vrf_mural: R('split_pared'),
  vrf_suelo: R('consola_suelo'),
  vrf_hidrokit: moduloHidraulico,
  vrf_uta_conexion: (p) => cajita(p, { txt: 'DX-UTA', c: '#e2e8f0', tx: '#f59e0b', cable: true }),
  vrf_recuperador_aire: R('recuperador'),
  vrf_selector_ramal: cajaBS,
  vrf_derivacion_refnet: (p) => derivacionVRF(p, {}),
  vrf_colector_refnet: (p) => derivacionVRF(p, { colector: true }),
  vrf_mando_cable: R('mando_cable'),
  vrf_control_central: panelTactil,
  vrf_pasarela_bms: C('BMS', '#cbd5e1', { tx: '#4ade80', antena: false, cable: true }),
  vrf_adaptador_wifi: C('WiFi', '#e5e7eb', { tx: '#38bdf8', antena: true, cable: false }),
  vrf_bomba_condensados: R('bomba_condensados'),
  vrf_kit_aire_fresco: R('caja_toma'),
  vrf_deteccion_fugas: R('detector_gas_refrigerante'),

  // ── Gas ──
  contador_gas: (p) => contador(p, {}),
  regulador_gas: (p) => valvula(p, { tipo: 'seguridad' }),
  llave_acometida_gas: (p) => valvula(p, { tipo: 'esfera' }),
  llave_aparato_gas: (p) => valvula(p, { tipo: 'esfera' }),
  electrovalvula_gas: V('zona'),
  detector_gas_natural: (p) => gasEq(p, { tipo: 'detector', txt: 'GAS', led: '#ef4444' }),
  detector_co_gas: (p) => gasEq(p, { tipo: 'detector', txt: 'CO', led: '#f59e0b' }),
  cocina_gas: (p) => gasEq(p, { tipo: 'cocina' }),
  horno_gas: (p) => gasEq(p, { tipo: 'horno' }),
  caldera_estanca_gas: (p) => caldera(p, {}),
  caldera_condensacion_gas: (p) => caldera(p, { c1: '#f8fafc', c2: '#93c5fd' }),
  caldera_pie_gas: (p) => caldera(p, { c1: '#e2e8f0', c2: '#64748b' }),
  conducto_evacuacion_gas: humos,
  rejilla_ventilacion_gas: R('rejilla_extraccion'),
  deposito_glp: (p) => gasEq(p, { tipo: 'glp' }),
  bombona_gas: (p) => gasEq(p, { tipo: 'bombona' }),
  manometro_gas: R('manometro'),
  valvula_exceso_flujo_gas: V('retencion'),
  tubo_flexible_gas: (p) => gasEq(p, { tipo: 'flexible' }),
  grupo_regulacion_gas: (p) => gasEq(p, { tipo: 'erm' }),

  // ── Fontanería ──
  contador_divisionario: (p) => contador(p, {}),
  llave_paso_general: V('esfera'),
  llave_paso_estancia: V('esfera'),
  llave_escuadra: V('esfera'),
  reductor_presion_agua: V('seguridad'),
  filtro_autolimpiante: R('filtro_agua'),
  grupo_presion_variador: R('grupo_presion'),
  deposito_acumulador_agua: R('deposito_agua'),
  hidroacumulador: hidroacumulador,
  presostato_agua: O('P', { aro: '#2563eb', c: '#dbeafe', tx: '#1e3a8a' }),
  valvula_flotador: V('retencion'),
  bateria_contadores: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y, a, b, 3, '#cbd5e1', '#475569', 1)}{[0.17, 0.5, 0.83].map((t) => <g key={t}>{Ci(x + a * t, y + b * 0.5, Math.min(a * 0.14, b * 0.32), '#f8fafc', '#334155', 0.9)}{Ln(x + a * t, y + b * 0.5, x + a * t + 3, y + b * 0.4, '#dc2626', 1)}</g>)}{Ln(x, y + b * 0.88, x + a, y + b * 0.88, '#2563eb', 3)}</g>; },
  calentador_electrico_instantaneo: instantaneo,
  termo_electrico_80: (p) => termo(p, { l: '80 L' }),
  termo_electrico_150: (p) => termo(p, { l: '150 L' }),
  bomba_retorno_acs: R('bomba_recirculacion'),
  valvula_antilegionela: V('termostatica'),
  lavadora_toma: sanitario('grifo'),
  lavabo_pedestal: SA('lavabo'),
  inodoro_cisterna: SA('inodoro'),
  fregadero_doble: SA('fregadero'),
  ducha_columna: SA('ducha'),
  grifo_exterior: sanitario('grifo'),
  contador_riego: (p) => contador(p, {}),
  anti_golpe_ariete: (p) => hidroacumulador(p, { col: ['#d1fae5', '#10b981', '#065f46'] }),
};

Object.assign(MAPA_PLUS, ENERGIA_DIBUJOS);
export const TIPOS_ENERGIA = Object.keys(ENERGIA_DIBUJOS);
