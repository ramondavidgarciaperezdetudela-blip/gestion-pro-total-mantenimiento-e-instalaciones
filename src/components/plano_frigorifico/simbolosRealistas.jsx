// Iconos realistas de los equipos del plano que antes salían como una caja con
// dos letras: aparamenta, material eléctrico, hidráulica, calefacción, ACS,
// solar, conductos y sensores. Cada uno se dibuja como el aparato real visto de
// frente (con su material, sus tornillos, su rotulado), para reconocerlo de un
// vistazo en la paleta y en el plano.
//
// Se dibujan en un sistema local centrado en (0,0) cuyo lado mayor mide 100
// unidades (W x H con la misma proporción que el elemento); el envoltorio lo
// escala al tamaño real del elemento en el plano.
import React from 'react';

export const NEGRO = '#0f172a';
export const GRIS_CLARO = '#e2e8f0';
export const GRIS = '#94a3b8';
export const GRIS_OSC = '#475569';

// ── Utilidades de dibujo ────────────────────────────────────────────────
export const g = (id, n) => `url(#${id}-${n})`;
export function Lin({ id, n, c, h = false }) {
  return (
    <linearGradient id={`${id}-${n}`} x1="0" y1="0" x2={h ? 1 : 0} y2={h ? 0 : 1}>
      {c.map((col, i) => <stop key={i} offset={`${(i / (c.length - 1)) * 100}%`} stopColor={col} />)}
    </linearGradient>
  );
}
export function Rad({ id, n, c }) {
  return (
    <radialGradient id={`${id}-${n}`} cx="0.38" cy="0.35" r="0.8">
      {c.map((col, i) => <stop key={i} offset={`${(i / (c.length - 1)) * 100}%`} stopColor={col} />)}
    </radialGradient>
  );
}
export const Rc = (x, y, w, h, r, fill, stroke = NEGRO, sw = 1.1) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke={stroke} strokeWidth={sw} />
);
export const Ci = (cx, cy, r, fill, stroke = NEGRO, sw = 1.1) => (
  <circle cx={cx} cy={cy} r={r} fill={fill} stroke={stroke} strokeWidth={sw} />
);
export const Ln = (x1, y1, x2, y2, stroke = NEGRO, sw = 1.2, extra = {}) => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={sw} strokeLinecap="round" {...extra} />
);
export const Tx = (x, y, s, t, fill = NEGRO, anchor = 'middle', peso = 700) => (
  <text x={x} y={y} fontSize={s} fill={fill} textAnchor={anchor} fontWeight={peso} fontFamily="Arial, Helvetica, sans-serif" stroke="none">{t}</text>
);
export const Tornillo = (x, y, r = 2.6) => (
  <g>
    {Ci(x, y, r, '#cbd5e1', '#475569', 0.7)}
    {Ln(x - r * 0.65, y - r * 0.2, x + r * 0.65, y + r * 0.2, '#334155', 0.7)}
  </g>
);
// Brillo suave arriba de un cuerpo.
export const Brillo = (x, y, w, h, r = 3) => <rect x={x + 1} y={y + 1} width={w - 2} height={h * 0.38} rx={r} fill="#ffffff" opacity="0.28" stroke="none" />;

// ── Aparamenta de carril DIN ────────────────────────────────────────────
// Módulo estrecho (magnetotérmico, diferencial…): cuerpo claro, palanca negra,
// bornas de tornillo arriba y abajo y ventanilla de rotulado.
export function moduloDin({ id, W, H }, o = {}) {
  const an = Math.min(W * 0.78, o.ancho || 46); const al = Math.min(H * 0.96, 94);
  const x = -an / 2; const y = -al / 2;
  const cuerpo = o.cuerpo || ['#f8fafc', '#cbd5e1'];
  return (
    <g>
      <defs><Lin id={id} n="c" c={cuerpo} h /></defs>
      {Rc(x, y, an, al, 3, g(id, 'c'), '#64748b')}
      {/* bornas */}
      {Rc(x + an * 0.12, y + 1.5, an * 0.76, 9, 1.5, '#475569', NEGRO, 0.8)}
      {Rc(x + an * 0.12, y + al - 10.5, an * 0.76, 9, 1.5, '#475569', NEGRO, 0.8)}
      {Tornillo(0, y + 6, 2.6)}{Tornillo(0, y + al - 6, 2.6)}
      {/* franja de color */}
      {o.banda && <rect x={x + 1} y={y + 12} width={an - 2} height={6} fill={o.banda} opacity="0.9" stroke="none" />}
      {/* palanca */}
      {o.palanca !== false && (
        <g>
          {Rc(x + an * 0.2, -al * 0.12, an * 0.6, al * 0.3, 2, '#0f172a', '#000', 0.8)}
          {Rc(x + an * 0.28, -al * 0.08, an * 0.44, al * 0.12, 1, o.palancaColor || '#e2e8f0', 'none', 0)}
        </g>
      )}
      {o.extra}
      {/* ventanilla de rotulado */}
      {Rc(x + an * 0.14, al * 0.26, an * 0.72, al * 0.15, 1.5, '#ffffff', '#94a3b8', 0.7)}
      {Tx(0, al * 0.26 + al * 0.115, Math.min(9, an * 0.2), o.rotulo || 'C16')}
      {Brillo(x, y, an, al, 3)}
    </g>
  );
}

const magnetotermico = (p) => moduloDin(p, { rotulo: 'C16', banda: '#2563eb', ancho: 34 });
const diferencial = (p) => moduloDin(p, {
  rotulo: '30mA', banda: '#f59e0b', ancho: 52,
  extra: (
    <g>
      {Rc(-14, -al(p) * 0.34, 28, 12, 6, '#facc15', '#a16207', 0.9)}
      {Tx(0, -al(p) * 0.34 + 9, 9, 'T', '#713f12')}
    </g>
  ),
});
const al = (p) => Math.min(p.H * 0.96, 94);

function fusible({ id, W, H }) {
  const a = Math.min(W, 100); const cH = Math.min(H * 0.8, 38);
  return (
    <g>
      <defs><Lin id={id} n="p" c={['#f1f5f9', '#94a3b8']} /><Lin id={id} n="m" c={['#fde68a', '#b45309']} /></defs>
      {/* portafusibles */}
      {Rc(-a * 0.46, -cH * 0.62, a * 0.92, cH * 1.24, 4, g(id, 'p'), '#64748b')}
      {/* cartucho cerámico */}
      {Rc(-a * 0.3, -cH * 0.32, a * 0.6, cH * 0.64, 2, '#f8fafc', '#475569', 1)}
      {Rc(-a * 0.34, -cH * 0.34, a * 0.1, cH * 0.68, 1.5, g(id, 'm'), '#78350f', 0.8)}
      {Rc(a * 0.24, -cH * 0.34, a * 0.1, cH * 0.68, 1.5, g(id, 'm'), '#78350f', 0.8)}
      {Ln(-a * 0.16, 0, a * 0.16, 0, '#ef4444', 1.6)}
      {Tornillo(-a * 0.38, -cH * 0.46, 2.2)}{Tornillo(a * 0.38, cH * 0.46, 2.2)}
    </g>
  );
}

