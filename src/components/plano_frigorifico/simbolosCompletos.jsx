// Dibujos realistas de los equipos de planoCatalogoCompleto.js: instrumentos, luces, sensores,
// válvulas, sanitarios, difusores y elementos de obra. Mismo estilo que el resto de iconos.
import React from 'react';
import { NEGRO, Rc, Ci, Ln, Tx, Brillo, valvula, MAPA, MAPA_PLUS } from './simbolosRealistas';
import { Etiqueta, dim, Tubo } from './simbolosRealistasFrio';

const R = (k) => (p) => (MAPA[k] || MAPA_PLUS[k])(p);

// Caja de plástico o metal con rótulo (sensores, relés, monitores...). o: color, rótulo, bornes, antena.
export function cajita({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H }, 100, 100);
  return (
    <g>
      {Rc(x + a * 0.04, y + b * 0.1, a * 0.92, b * 0.78, 4, o.c || '#e5e7eb', '#475569', 1.1)}
      {Rc(x + a * 0.12, y + b * 0.2, a * 0.76, b * 0.34, 2, o.pantalla || '#0f172a', NEGRO, 0.6)}
      {Tx(0, y + b * 0.43, Math.min(a * 0.2, 11), o.txt || '', o.tx || '#4ade80')}
      {[0.25, 0.5, 0.75].map((t) => <g key={t}>{Rc(x + a * (t - 0.07), y + b * 0.66, a * 0.14, b * 0.12, 1, '#94a3b8', '#334155', 0.6)}</g>)}
      {o.cable !== false && Ln(0, y + b * 0.88, 0, y + b, '#111827', 2)}
      {o.antena && <g>{Ln(x + a * 0.85, y + b * 0.1, x + a * 0.9, y - b * 0.05, '#111827', 2)}{Ci(x + a * 0.9, y - b * 0.05, 2, '#111827', NEGRO, 0.4)}</g>}
      {Brillo(x + a * 0.04, y + b * 0.1, a * 0.92, b * 0.78, 4)}
    </g>
  );
}

// Dispositivo redondo (transductor, presostato, piloto, sensor): aro, centro y rótulo.
export function redondo({ W, H }, o = {}) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.96, o.aro || '#94a3b8', '#334155', 1.2)}
      {Ci(0, 0, r * 0.72, o.c || '#f8fafc', '#475569', 0.8)}
      {o.led ? <g>{Ci(0, 0, r * 0.45, o.led, '#7f1d1d', 0.8)}{Ci(-r * 0.12, -r * 0.14, r * 0.14, '#ffffff', 'none', 0)}</g> : Tx(0, r * 0.2, Math.max(7, r * 0.5), o.txt || '', o.tx || NEGRO)}
      {o.rosca !== false && Rc(-r * 0.18, r * 0.9, r * 0.36, r * 0.28, 1, '#cbd5e1', '#475569', 0.7)}
      {Brillo(-r, -r, r * 2, r * 2, r)}
    </g>
  );
}

