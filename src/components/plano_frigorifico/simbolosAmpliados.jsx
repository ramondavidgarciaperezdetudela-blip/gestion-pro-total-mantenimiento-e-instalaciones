// Dibujos realistas de los equipos añadidos al catálogo (planoCatalogoAmpliado.js).
// Reutilizan los de las familias existentes con otro tamaño/colores, y dibujan a mano los que no tenían familia.
import React from 'react';
import { NEGRO, g, Lin, Rad, Rc, Ci, Ln, Tx, Brillo, armario, moduloDin, valvula, bomba, deposito, caldera, contador, MAPA, MAPA_PLUS } from './simbolosRealistas';
import { Cu, Fan, Etiqueta, Cil, CilV, Tubo, Aletas, dim, unidadExterior, evaporador, ventiladorAxial, rejillaAire, compresor, bocaAire, MAPA_FRIO } from './simbolosRealistasFrio';


// Evaporador tipo zapatilla: plano, ancho y poco fondo, con los ventiladores en fila y la bandeja de desagüe.
function evaporadorZapatilla({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  const n = 3;
  return (
    <g>
      {Rc(x + a * 0.12, y, 2.4, b * 0.2, 0.5, '#94a3b8', NEGRO, 0.5)}{Rc(x + a * 0.84, y, 2.4, b * 0.2, 0.5, '#94a3b8', NEGRO, 0.5)}
      {Cu(id, 'z', x, y + b * 0.18, a, b * 0.62, 4, ['#ffffff', '#cbd5e1'])}
      {Rc(x + a * 0.03, y + b * 0.62, a * 0.94, b * 0.13, 1.5, '#e2e8f0', '#94a3b8', 0.6)}{Aletas(x + a * 0.04, y + b * 0.635, a * 0.92, b * 0.1, 40, '#94a3b8')}
      {Array.from({ length: n }).map((_, i) => <g key={i}>{Fan(x + (a * (i + 0.5)) / n, y + b * 0.4, Math.min((a / n) * 0.4, b * 0.2))}</g>)}
      {Rc(x + a * 0.02, y + b * 0.8, a * 0.96, b * 0.06, 1, '#9ca3af', '#475569', 0.6)}
      {Tubo(x + a * 0.94, y + b * 0.86, x + a * 0.94, y + b * 0.99, '#9ca3af', 2.2)}
      {Etiqueta(x + a * 0.4, y + b * 0.2, a * 0.2, b * 0.08, 'ZAPATILLA', 4)}{Brillo(x, y + b * 0.18, a, b * 0.62, 4)}
    </g>
  );
}

const si = (d, k, def) => String(d?.[k] ?? def) === 'Sí';
// Puerta de cámara frigorífica en planta: hoja de panel sándwich igual que las paredes de la cámara (blanco con canto azul),
// con su tipo, rampa, hacha de seguridad, cuadro, extractor de calor y sondas.
function puertaCamara({ W, H, datos }) {
  const a = Math.min(W * 0.97, 100), b = Math.min(H * 0.97, 100), x = -a / 2, y = -b / 2;
  const tipo = String(datos?.tipo_puerta || 'Pivotante sin rampa');
  const corredera = /corredera/i.test(tipo), rampa = /con rampa/i.test(tipo);
  const izq = /izquierda/i.test(String(datos?.apertura || 'Derecha'));
  const dentro = /dentro/i.test(String(datos?.sentido || 'Hacia fuera'));
  const dir = dentro ? 1 : -1;                         // -1: la hoja gira hacia arriba (fuera del plano de la pared)
  const bis = izq ? x + 3 : x + a - 3;
  const sx = izq ? 1 : -1;
  const hojaL = a - 8;
  return (
    <g>
      {/* hueco en el panel de la pared */}
      {Rc(x, y + b * 0.25, a, b * 0.5, 0.5, '#f1f5f9', '#3b82f6', 1.4)}
      {Rc(x - 1, y + b * 0.12, 4, b * 0.76, 1, '#64748b', NEGRO, 0.7)}{Rc(x + a - 3, y + b * 0.12, 4, b * 0.76, 1, '#64748b', NEGRO, 0.7)}
      {corredera ? (
        <g>
          {Rc(x - a * 0.02, y + b * 0.02, a * 1.04, b * 0.07, 1, '#94a3b8', '#334155', 0.7)}
          {Rc(x + (izq ? a * 0.45 : 4), y + b * (dentro ? 0.62 : 0.14), hojaL * 0.78, b * 0.22, 1, '#ffffff', '#3b82f6', 1.4)}
          <path d={`M ${x + a * 0.3} ${y + b * 0.5} h ${a * 0.4}`} stroke="#2563eb" strokeWidth="1.2" fill="none" />
        </g>
      ) : (
        <g>
          <path d={`M ${bis} ${y + b * 0.5} A ${hojaL} ${hojaL} 0 0 ${izq ? (dentro ? 0 : 1) : (dentro ? 1 : 0)} ${bis + sx * hojaL} ${y + b * 0.5}`} fill="none" stroke="#64748b" strokeWidth="0.9" strokeDasharray="3 2" />
          {Rc(bis - 1.6, y + b * 0.5 + (dentro ? 0 : -hojaL), 3.2, hojaL, 0.8, '#ffffff', '#3b82f6', 1.4)}
          {Ci(bis, y + b * 0.5, 1.8, '#475569', NEGRO, 0.5)}
        </g>
      )}
      {rampa && (() => {
        // La rampa va por fuera de la cámara (arriba en el símbolo) salvo que se pida por dentro, sea cual sea el sentido de la hoja.
        const lado = /dentro/i.test(String(datos?.rampa_lado || 'Fuera de la cámara')) ? 1 : -1;
        const largo = b * 0.4 * Math.min(3, Math.max(0.3, (Number(datos?.rampa_largo_cm) || 100) / 100));
        const y0 = lado < 0 ? y + b * 0.25 : y + b * 0.75, y1 = y0 + lado * largo;
        return (
          <g data-prueba="rampa-puerta" data-lado={lado < 0 ? 'fuera' : 'dentro'}>
            <path d={`M ${x + 2} ${y0} L ${x + a - 2} ${y0} L ${x + a + 6} ${y1} L ${x - 6} ${y1} Z`} fill="#fbbf24" stroke="#92400e" strokeWidth="0.9" />
            {[0.2, 0.4, 0.6, 0.8].map((t) => Ln(x + a * t, y0 + lado * 0.5, x + a * t + (t - 0.5) * 8, y1 - lado * 0.5, '#92400e', 0.8))}
          </g>
        );
      })()}
      {si(datos, 'hacha_seguridad', 'Sí') && <g>{Ci(izq ? x + a - 8 : x + 8, y + b * 0.5, 3.2, '#dc2626', '#7f1d1d', 0.8)}{Tx(izq ? x + a - 8 : x + 8, y + b * 0.5 + 1.2, 3.6, 'H', '#fff')}</g>}
      {si(datos, 'cuadro_electrico', 'No') && <g>{Rc(izq ? x + a + 4 : x - 14, y + b * 0.1, 10, 12, 1, '#fde047', '#713f12', 0.8)}{Tx(izq ? x + a + 9 : x - 9, y + b * 0.1 + 8, 5, 'Q', '#713f12')}</g>}
      {si(datos, 'extractor_calor', 'No') && <g>{Rc(x + a * 0.3, y - 5, a * 0.4, 6, 1, '#fb923c', '#7c2d12', 0.8)}{Tx(x + a * 0.5, y - 0.8, 3.8, 'EC', '#431407')}</g>}
      {si(datos, 'sonda_ambiente', 'Sí') && <g>{Ci(x + a * 0.5, y + b * (dentro ? 0.95 : 0.05), 2.8, '#22c55e', '#14532d', 0.8)}{Tx(x + a * 0.5, y + b * (dentro ? 0.95 : 0.05) + 1.2, 3.4, 'S', '#fff')}</g>}
      {si(datos, 'sonda_desescarche', 'No') && <g>{Ci(x + a * 0.2, y + b * (dentro ? 0.95 : 0.05), 2.8, '#16a34a', '#14532d', 0.8)}{Tx(x + a * 0.2, y + b * (dentro ? 0.95 : 0.05) + 1.2, 3.4, 'D', '#fff')}</g>}
      {si(datos, 'sonda_producto', 'No') && <g>{Ci(x + a * 0.8, y + b * (dentro ? 0.95 : 0.05), 2.8, '#15803d', '#14532d', 0.8)}{Tx(x + a * 0.8, y + b * (dentro ? 0.95 : 0.05) + 1.2, 3.4, 'P', '#fff')}</g>}
    </g>
  );
}

const R = (k) => (p) => (MAPA[k] || MAPA_PLUS[k])(p);

// ── Conductos ──
function conducto({ id, W, H }, o = {}) {
  const [a, b, x, y] = dim({ W, H });
  const f = o.forma;
  if (f === 'circular' || f === 'flexible') {
    return (
      <g>
        {CilV(id, 'c', x + 2, y + b * 0.1, a - 4, b * 0.8, ['#e5e7eb', '#9ca3af', '#6b7280'].reverse(), '#475569')}
        {Array.from({ length: f === 'flexible' ? 22 : 6 }).map((_, i) => <line key={i} x1={x + 4 + ((a - 8) * (i + 0.5)) / (f === 'flexible' ? 22 : 6)} y1={y + b * 0.1} x2={x + 4 + ((a - 8) * (i + 0.5)) / (f === 'flexible' ? 22 : 6)} y2={y + b * 0.9} stroke={f === 'flexible' ? '#334155' : '#94a3b8'} strokeWidth={f === 'flexible' ? 1.4 : 0.9} />)}
        {f === 'circular' && <g>{Rc(x, y + b * 0.04, 4, b * 0.92, 1, '#94a3b8', NEGRO, 0.6)}{Rc(x + a - 4, y + b * 0.04, 4, b * 0.92, 1, '#94a3b8', NEGRO, 0.6)}</g>}
      </g>
    );
  }
  if (f === 'codo') {
    return (
      <g>
        <path d={`M ${x + a * 0.1} ${y} h ${a * 0.34} v ${b * 0.5} h ${a * 0.46} v ${b * 0.34} h ${-a * 0.8} z`} fill="#cbd5e1" stroke="#475569" strokeWidth="1.1" />
        <path d={`M ${x + a * 0.44} ${y + b * 0.5} L ${x + a * 0.9} ${y + b * 0.5}`} stroke="#64748b" strokeWidth="0.8" />
        {Rc(x + a * 0.06, y - 1, a * 0.42, 5, 1, '#94a3b8', NEGRO, 0.6)}{Rc(x + a * 0.86, y + b * 0.46, 5, b * 0.42, 1, '#94a3b8', NEGRO, 0.6)}
      </g>
    );
  }
  if (f === 'te') {
    return (
      <g>
        <path d={`M ${x} ${y + b * 0.5} h ${a} v ${b * 0.4} h ${-a} z M ${x + a * 0.34} ${y + b * 0.5} v ${-b * 0.5} h ${a * 0.32} v ${b * 0.5}`} fill="#cbd5e1" stroke="#475569" strokeWidth="1.1" />
        {Rc(x - 1, y + b * 0.46, 5, b * 0.48, 1, '#94a3b8', NEGRO, 0.6)}{Rc(x + a - 4, y + b * 0.46, 5, b * 0.48, 1, '#94a3b8', NEGRO, 0.6)}{Rc(x + a * 0.32, y - 1, a * 0.36, 5, 1, '#94a3b8', NEGRO, 0.6)}
      </g>
    );
  }
  if (f === 'reduccion') {
    return (
      <g>
        <path d={`M ${x} ${y + b * 0.08} L ${x + a} ${y + b * 0.3} L ${x + a} ${y + b * 0.7} L ${x} ${y + b * 0.92} z`} fill="#cbd5e1" stroke="#475569" strokeWidth="1.1" />
        {Rc(x - 1, y + b * 0.04, 5, b * 0.92, 1, '#94a3b8', NEGRO, 0.6)}{Rc(x + a - 4, y + b * 0.26, 5, b * 0.48, 1, '#94a3b8', NEGRO, 0.6)}
      </g>
    );
  }
  return (
    <g>
      {Cu(id, 'c', x + 3, y + b * 0.1, a - 6, b * 0.8, 1.5, ['#e5e7eb', '#9ca3af'], false, '#475569')}
      {Rc(x, y + b * 0.04, 6, b * 0.92, 1, '#94a3b8', NEGRO, 0.7)}{Rc(x + a - 6, y + b * 0.04, 6, b * 0.92, 1, '#94a3b8', NEGRO, 0.7)}
      {[0.3, 0.55, 0.8].map((k) => Ln(x + a * k, y + b * 0.1, x + a * k, y + b * 0.9, '#cbd5e1', 0.8))}
      <path d={`M ${x + a * 0.3} ${y + b * 0.5} h ${a * 0.4} l -4 -3 m 4 3 l -4 3`} stroke="#2563eb" strokeWidth="1.3" fill="none" />
    </g>
  );
}

// ── Electricidad / aparamenta ──
function panelLed({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 3, ['#f1f5f9', '#94a3b8'], false, '#64748b', 1.2)}
      <defs><Rad id={id} n="l" c={['#ffffff', '#fef9c3', '#fde68a']} /></defs>
      {Rc(x + a * 0.07, y + b * 0.07, a * 0.86, b * 0.86, 2, g(id, 'l'), '#ca8a04', 0.7)}
      {[0.33, 0.66].map((k) => <g key={k}>{Ln(x + a * 0.07, y + b * k, x + a * 0.93, y + b * k, '#fde047', 0.6)}{Ln(x + a * k, y + b * 0.07, x + a * k, y + b * 0.93, '#fde047', 0.6)}</g>)}
    </g>
  );
}
function pilotoLuminoso({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.97, '#475569', NEGRO, 1)}
      <defs><Rad id={id} n="p" c={['#bbf7d0', '#22c55e', '#14532d']} /></defs>
      {Ci(0, 0, r * 0.7, g(id, 'p'), '#14532d', 0.9)}{Ci(-r * 0.2, -r * 0.22, r * 0.18, '#ffffff', 'none', 0)}
      {Rc(-r * 0.2, r * 0.74, r * 0.4, r * 0.2, 1, '#94a3b8', NEGRO, 0.5)}
    </g>
  );
}