function contactor({ id, W, H }) {
  const an = Math.min(W * 0.86, 70); const al2 = Math.min(H * 0.96, 90);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#64748b', '#334155', '#1e293b']} /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), NEGRO)}
      {/* bornas de potencia 1-3-5 / 2-4-6 */}
      {[-0.28, 0, 0.28].map((k, i) => (
        <g key={i}>
          {Rc(k * an - 7, y + 2, 14, 11, 1.5, '#cbd5e1', '#334155', 0.8)}{Tornillo(k * an, y + 7.5, 2.4)}
          {Rc(k * an - 7, y + al2 - 13, 14, 11, 1.5, '#cbd5e1', '#334155', 0.8)}{Tornillo(k * an, y + al2 - 7.5, 2.4)}
          {Tx(k * an, y + 21, 6.5, `${i * 2 + 1}`, '#e2e8f0')}
          {Tx(k * an, y + al2 - 16, 6.5, `${i * 2 + 2}`, '#e2e8f0')}
        </g>
      ))}
      {/* placa de bobina y botón de prueba */}
      {Rc(x + an * 0.12, -al2 * 0.12, an * 0.76, al2 * 0.3, 2, '#f1f5f9', '#94a3b8', 0.8)}
      {Tx(0, al2 * 0.04, 10, 'KM1', '#0f172a')}
      {Rc(-an * 0.12, -al2 * 0.3, an * 0.24, al2 * 0.1, 2, '#f97316', '#9a3412', 0.8)}
      {Tx(x + an * 0.18, al2 * 0.34, 6, 'A1', '#e2e8f0')}{Tx(x + an * 0.82, al2 * 0.34, 6, 'A2', '#e2e8f0')}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

function guardamotor({ id, W, H }) {
  const an = Math.min(W * 0.8, 56); const al2 = Math.min(H * 0.96, 90);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#cbd5e1', '#64748b']} h /><Rad id={id} n="d" c={['#475569', '#0f172a']} /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), '#334155')}
      {Rc(x + 3, y + 2, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + 6.5, 2.4)}
      {Rc(x + 3, y + al2 - 11, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + al2 - 6.5, 2.4)}
      {/* botones marcha / paro */}
      {Rc(x + an * 0.12, y + 14, an * 0.34, 12, 2, '#16a34a', '#14532d', 0.9)}{Tx(x + an * 0.29, y + 23, 7, 'I', '#fff')}
      {Rc(x + an * 0.54, y + 14, an * 0.34, 12, 2, '#dc2626', '#7f1d1d', 0.9)}{Tx(x + an * 0.71, y + 23, 7, 'O', '#fff')}
      {/* selector de intensidad con graduación */}
      {Ci(0, 4, an * 0.34, g(id, 'd'), NEGRO, 1)}
      {Ln(0, 4, an * 0.2, -an * 0.18 + 4, '#f8fafc', 2)}
      {[-60, -30, 0, 30, 60].map((deg) => {
        const r1 = an * 0.38; const r2 = an * 0.44; const a = ((deg - 90) * Math.PI) / 180;
        return <line key={deg} x1={Math.cos(a) * r1} y1={4 + Math.sin(a) * r1} x2={Math.cos(a) * r2} y2={4 + Math.sin(a) * r2} stroke="#1e293b" strokeWidth="1" />;
      })}
      {Rc(x + 4, al2 * 0.26, an - 8, 13, 1.5, '#ffffff', '#94a3b8', 0.7)}{Tx(0, al2 * 0.26 + 9.5, 8, '6-10 A')}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

function releTermico({ id, W, H }) {
  const an = Math.min(W * 0.8, 52); const al2 = Math.min(H * 0.94, 82);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#60a5fa', '#1d4ed8']} h /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), '#1e3a8a')}
      {Rc(x + 3, y + 2, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + 6.5, 2.4)}
      {Rc(x + 3, y + al2 - 11, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + al2 - 6.5, 2.4)}
      {Ci(0, 0, an * 0.3, '#f1f5f9', '#1e3a8a', 1)}
      {Ln(0, 0, an * 0.17, -an * 0.15, '#0f172a', 1.8)}
      {Rc(x + an * 0.12, al2 * 0.25, an * 0.32, 10, 1.5, '#16a34a', '#14532d', 0.8)}{Rc(x + an * 0.56, al2 * 0.25, an * 0.32, 10, 1.5, '#dc2626', '#7f1d1d', 0.8)}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

function seccionador({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#64748b']} /><Rad id={id} n="m" c={[o.mando || '#ef4444', o.mando2 || '#7f1d1d']} /></defs>
      {Rc(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92, 5, g(id, 'c'), '#334155')}
      {o.placa !== false && Rc(-s * 0.34, -s * 0.34, s * 0.68, s * 0.68, 3, o.placa || '#fde047', '#a16207', 0.9)}
      {Ci(0, 0, s * 0.27, g(id, 'm'), NEGRO, 1)}
      {Rc(-s * 0.06, -s * 0.3, s * 0.12, s * 0.5, 2, '#0f172a', 'none', 0)}
      {Tx(0, s * 0.42, 7, o.rotulo || 'I - O', '#0f172a')}
      {Tornillo(-s * 0.38, -s * 0.38, 2)}{Tornillo(s * 0.38, -s * 0.38, 2)}{Tornillo(-s * 0.38, s * 0.38, 2)}{Tornillo(s * 0.38, s * 0.38, 2)}
    </g>
  );
}
const seccionadorSimple = (p) => seccionador(p, { mando: '#374151', mando2: '#111827', placa: '#e2e8f0', rotulo: 'OFF  ON' });
const interruptorSeccionador = (p) => seccionador(p, {});

function spd({ id, W, H }) {
  const an = Math.min(W * 0.8, 50); const al2 = Math.min(H * 0.94, 88);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e5e7eb', '#9ca3af']} h /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), '#4b5563')}
      {Rc(x + 3, y + 2, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + 6.5, 2.4)}
      {Rc(x + 3, y + al2 - 11, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + al2 - 6.5, 2.4)}
      {Rc(x + an * 0.12, y + 14, an * 0.76, al2 * 0.2, 2, '#16a34a', '#14532d', 0.9)}
      {Tx(0, y + 14 + al2 * 0.135, 8, 'OK', '#f0fdf4')}
      {/* símbolo del rayo */}
      <path d={`M ${an * 0.08} ${-al2 * 0.05} l ${-an * 0.2} ${al2 * 0.2} l ${an * 0.14} 0 l ${-an * 0.06} ${al2 * 0.18} l ${an * 0.26} ${-al2 * 0.24} l ${-an * 0.14} 0 z`} fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
      {Tx(0, al2 * 0.38, 8, 'SPD')}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

function releSobretension({ id, W, H }) {
  const an = Math.min(W * 0.84, 56); const al2 = Math.min(H * 0.94, 80);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#f1f5f9', '#94a3b8']} h /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), '#475569')}
      {Rc(x + 3, y + 2, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + 6.5, 2.4)}
      {Rc(x + 3, y + al2 - 11, an - 6, 9, 1.5, '#475569', NEGRO, 0.8)}{Tornillo(0, y + al2 - 6.5, 2.4)}
      {Rc(x + an * 0.1, y + 14, an * 0.8, al2 * 0.28, 2, '#0f172a', '#000', 0.8)}
      {Tx(0, y + 14 + al2 * 0.2, 11, 'U>', '#4ade80')}
      {Ci(x + an * 0.28, al2 * 0.22, 3.4, '#22c55e', '#14532d', 0.7)}{Ci(x + an * 0.72, al2 * 0.22, 3.4, '#ef4444', '#7f1d1d', 0.7)}
      {Rc(x + an * 0.18, al2 * 0.32, an * 0.64, 7, 1, '#e2e8f0', '#94a3b8', 0.6)}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

function variador({ id, W, H }) {
  const an = Math.min(W * 0.9, 82); const al2 = Math.min(H * 0.96, 96);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#94a3b8']} h /><Lin id={id} n="a" c={['#94a3b8', '#475569']} /></defs>
      {Rc(x, y, an, al2, 5, g(id, 'c'), '#334155')}
      {/* aletas del disipador abajo */}
      {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={x + 6 + i * ((an - 12) / 7)} y={y + al2 * 0.7} width={(an - 12) / 7 - 2.2} height={al2 * 0.26} fill={g(id, 'a')} stroke="#334155" strokeWidth="0.6" />)}
      {/* pantalla */}
      {Rc(x + an * 0.12, y + 8, an * 0.76, al2 * 0.24, 2, '#0f172a', '#000', 0.8)}
      {Tx(0, y + 8 + al2 * 0.17, 12, '50.0', '#4ade80')}{Tx(x + an * 0.8, y + 8 + al2 * 0.08, 5.5, 'Hz', '#4ade80')}
      {/* teclado */}
      {Ci(x + an * 0.24, y + al2 * 0.42, 4.5, '#16a34a', '#14532d', 0.8)}
      {Ci(x + an * 0.5, y + al2 * 0.42, 4.5, '#dc2626', '#7f1d1d', 0.8)}
      {Ci(x + an * 0.76, y + al2 * 0.42, 4.5, '#64748b', '#1e293b', 0.8)}
      {Ci(0, y + al2 * 0.58, an * 0.14, '#cbd5e1', '#475569', 0.9)}
      {Tx(0, y + al2 * 0.66 + 2, 6, 'VFD', '#334155')}
      {Brillo(x, y, an, al2, 5)}
    </g>
  );
}

function automata({ id, W, H }) {
  const an = Math.min(W * 0.96, 96); const al2 = Math.min(H * 0.96, 76);
  const x = -an / 2; const y = -al2 / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#475569', '#1e293b']} /></defs>
      {Rc(x, y, an, al2, 4, g(id, 'c'), NEGRO)}
      {/* bornas superior e inferior */}
      {Array.from({ length: 8 }).map((_, i) => (
        <g key={i}>
          {Rc(x + 4 + i * ((an - 8) / 8), y + 2, (an - 8) / 8 - 2, 8, 1, '#cbd5e1', '#334155', 0.6)}
          {Rc(x + 4 + i * ((an - 8) / 8), y + al2 - 10, (an - 8) / 8 - 2, 8, 1, '#cbd5e1', '#334155', 0.6)}
        </g>
      ))}
      {/* CPU con LEDs y pantalla */}
      {Rc(x + 6, y + 14, an * 0.32, al2 * 0.5, 2, '#0f172a', '#64748b', 0.8)}
      {Tx(x + 6 + an * 0.16, y + 14 + al2 * 0.2, 9, 'PLC', '#38bdf8')}
      {Tx(x + 6 + an * 0.16, y + 14 + al2 * 0.38, 5.5, 'RUN  ERR', '#94a3b8')}
      {Ci(x + 12, y + 14 + al2 * 0.45, 2, '#22c55e', 'none', 0)}{Ci(x + 22, y + 14 + al2 * 0.45, 2, '#ef4444', 'none', 0)}
      {/* módulos de entradas/salidas con LEDs */}
      {[0, 1].map((m) => (
        <g key={m}>
          {Rc(x + an * 0.42 + m * (an * 0.27), y + 14, an * 0.24, al2 * 0.5, 2, '#1e293b', '#64748b', 0.8)}
          {Array.from({ length: 8 }).map((_, i) => <circle key={i} cx={x + an * 0.46 + m * (an * 0.27) + (i % 4) * (an * 0.045)} cy={y + 14 + 8 + Math.floor(i / 4) * 9} r="1.8" fill={i % 3 === 0 ? '#22c55e' : '#334155'} />)}
          {Tx(x + an * 0.42 + m * (an * 0.27) + an * 0.12, y + 14 + al2 * 0.42, 5.5, m ? 'DO' : 'DI', '#cbd5e1')}
        </g>
      ))}
      {Brillo(x, y, an, al2, 4)}
    </g>
  );
}

// ── Material eléctrico de pared y campo ─────────────────────────────────
export function contador({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 92);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#f8fafc', '#cbd5e1']} /></defs>
      {Rc(-s * 0.4, -s * 0.5, s * 0.8, s, 5, g(id, 'c'), '#64748b')}
      {Rc(-s * 0.32, -s * 0.4, s * 0.64, s * 0.26, 2, '#a7f3d0', '#047857', 0.9)}
      {Tx(0, -s * 0.2, s * 0.17, o.lcd || '001234', '#064e3b')}{Tx(s * 0.24, -s * 0.28, s * 0.09, 'kWh', '#064e3b')}
      {Ci(0, s * 0.12, s * 0.2, '#e2e8f0', '#475569', 0.9)}
      {Ci(0, s * 0.12, s * 0.12, '#94a3b8', 'none', 0)}
      {Ln(0, s * 0.12, s * 0.12, s * 0.04, '#dc2626', 1.4)}
      {Array.from({ length: 4 }).map((_, i) => Rc(-s * 0.34 + i * s * 0.18, s * 0.4, s * 0.12, s * 0.08, 1, '#475569', NEGRO, 0.5))}
      {Brillo(-s * 0.4, -s * 0.5, s * 0.8, s, 5)}
    </g>
  );
}

export function transformador({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 92);
  return (
    <g>
      <defs><Lin id={id} n="n" c={['#94a3b8', '#475569']} /><Lin id={id} n="b" c={['#fbbf24', '#b45309']} h /></defs>
      {/* núcleo laminado */}
      {Rc(-a * 0.46, -b * 0.46, a * 0.92, b * 0.92, 2, g(id, 'n'), '#1e293b')}
      {Array.from({ length: 6 }).map((_, i) => Ln(-a * 0.44, -b * 0.4 + i * (b * 0.16), a * 0.44, -b * 0.4 + i * (b * 0.16), '#334155', 0.6))}
      {Rc(-a * 0.3, -b * 0.26, a * 0.18, b * 0.52, 2, '#1e293b', NEGRO, 0.8)}{Rc(a * 0.12, -b * 0.26, a * 0.18, b * 0.52, 2, '#1e293b', NEGRO, 0.8)}
      {/* bobinas de cobre */}
      {[-0.31, 0.13].map((k, i) => (
        <g key={i}>{Rc(a * k, -b * 0.36, a * 0.18, b * 0.72, 3, g(id, 'b'), '#78350f', 0.9)}
          {Array.from({ length: 7 }).map((_, j) => Ln(a * k + 1, -b * 0.3 + j * (b * 0.1), a * k + a * 0.18 - 1, -b * 0.3 + j * (b * 0.1), '#92400e', 0.6))}</g>
      ))}
      {Rc(-a * 0.2, b * 0.38, a * 0.4, b * 0.08, 1, '#cbd5e1', '#334155', 0.6)}
      {[-0.12, 0, 0.12].map((k, i) => Tornillo(a * k, b * 0.42, 1.8))}
    </g>
  );
}

export function motor({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 92);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#7dd3fc', '#0369a1', '#0c4a6e']} /><Lin id={id} n="e" c={['#e2e8f0', '#64748b']} /></defs>
      {/* eje */}
      {Rc(s * 0.36, -s * 0.07, s * 0.14, s * 0.14, 1, g(id, 'e'), '#334155', 0.8)}
      {/* patas */}
      {Rc(-s * 0.42, s * 0.28, s * 0.66, s * 0.1, 1, '#0c4a6e', NEGRO, 0.8)}
      {/* cuerpo con aletas */}
      {Rc(-s * 0.46, -s * 0.3, s * 0.82, s * 0.6, 5, g(id, 'c'), '#0c4a6e', 1)}
      {Array.from({ length: 8 }).map((_, i) => Ln(-s * 0.38 + i * s * 0.1, -s * 0.28, -s * 0.38 + i * s * 0.1, s * 0.28, '#0c4a6e', 1.1, { opacity: 0.8 }))}
      {/* tapa trasera / ventilador */}
      {Rc(-s * 0.5, -s * 0.24, s * 0.1, s * 0.48, 3, '#075985', NEGRO, 0.8)}
      {/* caja de bornas */}
      {Rc(-s * 0.12, -s * 0.42, s * 0.3, s * 0.14, 2, '#0369a1', NEGRO, 0.9)}
      {Rc(-s * 0.08, -s * 0.26, s * 0.22, s * 0.12, 1, '#f1f5f9', '#64748b', 0.7)}
      {Tx(s * 0.03, -s * 0.165, s * 0.1, o.fase || '3~', '#0f172a')}
      {Brillo(-s * 0.46, -s * 0.3, s * 0.82, s * 0.6, 5)}
    </g>
  );
}
const motor3 = (p) => motor(p, { fase: '3~' });
const motor1 = (p) => motor(p, { fase: '1~' });