// Cuerpo cilíndrico horizontal (depósitos pequeños, intercambiadores, filtros, colectores).
function cilindro({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const v = o.vertical;
  const A = v ? b : a, B = v ? a : b;
  return (
    <g transform={v ? 'rotate(90)' : undefined}>
      {Rc(-A / 2, -B * 0.28, A, B * 0.56, B * 0.28, o.c || '#cbd5e1', '#475569', 1.2)}
      {Rc(-A * 0.38, -B * 0.28, A * 0.04, B * 0.56, 0, '#94a3b8', 'none', 0)}{Rc(A * 0.34, -B * 0.28, A * 0.04, B * 0.56, 0, '#94a3b8', 'none', 0)}
      {o.txt && Etiqueta(-A * 0.2, -B * 0.1, A * 0.4, B * 0.2, o.txt, 5)}
      {Tubo(-A / 2, 0, -A / 2 - 3, 0, '#b45309', 2.4)}{Tubo(A / 2, 0, A / 2 + 3, 0, '#b45309', 2.4)}
      {o.salidas && [-0.3, -0.1, 0.1, 0.3].map((t) => <g key={t}>{Tubo(A * t, -B * 0.28, A * t, -B * 0.5, '#b45309', 2)}</g>)}
      {Brillo(-A / 2, -B * 0.28, A, B * 0.56, B * 0.28)}
      <g transform={v ? 'rotate(-90)' : undefined} />
    </g>
  );
}

// Luminarias. tipo: fluorescente estanco, bombilla en jaula, LED lineal.
function luz({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  if (o.tipo === 'bombilla') {
    const r = Math.min(a, b) / 2;
    return (
      <g>
        {Ci(0, 0, r * 0.95, '#e5e7eb', '#475569', 1)}
        {Ci(0, 0, r * 0.6, '#fef9c3', '#ca8a04', 1)}{Ci(-r * 0.15, -r * 0.2, r * 0.2, '#ffffff', 'none', 0)}
        {[0.45, 0.75].map((t) => <g key={t}>{Ci(0, 0, r * t, 'none', '#64748b', 0.9)}</g>)}
        {[0, 60, 120].map((d) => <g key={d}>{Ln(-r * 0.95 * Math.cos((d * Math.PI) / 180), -r * 0.95 * Math.sin((d * Math.PI) / 180), r * 0.95 * Math.cos((d * Math.PI) / 180), r * 0.95 * Math.sin((d * Math.PI) / 180), '#64748b', 0.9)}</g>)}
      </g>
    );
  }
  const led = o.tipo === 'led';
  return (
    <g>
      {Rc(x, y + b * 0.18, a, b * 0.64, 3, '#e5e7eb', '#475569', 1.2)}
      {Rc(x + a * 0.04, y + b * 0.28, a * 0.92, b * 0.44, 2, led ? '#ecfeff' : '#fefce8', led ? '#0891b2' : '#ca8a04', 0.9)}
      {led ? [0.2, 0.4, 0.6, 0.8].map((t) => <g key={t}>{Ci(x + a * t, y + b * 0.5, b * 0.1, '#ffffff', '#0891b2', 0.6)}</g>)
        : <g>{Rc(x + a * 0.1, y + b * 0.42, a * 0.8, b * 0.16, b * 0.08, '#fffde7', '#eab308', 0.8)}{Rc(x + a * 0.1, y + b * 0.44, a * 0.8, b * 0.05, 1, '#ffffff', 'none', 0)}</g>}
      {[0.06, 0.94].map((t) => <g key={t}>{Rc(x + a * t - 2.2, y + b * 0.18, 4.4, b * 0.64, 1, '#94a3b8', '#334155', 0.6)}</g>)}
      {Brillo(x, y + b * 0.18, a, b * 0.64, 3)}
    </g>
  );
}

// Interruptor de pared con piloto naranja (luz de cámara).
function interruptor({ W, H }, o = {}) {
  const [a, b] = dim({ W, H }); const s = Math.min(a, b);
  return (
    <g>
      {Rc(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92, 3, '#f8fafc', '#475569', 1.2)}
      {Rc(-s * 0.28, -s * 0.3, s * 0.56, s * 0.6, 2, '#e2e8f0', '#64748b', 0.8)}
      {Rc(-s * 0.2, -s * 0.24, s * 0.4, s * 0.26, 1.5, '#ffffff', '#94a3b8', 0.7)}
      {o.piloto !== false && Ci(s * 0.14, s * 0.2, s * 0.07, '#fb923c', '#7c2d12', 0.7)}
      {Tx(-s * 0.1, s * 0.28, Math.max(5, s * 0.16), 'I', '#334155')}
      {Brillo(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92, 3)}
    </g>
  );
}

// Sirena con cúpula y flash.
function sirena({ W, H }, o = {}) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Rc(-r * 0.95, -r * 0.95, r * 1.9, r * 1.9, 4, '#dc2626', '#7f1d1d', 1.2)}
      {Ci(0, 0, r * 0.62, '#fecaca', '#991b1b', 1)}
      {Ci(0, 0, r * 0.32, '#ef4444', '#7f1d1d', 0.8)}
      {o.flash !== false && [0, 45, 90, 135, 180, 225, 270, 315].map((d) => <g key={d}>{Ln(Math.cos((d * Math.PI) / 180) * r * 0.72, Math.sin((d * Math.PI) / 180) * r * 0.72, Math.cos((d * Math.PI) / 180) * r * 0.92, Math.sin((d * Math.PI) / 180) * r * 0.92, '#fde047', 1.4)}</g>)}
      {Ci(-r * 0.15, -r * 0.18, r * 0.12, '#ffffff', 'none', 0)}
    </g>
  );
}

