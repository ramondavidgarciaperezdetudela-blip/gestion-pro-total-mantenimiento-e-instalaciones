import React from 'react';
import { escalaMini } from '@/lib/planoFrigorificoCatalogo';
import PlanoSimbolo from '@/components/plano_frigorifico/PlanoSimbolo';

/** Tipo MIME con el que viaja un equipo al arrastrarlo al plano. */
export const MIME_EQUIPO = 'application/x-gpt-equipo';

/**
 * Icono propio del usuario, sin redibujar ni filtrar: el símbolo del catálogo
 * (PlanoSimbolo) o su imagen IA/propia (iconSrc), siempre sobre fondo claro y
 * con object-contain. size en px (24 barras, 40 biblioteca, 48 plano).
 */
export function IconoEquipo({ el, iconSrc, size = 40, className = '' }) {
  const caja = { width: size, height: size };
  if (iconSrc) {
    return (
      <img src={iconSrc} alt={el?.label || ''} width={size} height={size} draggable={false} style={caja}
        className={`user-custom-icon flex-none rounded bg-white object-contain ${className}`} />
    );
  }
  if (!el) {
    return <span style={caja} className={`user-custom-icon inline-block flex-none rounded border border-dashed border-slate-300 bg-white ${className}`} />;
  }
  return (
    <svg viewBox="-40 -30 80 60" width={size} height={size} preserveAspectRatio="xMidYMid meet" style={caja}
      className={`user-custom-icon flex-none rounded bg-white ${className}`} role="img" aria-label={el.label}>
      <PlanoSimbolo el={{ ...el, type: el.id, id: 'ct-' + el.id, datos: {}, w_m: el.w_m, h_m: el.h_m }} scale={escalaMini(el)} mini />
    </svg>
  );
}

/**
 * EquipmentIconCard: tarjeta reutilizable de un equipo de la biblioteca.
 * - code: código corto (glyph) que se ve en el badge mono #0284C7.
 * - name: nombre, truncado con tooltip.
 * - iconSrc: imagen del icono (IA o propia). Sin ella se dibuja el símbolo del catálogo (el).
 * - selected: anillo ring-2 ring-sky-500.
 * - Arrastrable al plano: viaja el id del elemento en MIME_EQUIPO.
 */
export default function EquipmentIconCard({ code, name, iconSrc, el, valor, selected = false, onSelect, ia = false }) {
  // valor: lo que se coloca en el plano (por defecto el id del elemento; «id#ia» para la versión IA).
  const id = valor || el?.id || code;
  const alArrastrar = (e) => {
    e.dataTransfer.setData(MIME_EQUIPO, id);
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'copy';
  };
  return (
    <button type="button" draggable onDragStart={alArrastrar} onClick={() => onSelect?.(id)}
      aria-pressed={selected} title={name} data-equipo={id}
      aria-label={`${name}${code ? ` (${code})` : ''}. Arrastre al plano, o pulse y luego pulse un local`}
      className={`group relative flex h-[92px] w-full cursor-grab flex-col items-center justify-center gap-1 rounded-lg border bg-white px-1.5 pb-1.5 pt-4
        transition-[box-shadow,transform] duration-150 hover:shadow-md motion-safe:hover:-translate-y-0.5 active:cursor-grabbing
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500
        ${selected ? 'border-sky-500 ring-2 ring-sky-500' : 'border-slate-200 hover:border-slate-300'}`}>
      {code && (
        <span className="absolute right-1 top-1 rounded bg-sky-50 px-1 font-mono text-[10px] font-semibold leading-4 tabular-nums text-[#0284C7]">{code}</span>
      )}
      {ia && <span className="absolute left-1 top-1 rounded bg-violet-50 px-1 text-[9px] font-bold leading-4 text-violet-700">IA</span>}
      <IconoEquipo el={el} iconSrc={iconSrc} size={44} />
      <span className="block w-full truncate text-center text-[11px] leading-tight text-slate-700">{name}</span>
    </button>
  );
}
