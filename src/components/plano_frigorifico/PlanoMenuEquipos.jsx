import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Sparkles } from 'lucide-react';
import PlanoSimbolo from './PlanoSimbolo';
import MenuElegirVersion from './MenuElegirVersion';
import PozoIcono from '@/componentes/estudio/PozoIcono';
import { tinte, oscuro } from '@/lib/estudioFamilias';
import { ELEMENTOS, elementosDeApartado, escalaMini } from '@/lib/planoFrigorificoCatalogo';

/**
 * PlanoMenuEquipos — menú desplegable de una categoría de equipos.
 *
 * En la pantalla completa la paleta lateral no cabe bien, así que las
 * familias de equipos se ponen arriba como menús: al pulsar se despliegan
 * sus máquinas con el símbolo y el nombre, y se elige la que se quiera
 * colocar. Así todo está accesible sin hacer scroll.
 */
export default function PlanoMenuEquipos({ cat, activeType, onPick, extraPorCat, iaIcons = {} }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState(null);
  // Cada equipo con su versión IA si la tiene, para poder elegir al colocar.
  const conIA = (el) => (iaIcons[el.id] ? { ...el, image_url: iaIcons[el.id] } : el);
  // El apartado «Iconos IA» junta las versiones IA de todo el catálogo con los
  // iconos propios; el resto de apartados, sus equipos + los personalizados.
  const items = cat.id === 'ia'
    ? [
        ...ELEMENTOS.filter((e) => iaIcons[e.id]).map(conIA),
        ...(extraPorCat?.ia || []),
      ]
    : [
        ...elementosDeApartado(cat.id, extraPorCat).map(conIA),
      ];

  // Cerrar al pulsar fuera.
  useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (ref.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    window.addEventListener('pointerdown', h);
    return () => window.removeEventListener('pointerdown', h);
  }, [open]);

  // El menú va FIJO (fuera del contenedor de las herramientas) y con su propio
  // scroll: en la tablet, un menú largo dentro de un contenedor con scroll
  // quedaba recortado y bloqueado, y no se podía bajar hasta el equipo.
  useLayoutEffect(() => {
    if (!open || !ref.current) { setPos(null); return undefined; }
    const colocar = () => {
      const r = ref.current.getBoundingClientRect();
      const ancho = Math.min(window.innerWidth - 16, 640);
      const izq = Math.max(8, Math.min(r.left, window.innerWidth - ancho - 8));
      const arriba = r.bottom + 4;
      setPos({ left: izq, top: arriba, width: ancho, maxHeight: Math.max(160, window.innerHeight - arriba - 12) });
    };
    colocar();
    window.addEventListener('resize', colocar);
    return () => window.removeEventListener('resize', colocar);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors"
        style={{
          borderColor: open ? cat.color : '#E2E8F0',
          color: open ? oscuro(cat.color, 0.4) : '#1E293B',
          background: open ? tinte(cat.color, 0.12) : '#FFFFFF',
        }}
      >
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: cat.color }} />
        {cat.label}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && pos && createPortal(
        <div ref={menuRef} data-prueba="menu-equipos" className="fixed z-[10050] rounded-xl border border-slate-200 bg-white shadow-2xl p-2.5"
          style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight, overflowY: 'auto', overscrollBehavior: 'contain', touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold mb-2 text-slate-800">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: cat.color }} />
            {cat.label}
            <span className="gpt-sigla font-normal text-slate-500">{items.length}</span>
          </div>
          <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))' }}>
            {items.map((el) => (
              <OpcionEquipo key={el.id} el={el} cat={cat} activo={activeType === el.id}
                onPick={(variant) => { onPick({ mode: 'place', element: variant || el }); setOpen(false); }} />
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

// Opción de equipo dentro del menú desplegable. Si el equipo tiene icono IA,
// al pulsarlo aparece el menú para elegir la versión (estándar/IA); si no,
// se coloca el símbolo estándar directamente.
export function OpcionEquipo({ el, cat, activo, onPick }) {
  const [menu, setMenu] = useState(false);
  const pulsar = () => {
    if (el.image_url) setMenu((v) => !v);
    else onPick();
  };
  return (
    <div className="relative">
      <button
        onClick={pulsar}
        title={el.label}
        className="gpt-tarjeta-simbolo relative flex flex-col items-stretch gap-1 p-1 w-full max-w-[96px]"
        style={{
          borderColor: activo ? cat.color : '#E2E8F0',
          background: activo ? tinte(cat.color, 0.08) : '#FFFFFF',
          boxShadow: activo ? `inset 0 2px 0 ${cat.color}, 0 0 0 2px ${cat.color}55` : `inset 0 2px 0 ${cat.color}`,
        }}
      >
        <PozoIcono color={cat.color} activo={activo} ancho="100%" alto={56} className="mt-0.5">
          <svg viewBox="-40 -30 80 60" width="72" height="54" style={{ display: 'block' }}>
            <PlanoSimbolo el={{ ...el, type: el.id, id: 'm-' + el.id, datos: el.image_url ? { image_url: el.image_url } : {}, color: cat.color, w_m: el.w_m, h_m: el.h_m }} scale={escalaMini(el)} mini />
          </svg>
          {el.glyph && (
            <span className="gpt-sigla absolute top-0.5 right-0.5 text-[8px] px-0.5 rounded leading-none"
              style={{ color: oscuro(cat.color, 0.35), background: tinte(cat.color, 0.14) }}>{el.glyph}</span>
          )}
          {el.image_url && (
            <span className="absolute top-0.5 left-0.5 text-[7px] font-bold px-0.5 rounded leading-none flex items-center gap-0.5"
              style={{ color: '#5B21B6', background: '#EDE9FE' }}>
              <Sparkles className="w-2 h-2" />IA
            </span>
          )}
        </PozoIcono>
        <span className="text-[9px] leading-tight text-center w-full truncate"
          style={{ color: activo ? oscuro(cat.color, 0.35) : '#1E293B', fontWeight: activo ? 700 : 500 }}>
          {el.label}
        </span>
      </button>
      {menu && el.image_url && (
        <MenuElegirVersion el={el} onChoose={onPick} onClose={() => setMenu(false)} />
      )}
    </div>
  );
}