// ── Hidráulica / calefacción ──
function bombaSumergible({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {CilV(id, 'c', x + a * 0.2, y + b * 0.18, a * 0.6, b * 0.72, ['#94a3b8', '#e2e8f0', '#475569'], '#334155')}
      {Rc(x + a * 0.26, y + b * 0.78, a * 0.48, b * 0.12, 1, '#1e293b', NEGRO, 0.7)}{Aletas(x + a * 0.28, y + b * 0.8, a * 0.44, b * 0.08, 6, '#475569')}
      {Tubo(0, y + b * 0.18, 0, y, '#475569', 4)}{Tubo(0, y, a * 0.4, y, '#475569', 4)}
      <path d={`M ${a * 0.1} ${y + b * 0.02} q ${a * 0.2} ${-b * 0.02} ${a * 0.3} 0`} stroke="#0ea5e9" strokeWidth="1" fill="none" />
    </g>
  );
}
function manguito({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y + b * 0.1, 5, b * 0.8, 1, '#94a3b8', NEGRO, 0.7)}{Rc(x + a - 5, y + b * 0.1, 5, b * 0.8, 1, '#94a3b8', NEGRO, 0.7)}
      {Cil(id, 'm', x + 5, y + b * 0.2, a - 10, b * 0.6, ['#4b5563', '#111827'], '#000')}
      {[0.25, 0.4, 0.55, 0.7].map((k) => <ellipse key={k} cx={x + a * k} cy={0} rx={2} ry={b * 0.34} fill="none" stroke="#6b7280" strokeWidth="1.2" />)}
    </g>
  );
}
function sondaAgua({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x + a * 0.2, y + b * 0.06, a * 0.6, b * 0.3, 2, '#1e293b', NEGRO, 0.7)}
      {Rc(x + a * 0.3, y + b * 0.36, a * 0.4, b * 0.1, 1, '#b45309', '#451a03', 0.6)}
      {Rc(x + a * 0.4, y + b * 0.46, a * 0.2, b * 0.5, a * 0.1, '#e5e7eb', '#475569', 0.8)}
      {Ci(x + a * 0.5, y + b * 0.2, 1.8, '#22c55e', 'none', 0)}
    </g>
  );
}
function quemador({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.04, y + b * 0.16, a * 0.64, b * 0.68, 6, ['#dbeafe', '#3b82f6', '#1e3a8a'], false, '#172554')}
      {Rc(x + a * 0.68, y + b * 0.3, a * 0.28, b * 0.4, 2, '#475569', NEGRO, 0.8)}{Rc(x + a * 0.94, y + b * 0.38, a * 0.06, b * 0.24, 1, '#cbd5e1', NEGRO, 0.5)}
      {Rc(x + a * 0.2, y + b * 0.04, a * 0.22, b * 0.16, 2, '#111827', NEGRO, 0.7)}{Ci(x + a * 0.5, y + b * 0.5, b * 0.12, '#ef4444', '#7f1d1d', 0.7)}
      {Brillo(x + a * 0.04, y + b * 0.16, a * 0.64, b * 0.68, 6)}
    </g>
  );
}
function salidaHumos({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.97, '#9ca3af', '#374151', 1.2)}
      <defs><Rad id={id} n="h" c={['#374151', '#0f172a']} /></defs>
      {Ci(0, 0, r * 0.7, g(id, 'h'), NEGRO, 1)}{Ci(0, 0, r * 0.82, 'none', '#6b7280', 0.6)}
      {[0, 90, 180, 270].map((t) => <circle key={t} cx={Math.cos((t * Math.PI) / 180) * r * 0.9} cy={Math.sin((t * Math.PI) / 180) * r * 0.9} r={1.4} fill="#374151" />)}
    </g>
  );
}
function estufaPellets({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x + a * 0.1, y, a * 0.8, b, 4, ['#57534e', '#1c1917'], true, '#000')}
      {Rc(x + a * 0.2, y + b * 0.32, a * 0.6, b * 0.42, 3, '#0f172a', '#000', 0.8)}
      <path d={`M 0 ${y + b * 0.68} q ${-a * 0.1} ${-b * 0.16} 0 ${-b * 0.28} q ${a * 0.1} ${b * 0.12} 0 ${b * 0.28}`} fill="#f97316" stroke="#c2410c" strokeWidth="0.6" />
      {Rc(x + a * 0.2, y + b * 0.08, a * 0.6, b * 0.14, 2, '#111827', NEGRO, 0.6)}{Tx(0, y + b * 0.19, 6, '22°', '#f97316')}
      {Brillo(x + a * 0.1, y, a * 0.8, b, 4)}
    </g>
  );
}
function depositoGasoil({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cil(id, 'c', x + a * 0.04, y + b * 0.18, a * 0.92, b * 0.62, ['#e7e5e4', '#a8a29e', '#44403c'], '#292524')}
      {[0.2, 0.8].map((k) => Rc(x + a * k, y + b * 0.8, a * 0.06, b * 0.16, 1, '#44403c', NEGRO, 0.6))}
      {Rc(x + a * 0.44, y + b * 0.08, a * 0.12, b * 0.12, 1, '#d97706', '#78350f', 0.7)}
      {Rc(x + a * 0.28, y + b * 0.38, a * 0.44, b * 0.2, 1, '#fef3c7', '#78350f', 0.6)}{Tx(0, y + b * 0.54, b * 0.14, 'GASÓLEO', '#78350f')}
    </g>
  );
}