// Aparatos sanitarios y de desagüe (en planta).
export function sanit({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  switch (o.tipo) {
    case 'urinario': return <g>{Rc(x + a * 0.1, y + b * 0.05, a * 0.8, b * 0.9, a * 0.35, '#f8fafc', '#475569', 1.2)}{Rc(x + a * 0.3, y + b * 0.25, a * 0.4, b * 0.5, a * 0.2, '#e2e8f0', '#94a3b8', 0.8)}{Ci(0, y + b * 0.55, 2, '#334155', NEGRO, 0.4)}</g>;
    case 'bidet': return <g>{Rc(x + a * 0.1, y + b * 0.35, a * 0.8, b * 0.62, a * 0.35, '#f8fafc', '#475569', 1.2)}{Rc(x + a * 0.25, y + b * 0.48, a * 0.5, b * 0.36, a * 0.22, '#e2e8f0', '#94a3b8', 0.8)}{Rc(x + a * 0.15, y + b * 0.04, a * 0.7, b * 0.25, 3, '#e2e8f0', '#64748b', 0.9)}{Ci(0, y + b * 0.66, 2, '#334155', NEGRO, 0.4)}</g>;
    case 'plato': return <g>{Rc(x, y, a, b, 3, '#f1f5f9', '#475569', 1.3)}{Rc(x + a * 0.06, y + b * 0.06, a * 0.88, b * 0.88, 2, '#e2e8f0', '#94a3b8', 0.7)}{Ci(x + a * 0.7, y + b * 0.7, a * 0.05, '#64748b', NEGRO, 0.5)}{[0.3, 0.5, 0.7].map((t) => <g key={t}>{Ln(x + a * 0.12, y + b * t, x + a * 0.6, y + b * t, '#cbd5e1', 0.6)}</g>)}</g>;
    case 'grifo': return <g>{Ci(0, 0, Math.min(a, b) * 0.42, '#e5e7eb', '#475569', 1)}{Rc(-a * 0.08, -b * 0.4, a * 0.16, b * 0.5, 2, '#cbd5e1', '#475569', 0.8)}{Ci(-a * 0.28, 0, b * 0.09, '#2563eb', '#1e3a8a', 0.6)}{Ci(a * 0.28, 0, b * 0.09, '#dc2626', '#7f1d1d', 0.6)}</g>;
    case 'sumidero': return <g>{Rc(x + a * 0.04, y + b * 0.04, a * 0.92, b * 0.92, 3, '#cbd5e1', '#475569', 1.2)}{[0.2, 0.35, 0.5, 0.65, 0.8].map((t) => <g key={t}>{Ln(x + a * 0.14, y + b * t, x + a * 0.86, y + b * t, '#475569', 1.1)}</g>)}{Ci(0, 0, a * 0.12, '#1e293b', NEGRO, 0.5)}</g>;
    case 'canaleta': return <g>{Rc(x, y + b * 0.15, a, b * 0.7, 2, '#cbd5e1', '#475569', 1.2)}{Array.from({ length: 14 }).map((_, i) => <g key={i}>{Ln(x + a * ((i + 0.5) / 14), y + b * 0.22, x + a * ((i + 0.5) / 14), y + b * 0.78, '#475569', 1)}</g>)}</g>;
    case 'grasas': return <g>{Rc(x, y, a, b, 4, '#9ca3af', '#374151', 1.3)}{Rc(x + a * 0.06, y + b * 0.12, a * 0.88, b * 0.76, 3, '#4b5563', NEGRO, 0.8)}{Ln(x + a * 0.5, y + b * 0.12, x + a * 0.5, y + b * 0.88, '#9ca3af', 1.2)}{Etiqueta(-a * 0.2, -b * 0.1, a * 0.4, b * 0.2, 'GRASAS', 5)}</g>;
    case 'achique': return <g>{Ci(0, 0, Math.min(a, b) * 0.45, '#1e40af', '#172554', 1.2)}{Ci(0, 0, Math.min(a, b) * 0.28, '#3b82f6', '#1e3a8a', 0.8)}{Rc(Math.min(a, b) * 0.2, -Math.min(a, b) * 0.58, Math.min(a, b) * 0.16, Math.min(a, b) * 0.26, 1, '#475569', NEGRO, 0.7)}</g>;
    case 'sifon': return <g>{Rc(-a * 0.1, y + b * 0.02, a * 0.2, b * 0.3, 1, '#d1d5db', '#475569', 1)}<path d={`M ${-a * 0.0} ${y + b * 0.32} v ${b * 0.35} a ${a * 0.18} ${a * 0.18} 0 0 0 ${a * 0.36} 0 v ${-b * 0.2}`} fill="none" stroke="#6b7280" strokeWidth="4" strokeLinecap="round" /></g>;
    default: return <g>{Rc(x, y, a, b, 3, '#e5e7eb', '#475569', 1.2)}</g>;
  }
}

// Elementos de obra en planta.
function obra({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H }, 120, 120);
  switch (o.tipo) {
    case 'viga': return <g>{Rc(x, y + b * 0.2, a, b * 0.6, 1, '#cbd5e1', '#334155', 1.2)}{Ln(x, y + b * 0.5, x + a, y + b * 0.5, '#64748b', 1, { strokeDasharray: '6 3' })}</g>;
    case 'tabique': return <g>{Rc(x, y + b * 0.25, a, b * 0.5, 0, '#e7e5e4', '#57534e', 1.2)}{Array.from({ length: 8 }).map((_, i) => <g key={i}>{Ln(x + a * ((i + 0.5) / 8), y + b * 0.25, x + a * ((i + 0.5) / 8) - 4, y + b * 0.75, '#a8a29e', 0.8)}</g>)}</g>;
    case 'barandilla': return <g>{Ln(x, y + b * 0.5, x + a, y + b * 0.5, '#64748b', 3)}{Array.from({ length: 9 }).map((_, i) => <g key={i}>{Ci(x + a * (i / 8), y + b * 0.5, 2.6, '#94a3b8', '#334155', 0.8)}</g>)}</g>;
    case 'lucernario': return <g>{Rc(x, y, a, b, 3, '#bfdbfe', '#1d4ed8', 1.4)}{Ln(x, y, x + a, y + b, '#60a5fa', 1)}{Ln(x + a, y, x, y + b, '#60a5fa', 1)}{Ln(x + a / 2, y, x + a / 2, y + b, '#60a5fa', 1)}{Ln(x, y + b / 2, x + a, y + b / 2, '#60a5fa', 1)}</g>;
    case 'foso': return <g>{Rc(x, y, a, b, 2, '#44403c', '#1c1917', 1.4)}{Rc(x + a * 0.08, y + b * 0.08, a * 0.84, b * 0.84, 1, '#57534e', '#292524', 0.8)}{Tx(0, 2, Math.min(a, b) * 0.18, 'FOSO', '#d6d3d1')}</g>;
    case 'rampa': return <g>{Rc(x, y, a, b, 1, '#fde68a', '#92400e', 1.3)}{Array.from({ length: 7 }).map((_, i) => <g key={i}>{Ln(x, y + b * ((i + 1) / 8), x + a, y + b * ((i + 1) / 8), '#b45309', 0.8)}</g>)}{Ln(0, y + b * 0.85, 0, y + b * 0.15, '#92400e', 2)}{Ln(-4, y + b * 0.3, 0, y + b * 0.15, '#92400e', 2)}{Ln(4, y + b * 0.3, 0, y + b * 0.15, '#92400e', 2)}</g>;
    case 'muelle': return <g>{Rc(x, y, a, b, 2, '#d6d3d1', '#44403c', 1.3)}{Rc(x + a * 0.1, y + b * 0.05, a * 0.8, b * 0.3, 1, '#fbbf24', '#78350f', 1)}{Array.from({ length: 5 }).map((_, i) => <g key={i}>{Ln(x + a * 0.1, y + b * (0.1 + i * 0.05), x + a * 0.9, y + b * (0.1 + i * 0.05), '#78350f', 0.7)}</g>)}{Rc(x + a * 0.2, y + b * 0.45, a * 0.6, b * 0.5, 1, '#f5f5f4', '#57534e', 0.9)}</g>;
    case 'plataforma': return <g>{Rc(x, y, a, b, 2, '#9ca3af', '#374151', 1.3)}{Array.from({ length: 10 }).map((_, i) => <g key={i}>{Ln(x + a * ((i + 0.5) / 10), y, x + a * ((i + 0.5) / 10), y + b, '#6b7280', 1)}</g>)}</g>;
    case 'bancada': return <g>{Rc(x, y, a, b, 2, '#a8a29e', '#292524', 1.3)}{[[0.1, 0.12], [0.9, 0.12], [0.1, 0.88], [0.9, 0.88]].map(([u, v], i) => <g key={i}>{Ci(x + a * u, y + b * v, 4, '#facc15', '#713f12', 0.9)}{Ci(x + a * u, y + b * v, 1.6, '#713f12', 'none', 0)}</g>)}</g>;
    case 'corredera': return <g>{Rc(x, y + b * 0.3, a, b * 0.4, 1, '#f1f5f9', '#3b82f6', 1.2)}{Rc(x + a * 0.35, y + b * 0.08, a * 0.6, b * 0.3, 1, '#ffffff', '#3b82f6', 1.4)}{Ln(x + a * 0.2, y + b * 0.23, x + a * 0.35, y + b * 0.23, '#2563eb', 1.4)}</g>;
    case 'cortafuego': return <g>{Rc(x, y + b * 0.3, a, b * 0.4, 1, '#fee2e2', '#dc2626', 1.4)}<path d={`M ${x + 3} ${y + b * 0.5} A ${a - 6} ${a - 6} 0 0 1 ${x + a - 3} ${y + b * 0.5}`} fill="none" stroke="#991b1b" strokeWidth="1" strokeDasharray="4 3" />{Tx(0, y + b * 0.56, Math.min(7, b * 0.3), 'EI60', '#7f1d1d')}</g>;
    case 'vent_corredera': return <g>{Rc(x, y + b * 0.25, a, b * 0.5, 1, '#e0f2fe', '#0369a1', 1.3)}{Rc(x + a * 0.05, y + b * 0.1, a * 0.5, b * 0.35, 1, '#bae6fd', '#0369a1', 1)}{Rc(x + a * 0.45, y + b * 0.55, a * 0.5, b * 0.35, 1, '#bae6fd', '#0369a1', 1)}</g>;
    default: return <g>{Rc(x, y, a, b, 3, '#d6d3d1', '#44403c', 1.2)}</g>;
  }
}

