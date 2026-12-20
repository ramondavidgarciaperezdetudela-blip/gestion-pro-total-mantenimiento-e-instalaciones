import React from 'react';

/**
 * Iconos ilustrados de la barra de herramientas del plano: mismo estilo que los de los elementos (colores propios,
 * volumen y detalles) para reconocer cada herramienta de un vistazo. Todos van en un cuadro de 32 x 32.
 */
const T = '#1e293b'; // tinta
const lapiz = (
  <g transform="translate(17 17) rotate(-35 6 6)"><rect x="0" y="3" width="13" height="6" rx="1" fill="#facc15" stroke={T} strokeWidth="1" /><path d="M13 3 L17 6 L13 9 Z" fill="#fde68a" stroke={T} strokeWidth="1" /><path d="M16 5.2 L17 6 L16 6.8" fill={T} /><rect x="-3" y="3" width="3" height="6" rx="1" fill="#f472b6" stroke={T} strokeWidth="1" /></g>
);
const insignia = (txt, c) => <g><circle cx="25" cy="25" r="6" fill={c} stroke="#fff" strokeWidth="1.5" /><text x="25" y="28" fontSize="8" fontWeight="800" textAnchor="middle" fill="#fff">{txt}</text></g>;

const D = {
  seleccionar: <g><rect x="3" y="4" width="16" height="14" rx="2" fill="#dbeafe" stroke="#2563eb" strokeWidth="1.4" strokeDasharray="3 2" /><path d="M13 9 L13 27 L17.5 22.8 L20.8 29 L23.8 27.6 L20.6 21.4 L27 21 Z" fill="#fff" stroke={T} strokeWidth="1.6" strokeLinejoin="round" /></g>,
  pared: <g><rect x="2" y="7" width="28" height="19" rx="1.5" fill="#fdba74" stroke="#7c2d12" strokeWidth="1.4" />
    {[0, 1, 2].map((r) => <path key={r} d={`M2 ${12.3 + r * 6.2} H30`} stroke="#7c2d12" strokeWidth="1" />)}
    <path d="M10 7 V12.3 M22 7 V12.3 M16 12.3 V18.5 M6 18.5 V24.7 M26 18.5 V24.7 M10 24.7 V26 M22 24.7 V26" stroke="#7c2d12" strokeWidth="1" />
    <rect x="2" y="7" width="28" height="3" fill="#fff" opacity=".25" /></g>,
  sala: <g><rect x="3" y="4" width="26" height="24" fill="#e0f2fe" stroke="#334155" strokeWidth="3" /><path d="M3 20 H11" stroke="#e0f2fe" strokeWidth="4" /><path d="M11 20 A8 8 0 0 0 3 12" fill="none" stroke="#0ea5e9" strokeWidth="1.2" /><rect x="17" y="10" width="8" height="6" rx="1" fill="#bae6fd" stroke="#0284c7" strokeWidth="1" /></g>,
  camara: <g><path d="M4 10 L16 4 L28 10 V27 H4 Z" fill="#e0f2fe" stroke={T} strokeWidth="1.6" strokeLinejoin="round" /><rect x="7" y="13" width="12" height="14" rx="1" fill="#fff" stroke={T} strokeWidth="1.2" /><rect x="17" y="18" width="1.6" height="5" rx=".8" fill="#64748b" /><g stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round"><path d="M24 14 V23 M20.2 16.2 L27.8 20.8 M27.8 16.2 L20.2 20.8" /></g></g>,
  calculo: <g><rect x="6" y="2" width="20" height="28" rx="3" fill="#334155" stroke={T} strokeWidth="1.4" /><rect x="9" y="5" width="14" height="7" rx="1.5" fill="#86efac" stroke="#166534" strokeWidth="1" /><text x="22" y="11" fontSize="5.5" fontWeight="800" textAnchor="end" fill="#166534">-18</text>
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={9 + c * 5} y={15 + r * 5} width="4" height="4" rx=".8" fill={c === 2 && r === 0 ? '#f97316' : '#e2e8f0'} />))}
    <g stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round"><path d="M23.4 27 V31 M21.6 28 L25.2 30 M25.2 28 L21.6 30" /></g></g>,
  texto: <g><path d="M3 5 H29 V23 H18 L13 29 V23 H3 Z" fill="#fef08a" stroke="#a16207" strokeWidth="1.4" strokeLinejoin="round" /><text x="16" y="19" fontSize="12" fontWeight="800" textAnchor="middle" fill="#713f12">Aa</text></g>,
  cota: <g><path d="M4 7 V25 M28 7 V25" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" /><path d="M5 16 H27" stroke="#dc2626" strokeWidth="1.8" /><path d="M5 16 L10 12.5 V19.5 Z M27 16 L22 12.5 V19.5 Z" fill="#dc2626" /><rect x="10.5" y="5" width="11" height="8" rx="2" fill="#fff" stroke="#dc2626" strokeWidth="1.2" /><text x="16" y="11.4" fontSize="6.5" fontWeight="800" textAnchor="middle" fill="#991b1b">2,50</text></g>,
  mano: <g><path d="M3 24 C8 8, 14 30, 19 14 S26 10, 29 6" fill="none" stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" />{lapiz}</g>,
  borrar: <g transform="rotate(-28 16 16)"><rect x="3" y="10" width="26" height="13" rx="3" fill="#f9a8d4" stroke={T} strokeWidth="1.4" /><rect x="3" y="10" width="11" height="13" rx="3" fill="#94a3b8" stroke={T} strokeWidth="1.4" /><rect x="14" y="10" width="15" height="4" fill="#fff" opacity=".35" /></g>,
  deshacer: <g><path d="M9 11 H19 A8 8 0 0 1 19 27 H11" fill="none" stroke="#2563eb" strokeWidth="3.4" strokeLinecap="round" /><path d="M13.5 4.5 L5 11 L13.5 17.5 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" strokeLinejoin="round" /></g>,
  rehacer: <g><path d="M23 11 H13 A8 8 0 0 0 13 27 H21" fill="none" stroke="#2563eb" strokeWidth="3.4" strokeLinecap="round" /><path d="M18.5 4.5 L27 11 L18.5 17.5 Z" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" strokeLinejoin="round" /></g>,
  copiar: <g><rect x="3" y="3" width="17" height="21" rx="2" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.3" /><rect x="11" y="8" width="18" height="21" rx="2" fill="#fff" stroke={T} strokeWidth="1.4" /><path d="M14.5 14 H25.5 M14.5 18 H25.5 M14.5 22 H21" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" /></g>,
  cortar: <g><path d="M10 4 L20 20 M22 4 L12 20" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" /><path d="M10 4 L20 20 M22 4 L12 20" stroke="#e2e8f0" strokeWidth="1" strokeLinecap="round" /><circle cx="9" cy="24" r="4.3" fill="#fff" stroke="#dc2626" strokeWidth="2.6" /><circle cx="23" cy="24" r="4.3" fill="#fff" stroke="#dc2626" strokeWidth="2.6" /><circle cx="16" cy="12" r="1.6" fill={T} /></g>,
  pegar: <g><rect x="4" y="6" width="22" height="24" rx="3" fill="#b45309" stroke="#78350f" strokeWidth="1.4" /><rect x="10" y="3" width="10" height="7" rx="2" fill="#94a3b8" stroke={T} strokeWidth="1.2" /><rect x="9" y="13" width="20" height="16" rx="1.5" fill="#fff" stroke={T} strokeWidth="1.2" /><path d="M12 18 H26 M12 22 H26 M12 26 H21" stroke="#3b82f6" strokeWidth="1.4" strokeLinecap="round" /></g>,
  // Conexiones
  tuberia: <g><path d="M3 11 H29" stroke="#111827" strokeWidth="9" strokeLinecap="round" /><path d="M3 11 H29" stroke="#475569" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 5" /><path d="M3 23 H29" stroke="#78350f" strokeWidth="5" strokeLinecap="round" /><path d="M3 23 H29" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" /><path d="M3 22 H29" stroke="#fde68a" strokeWidth="1" strokeLinecap="round" /></g>,
  baja: <g><path d="M3 16 H29" stroke="#111827" strokeWidth="12" strokeLinecap="round" /><path d="M3 16 H29" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" /><path d="M3 15 H29" stroke="#93c5fd" strokeWidth="1" strokeLinecap="round" />{insignia('B', '#2563eb')}</g>,
  alta: <g><path d="M3 16 H29" stroke="#7f1d1d" strokeWidth="9" strokeLinecap="round" /><path d="M3 16 H29" stroke="#ef4444" strokeWidth="5" strokeLinecap="round" /><path d="M3 14.6 H29" stroke="#fecaca" strokeWidth="1.2" strokeLinecap="round" />{insignia('A', '#dc2626')}</g>,
  conducto: <g><rect x="2" y="9" width="28" height="14" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" /><rect x="2" y="9" width="4" height="14" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" /><rect x="26" y="9" width="4" height="14" fill="#94a3b8" stroke="#475569" strokeWidth="1.2" /><path d="M9 14 H21 M9 18 H21" stroke="#10b981" strokeWidth="2" strokeLinecap="round" /><path d="M20 11.5 L24 16 L20 20.5 Z" fill="#10b981" /></g>,
  desague: <g><path d="M2 12 L24 18" stroke="#134e4a" strokeWidth="8" strokeLinecap="round" /><path d="M2 12 L24 18" stroke="#14b8a6" strokeWidth="5" strokeLinecap="round" /><path d="M24 22 C20 27 21 30 24 30 C27 30 28 27 24 22 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.2" /></g>,
  electrica: <g><path d="M3 22 C10 22 8 10 16 10 S22 22 29 22" fill="none" stroke="#7c2d12" strokeWidth="6" strokeLinecap="round" /><path d="M3 22 C10 22 8 10 16 10 S22 22 29 22" fill="none" stroke="#f97316" strokeWidth="3.4" strokeLinecap="round" /><path d="M17 2 L10 14 H15 L13 22 L22 9 H16.5 Z" fill="#fde047" stroke="#a16207" strokeWidth="1.2" strokeLinejoin="round" /></g>,
  agua_fria: <g><path d="M2 22 H18 V14" fill="none" stroke="#1e3a8a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><path d="M2 22 H18 V14" fill="none" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M14 10 H26 V14 H22 V16 H20 V14 H14 Z" fill="#cbd5e1" stroke={T} strokeWidth="1.2" /><path d="M24 19 C21 23 22 26 24 26 C26 26 27 23 24 19 Z" fill="#60a5fa" stroke="#1d4ed8" strokeWidth="1" /></g>,
  acs: <g><path d="M2 22 H18 V14" fill="none" stroke="#450a0a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /><path d="M2 22 H18 V14" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M14 10 H26 V14 H22 V16 H20 V14 H14 Z" fill="#cbd5e1" stroke={T} strokeWidth="1.2" /><path d="M23 4 C20 7 26 8 23 12 M27 5 C25 7 28 8 27 10" fill="none" stroke="#f87171" strokeWidth="1.4" strokeLinecap="round" /></g>,
  calefaccion: <g><rect x="4" y="6" width="24" height="18" rx="3" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.4" />{[9, 13.5, 18, 22.5].map((x) => <path key={x} d={`M${x} 7 V23`} stroke="#9a3412" strokeWidth="1.4" />)}<rect x="4" y="6" width="24" height="3" rx="1.5" fill="#fff" opacity=".3" /><path d="M7 24 V28 M25 24 V28" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" /><circle cx="29" cy="9" r="2" fill="#475569" /></g>,
  gas: <g><path d="M2 24 H30" stroke="#713f12" strokeWidth="7" strokeLinecap="round" /><path d="M2 24 H30" stroke="#eab308" strokeWidth="4" strokeLinecap="round" /><path d="M16 3 C22 9 24 12 20 17 C20 14 18 13 17 12 C17 15 12 16 12 20 C9 17 10 13 13 10 C14 8 15 6 16 3 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.2" strokeLinejoin="round" /><path d="M16 12 C18 14 18 16 16.5 18 C14.5 16 15 14 16 12 Z" fill="#fde047" /></g>,
};

export default function IcoHerramienta({ id, size = 28, manual = false }) {
  const g = D[id];
  if (!g) return null;
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      {g}
      {manual && <g><circle cx="25" cy="25" r="7" fill="#fff" stroke="#64748b" strokeWidth="1.2" /><g transform="rotate(-40 25 25)"><rect x="19.5" y="23.2" width="8" height="3.6" rx=".6" fill="#facc15" stroke={T} strokeWidth=".8" /><path d="M27.5 23.2 L30 25 L27.5 26.8 Z" fill="#fde68a" stroke={T} strokeWidth=".8" /><rect x="18" y="23.2" width="1.8" height="3.6" fill="#f472b6" stroke={T} strokeWidth=".6" /></g></g>}
    </svg>
  );
}
export const TIENE_ICONO = (id) => !!D[id];
