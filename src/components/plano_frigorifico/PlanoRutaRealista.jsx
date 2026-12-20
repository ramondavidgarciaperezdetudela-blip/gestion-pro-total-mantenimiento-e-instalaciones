import React from 'react';
import { LINEAS } from '@/lib/planoLineas';

// Dibujo realista de una línea del plano: tubería aislada, cable, conducto de chapa, desagüe de PVC.
// pts = puntos de la ruta; off(pts, d) = ruta desplazada d píxeles (para líneas paralelas).
// Camino con las esquinas redondeadas (curvas de tubería de radio r píxeles).
const D = (pts, r = 9) => {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y);
    const k = Math.min(r, l1 / 2, l2 / 2);
    if (k < 0.5 || l1 === 0 || l2 === 0) { d += ` L ${b.x} ${b.y}`; continue; }
    d += ` L ${b.x - ((b.x - a.x) / l1) * k} ${b.y - ((b.y - a.y) / l1) * k} Q ${b.x} ${b.y} ${b.x + ((c.x - b.x) / l2) * k} ${b.y + ((c.y - b.y) / l2) * k}`;
  }
  const u = pts[pts.length - 1];
  return `${d} L ${u.x} ${u.y}`;
};

export default function PlanoRutaRealista({ tipo, pts, sel, off, linea = 'ambas' }) {
  const L = LINEAS[tipo] || { color: '#888' };
  const k = sel ? 1.3 : 1;
  const base = { fill: 'none', strokeLinejoin: 'round' };
  if (tipo === 'refrigerante') {
    const solo = linea === 'liquido' || linea === 'gas';
    const gas = solo ? pts : off(pts, 5), liq = solo ? pts : off(pts, -5);
    return (
      <g>
        {linea !== 'liquido' && (
          <g>
            {/* baja (gas / aspiración): aislante negro con línea azul */}
            <path d={D(gas)} {...base} stroke="#111827" strokeWidth={6.5 * k} strokeLinecap="round" />
            <path d={D(gas)} {...base} stroke="#2563eb" strokeWidth={2.6 * k} strokeLinecap="round" />
            <path d={D(gas)} {...base} stroke="#ffffff" strokeOpacity="0.35" strokeWidth={0.8} strokeDasharray="1 7" />
          </g>
        )}
        {linea !== 'gas' && (
          <g>
            {/* alta (líquido): tubo con línea roja */}
            <path d={D(liq)} {...base} stroke="#7f1d1d" strokeWidth={4.2 * k} strokeLinecap="round" />
            <path d={D(liq)} {...base} stroke="#ef4444" strokeWidth={2.4 * k} strokeLinecap="round" />
            <path d={D(liq)} {...base} stroke="#fecaca" strokeWidth={0.8} strokeLinecap="round" />
          </g>
        )}
      </g>
    );
  }
  if (L.tuberia) {
    return (
      <g>
        <path d={D(pts)} {...base} stroke={L.funda} strokeWidth={6 * k} strokeLinecap="round" />
        <path d={D(pts)} {...base} stroke={L.nucleo} strokeWidth={3 * k} strokeLinecap="round" />
        <path d={D(pts)} {...base} stroke="#ffffff" strokeOpacity="0.55" strokeWidth={1} strokeLinecap="round" strokeDasharray="14 5" />
      </g>
    );
  }
  if (tipo === 'conducto') {
    return (
      <g>
        <path d={D(pts)} {...base} stroke="#64748b" strokeWidth={13 * k} strokeLinecap="butt" />
        <path d={D(pts)} {...base} stroke="#cbd5e1" strokeWidth={10 * k} strokeLinecap="butt" />
        <path d={D(pts)} {...base} stroke="#94a3b8" strokeWidth={10 * k} strokeDasharray="1.2 14" strokeLinecap="butt" />
        <path d={D(pts)} {...base} stroke="#ffffff" strokeOpacity="0.6" strokeWidth={2} />
      </g>
    );
  }
  if (tipo === 'desague') {
    return (
      <g>
        <path d={D(pts)} {...base} stroke="#374151" strokeWidth={7 * k} strokeLinecap="round" />
        <path d={D(pts)} {...base} stroke="#d1d5db" strokeWidth={5 * k} strokeLinecap="round" />
        <path d={D(pts)} {...base} stroke="#0d9488" strokeWidth={1.6} strokeDasharray="10 6" />
      </g>
    );
  }
  // eléctrica: manguera negra con hilo de color y marcas
  return (
    <g>
      <path d={D(pts)} {...base} stroke="#111827" strokeWidth={4.2 * k} strokeLinecap="round" />
      <path d={D(pts)} {...base} stroke={L.color} strokeWidth={1.6 * k} strokeLinecap="round" strokeDasharray="6 4" />
    </g>
  );
}