// Difusores con distintas formas.
function difusorCuadrado({ W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 2, '#f1f5f9', '#475569', 1.2)}
      {[0.82, 0.6, 0.38].map((t) => <g key={t}>{Rc(-a * t / 2, -b * t / 2, a * t, b * t, 1, 'none', '#64748b', 1)}</g>)}
      {Rc(-a * 0.12, -b * 0.12, a * 0.24, b * 0.24, 1, '#cbd5e1', '#475569', 0.8)}
      {o.plenum && <g>{Rc(x + a * 0.15, y + b * 0.15, a * 0.7, b * 0.7, 1, 'none', '#475569', 1.2, { strokeDasharray: '4 2' })}{Ci(0, 0, a * 0.18, '#94a3b8', '#334155', 1)}</g>}
      {Brillo(x, y, a, b, 2)}
    </g>
  );
}

// Plantillas de caja con rótulo para el resto.
const C = (txt, c, extra = {}) => (p) => cajita(p, { txt, c, ...extra });
const O = (txt, extra = {}) => (p) => redondo(p, { txt, ...extra });
const V = (tipo) => (p) => valvula(p, { tipo });

const CM = {
  // Refrigeración
  valvula_expansion_electronica: V('zona'), valvula_kvp: V('termostatica'), valvula_kvr: V('termostatica'), valvula_gas_caliente: V('zona'),
  valvula_presostatica_agua: V('termostatica'), deposito_aceite: (p) => cilindro(p, { vertical: true, c: '#fde68a', txt: 'ACEITE' }),
  regulador_nivel_aceite: O('OIL', { aro: '#f59e0b', c: '#fef3c7' }), visor_aceite: O('', { aro: '#d97706', c: '#fde68a', rosca: false }),
  colector_liquido: (p) => cilindro(p, { c: '#fcd34d', salidas: true }), intercambiador_aspiracion: (p) => cilindro(p, { c: '#e2e8f0', txt: 'ILA' }),
  transductor_presion: O('P', { aro: '#475569', c: '#e2e8f0' }), presostato_alta: O('HP', { aro: '#dc2626', c: '#fee2e2', tx: '#7f1d1d' }),
  presostato_baja: O('LP', { aro: '#2563eb', c: '#dbeafe', tx: '#1e3a8a' }), presostato_aceite: O('OIL', { aro: '#d97706', c: '#fef3c7' }),
  sonda_ntc: O('T°', { aro: '#16a34a', c: '#dcfce7', tx: '#14532d' }), sonda_desescarche: O('DEF', { aro: '#0891b2', c: '#cffafe', tx: '#164e63' }),
  resistencia_desescarche: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y + b * 0.3, a, b * 0.4, 3, '#fed7aa', '#c2410c', 1.1)}<path d={`M ${x + a * 0.06} ${y + b * 0.5} ${Array.from({ length: 10 }).map((_, i) => `l ${a * 0.045} ${i % 2 ? b * 0.18 : -b * 0.18}`).join(' ')} l ${a * 0.06} 0`} fill="none" stroke="#ea580c" strokeWidth="1.6" /></g>; },
  resistencia_marco: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y + b * 0.3, a, b * 0.4, 2, '#e2e8f0', '#64748b', 1)}{Ln(x + a * 0.04, y + b * 0.5, x + a * 0.96, y + b * 0.5, '#ea580c', 1.8, { strokeDasharray: '5 2' })}</g>; },
  valvula_igualadora_presion: (p) => redondo(p, { aro: '#0ea5e9', c: '#e0f2fe', txt: 'ΔP', tx: '#075985' }),
  sensor_presion_camara: (p) => cajita(p, { txt: 'Pa', c: '#bae6fd' }), interruptor_luz_camara: (p) => interruptor(p, { piloto: true }),
  luz_camara_fluorescente: (p) => luz(p, { tipo: 'fluorescente' }), luz_camara_bombilla: (p) => luz(p, { tipo: 'bombilla' }), luz_camara_led: (p) => luz(p, { tipo: 'led' }),
  piloto_exterior_camara: O('', { aro: '#475569', c: '#fecaca', led: '#ef4444', rosca: false }),
  cortina_pvc: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y + b * 0.2, a, b * 0.2, 1, '#94a3b8', '#334155', 1)}{Array.from({ length: 12 }).map((_, i) => <g key={i}>{Rc(x + a * (i / 12) + 0.6, y + b * 0.4, a / 12 - 1.2, b * 0.55, 0.5, '#bfdbfe', '#60a5fa', 0.6)}</g>)}</g>; },
  // Clima
  sonda_ambiente: O('T°', { aro: '#f59e0b', c: '#fef3c7' }), termostato_wifi: (p) => redondo(p, { aro: '#cbd5e1', c: '#0f172a', txt: '21°', tx: '#22d3ee' }),
  valvula_expansion_vrf: V('zona'), sensor_co2: C('CO2', '#f1f5f9', { tx: '#22d3ee' }), purificador_aire: R('deshumidificador'), humidificador_ambiente: R('deshumidificador'),
  // Ventilación
  ventilador_helicocentrifugo: R('ventilador_centrifugo'), regulador_caudal_vav: R('compuerta_motorizada'), sensor_caudal_aire: O('m/s', { aro: '#10b981', c: '#d1fae5' }),
  detector_humo_conducto: C('HUMO', '#fef2f2', { tx: '#f87171' }), toma_aire_exterior: R('rejilla_exterior'), sombrerete: R('extractor_eolico'),
  // Conductos
  difusor_cuadrado: (p) => difusorCuadrado(p), plenum_difusor: (p) => difusorCuadrado(p, { plenum: true }),
  difusor_suelo: R('rejilla_impulsion'), rejilla_puerta: R('rejilla_retorno'), compuerta_antirretorno: R('compuerta_cortafuego'), compuerta_sobrepresion: R('compuerta_cortafuego'),
  manguito_conducto: R('antivibrador'), tapa_registro_conducto: C('REG', '#e2e8f0', { cable: false, tx: '#334155' }),
  // Electricidad y aparamenta
  base_estanca_ip65: R('enchufe_schuko'), toma_industrial_32a: R('toma_trifasica'), contador_monofasico: R('contador_kwh'), rele_diferencial_toroidal: C('Δ', '#d1d5db', { tx: '#4ade80', cable: false }),
  analizador_redes: C('kW', '#0f172a', { tx: '#4ade80', pantalla: '#052e16', cable: false }),
  seta_emergencia: O('', { aro: '#facc15', c: '#dc2626', rosca: false }),
  sonda_pt100: O('PT', { aro: '#16a34a', c: '#dcfce7', tx: '#14532d' }), sonda_pt1000: O('PT', { aro: '#0d9488', c: '#ccfbf1', tx: '#134e4a' }), sonda_cuadro: O('T°', { aro: '#f59e0b', c: '#fef3c7' }),
  sonda_presion_4_20: O('P', { aro: '#475569', c: '#e2e8f0' }),
  ventilador_cuadro: R('ventilador'), termostato_cuadro: C('°C', '#fecaca', { tx: '#fef08a', cable: false }),
  rele_secuencia_fases: C('L1L2L3', '#fde68a', { tx: '#b45309', pantalla: '#78350f', cable: false }), rele_nivel: C('LVL', '#bfdbfe', { tx: '#93c5fd', pantalla: '#1e3a8a', cable: false }),
  spd_tipo1: R('spd_transitorias'), spd_tipo2: R('spd_transitorias'), bloque_diferencial: R('diferencial'), contactor_auxiliar: C('13-14', '#475569', { tx: '#e2e8f0', cable: false }),
  // Seguridad
  alarma_encerrado: (p) => redondo(p, { aro: '#dc2626', c: '#fef2f2', txt: 'SOS', tx: '#b91c1c' }), sirena_flash: (p) => sirena(p, {}),
  detector_gas_refrigerante: C('GAS', '#e5e7eb', { tx: '#f87171', antena: true }), sensor_apertura_puerta: C('', '#f8fafc', { cable: true }),
  extintor_co2: R('extintor'), lavaojos: R('ducha_emergencia'), botiquin: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y, a, b, 3, '#16a34a', '#14532d', 1.2)}{Rc(-a * 0.08, -b * 0.3, a * 0.16, b * 0.6, 1, '#ffffff', 'none', 0)}{Rc(-a * 0.3, -b * 0.08, a * 0.6, b * 0.16, 1, '#ffffff', 'none', 0)}</g>; },
  senal_salida: (p) => { const [a, b, x, y] = dim(p); return <g>{Rc(x, y, a, b, 2, '#16a34a', '#14532d', 1.1)}{Tx(0, 3, Math.min(8, b * 0.5), 'SALIDA', '#ffffff')}</g>; },
  // Solar
  sensor_irradiancia: O('W/m²', { aro: '#2563eb', c: '#dbeafe' }), caja_union_fv: R('caja_registro'), monitor_inversor: C('WiFi', '#e5e7eb', { tx: '#38bdf8', antena: true, cable: false }),
  cuadro_ac_solar: R('cuadro_solar'),
  // Calefacción
  valvula_termostatica_rad: V('termostatica'), detentor: V('esfera'), colector_calefaccion: R('colector_suelo_radiante'), bomba_calefaccion: R('bomba_circuladora'),
  chimenea: R('salida_humos'), radiador_acero: R('radiador'), termostato_zona: R('termostato_ambiente'), purgador_manual: R('purgador_aire'),
  // ACS
  valvula_mezcladora: V('tres'), grifo_termostatico: V('termostatica'), contador_acs: R('contador_agua'), valvula_seguridad_acs: V('seguridad'), filtro_acs: R('filtro_agua'),
  // Sanitarios
  urinario: (p) => sanit(p, { tipo: 'urinario' }), bidet: (p) => sanit(p, { tipo: 'bidet' }), plato_ducha: (p) => sanit(p, { tipo: 'plato' }), grifo: (p) => sanit(p, { tipo: 'grifo' }),
  sumidero_sifonico: (p) => sanit(p, { tipo: 'sumidero' }), separador_grasas: (p) => sanit(p, { tipo: 'grasas' }), bomba_achique: (p) => sanit(p, { tipo: 'achique' }),
  valvula_antirretorno_desague: V('retencion'), sifon_botella: (p) => sanit(p, { tipo: 'sifon' }), canaleta: (p) => sanit(p, { tipo: 'canaleta' }),
  desague_suelo_camara: (p) => sanit(p, { tipo: 'sumidero' }), colector_horizontal: R('desague'),
  // Estructura
  puerta_corredera: (p) => obra(p, { tipo: 'corredera' }), puerta_cortafuego: (p) => obra(p, { tipo: 'cortafuego' }), ventana_corredera: (p) => obra(p, { tipo: 'vent_corredera' }),
  rampa: (p) => obra(p, { tipo: 'rampa' }), muelle_carga: (p) => obra(p, { tipo: 'muelle' }), bancada_antivibratoria: (p) => obra(p, { tipo: 'bancada' }), viga: (p) => obra(p, { tipo: 'viga' }),
  tabique: (p) => obra(p, { tipo: 'tabique' }), lucernario: (p) => obra(p, { tipo: 'lucernario' }), foso: (p) => obra(p, { tipo: 'foso' }), barandilla: (p) => obra(p, { tipo: 'barandilla' }),
  plataforma: (p) => obra(p, { tipo: 'plataforma' }),
};
Object.assign(MAPA_PLUS, CM);
export const TIPOS_COMPLETOS = Object.keys(CM);