export function pulsador({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#f1f5f9', '#94a3b8']} /><Rad id={id} n="b" c={['#4ade80', '#16a34a', '#14532d']} /></defs>
      {Rc(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 6, g(id, 'c'), '#64748b')}
      {Ci(0, 0, s * 0.3, '#e2e8f0', '#475569', 1)}
      {Ci(0, 0, s * 0.24, g(id, 'b'), '#14532d', 1)}
      {Ci(-s * 0.07, -s * 0.08, s * 0.06, '#ffffff', 'none', 0)}
      {Tornillo(-s * 0.36, -s * 0.36, 2)}{Tornillo(s * 0.36, s * 0.36, 2)}
    </g>
  );
}

export function conmutador({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(-s * 0.4, -s * 0.46, s * 0.8, s * 0.92, 6, g(id, 'c'), '#94a3b8')}
      {Rc(-s * 0.28, -s * 0.34, s * 0.56, s * 0.68, 4, '#f8fafc', '#cbd5e1', 0.9)}
      {Rc(-s * 0.2, -s * 0.22, s * 0.4, s * 0.22, 2, '#ffffff', '#94a3b8', 0.8)}
      {Tx(0, s * 0.3, s * 0.13, '⇅', '#64748b')}
    </g>
  );
}

function punto_luz({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Rad id={id} n="l" c={['#fffbeb', '#fde047', '#f59e0b']} /></defs>
      {Ci(0, 0, s * 0.46, '#e2e8f0', '#64748b', 1)}
      {Ci(0, 0, s * 0.36, g(id, 'l'), '#b45309', 1)}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => {
        const a = (d * Math.PI) / 180;
        return <line key={d} x1={Math.cos(a) * s * 0.4} y1={Math.sin(a) * s * 0.4} x2={Math.cos(a) * s * 0.48} y2={Math.sin(a) * s * 0.48} stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" />;
      })}
    </g>
  );
}

function enchufe({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 7, g(id, 'c'), '#94a3b8')}
      {Ci(0, 0, s * 0.33, '#f1f5f9', '#94a3b8', 1)}
      {Ci(-s * 0.13, 0, s * 0.06, '#0f172a', 'none', 0)}{Ci(s * 0.13, 0, s * 0.06, '#0f172a', 'none', 0)}
      {Rc(-s * 0.05, -s * 0.37, s * 0.1, s * 0.07, 1, '#94a3b8', '#475569', 0.6)}{Rc(-s * 0.05, s * 0.3, s * 0.1, s * 0.07, 1, '#94a3b8', '#475569', 0.6)}
      {Tornillo(-s * 0.38, 0, 1.8)}{Tornillo(s * 0.38, 0, 1.8)}
    </g>
  );
}

export function cajaRegistro({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e5e7eb', '#9ca3af']} /></defs>
      {Rc(-s * 0.46, -s * 0.46, s * 0.92, s * 0.92, 4, g(id, 'c'), '#4b5563')}
      {Rc(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72, 3, '#f3f4f6', '#9ca3af', 0.8)}
      {[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([a, b], i) => <g key={i}>{Tornillo(a * s, b * s, 2.4)}</g>)}
      {[-1, 1].map((k) => <circle key={k} cx={k * s * 0.18} cy={0} r={s * 0.07} fill="#d1d5db" stroke="#6b7280" strokeWidth="0.8" />)}
    </g>
  );
}

export function bandeja({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 60);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#94a3b8']} /></defs>
      {Rc(-a * 0.48, -b * 0.46, a * 0.96, b * 0.92, 2, g(id, 'c'), '#475569')}
      {Array.from({ length: Math.max(6, Math.floor(a / 9)) }).map((_, i, arr) => {
        const px = -a * 0.42 + (i + 0.5) * ((a * 0.84) / arr.length);
        return <g key={i}>{Rc(px - 1.8, -b * 0.28, 3.6, b * 0.16, 1.6, '#475569', 'none', 0)}{Rc(px - 1.8, b * 0.12, 3.6, b * 0.16, 1.6, '#475569', 'none', 0)}</g>;
      })}
      {Ln(-a * 0.48, -b * 0.3, a * 0.48, -b * 0.3, '#64748b', 0.7)}{Ln(-a * 0.48, b * 0.3, a * 0.48, b * 0.3, '#64748b', 0.7)}
    </g>
  );
}

// Armarios: cuadro secundario, CGP, caja de cadenas…
export function armario({ id, W, H }, o = {}) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.96, 84);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={[o.c1 || '#e2e8f0', o.c2 || '#94a3b8']} /></defs>
      {Rc(x, y, a, b, 4, g(id, 'c'), '#475569', 1.2)}
      {Rc(x + a * 0.07, y + b * 0.08, a * 0.86, b * 0.84, 2, o.puerta || '#cbd5e1', '#64748b', 0.9)}
      {/* ventanilla transparente con la aparamenta dentro */}
      {Rc(x + a * 0.14, y + b * 0.2, a * 0.72, b * 0.5, 2, '#1e293b', '#0f172a', 0.8)}
      {Array.from({ length: o.filas || 2 }).map((_, f) => (
        <g key={f}>
          {Ln(x + a * 0.16, y + b * (0.31 + f * 0.2), x + a * 0.84, y + b * (0.31 + f * 0.2), '#475569', 0.8)}
          {Array.from({ length: o.modulos || 8 }).map((__, i) => Rc(x + a * 0.17 + i * ((a * 0.66) / (o.modulos || 8)), y + b * (0.23 + f * 0.2), (a * 0.66) / (o.modulos || 8) - 1.6, b * 0.1, 0.8, i % 4 === 0 ? '#e2e8f0' : '#f1f5f9', '#64748b', 0.4))}
        </g>
      ))}
      {Rc(x + a * 0.14, y + b * 0.76, a * 0.3, b * 0.1, 1, '#f8fafc', '#94a3b8', 0.6)}
      {Tx(x + a * 0.29, y + b * 0.84, b * 0.08, o.rotulo || 'CS', '#0f172a')}
      {Ci(x + a * 0.82, y + b * 0.8, b * 0.06, '#475569', NEGRO, 0.8)}
      {Tornillo(x + 4, y + 4, 1.8)}{Tornillo(x + a - 4, y + 4, 1.8)}
      {o.rayo && <path d={`M ${a * 0.34} ${-b * 0.4} l ${-a * 0.06} ${b * 0.1} l ${a * 0.04} 0 l ${-a * 0.03} ${b * 0.09} l ${a * 0.08} ${-b * 0.12} l ${-a * 0.04} 0 z`} fill="#facc15" stroke="#a16207" strokeWidth="0.5" />}
    </g>
  );
}
const cuadroSecundario = (p) => armario(p, { rotulo: 'CS', rayo: true });
const cgp = (p) => armario(p, { c1: '#fde68a', c2: '#d97706', puerta: '#fbbf24', rotulo: 'CGP', filas: 1, modulos: 3, rayo: true });
const cajaCadenas = (p) => armario(p, { c1: '#bfdbfe', c2: '#2563eb', puerta: '#93c5fd', rotulo: 'DC', filas: 1, modulos: 5 });

function regleta({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 44);
  const n = 7;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e5e7eb', '#9ca3af']} /></defs>
      {Rc(-a * 0.48, -b * 0.46, a * 0.96, b * 0.92, 2, g(id, 'c'), '#4b5563')}
      {Array.from({ length: n }).map((_, i) => {
        const px = -a * 0.44 + i * ((a * 0.88) / n);
        return <g key={i}>{Rc(px, -b * 0.4, (a * 0.88) / n - 1.5, b * 0.8, 1, i === n - 1 ? '#16a34a' : '#f8fafc', '#6b7280', 0.6)}{Tornillo(px + (a * 0.88) / n / 2 - 0.75, -b * 0.12, 2)}{Tx(px + (a * 0.88) / n / 2 - 0.75, b * 0.32, 6, `${i + 1}`, '#334155')}</g>;
      })}
    </g>
  );
}

function picaTierra({ id, W, H }) {
  const a = Math.min(W, 60); const b = Math.min(H, 100);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#fbbf24', '#b45309', '#78350f']} h /></defs>
      {Rc(-a * 0.07, -b * 0.46, a * 0.14, b * 0.86, 1, g(id, 'c'), '#78350f', 0.8)}
      <polygon points={`${-a * 0.07},${b * 0.4} ${a * 0.07},${b * 0.4} 0,${b * 0.5}`} fill="#78350f" />
      {Rc(-a * 0.2, -b * 0.34, a * 0.4, b * 0.1, 2, '#cbd5e1', '#475569', 0.8)}{Tornillo(0, -b * 0.29, 2)}
      {Ln(0, -b * 0.34, 0, -b * 0.46, '#16a34a', 2.2)}
      {Ln(-a * 0.36, -b * 0.46, a * 0.36, -b * 0.46, '#16a34a', 1.6)}{Ln(-a * 0.24, -b * 0.4, a * 0.24, -b * 0.4, '#16a34a', 1.6)}
    </g>
  );
}