// ── Seguridad ──
function rociador({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.96, '#e5e7eb', '#475569', 1)}
      {Ci(0, 0, r * 0.62, '#cbd5e1', '#475569', 0.8)}
      {Ci(0, 0, r * 0.14, '#ef4444', '#7f1d1d', 0.7)}
      {[0, 60, 120, 180, 240, 300].map((t) => <line key={t} x1={0} y1={0} x2={Math.cos((t * Math.PI) / 180) * r * 0.6} y2={Math.sin((t * Math.PI) / 180) * r * 0.6} stroke="#64748b" strokeWidth="1.2" />)}
    </g>
  );
}
function bie({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 3, ['#fca5a5', '#dc2626', '#7f1d1d'], false, '#450a0a', 1.2)}
      {Rc(x + a * 0.06, y + b * 0.12, a * 0.88, b * 0.76, 2, '#b91c1c', '#7f1d1d', 0.7)}
      {Ci(x + a * 0.3, 0, b * 0.3, '#fecaca', '#7f1d1d', 0.9)}{Ci(x + a * 0.3, 0, b * 0.18, '#dc2626', '#7f1d1d', 0.7)}
      {Rc(x + a * 0.55, y + b * 0.3, a * 0.34, b * 0.4, 2, '#f8fafc', '#94a3b8', 0.7)}{Tx(x + a * 0.72, y + b * 0.58, Math.min(9, b * 0.28), 'BIE', '#b91c1c')}
    </g>
  );
}
function pulsadorAlarma({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Rc(-r, -r, 2 * r, 2 * r, r * 0.12, '#dc2626', '#7f1d1d', 1.1)}
      {Rc(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24, r * 0.08, '#fca5a5', '#7f1d1d', 0.7)}
      <path d={`M ${-r * 0.4} ${-r * 0.1} L ${r * 0.3} ${r * 0.2} M ${-r * 0.2} ${r * 0.3} L ${r * 0.4} ${-r * 0.3}`} stroke="#7f1d1d" strokeWidth="0.9" />
      {Tx(0, r * 0.92, r * 0.2, 'FUEGO', '#ffffff')}
    </g>
  );
}
function camaraCctv({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.96, '#e5e7eb', '#475569', 1)}
      <defs><Rad id={id} n="o" c={['#475569', '#0f172a', '#000000']} /></defs>
      {Ci(0, 0, r * 0.6, g(id, 'o'), NEGRO, 1)}{Ci(0, 0, r * 0.32, '#1e3a8a', '#000', 0.7)}{Ci(-r * 0.1, -r * 0.12, r * 0.1, '#93c5fd', 'none', 0)}
      {Ci(r * 0.78, -r * 0.5, 1.8, '#ef4444', 'none', 0)}
    </g>
  );
}
function duchaEmergencia({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.96, '#bbf7d0', '#15803d', 1.2)}
      {Ci(0, 0, r * 0.6, '#f8fafc', '#15803d', 0.9)}
      {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={Math.cos((i * Math.PI) / 6) * r * 0.4} cy={Math.sin((i * Math.PI) / 6) * r * 0.4} r={1.3} fill="#0284c7" />)}
      {Ci(r * 0.75, r * 0.75, r * 0.12, '#16a34a', '#14532d', 0.6)}
    </g>
  );
}

