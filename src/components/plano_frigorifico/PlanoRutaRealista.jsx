import React from 'react';
import { LINEAS } from '@/lib/planoLineas';

// Dibujo realista de una línea del plano: tubería aislada, cable, conducto de chapa, desagüe de PVC.
// pts = puntos de la ruta; off(pts, d) = ruta desplazada d píxeles (para líneas paralelas).
const P = (pts) => pts.map((p) => `${p.x},${p.y}`).join(' ');

export default function PlanoRutaRealista({ tipo, pts, sel, off }) {
  const L = LINEAS[tipo] || { color: '#888' };
  const k = sel ? 1.3 : 1;
  const base = { fill: 'none', strokeLinejoin: 'round' };
  if (tipo === 'refrigerante') {
    const gas = off(pts, 5), liq = off(pts, -5);
    return (
      <g>
        {/* gas: tubo de cobre con aislante negro */}
        <polyline points={P(gas)} {...base} stroke="#111827" strokeWidth={6.5 * k} strokeLinecap="round" />
        <polyline points={P(gas)} {...base} stroke="#ef4444" strokeWidth={2.2 * k} strokeLinecap="round" />
        <polyline points={P(gas)} {...base} stroke="#ffffff" strokeOpacity="0.35" strokeWidth={0.8} strokeDasharray="1 7" />
        {/* líquido: cobre visto */}
        <polyline points={P(liq)} {...base} stroke="#78350f" strokeWidth={3.6 * k} strokeLinecap="round" />
        <polyline points={P(liq)} {...base} stroke="#f59e0b" strokeWidth={2 * k} strokeLinecap="round" />
        <polyline points={P(liq)} {...base} stroke="#fde68a" strokeWidth={0.7} strokeLinecap="round" />
      </g>
    );
  }
  if (L.tuberia) {
    return (
      <g>
        <polyline points={P(pts)} {...base} stroke={L.funda} strokeWidth={6 * k} strokeLinecap="round" />
        <polyline points={P(pts)} {...base} stroke={L.nucleo} strokeWidth={3 * k} strokeLinecap="round" />
        <polyline points={P(pts)} {...base} stroke="#ffffff" strokeOpacity="0.55" strokeWidth={1} strokeLinecap="round" strokeDasharray="14 5" />
      </g>
    );
  }
  if (tipo === 'conducto') {
    return (
      <g>
        <polyline points={P(pts)} {...base} stroke="#64748b" strokeWidth={13 * k} strokeLinecap="butt" />
        <polyline points={P(pts)} {...base} stroke="#cbd5e1" strokeWidth={10 * k} strokeLinecap="butt" />
        <polyline points={P(pts)} {...base} stroke="#94a3b8" strokeWidth={10 * k} strokeDasharray="1.2 14" strokeLinecap="butt" />
        <polyline points={P(pts)} {...base} stroke="#ffffff" strokeOpacity="0.6" strokeWidth={2} />
      </g>
    );
  }
  if (tipo === 'desague') {
    return (
      <g>
        <polyline points={P(pts)} {...base} stroke="#374151" strokeWidth={7 * k} strokeLinecap="round" />
        <polyline points={P(pts)} {...base} stroke="#d1d5db" strokeWidth={5 * k} strokeLinecap="round" />
        <polyline points={P(pts)} {...base} stroke="#0d9488" strokeWidth={1.6} strokeDasharray="10 6" />
      </g>
    );
  }
  // eléctrica: manguera negra con hilo de color y marcas
  return (
    <g>
      <polyline points={P(pts)} {...base} stroke="#111827" strokeWidth={4.2 * k} strokeLinecap="round" />
      <polyline points={P(pts)} {...base} stroke={L.color} strokeWidth={1.6 * k} strokeLinecap="round" strokeDasharray="6 4" />
    </g>
  );
}