function temporizador({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#f1f5f9', '#94a3b8']} /></defs>
      {Rc(-s * 0.4, -s * 0.46, s * 0.8, s * 0.92, 5, g(id, 'c'), '#475569')}
      {Ci(0, -s * 0.1, s * 0.27, '#ffffff', '#475569', 1)}
      {Array.from({ length: 12 }).map((_, i) => { const a = (i * 30 * Math.PI) / 180; return <line key={i} x1={Math.cos(a) * s * 0.2} y1={-s * 0.1 + Math.sin(a) * s * 0.2} x2={Math.cos(a) * s * 0.25} y2={-s * 0.1 + Math.sin(a) * s * 0.25} stroke="#334155" strokeWidth="0.8" />; })}
      {Ln(0, -s * 0.1, s * 0.12, -s * 0.2, '#dc2626', 1.4)}{Ln(0, -s * 0.1, -s * 0.05, s * 0.0, '#0f172a', 1.4)}
      {Rc(-s * 0.3, s * 0.28, s * 0.6, s * 0.1, 1.5, '#0f172a', 'none', 0)}{Tx(0, s * 0.36, s * 0.08, 'TIMER', '#4ade80')}
    </g>
  );
}

function trafoIntensidad({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#fca5a5', '#b91c1c']} /></defs>
      {Rc(-s * 0.46, -s * 0.42, s * 0.92, s * 0.84, 6, g(id, 'c'), '#7f1d1d')}
      {Ci(0, 0, s * 0.27, '#f8fafc', '#7f1d1d', 1)}{Ci(0, 0, s * 0.19, '#e2e8f0', '#94a3b8', 0.8)}
      {Tornillo(-s * 0.34, s * 0.32, 2)}{Tornillo(s * 0.34, s * 0.32, 2)}
      {Tx(-s * 0.34, -s * 0.3, s * 0.09, 'P1', '#fef2f2')}{Tx(s * 0.34, -s * 0.3, s * 0.09, 'S1', '#fef2f2')}
    </g>
  );
}

function analizador({ id, W, H }) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.96, 80);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#334155', '#0f172a']} /></defs>
      {Rc(x, y, a, b, 4, g(id, 'c'), NEGRO)}
      {Rc(x + a * 0.08, y + b * 0.1, a * 0.84, b * 0.5, 2, '#052e16', '#14532d', 0.9)}
      {Tx(x + a * 0.5, y + b * 0.38, b * 0.26, '12.4', '#4ade80')}{Tx(x + a * 0.82, y + b * 0.28, b * 0.1, 'kW', '#4ade80')}
      {[0.2, 0.4, 0.6, 0.8].map((k, i) => <g key={i}>{Rc(x + a * k - 5, y + b * 0.68, 10, b * 0.16, 2, '#64748b', '#1e293b', 0.7)}</g>)}
      {Brillo(x, y, a, b, 4)}
    </g>
  );
}

export function medidor({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Rad id={id} n="d" c={['#ffffff', '#f1f5f9', '#cbd5e1']} /></defs>
      {Ci(0, 0, s * 0.46, '#334155', '#0f172a', 1.2)}
      {Ci(0, 0, s * 0.4, g(id, 'd'), '#64748b', 0.8)}
      {Array.from({ length: 11 }).map((_, i) => { const a = ((-150 + i * 30) * Math.PI) / 180; return <line key={i} x1={Math.cos(a) * s * 0.3} y1={Math.sin(a) * s * 0.3} x2={Math.cos(a) * s * 0.37} y2={Math.sin(a) * s * 0.37} stroke="#334155" strokeWidth={i % 5 === 0 ? 1.3 : 0.7} />; })}
      {Ln(0, 0, s * 0.22, -s * 0.2, '#dc2626', 1.6)}{Ci(0, 0, s * 0.05, '#334155', 'none', 0)}
      {Tx(0, s * 0.24, s * 0.22, o.letra || 'V', '#0f172a')}
    </g>
  );
}
const voltimetro = (p) => medidor(p, { letra: 'V' });
const amperimetro = (p) => medidor(p, { letra: 'A' });

function cargadorVE({ id, W, H }) {
  const a = Math.min(W * 0.8, 60); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /></defs>
      {Rc(x, y, a, b, 8, g(id, 'c'), '#64748b')}
      {Rc(x + 5, y + 6, a - 10, b * 0.3, 4, '#0f172a', '#000', 0.8)}
      {Ci(0, y + 6 + b * 0.15, a * 0.16, '#22c55e', '#14532d', 0.8)}
      {Tx(0, y + 6 + b * 0.15 + 3, 7, 'EV', '#f0fdf4')}
      {Ci(0, y + b * 0.6, a * 0.22, '#e2e8f0', '#334155', 1)}{Ci(0, y + b * 0.6, a * 0.14, '#0f172a', 'none', 0)}
      {[-1, 1].map((k) => <circle key={k} cx={k * a * 0.06} cy={y + b * 0.6} r="1.6" fill="#94a3b8" />)}
      <path d={`M ${a * 0.4} ${b * 0.1} q ${a * 0.25} ${b * 0.2} 0 ${b * 0.4}`} fill="none" stroke="#334155" strokeWidth="2" />
      {Brillo(x, y, a, b, 8)}
    </g>
  );
}

function sai({ id, W, H }) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.96, 80);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#475569', '#1e293b']} /></defs>
      {Rc(x, y, a, b, 5, g(id, 'c'), NEGRO)}
      {Rc(x + a * 0.08, y + b * 0.12, a * 0.5, b * 0.4, 2, '#052e16', '#14532d', 0.8)}
      {Tx(x + a * 0.33, y + b * 0.38, b * 0.2, '230V', '#4ade80')}
      {/* batería */}
      {Rc(x + a * 0.66, y + b * 0.18, a * 0.24, b * 0.26, 2, 'none', '#94a3b8', 1.2)}{Rc(x + a * 0.9, y + b * 0.26, a * 0.03, b * 0.1, 1, '#94a3b8', 'none', 0)}
      {[0, 1, 2].map((i) => Rc(x + a * 0.68 + i * a * 0.07, y + b * 0.21, a * 0.055, b * 0.2, 0.8, i < 2 ? '#22c55e' : '#334155', 'none', 0))}
      {Array.from({ length: 6 }).map((_, i) => Ln(x + a * 0.1 + i * a * 0.14, y + b * 0.62, x + a * 0.1 + i * a * 0.14, y + b * 0.88, '#334155', 1.4))}
      {Tx(x + a * 0.5, y + b * 0.58, b * 0.1, 'UPS', '#94a3b8')}
      {Brillo(x, y, a, b, 5)}
    </g>
  );
}

function sensorPresencia({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Rad id={id} n="d" c={['#ffffff', '#e2e8f0', '#94a3b8']} /></defs>
      {Ci(0, 0, s * 0.46, '#f8fafc', '#64748b', 1.1)}
      {Ci(0, 0, s * 0.34, g(id, 'd'), '#94a3b8', 0.8)}
      {[0, 60, 120, 180, 240, 300].map((d) => { const a = (d * Math.PI) / 180; return <line key={d} x1="0" y1="0" x2={Math.cos(a) * s * 0.34} y2={Math.sin(a) * s * 0.34} stroke="#94a3b8" strokeWidth="0.7" />; })}
      {Ci(0, 0, s * 0.08, '#ef4444', '#7f1d1d', 0.6)}
    </g>
  );
}

// ── Hidráulica, calefacción y ACS ───────────────────────────────────────
export function caldera({ id, W, H }, o = {}) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={[o.c1 || '#ffffff', o.c2 || '#cbd5e1']} h /></defs>
      {Rc(x, y, a, b, 5, g(id, 'c'), '#64748b', 1.2)}
      {Rc(x + a * 0.1, y + b * 0.08, a * 0.8, b * 0.22, 2, '#0f172a', '#000', 0.8)}
      {Tx(x + a * 0.34, y + b * 0.24, b * 0.14, '65°C', '#38bdf8')}
      {Ci(x + a * 0.72, y + b * 0.19, b * 0.06, '#22c55e', '#14532d', 0.6)}{Ci(x + a * 0.84, y + b * 0.19, b * 0.06, '#f97316', '#7c2d12', 0.6)}
      {Ci(x + a * 0.28, y + b * 0.5, b * 0.12, '#e2e8f0', '#475569', 0.9)}{Ln(x + a * 0.28, y + b * 0.5, x + a * 0.28 + b * 0.07, y + b * 0.44, '#334155', 1.2)}
      {Ci(x + a * 0.68, y + b * 0.5, b * 0.12, '#e2e8f0', '#475569', 0.9)}{Ln(x + a * 0.68, y + b * 0.5, x + a * 0.68 - b * 0.06, y + b * 0.45, '#334155', 1.2)}
      {/* llama */}
      <path d={`M ${a * 0.0} ${b * 0.62} q ${a * 0.06} ${-b * 0.12} 0 ${-b * 0.0}`} fill="none" stroke="none" />
      <path d={`M ${-a * 0.04} ${y + b * 0.84} q ${-a * 0.1} ${-b * 0.12} ${a * 0.02} ${-b * 0.22} q ${a * 0.02} ${b * 0.08} ${a * 0.06} ${b * 0.04} q ${a * 0.1} ${b * 0.1} ${a * 0.02} ${b * 0.18} z`} fill="#fb923c" stroke="#c2410c" strokeWidth="0.8" />
      {/* tubos inferiores */}
      {[-0.3, -0.1, 0.1, 0.3].map((k, i) => <g key={i}>{Rc(a * k - 3, y + b - 4, 6, 8, 1, i % 2 ? '#3b82f6' : '#ef4444', '#1e293b', 0.7)}</g>)}
      {Brillo(x, y, a, b, 5)}
    </g>
  );
}
const calderaBiomasa = (p) => caldera(p, { c1: '#d6d3d1', c2: '#78716c' });