// ── Sanitarios (planta) ──
const porcelana = (id) => <defs><Lin id={id} n="p" c={['#ffffff', '#e2e8f0']} /></defs>;
function lavabo({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {porcelana(id)}
      {Rc(x, y, a, b, b * 0.2, g(id, 'p'), '#64748b', 1.2)}
      <ellipse cx="0" cy={y + b * 0.56} rx={a * 0.36} ry={b * 0.32} fill="#dbeafe" stroke="#94a3b8" strokeWidth="0.9" />
      {Ci(0, y + b * 0.6, 2, '#475569', NEGRO, 0.5)}
      {Rc(-a * 0.05, y + b * 0.06, a * 0.1, b * 0.18, 1.5, '#cbd5e1', '#475569', 0.8)}{Ci(-a * 0.2, y + b * 0.14, 2, '#94a3b8', '#334155', 0.6)}{Ci(a * 0.2, y + b * 0.14, 2, '#94a3b8', '#334155', 0.6)}
    </g>
  );
}
function inodoro({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {porcelana(id)}
      {Rc(x + a * 0.1, y, a * 0.8, b * 0.28, 4, g(id, 'p'), '#64748b', 1)}
      <path d={`M ${x + a * 0.08} ${y + b * 0.3} h ${a * 0.84} v ${b * 0.24} q 0 ${b * 0.44} ${-a * 0.42} ${b * 0.46} q ${-a * 0.42} ${-b * 0.02} ${-a * 0.42} ${-b * 0.46} z`} fill={g(id, 'p')} stroke="#64748b" strokeWidth="1.1" />
      <ellipse cx="0" cy={y + b * 0.6} rx={a * 0.28} ry={b * 0.24} fill="#bae6fd" stroke="#94a3b8" strokeWidth="0.8" />
      {Ci(a * 0.3, y + b * 0.14, 2.2, '#94a3b8', '#334155', 0.6)}
    </g>
  );
}
function ducha({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 3, '#e2e8f0', '#64748b', 1.3)}
      {Rc(x + a * 0.06, y + b * 0.06, a * 0.88, b * 0.88, 3, '#f8fafc', '#94a3b8', 0.7)}
      {Ci(0, 0, Math.min(a, b) * 0.06, '#475569', NEGRO, 0.6)}
      {[[-0.25, 0.25], [0.25, 0.25], [0, -0.3]].map(([i, j], k) => Ln(a * i, b * j, a * i + a * 0.1, b * j, '#94a3b8', 0.8))}
      {Ci(x + a * 0.14, y + b * 0.14, Math.min(a, b) * 0.07, '#cbd5e1', '#334155', 0.8)}
    </g>
  );
}
function fregadero({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Cu(id, 'c', x, y, a, b, 3, ['#f1f5f9', '#94a3b8'], false, '#475569', 1.2)}
      {[0.06, 0.52].map((k) => Rc(x + a * k, y + b * 0.14, a * 0.42, b * 0.72, 4, '#cbd5e1', '#475569', 0.8))}
      {[0.27, 0.73].map((k) => Ci(x + a * k, 0, 2.2, '#64748b', NEGRO, 0.5))}
      {Rc(-a * 0.04, y + b * 0.02, a * 0.08, b * 0.1, 1, '#94a3b8', '#334155', 0.6)}
    </g>
  );
}
function banera({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {porcelana(id)}
      {Rc(x, y, a, b, b * 0.3, g(id, 'p'), '#64748b', 1.3)}
      {Rc(x + a * 0.05, y + b * 0.12, a * 0.9, b * 0.76, b * 0.28, '#dbeafe', '#94a3b8', 0.9)}
      {Ci(x + a * 0.12, 0, 2.4, '#475569', NEGRO, 0.6)}{Rc(x + a * 0.9, y + b * 0.06, a * 0.06, b * 0.12, 1, '#94a3b8', '#334155', 0.6)}
    </g>
  );
}
function tomaAgua({ id, W, H }) {
  const [a, b] = dim({ W, H }); const r = Math.min(a, b) / 2;
  return (
    <g>
      {Ci(0, 0, r * 0.95, '#e2e8f0', '#475569', 1)}
      <defs><Lin id={id} n="l" c={['#fde68a', '#b45309']} /></defs>
      {Rc(-r * 0.14, -r * 0.7, r * 0.28, r * 0.9, 2, g(id, 'l'), '#451a03', 0.8)}
      {Rc(-r * 0.7, -r * 0.7, r * 1.4, r * 0.18, 2, '#2563eb', '#1e3a8a', 0.7)}
    </g>
  );
}
function arqueta({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 1, '#9ca3af', '#374151', 1.3)}
      {Rc(x + a * 0.12, y + b * 0.12, a * 0.76, b * 0.76, 1, '#4b5563', NEGRO, 0.8)}
      {Array.from({ length: 5 }).map((_, i) => Ln(x + a * 0.16, y + b * (0.24 + i * 0.13), x + a * 0.84, y + b * (0.24 + i * 0.13), '#9ca3af', 1.6))}
    </g>
  );
}
function sifon({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      <path d={`M ${x + a * 0.2} ${y} v ${b * 0.5} a ${a * 0.3} ${a * 0.3} 0 0 0 ${a * 0.6} 0 v ${-b * 0.2}`} fill="none" stroke="#475569" strokeWidth={a * 0.2} strokeLinecap="round" />
      <path d={`M ${x + a * 0.2} ${y} v ${b * 0.5} a ${a * 0.3} ${a * 0.3} 0 0 0 ${a * 0.6} 0 v ${-b * 0.2}`} fill="none" stroke="#e5e7eb" strokeWidth={a * 0.12} strokeLinecap="round" />
      {Rc(x + a * 0.04, y - 1, a * 0.32, 4, 1, '#94a3b8', NEGRO, 0.6)}
    </g>
  );
}
function escalera({ id, W, H }) {
  const [a, b, x, y] = dim({ W, H });
  return (
    <g>
      {Rc(x, y, a, b, 1, '#e5e7eb', '#4b5563', 1.2)}
      {Array.from({ length: 10 }).map((_, i) => Ln(x, y + (b * (i + 1)) / 11, x + a, y + (b * (i + 1)) / 11, '#6b7280', 1))}
      <path d={`M 0 ${y + b * 0.9} V ${y + b * 0.12} l -4 5 m 4 -5 l 4 5`} stroke="#2563eb" strokeWidth="1.3" fill="none" />
    </g>
  );
}
const puertaDoble = (p) => (MAPA_FRIO.puerta)(p);