export function aerotermia({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 78);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#f8fafc', '#cbd5e1']} /><Rad id={id} n="v" c={['#475569', '#0f172a']} /></defs>
      {Rc(x, y, a, b, 6, g(id, 'c'), '#64748b', 1.2)}
      {/* rejilla lateral */}
      {Array.from({ length: 8 }).map((_, i) => Ln(x + a * 0.06, y + b * 0.1 + i * (b * 0.1), x + a * 0.2, y + b * 0.1 + i * (b * 0.1), '#94a3b8', 1))}
      {/* ventilador grande */}
      {Ci(x + a * 0.56, 0, b * 0.38, g(id, 'v'), '#334155', 1.2)}
      {[0, 1, 2, 3, 4].map((i) => { const ang = (i * 72 * Math.PI) / 180; return <path key={i} d={`M ${x + a * 0.56} 0 q ${Math.cos(ang) * b * 0.24 - Math.sin(ang) * b * 0.1} ${Math.sin(ang) * b * 0.24 + Math.cos(ang) * b * 0.1} ${Math.cos(ang) * b * 0.34} ${Math.sin(ang) * b * 0.34}`} fill="none" stroke="#cbd5e1" strokeWidth={b * 0.09} strokeLinecap="round" />; })}
      {Ci(x + a * 0.56, 0, b * 0.07, '#94a3b8', '#334155', 0.8)}
      {Tx(x + a * 0.12, y + b * 0.92, 7, 'AERO', '#475569')}
      {Brillo(x, y, a, b, 6)}
    </g>
  );
}

export function radiador({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 70);
  const x = -a / 2; const y = -b / 2; const n = 8;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /></defs>
      {Array.from({ length: n }).map((_, i) => {
        const px = x + a * 0.04 + i * ((a * 0.92) / n);
        return <g key={i}>{Rc(px, y + b * 0.05, (a * 0.92) / n - 1.6, b * 0.9, 3, g(id, 'c'), '#64748b', 0.9)}{Ln(px + 1.6, y + b * 0.18, px + (a * 0.92) / n - 3.2, y + b * 0.18, '#94a3b8', 0.6)}</g>;
      })}
      {Rc(x, y + b * 0.02, a, b * 0.07, 2, '#e2e8f0', '#64748b', 0.8)}
      {Rc(x + a * 0.02, y + b * 0.84, a * 0.07, b * 0.14, 1, '#94a3b8', '#334155', 0.7)}
      {Rc(x + a * 0.91, y + b * 0.84, a * 0.07, b * 0.14, 1, '#94a3b8', '#334155', 0.7)}
    </g>
  );
}

function toallero({ id, W, H }) {
  const a = Math.min(W, 70); const b = Math.min(H, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /></defs>
      {Rc(x, y, a * 0.1, b, 2, g(id, 'c'), '#64748b', 0.9)}{Rc(x + a * 0.9, y, a * 0.1, b, 2, g(id, 'c'), '#64748b', 0.9)}
      {Array.from({ length: 7 }).map((_, i) => Rc(x + a * 0.08, y + b * 0.06 + i * (b * 0.135), a * 0.84, b * 0.06, 2.5, g(id, 'c'), '#64748b', 0.8))}
    </g>
  );
}

function colector({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 56);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="m" c={['#fde68a', '#b45309', '#78350f']} /></defs>
      {Rc(x, y + b * 0.08, a, b * 0.22, 3, g(id, 'm'), '#78350f', 0.9)}
      {Rc(x, y + b * 0.7, a, b * 0.22, 3, g(id, 'm'), '#78350f', 0.9)}
      {Array.from({ length: 6 }).map((_, i) => {
        const px = x + a * 0.1 + i * (a * 0.16);
        return <g key={i}>{Rc(px - 2, y + b * 0.3, 4, b * 0.4, 0, '#94a3b8', '#475569', 0.6)}{Ci(px, y + b * 0.19, 4.2, '#3b82f6', '#1e3a8a', 0.8)}{Ci(px, y + b * 0.81, 4.2, '#ef4444', '#7f1d1d', 0.8)}</g>;
      })}
      {Rc(x - 3, y + b * 0.1, 6, b * 0.18, 1, '#cbd5e1', '#475569', 0.7)}{Rc(x + a - 3, y + b * 0.1, 6, b * 0.18, 1, '#cbd5e1', '#475569', 0.7)}
    </g>
  );
}

export function intercambiador({ id, W, H }) {
  const a = Math.min(W, 70); const b = Math.min(H, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="p" c={['#cbd5e1', '#64748b']} h /></defs>
      {Rc(x, y, a * 0.14, b, 2, '#475569', NEGRO, 0.9)}{Rc(x + a * 0.86, y, a * 0.14, b, 2, '#475569', NEGRO, 0.9)}
      {Array.from({ length: 9 }).map((_, i) => Rc(x + a * 0.15 + i * (a * 0.7 / 9), y + b * 0.05, a * 0.7 / 9 - 0.8, b * 0.9, 0, g(id, 'p'), '#334155', 0.5))}
      {[[-0.34, -0.4, '#ef4444'], [0.34, -0.4, '#ef4444'], [-0.34, 0.4, '#3b82f6'], [0.34, 0.4, '#3b82f6']].map(([px, py, c], i) => <g key={i}>{Ci(px * a, py * b, a * 0.09, c, '#0f172a', 0.8)}</g>)}
      {Rc(x + a * 0.2, -b * 0.04, a * 0.6, b * 0.08, 1, '#e2e8f0', '#64748b', 0.6)}
    </g>
  );
}

// Depósitos verticales: acumulador ACS, inercia, interacumulador, agua…
export function deposito({ id, W, H }, o = {}) {
  const a = Math.min(W * 0.9, 76); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={[o.c1 || '#f8fafc', o.c2 || '#94a3b8']} h /></defs>
      {Rc(x, y + b * 0.06, a, b * 0.88, a * 0.2, g(id, 'c'), '#475569', 1.2)}
      {/* patas y conexiones */}
      {Rc(x + a * 0.1, y + b * 0.93, a * 0.14, b * 0.07, 1, '#475569', NEGRO, 0.6)}{Rc(x + a * 0.76, y + b * 0.93, a * 0.14, b * 0.07, 1, '#475569', NEGRO, 0.6)}
      {Rc(x + a * 0.3, y, a * 0.12, b * 0.08, 1, '#ef4444', '#7f1d1d', 0.6)}{Rc(x + a * 0.58, y, a * 0.12, b * 0.08, 1, '#3b82f6', '#1e3a8a', 0.6)}
      {/* serpentín */}
      {o.serpentin && Array.from({ length: 4 }).map((_, i) => <path key={i} d={`M ${x + a * 0.2} ${y + b * (0.5 + i * 0.1)} q ${a * 0.3} ${-b * 0.04} ${a * 0.6} 0`} fill="none" stroke="#dc2626" strokeWidth="1.6" />)}
      {/* termómetro / rótulo */}
      {Rc(x + a * 0.34, y + b * 0.18, a * 0.32, b * 0.12, 2, '#0f172a', '#000', 0.6)}{Tx(0, y + b * 0.27, b * 0.08, o.temp || '60°C', '#38bdf8')}
      {Tx(0, y + b * 0.4, b * 0.09, o.rotulo || 'ACS', '#334155')}
      {Brillo(x, y + b * 0.06, a, b * 0.88, a * 0.2)}
    </g>
  );
}
const acumulador = (p) => deposito(p, { c1: '#fecaca', c2: '#dc2626', rotulo: 'ACS', temp: '60°C' });
const inercia = (p) => deposito(p, { c1: '#e0f2fe', c2: '#0284c7', rotulo: 'INERCIA', temp: '45°C' });
const interacumulador = (p) => deposito(p, { c1: '#fde68a', c2: '#d97706', rotulo: 'SOLAR', temp: '55°C', serpentin: true });
const depositoAgua = (p) => deposito(p, { c1: '#bfdbfe', c2: '#1d4ed8', rotulo: 'H2O', temp: '' });

export function termo({ id, W, H }) {
  const a = Math.min(W * 0.9, 72); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /></defs>
      {Rc(x, y, a, b * 0.9, a * 0.4, g(id, 'c'), '#64748b', 1.1)}
      {Ci(0, y + b * 0.3, a * 0.16, '#e2e8f0', '#475569', 0.9)}{Ln(0, y + b * 0.3, a * 0.08, y + b * 0.24, '#dc2626', 1.4)}
      {Ci(0, y + b * 0.58, a * 0.05, '#22c55e', '#14532d', 0.6)}
      {Rc(-a * 0.3, y + b * 0.9, a * 0.12, b * 0.1, 1, '#3b82f6', '#1e3a8a', 0.6)}{Rc(a * 0.18, y + b * 0.9, a * 0.12, b * 0.1, 1, '#ef4444', '#7f1d1d', 0.6)}
      {Brillo(x, y, a, b * 0.9, a * 0.4)}
    </g>
  );
}

function captadorSolarTermico({ id, W, H }) {
  const a = Math.min(W * 0.96, 70); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#1e3a8a', '#0f172a']} /></defs>
      {Rc(x, y, a, b, 3, '#e2e8f0', '#64748b', 1.2)}
      {Rc(x + a * 0.06, y + b * 0.04, a * 0.88, b * 0.92, 2, g(id, 'c'), '#0f172a', 0.8)}
      {Array.from({ length: 7 }).map((_, i) => Rc(x + a * 0.14 + i * (a * 0.1), y + b * 0.1, a * 0.04, b * 0.8, 0.5, '#b45309', 'none', 0))}
      {Rc(x + a * 0.08, y + b * 0.08, a * 0.84, b * 0.05, 0.5, '#fbbf24', 'none', 0)}{Rc(x + a * 0.08, y + b * 0.87, a * 0.84, b * 0.05, 0.5, '#fbbf24', 'none', 0)}
      <path d={`M ${x + a * 0.06} ${y + b * 0.04} L ${x + a * 0.55} ${y + b * 0.04} L ${x + a * 0.06} ${y + b * 0.5} Z`} fill="#ffffff" opacity="0.18" />
    </g>
  );
}

export function bomba({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 92);
  return (
    <g>
      <defs><Lin id={id} n="v" c={['#7dd3fc', '#0369a1']} /><Lin id={id} n="m" c={['#94a3b8', '#475569']} /></defs>
      {/* tubería */}
      {Rc(-s * 0.5, -s * 0.08, s, s * 0.16, 0, '#94a3b8', '#475569', 0.8)}
      {Rc(-s * 0.5, -s * 0.12, s * 0.08, s * 0.24, 1, '#64748b', NEGRO, 0.7)}{Rc(s * 0.42, -s * 0.12, s * 0.08, s * 0.24, 1, '#64748b', NEGRO, 0.7)}
      {/* voluta */}
      {Ci(0, s * 0.02, s * 0.28, g(id, 'v'), '#0c4a6e', 1.1)}
      {/* motor */}
      {Rc(-s * 0.2, -s * 0.46, s * 0.4, s * 0.26, 3, g(id, 'm'), NEGRO, 0.9)}
      {Array.from({ length: 4 }).map((_, i) => Ln(-s * 0.14 + i * s * 0.095, -s * 0.44, -s * 0.14 + i * s * 0.095, -s * 0.22, '#334155', 0.8))}
      {Rc(-s * 0.1, -s * 0.54, s * 0.2, s * 0.1, 2, '#0f172a', 'none', 0)}
      {Ci(0, s * 0.02, s * 0.08, '#e2e8f0', '#334155', 0.7)}
      {o.acs && Tx(0, s * 0.46, s * 0.12, 'ACS', '#be123c')}
    </g>
  );
}
const bombaCirculadora = (p) => bomba(p, {});
const bombaRecirculacion = (p) => bomba(p, { acs: true });

export function valvula({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="m" c={['#fde68a', '#b45309', '#78350f']} /></defs>
      {Rc(-s * 0.5, -s * 0.08, s, s * 0.16, 0, '#94a3b8', '#475569', 0.8)}
      {/* cuerpo de latón */}
      <path d={`M ${-s * 0.3} ${-s * 0.2} L ${s * 0.3} ${-s * 0.2} L ${s * 0.36} 0 L ${s * 0.3} ${s * 0.2} L ${-s * 0.3} ${s * 0.2} L ${-s * 0.36} 0 Z`} fill={g(id, 'm')} stroke="#78350f" strokeWidth="1" />
      {o.tipo === 'esfera' && (<g>{Rc(-s * 0.04, -s * 0.34, s * 0.08, s * 0.16, 1, '#475569', NEGRO, 0.6)}{Rc(-s * 0.4, -s * 0.46, s * 0.8, s * 0.1, 3, '#dc2626', '#7f1d1d', 0.8)}</g>)}
      {o.tipo === 'retencion' && (<g>{Ln(-s * 0.1, -s * 0.12, -s * 0.1, s * 0.12, '#334155', 1.6)}<polygon points={`${-s * 0.1},0 ${s * 0.16},${-s * 0.12} ${s * 0.16},${s * 0.12}`} fill="#334155" /></g>)}
      {o.tipo === 'zona' && (<g>{Rc(-s * 0.16, -s * 0.5, s * 0.32, s * 0.3, 3, '#1e293b', '#000', 0.8)}{Ci(0, -s * 0.35, s * 0.05, '#22c55e', 'none', 0)}</g>)}
      {o.tipo === 'tres' && (<g>{Rc(-s * 0.08, s * 0.1, s * 0.16, s * 0.4, 0, '#94a3b8', '#475569', 0.8)}{Rc(-s * 0.16, -s * 0.52, s * 0.32, s * 0.3, 3, '#1e293b', '#000', 0.8)}{Tx(0, -s * 0.3, s * 0.12, '3V', '#e2e8f0')}</g>)}
      {o.tipo === 'termostatica' && (<g>{Ci(0, -s * 0.36, s * 0.16, '#fef2f2', '#7f1d1d', 0.9)}{Ln(0, -s * 0.36, s * 0.09, -s * 0.42, '#dc2626', 1.4)}{Rc(-s * 0.08, s * 0.1, s * 0.16, s * 0.4, 0, '#94a3b8', '#475569', 0.8)}</g>)}
      {o.tipo === 'seguridad' && (<g>{Rc(-s * 0.06, -s * 0.46, s * 0.12, s * 0.28, 1, '#dc2626', '#7f1d1d', 0.8)}{Rc(-s * 0.2, -s * 0.52, s * 0.4, s * 0.08, 2, '#ef4444', '#7f1d1d', 0.8)}{Rc(-s * 0.08, s * 0.1, s * 0.16, s * 0.3, 0, '#94a3b8', '#475569', 0.8)}</g>)}
    </g>
  );
}
const valvulaEsfera = (p) => valvula(p, { tipo: 'esfera' });
const valvulaRetencion = (p) => valvula(p, { tipo: 'retencion' });
const valvulaZona = (p) => valvula(p, { tipo: 'zona' });
const valvula3 = (p) => valvula(p, { tipo: 'tres' });
const valvulaTermostatica = (p) => valvula(p, { tipo: 'termostatica' });
const valvulaSeguridadHidr = (p) => valvula(p, { tipo: 'seguridad' });

export function vasoExpansion({ id, W, H }) {
  const a = Math.min(W * 0.9, 72); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#fca5a5', '#dc2626', '#7f1d1d']} h /></defs>
      <ellipse cx="0" cy={y + b * 0.46} rx={a * 0.48} ry={b * 0.44} fill={g(id, 'c')} stroke="#7f1d1d" strokeWidth="1.2" />
      {Rc(-a * 0.1, y + b * 0.88, a * 0.2, b * 0.12, 1, '#94a3b8', '#475569', 0.8)}
      {Rc(-a * 0.06, y, a * 0.12, b * 0.08, 1, '#cbd5e1', '#475569', 0.7)}
      <ellipse cx={-a * 0.14} cy={y + b * 0.3} rx={a * 0.1} ry={b * 0.18} fill="#ffffff" opacity="0.3" />
    </g>
  );
}

function manometro({ id, W, H }, o = {}) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Rad id={id} n="d" c={['#ffffff', '#f1f5f9', '#cbd5e1']} /></defs>
      {Rc(-s * 0.06, s * 0.38, s * 0.12, s * 0.14, 1, '#b45309', '#78350f', 0.7)}
      {Ci(0, -s * 0.06, s * 0.42, '#94a3b8', '#334155', 1.2)}{Ci(0, -s * 0.06, s * 0.36, g(id, 'd'), '#64748b', 0.8)}
      {Array.from({ length: 9 }).map((_, i) => { const a = ((-135 + i * 33.75) * Math.PI) / 180; return <line key={i} x1={Math.cos(a) * s * 0.26} y1={-s * 0.06 + Math.sin(a) * s * 0.26} x2={Math.cos(a) * s * 0.33} y2={-s * 0.06 + Math.sin(a) * s * 0.33} stroke="#334155" strokeWidth="0.8" />; })}
      {Ln(0, -s * 0.06, s * 0.2, -s * 0.22, '#dc2626', 1.5)}{Ci(0, -s * 0.06, s * 0.04, '#334155', 'none', 0)}
      {Tx(0, s * 0.14, s * 0.12, o.t || 'bar', '#334155')}
    </g>
  );
}
const termometro = (p) => manometro(p, { t: '°C' });

function filtroAgua({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="m" c={['#fde68a', '#b45309', '#78350f']} h /></defs>
      {Rc(-s * 0.5, -s * 0.08, s, s * 0.16, 0, '#94a3b8', '#475569', 0.8)}
      {Rc(-s * 0.26, -s * 0.2, s * 0.52, s * 0.3, 3, g(id, 'm'), '#78350f', 1)}
      {Rc(-s * 0.2, s * 0.08, s * 0.4, s * 0.4, 3, '#bae6fd', '#0369a1', 1)}
      {Array.from({ length: 4 }).map((_, i) => Ln(-s * 0.16, s * 0.14 + i * s * 0.08, s * 0.16, s * 0.14 + i * s * 0.08, '#0284c7', 0.8))}
    </g>
  );
}

function purgador({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="m" c={['#fde68a', '#b45309']} h /></defs>
      {Rc(-s * 0.07, s * 0.22, s * 0.14, s * 0.26, 1, '#94a3b8', '#475569', 0.8)}
      {Rc(-s * 0.26, -s * 0.16, s * 0.52, s * 0.4, s * 0.12, g(id, 'm'), '#78350f', 1)}
      {Rc(-s * 0.1, -s * 0.34, s * 0.2, s * 0.2, 2, '#1e293b', '#000', 0.8)}
      {Ci(0, -s * 0.38, s * 0.08, '#475569', NEGRO, 0.7)}
    </g>
  );
}

function contadorAgua({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="m" c={['#fde68a', '#b45309']} h /></defs>
      {Rc(-s * 0.5, -s * 0.08, s, s * 0.16, 0, '#94a3b8', '#475569', 0.8)}
      {Rc(-s * 0.3, -s * 0.18, s * 0.6, s * 0.3, 3, g(id, 'm'), '#78350f', 1)}
      {Ci(0, -s * 0.12, s * 0.28, '#e2e8f0', '#475569', 1)}{Ci(0, -s * 0.12, s * 0.22, '#ffffff', '#94a3b8', 0.8)}
      {Rc(-s * 0.16, -s * 0.2, s * 0.32, s * 0.12, 1, '#0f172a', 'none', 0)}{Tx(0, -s * 0.11, s * 0.09, '0123', '#4ade80')}
      {Tx(0, s * 0.06, s * 0.08, 'm³', '#334155')}
    </g>
  );
}

function calentadorGas({ id, W, H }) {
  const a = Math.min(W * 0.8, 60); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /></defs>
      {Rc(x, y + b * 0.1, a, b * 0.86, 5, g(id, 'c'), '#64748b', 1.1)}
      {Rc(x + a * 0.1, y, a * 0.8, b * 0.12, 2, '#94a3b8', '#475569', 0.8)}
      {Rc(x + a * 0.15, y + b * 0.2, a * 0.7, b * 0.2, 2, '#0f172a', '#000', 0.8)}{Tx(0, y + b * 0.35, b * 0.12, '42°', '#38bdf8')}
      {Ci(x + a * 0.3, y + b * 0.58, a * 0.13, '#e2e8f0', '#475569', 0.9)}{Ci(x + a * 0.7, y + b * 0.58, a * 0.13, '#e2e8f0', '#475569', 0.9)}
      <path d={`M 0 ${y + b * 0.9} q ${-a * 0.1} ${-b * 0.08} 0 ${-b * 0.16} q ${a * 0.1} ${b * 0.08} 0 ${b * 0.16}`} fill="#fb923c" stroke="#c2410c" strokeWidth="0.8" />
      {Brillo(x, y + b * 0.1, a, b * 0.86, 5)}
    </g>
  );
}

function grupoPresion({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 76);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="v" c={['#7dd3fc', '#0369a1']} /><Lin id={id} n="d" c={['#bfdbfe', '#2563eb']} h /></defs>
      {Rc(x, y + b * 0.86, a, b * 0.12, 2, '#475569', NEGRO, 0.8)}
      {[-0.26, 0.16].map((k, i) => (
        <g key={i}>
          {Rc(a * k - a * 0.02, y + b * 0.1, a * 0.28, b * 0.7, 3, g(id, 'v'), '#0c4a6e', 1)}
          {Ci(a * k + a * 0.12, y + b * 0.55, a * 0.1, '#e2e8f0', '#334155', 0.8)}
          {Rc(a * k, y + b * 0.02, a * 0.24, b * 0.1, 2, '#1e293b', NEGRO, 0.7)}
        </g>
      ))}
      {Rc(x + a * 0.06, y + b * 0.32, a * 0.88, b * 0.08, 0, '#94a3b8', '#475569', 0.8)}
      <ellipse cx={a * 0.38} cy={y + b * 0.5} rx={a * 0.08} ry={b * 0.26} fill={g(id, 'd')} stroke="#1e3a8a" strokeWidth="1" />
      {Ci(a * 0.38, y + b * 0.18, a * 0.05, '#f8fafc', '#475569', 0.7)}
    </g>
  );
}