// Instrumentos de cámara: termómetro digital (interior), termómetro de reloj (exterior) e higrómetro.
function instrumentoReloj({ id, W, H }, { t, esc, aguja = 0.2 }) {
  const s = Math.min(W, H, 90);
  return (
    <g>
      <defs><Rad id={id} n="rl" c={['#ffffff', '#f8fafc', '#cbd5e1']} /></defs>
      {Ci(0, 0, s * 0.46, '#475569', '#111827', 1.4)}{Ci(0, 0, s * 0.4, g(id, 'rl'), '#64748b', 0.8)}
      {Array.from({ length: 11 }).map((_, i) => { const a = ((-140 + i * 28) * Math.PI) / 180; return <line key={i} x1={Math.cos(a) * s * 0.3} y1={Math.sin(a) * s * 0.3} x2={Math.cos(a) * s * 0.37} y2={Math.sin(a) * s * 0.37} stroke="#334155" strokeWidth="0.8" />; })}
      {esc.map((e, i) => Tx(Math.cos(((-140 + i * 56) * Math.PI) / 180) * s * 0.22, Math.sin(((-140 + i * 56) * Math.PI) / 180) * s * 0.22 + s * 0.02, s * 0.07, e, '#334155'))}
      {Ln(0, 0, Math.cos(aguja * Math.PI) * s * 0.27, Math.sin(aguja * Math.PI) * s * 0.27 - s * 0.05, '#dc2626', 1.6)}{Ci(0, 0, s * 0.04, '#334155', 'none', 0)}
      {Tx(0, s * 0.2, s * 0.1, t, '#334155')}
      {Brillo(-s * 0.14, -s * 0.2, s * 0.1, s * 0.06)}
    </g>
  );
}
function termometroDigital({ W, H }) {
  const a = Math.min(W, 90), b = Math.min(H, 60);
  return (
    <g>
      {Rc(-a / 2, -b / 2, a, b, 4, '#f1f5f9', '#334155', 1.3)}
      {Rc(-a * 0.4, -b * 0.34, a * 0.8, b * 0.44, 2, '#052e16', '#14532d', 0.8)}
      {Tx(0, b * 0.0, b * 0.3, '-18.0', '#4ade80')}{Tx(a * 0.3, -b * 0.18, b * 0.1, '°C', '#4ade80')}
      {Ci(-a * 0.3, b * 0.32, b * 0.07, '#22c55e', '#14532d', 0.6)}{Ci(0, b * 0.32, b * 0.07, '#94a3b8', '#334155', 0.6)}{Ci(a * 0.3, b * 0.32, b * 0.07, '#94a3b8', '#334155', 0.6)}
    </g>
  );
}
const F = (k) => (p) => MAPA_FRIO[k](p);
const AM = {
  compresor_tornillo: (p) => compresor(p, { c1: '#fca5a5', c2: '#b91c1c' }), compresor_scroll: (p) => compresor(p, { c1: '#93c5fd', c2: '#1d4ed8' }),
  enfriadora_agua: (p) => unidadExterior(p, { n: 3, c1: '#dbeafe', c2: '#60a5fa', rotulo: 'CHILLER' }), torre_refrigeracion: F('condensadora_evaporativa'),
  evaporador_cubico: (p) => evaporador(p, { n: 1 }), evaporador_doble_flujo: (p) => evaporador(p, { n: 4, c1: '#f1f5f9' }),
  acumulador_aspiracion: F('separador_aceite'), antivibrador: manguito, valvula_retencion_ref: F('valvula_expansion'), valvula_cierre_ref: F('valvula_solenoide'),
  termometro_camara: termometroDigital, termometro_reloj: (p) => instrumentoReloj(p, { t: '°C', esc: ['-40', '-20', '0', '20', '40'], aguja: -0.1 }), higrometro: (p) => instrumentoReloj(p, { t: '% HR', esc: ['0', '25', '50', '75', '100'], aguja: -0.35 }),
  manometro_ref: F('presostato'), cortina_aire: F('consola_suelo'), puerta_camara: puertaCamara, evaporador_zapatilla: evaporadorZapatilla, cuadro_camara: (p) => armario(p, { rotulo: 'CAM', filas: 1, modulos: 6 }),
  vrf_exterior: (p) => unidadExterior(p, { n: 2, c1: '#e2e8f0', c2: '#64748b', rotulo: 'VRF' }), multisplit_exterior: (p) => unidadExterior(p, { n: 1, c1: '#ffffff', c2: '#cbd5e1', rotulo: 'MULTI' }),
  rooftop: F('uvt'), suelo_techo: F('split_pared'), caja_vrf: F('caja_toma'), mando_cable: F('control_temperatura'), cassette_1via: F('difusor_lineal'), bomba_calor_agua: F('condensadora_agua'),
  ventilador_centrifugo: F('condensadora_centrifugo'), extractor_bano: (p) => ventiladorAxial(p, { tono: '#6b7280', flecha: 'entra' }), ventilador_cubierta: F('extractor_eolico'),
  campana_extractora: F('uvt'), filtro_bolsas: R('filtro_aire'), bateria_frio: R('bateria_calor'), compuerta_motorizada: F('compuerta_cortafuego'), ventilador_pared: (p) => ventiladorAxial(p, { flecha: 'sale' }),
  conducto_rectangular: (p) => conducto(p, {}), conducto_circular: (p) => conducto(p, { forma: 'circular' }), conducto_flexible: (p) => conducto(p, { forma: 'flexible' }),
  codo_conducto: (p) => conducto(p, { forma: 'codo' }), te_conducto: (p) => conducto(p, { forma: 'te' }), reduccion_conducto: (p) => conducto(p, { forma: 'reduccion' }),
  rejilla_exterior: (p) => rejillaAire(p, { c1: '#e5e7eb', c2: '#6b7280' }), difusor_rotacional: F('difusor_circular'), tobera: (p) => bocaAire(p, { col: '#cbd5e1' }),
  toma_trifasica: R('enchufe_schuko'), luminaria_estanca: R('luminaria'), panel_led: panelLed, proyector_exterior: R('luminaria'), caja_conexiones: R('caja_registro'),
  contador_trifasico: R('contador_kwh'), armario_exterior: (p) => armario(p, { c1: '#d1d5db', c2: '#4b5563', rotulo: 'IP65', filas: 2, modulos: 6 }), sensor_luz: R('sensor_presencia'),
  icp: (p) => moduloDin(p, { rotulo: 'ICP', banda: '#16a34a', ancho: 34 }), iga: (p) => moduloDin(p, { rotulo: 'IGA', banda: '#dc2626', ancho: 52 }),
  caja_moldeada: (p) => moduloDin(p, { rotulo: '250A', banda: '#111827', ancho: 70, cuerpo: ['#4b5563', '#111827'] }),
  piloto_luminoso: pilotoLuminoso, selector: R('conmutador'), arrancador_suave: R('variador'),
  fuente_alimentacion: (p) => moduloDin(p, { rotulo: '24V', banda: '#16a34a', ancho: 70, palanca: false }), rele_interface: (p) => moduloDin(p, { rotulo: 'K1', ancho: 24, palanca: false, banda: '#f59e0b' }),
  interruptor_horario: R('temporizador'),
  valvula_mariposa: (p) => valvula(p, { tipo: 'esfera' }), valvula_compuerta: (p) => valvula(p, { tipo: 'esfera' }), valvula_equilibrado: (p) => valvula(p, { tipo: 'termostatica' }),
  electrovalvula_agua: R('valvula_zona'), bomba_doble: (p) => bomba(p, {}), bomba_sumergible: bombaSumergible, caudalimetro: R('contador_agua'), filtro_y: R('filtro_agua'),
  separador_aire: (p) => deposito(p, { c1: '#e0f2fe', c2: '#0284c7', rotulo: 'AIRE', temp: '' }), manguito_flexible: manguito, contador_energia: (p) => contador(p, { lcd: 'kWh 0128' }), sonda_agua: sondaAgua,
  caldera_condensacion: (p) => caldera(p, {}), caldera_gasoil: (p) => caldera(p, { c1: '#d6d3d1', c2: '#57534e' }), quemador, radiador_aluminio: R('radiador'), cronotermostato: R('termostato_ambiente'),
  salida_humos: salidaHumos, estufa_pellets: estufaPellets, deposito_gasoil: depositoGasoil, calefactor: R('radiador'),
  bomba_calor_acs: R('aerotermia'), acumulador_solar: (p) => deposito(p, { c1: '#fde68a', c2: '#d97706', rotulo: 'SOLAR', temp: '55°C' }), grupo_hidraulico_solar: (p) => bomba(p, { acs: true }),
  vaso_expansion_sanitario: R('vaso_expansion'), antirretorno_acs: (p) => valvula(p, { tipo: 'retencion' }),
  inversor_hibrido: R('inversor_solar'), bateria_rack: R('bateria_solar'), smart_meter: (p) => contador(p, { lcd: '0.35kW' }), seguidor_solar: R('panel_solar'), panel_solar_apaisado: R('panel_solar'),
  sirena: F('alarma_camara'), central_incendios: (p) => armario(p, { c1: '#fca5a5', c2: '#b91c1c', puerta: '#ef4444', rotulo: 'CI', filas: 1, modulos: 4 }), rociador, bie, pulsador_alarma: pulsadorAlarma,
  detector_co: F('detector_fugas'), camara_cctv: camaraCctv, ducha_emergencia: duchaEmergencia,
  puerta_doble: puertaDoble, escalera, lavabo, inodoro, ducha, fregadero, banera, toma_agua: tomaAgua, arqueta, sifon, bajante: F('desague'),
};
Object.assign(MAPA_PLUS, AM);
export const TIPOS_AMPLIADOS = Object.keys(AM);