function descalcificador({ id, W, H }) {
  const a = Math.min(W * 0.9, 80); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#bfdbfe', '#1d4ed8']} h /></defs>
      {Rc(x + a * 0.04, y + b * 0.04, a * 0.5, b * 0.9, a * 0.2, g(id, 'c'), '#1e3a8a', 1)}
      {Rc(x + a * 0.56, y + b * 0.52, a * 0.4, b * 0.42, 3, '#e2e8f0', '#64748b', 1)}
      {Rc(x + a * 0.62, y + b * 0.58, a * 0.28, b * 0.12, 1, '#0f172a', 'none', 0)}{Tx(x + a * 0.76, y + b * 0.67, b * 0.08, 'SAL', '#4ade80')}
      {Rc(x + a * 0.6, y + b * 0.76, a * 0.32, b * 0.14, 1, '#f8fafc', '#94a3b8', 0.6)}
      {Ci(x + a * 0.3, y + b * 0.12, a * 0.08, '#475569', NEGRO, 0.7)}
    </g>
  );
}

// ── Ventilación, conductos y clima ──────────────────────────────────────
function difusor4vias({ id, W, H }) {
  const s = Math.min(W, H, 92);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(-s * 0.48, -s * 0.48, s * 0.96, s * 0.96, 3, g(id, 'c'), '#64748b', 1.1)}
      {Rc(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72, 2, '#e2e8f0', '#94a3b8', 0.9)}
      {Rc(-s * 0.24, -s * 0.24, s * 0.48, s * 0.48, 2, '#cbd5e1', '#94a3b8', 0.9)}
      {Rc(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24, 1, '#94a3b8', '#64748b', 0.8)}
      {Ln(-s * 0.48, -s * 0.48, -s * 0.12, -s * 0.12, '#94a3b8', 0.9)}{Ln(s * 0.48, -s * 0.48, s * 0.12, -s * 0.12, '#94a3b8', 0.9)}
      {Ln(-s * 0.48, s * 0.48, -s * 0.12, s * 0.12, '#94a3b8', 0.9)}{Ln(s * 0.48, s * 0.48, s * 0.12, s * 0.12, '#94a3b8', 0.9)}
    </g>
  );
}

function compuertaRegulacion({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 46);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#94a3b8']} /></defs>
      {Rc(-a * 0.48, -b * 0.46, a * 0.96, b * 0.92, 2, g(id, 'c'), '#475569', 1.1)}
      {Array.from({ length: 4 }).map((_, i) => <g key={i}>{Rc(-a * 0.4, -b * 0.36 + i * (b * 0.2), a * 0.8, b * 0.12, 1, '#475569', NEGRO, 0.5)}</g>)}
      {Rc(a * 0.3, -b * 0.46, a * 0.16, b * 0.16, 1, '#1e293b', '#000', 0.6)}
      {Ln(-a * 0.48, 0, a * 0.48, 0, '#94a3b8', 0.5)}
    </g>
  );
}

function humidificador({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 70);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(x, y + b * 0.3, a, b * 0.7, 5, g(id, 'c'), '#64748b', 1.1)}
      {Rc(x + a * 0.08, y + b * 0.4, a * 0.3, b * 0.2, 2, '#0f172a', '#000', 0.8)}{Tx(x + a * 0.23, y + b * 0.55, b * 0.12, '50%', '#38bdf8')}
      {Ci(x + a * 0.5, y + b * 0.5, b * 0.1, '#22c55e', '#14532d', 0.7)}
      {/* lanza de vapor y nubes */}
      {Rc(x + a * 0.7, y + b * 0.1, a * 0.08, b * 0.22, 1, '#94a3b8', '#475569', 0.7)}
      {[0.55, 0.7, 0.85].map((k, i) => <path key={i} d={`M ${x + a * k} ${y + b * 0.1} q ${-a * 0.03} ${-b * 0.12} ${a * 0.03} ${-b * 0.2}`} fill="none" stroke="#7dd3fc" strokeWidth="2" strokeLinecap="round" opacity="0.8" />)}
      {Brillo(x, y + b * 0.3, a, b * 0.7, 5)}
    </g>
  );
}

function bateriaAgua({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 60);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="f" c={['#fde68a', '#d97706']} h /></defs>
      {Rc(x, y, a, b, 2, '#e2e8f0', '#64748b', 1.1)}
      {Array.from({ length: 18 }).map((_, i) => Rc(x + a * 0.06 + i * ((a * 0.88) / 18), y + b * 0.08, (a * 0.88) / 18 - 0.8, b * 0.84, 0, g(id, 'f'), 'none', 0))}
      {[0.3, 0.5, 0.7].map((k, i) => Ln(x + a * 0.04, y + b * k, x + a * 0.96, y + b * k, '#b45309', 1.4))}
      {Ci(x + a * 0.02, y + b * 0.3, b * 0.06, '#ef4444', '#7f1d1d', 0.7)}{Ci(x + a * 0.98, y + b * 0.7, b * 0.06, '#3b82f6', '#1e3a8a', 0.7)}
    </g>
  );
}

function filtroAire({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 46);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#94a3b8']} /></defs>
      {Rc(x, y, a, b, 2, g(id, 'c'), '#475569', 1.1)}
      <polyline fill="#f8fafc" stroke="#64748b" strokeWidth="0.9"
        points={Array.from({ length: 21 }).map((_, i) => `${x + a * 0.04 + i * ((a * 0.92) / 20)},${i % 2 ? y + b * 0.12 : y + b * 0.88}`).join(' ')} />
    </g>
  );
}

function termostato({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 8, g(id, 'c'), '#94a3b8', 1.1)}
      {Ci(0, 0, s * 0.34, '#0f172a', '#334155', 1)}
      {Tx(0, s * 0.07, s * 0.24, '21°', '#38bdf8')}
      {Rc(-s * 0.1, s * 0.26, s * 0.2, s * 0.05, 2, '#64748b', 'none', 0)}
    </g>
  );
}

function sondaHumedad({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} /></defs>
      {Rc(-s * 0.44, -s * 0.44, s * 0.88, s * 0.88, 8, g(id, 'c'), '#94a3b8', 1.1)}
      {Rc(-s * 0.3, -s * 0.34, s * 0.6, s * 0.3, 3, '#0f172a', 'none', 0)}{Tx(0, -s * 0.1, s * 0.18, '55%', '#7dd3fc')}
      <path d={`M 0 ${s * 0.08} q ${s * 0.16} ${s * 0.2} 0 ${s * 0.3} q ${-s * 0.16} ${-s * 0.1} 0 ${-s * 0.3} z`} fill="#38bdf8" stroke="#0369a1" strokeWidth="0.9" />
    </g>
  );
}

// ── Solar ───────────────────────────────────────────────────────────────
function optimizador({ id, W, H }, o = {}) {
  const a = Math.min(W * 0.96, 90); const b = Math.min(H * 0.96, 70);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={[o.c1 || '#475569', o.c2 || '#1e293b']} /></defs>
      {Rc(x, y, a, b, 5, g(id, 'c'), NEGRO, 1.1)}
      {Rc(x + a * 0.1, y + b * 0.18, a * 0.8, b * 0.3, 2, o.placa || '#f97316', '#7c2d12', 0.8)}
      {Tx(0, y + b * 0.4, b * 0.2, o.rotulo || 'OPT', '#ffffff')}
      {Ln(x - 6, 0, x, 0, '#dc2626', 2.4)}{Ln(x + a, 0, x + a + 6, 0, '#0f172a', 2.4)}
      {Tx(x + a * 0.2, y + b * 0.85, b * 0.12, '+', '#fca5a5')}{Tx(x + a * 0.8, y + b * 0.85, b * 0.12, '-', '#94a3b8')}
      {Brillo(x, y, a, b, 5)}
    </g>
  );
}
const microinversor = (p) => optimizador(p, { c1: '#e2e8f0', c2: '#94a3b8', placa: '#2563eb', rotulo: 'µINV' });
const reguladorMppt = (p) => optimizador(p, { c1: '#fde68a', c2: '#d97706', placa: '#0f172a', rotulo: 'MPPT' });

function estructuraSolar({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 40);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#94a3b8']} /></defs>
      {Rc(-a * 0.48, -b * 0.3, a * 0.96, b * 0.18, 1, g(id, 'c'), '#475569', 0.9)}{Rc(-a * 0.48, b * 0.12, a * 0.96, b * 0.18, 1, g(id, 'c'), '#475569', 0.9)}
      {[-0.4, -0.1, 0.2, 0.46].map((k, i) => Rc(a * k - 2, -b * 0.4, 4, b * 0.8, 1, '#64748b', '#334155', 0.7))}
      {[-0.4, -0.1, 0.2, 0.46].map((k, i) => Tornillo(a * k, -b * 0.21, 1.8))}
    </g>
  );
}

function pararrayos({ id, W, H }) {
  const a = Math.min(W, 50); const b = Math.min(H, 100);
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#e2e8f0', '#64748b']} h /></defs>
      {Rc(-a * 0.06, -b * 0.32, a * 0.12, b * 0.72, 1, g(id, 'c'), '#334155', 0.8)}
      <polygon points={`${-a * 0.06},${-b * 0.32} ${a * 0.06},${-b * 0.32} 0,${-b * 0.5}`} fill="#cbd5e1" stroke="#334155" strokeWidth="0.8" />
      {Ci(0, -b * 0.18, a * 0.18, '#94a3b8', '#334155', 0.8)}
      <path d={`M ${a * 0.12} ${-b * 0.36} l ${-a * 0.12} ${b * 0.1} l ${a * 0.08} 0 l ${-a * 0.1} ${b * 0.1}`} fill="none" stroke="#facc15" strokeWidth="1.6" />
      {Rc(-a * 0.2, b * 0.4, a * 0.4, b * 0.08, 1, '#475569', NEGRO, 0.7)}
    </g>
  );
}

function cadenaFV({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 60);
  const x = -a / 2; const y = -b / 2; const n = 4;
  return (
    <g>
      <defs><Lin id={id} n="p" c={['#1e40af', '#172554']} /></defs>
      {Array.from({ length: n }).map((_, i) => {
        const px = x + i * (a / n);
        return (
          <g key={i}>
            {Rc(px + 1, y, a / n - 2, b, 1.5, '#e2e8f0', '#64748b', 1)}
            {Rc(px + 3, y + 2, a / n - 6, b - 4, 1, g(id, 'p'), '#0f172a', 0.6)}
            {Array.from({ length: 5 }).map((__, j) => Ln(px + 3 + (j + 1) * ((a / n - 6) / 6), y + 2, px + 3 + (j + 1) * ((a / n - 6) / 6), y + b - 2, '#60a5fa', 0.5, { opacity: 0.8 }))}
            {Array.from({ length: 5 }).map((__, j) => Ln(px + 3, y + 2 + (j + 1) * ((b - 4) / 6), px + a / n - 3, y + 2 + (j + 1) * ((b - 4) / 6), '#60a5fa', 0.5, { opacity: 0.8 }))}
          </g>
        );
      })}
      {Ln(x, y + b * 0.5, x - 4, y + b * 0.5, '#dc2626', 1.4)}{Ln(x + a, y + b * 0.5, x + a + 4, y + b * 0.5, '#0f172a', 1.4)}
    </g>
  );
}

// ── Mapa tipo → dibujo realista ─────────────────────────────────────────
export const MAPA = {
  // aparamenta
  magnetotermico, diferencial, fusible, contactor, guardamotor,
  rele_termico: releTermico, seccionador: seccionadorSimple, interruptor_seccionador: interruptorSeccionador,
  spd_transitorias: spd, spd_dc_solar: spd, rele_sobretension: releSobretension, variador, automata,
  temporizador, pulsador, conmutador,
  // electricidad
  contador_kwh: contador, contador_produccion: (p) => contador(p, { lcd: '045210' }), transformador, motor_trifasico: motor3, motor_monofasico: motor1,
  lampara: punto_luz, enchufe_schuko: enchufe, caja_registro: cajaRegistro, bandeja_portacables: bandeja,
  cuadro_secundario: cuadroSecundario, cgp, regleta_bornas: regleta, pica_tierra: picaTierra,
  transformador_intensidad: trafoIntensidad, analizador_red: analizador, voltimetro, amperimetro,
  cargador_ve: cargadorVE, sai_ups: sai, sensor_presencia: sensorPresencia,
  // hidráulica, calefacción, ACS
  caldera, caldera_biomasa: calderaBiomasa, aerotermia, radiador, toallero_electrico: toallero, colector_suelo_radiante: colector,
  intercambiador_placas: intercambiador, acumulador_acs: acumulador, deposito_inercia: inercia, interacumulador_solar: interacumulador,
  deposito_agua: depositoAgua, termo_electrico: termo, captador_solar_termico: captadorSolarTermico, calentador_gas: calentadorGas,
  vaso_expansion: vasoExpansion, bomba_circuladora: bombaCirculadora, bomba_recirculacion: bombaRecirculacion,
  valvula_3_vias: valvula3, valvula_zona: valvulaZona, valvula_retencion: valvulaRetencion, valvula_seguridad_hidr: valvulaSeguridadHidr,
  valvula_termostatica: valvulaTermostatica, valvula_esfera: valvulaEsfera,
  manometro, termometro_hidr: termometro, filtro_agua: filtroAgua, purgador_aire: purgador, contador_agua: contadorAgua,
  grupo_presion: grupoPresion, descalcificador,
  // clima y conductos
  difusor_4_vias: difusor4vias, compuerta_regulacion: compuertaRegulacion, humidificador, bateria_calor: bateriaAgua,
  filtro_aire: filtroAire, termostato_ambiente: termostato, sonda_humedad: sondaHumedad,
  // solar
  caja_cadenas: cajaCadenas, optimizador_solar: optimizador, microinversor, regulador_mppt: reguladorMppt,
  estructura_solar: estructuraSolar, pararrayos, seccionador_dc_solar: seccionadorSimple, cadena_fv: cadenaFV,
};


// ── Solar y otros que seguían siendo una caja ───────────────────────────
function panelSolar({ id, W, H }) {
  const a = Math.min(W * 0.96, 70); const b = Math.min(H * 0.98, 100);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="p" c={['#1d4ed8', '#1e3a8a', '#172554']} /></defs>
      {Rc(x, y, a, b, 3, '#e2e8f0', '#64748b', 1.2)}
      {Rc(x + a * 0.05, y + b * 0.04, a * 0.9, b * 0.92, 1.5, g(id, 'p'), '#0f172a', 0.8)}
      {Array.from({ length: 5 }).map((_, i) => Ln(x + a * 0.05 + (i + 1) * (a * 0.9 / 6), y + b * 0.04, x + a * 0.05 + (i + 1) * (a * 0.9 / 6), y + b * 0.96, '#93c5fd', 0.6, { opacity: 0.75 }))}
      {Array.from({ length: 9 }).map((_, i) => Ln(x + a * 0.05, y + b * 0.04 + (i + 1) * (b * 0.92 / 10), x + a * 0.95, y + b * 0.04 + (i + 1) * (b * 0.92 / 10), '#93c5fd', 0.6, { opacity: 0.75 }))}
      <polygon points={`${x + a * 0.05},${y + b * 0.04} ${x + a * 0.6},${y + b * 0.04} ${x + a * 0.05},${y + b * 0.5}`} fill="#ffffff" opacity="0.14" stroke="none" />
    </g>
  );
}

function inversorSolar({ id, W, H }) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.98, 80);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#ffffff', '#cbd5e1']} h /><Lin id={id} n="a" c={['#94a3b8', '#475569']} /></defs>
      {Rc(x, y, a, b, 6, g(id, 'c'), '#64748b', 1.2)}
      {Rc(x + a * 0.08, y + b * 0.1, a * 0.5, b * 0.34, 2, '#0f172a', '#000', 0.8)}{Tx(x + a * 0.33, y + b * 0.34, b * 0.2, '5.0 kW', '#4ade80')}
      {[0, 1, 2].map((i) => <g key={i}>{Ci(x + a * 0.7 + i * a * 0.08, y + b * 0.22, b * 0.04, ['#22c55e', '#f59e0b', '#ef4444'][i], 'none', 0)}</g>)}
      {Array.from({ length: 9 }).map((_, i) => Rc(x + a * 0.06 + i * (a * 0.88 / 9), y + b * 0.56, a * 0.88 / 9 - 1.8, b * 0.38, 0.8, g(id, 'a'), '#334155', 0.5))}
      {Tx(x + a * 0.12, y + b * 0.5, b * 0.09, 'SOLAR  DC/AC', '#475569', 'start')}
      {Brillo(x, y, a, b, 6)}
    </g>
  );
}

function bateriaSolar({ id, W, H }) {
  const a = Math.min(W * 0.96, 100); const b = Math.min(H * 0.98, 70);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#334155', '#0f172a']} /></defs>
      {Rc(x, y + b * 0.1, a, b * 0.9, 4, g(id, 'c'), NEGRO, 1.2)}
      {Rc(x + a * 0.12, y, a * 0.16, b * 0.12, 1, '#dc2626', '#7f1d1d', 0.7)}{Rc(x + a * 0.72, y, a * 0.16, b * 0.12, 1, '#94a3b8', '#334155', 0.7)}
      {Rc(x + a * 0.08, y + b * 0.24, a * 0.84, b * 0.3, 2, '#052e16', '#14532d', 0.8)}
      {[0, 1, 2, 3, 4].map((i) => Rc(x + a * 0.12 + i * (a * 0.15), y + b * 0.3, a * 0.12, b * 0.18, 1, i < 4 ? '#22c55e' : '#365314', 'none', 0))}
      {Tx(0, y + b * 0.8, b * 0.16, 'Li-ion 48V', '#94a3b8')}
      {Brillo(x, y + b * 0.1, a, b * 0.9, 4)}
    </g>
  );
}

function luminaria({ id, W, H }) {
  const a = Math.min(W, 100); const b = Math.min(H, 36);
  const x = -a / 2; const y = -b / 2;
  return (
    <g>
      <defs><Lin id={id} n="c" c={['#fef9c3', '#fde047']} /></defs>
      {Rc(x, y, a, b, 3, '#e2e8f0', '#64748b', 1.1)}
      {Rc(x + a * 0.04, y + b * 0.16, a * 0.92, b * 0.68, 2, g(id, 'c'), '#ca8a04', 0.8)}
      {Rc(x + a * 0.1, y + b * 0.36, a * 0.8, b * 0.28, 2, '#ffffff', 'none', 0)}
      {[0, 1].map((i) => Ci(x + a * 0.02 + i * a * 0.96, 0, b * 0.1, '#94a3b8', '#334155', 0.6))}
    </g>
  );
}

function cableado({ id, W, H }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      {[['#dc2626', -0.2, -0.1], ['#0f172a', 0, 0], ['#2563eb', 0.2, -0.1], ['#16a34a', 0.1, 0.18], ['#facc15', -0.12, 0.2]].map(([c, a, b], i) => (
        <g key={i}>{Ci(a * s, b * s, s * 0.17, c, '#0f172a', 0.8)}{Ci(a * s, b * s, s * 0.08, '#fbbf24', '#78350f', 0.5)}</g>
      ))}
      {Ci(0, 0, s * 0.45, 'none', '#475569', 1.2)}
    </g>
  );
}

const MAPA_2 = {
  panel_solar: panelSolar, inversor_solar: inversorSolar, bateria_solar: bateriaSolar,
  cuadro_solar: (p) => armario(p, { c1: '#bfdbfe', c2: '#2563eb', puerta: '#93c5fd', rotulo: 'FV', filas: 2, modulos: 6, rayo: true }),
  contador_bidireccional: (p) => contador(p, { lcd: '-/+ 0412' }),
  luminaria, cableado, toma_corriente: enchufe, interruptor: conmutador,
};
Object.assign(MAPA, MAPA_2);

export const MAPA_PLUS = {};
export const TIPOS_REALISTAS = Object.keys(MAPA);

/** Envuelve un dibujo realista: lado mayor = 100 unidades, escalado al tamaño (px) del elemento. */
export function envolverRealista(fn, w, h, id, datos) {
  const mayor = Math.max(w, h);
  const k = mayor / 100;
  const W = (100 * w) / mayor;
  const H = (100 * h) / mayor;
  const safeId = String(id).replace(/[^a-zA-Z0-9]/g, '') || 'r';
  return (
    <g transform={`scale(${k})`} strokeLinejoin="round" stroke="none" className="sr-real">
      <style>{'.sr-real *{vector-effect:non-scaling-stroke}'}</style>
      {fn({ id: `r${safeId}`, W, H, datos: datos || {} })}
    </g>
  );
}

/** Dibujo realista del tipo, ajustado al ancho x alto (px) del elemento. */
export function dibujarRealista(tipo, w, h, id, datos) {
  const fn = MAPA[tipo] || MAPA_PLUS[tipo];
  if (!fn) return null;
  return envolverRealista(fn, w, h, id, datos);
}
