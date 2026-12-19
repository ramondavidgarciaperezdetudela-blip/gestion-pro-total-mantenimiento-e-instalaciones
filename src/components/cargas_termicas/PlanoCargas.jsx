import React, { useEffect, useRef, useState } from 'react';
import { kW, num, superficieLocal } from '@/lib/cargasTermicasLocales';
import { IconoEquipo, MIME_EQUIPO } from './EquipmentIconCard';
import { cq } from './clases';

// Tinte del local según su carga específica (W/m2): cian a rojo en verano, ámbar en invierno.
function tono(ratio, estacion) {
  if (!ratio) return 'rgba(148,163,184,0.10)';
  const t = Math.min(1, ratio / 160);
  return estacion === 'verano'
    ? `rgba(${Math.round(14 + 225 * t)},${Math.round(165 - 97 * t)},${Math.round(233 - 165 * t)},${(0.08 + 0.14 * t).toFixed(2)})`
    : `rgba(245,${Math.round(190 - 60 * t)},11,${(0.06 + 0.16 * t).toFixed(2)})`;
}

const BORDE = 6;

/**
 * Plano de planta a escala con los locales coloreados por W/m2. Recibe
 * equipos arrastrados desde la biblioteca (o colocados con clic).
 * resolver(valor) devuelve { el, iconSrc } del equipo colocado.
 */
export default function PlanoCargas({ filas, estacion, seleccion, colocando, exteriorKw, resolver, onSeleccion, onSoltarEquipo, amplio = true }) {
  const ancho = Math.max(...filas.map((f) => f.local.x + f.local.ancho));
  const fondo = Math.max(...filas.map((f) => f.local.y + f.local.fondo));
  const pct = (v, t) => `${(v / t) * 100}%`;
  const ref = useRef(null);
  const [anchoPx, setAnchoPx] = useState(null);
  const [sobre, setSobre] = useState(null);

  // Ajusta el plano al hueco disponible sin deformarlo (en móvil se desplaza en horizontal).
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const libreW = r.width - (amplio ? 88 : 0) - 2 * BORDE;
      const porAlto = amplio ? (r.height - 2 * BORDE) * (ancho / fondo) : Infinity;
      setAnchoPx(Math.max(amplio ? 360 : 640, Math.min(libreW, porAlto)));
    };
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [ancho, fondo, amplio]);

  const aceptar = (e, id) => {
    if (Array.from(e.dataTransfer.types || []).includes(MIME_EQUIPO)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setSobre(id); }
  };
  const soltar = (e, id) => {
    const valor = e.dataTransfer.getData(MIME_EQUIPO);
    setSobre(null);
    if (valor) { e.preventDefault(); onSoltarEquipo(id, valor); }
  };
  const exterior = resolver('exterior_clima');

  return (
    <main ref={ref} aria-label="Plano de planta"
      className={cq(amplio, 'flex items-center justify-center gap-4 overflow-x-auto max-lg:flex-col max-lg:items-start lg:absolute lg:inset-0 lg:overflow-hidden')}>
      <div className="relative flex-none border-[6px] border-[#1F2937] bg-white shadow-sm"
        style={{ width: anchoPx ?? '100%', aspectRatio: `${ancho} / ${fondo}`, boxSizing: 'content-box' }}>
        {filas.map(({ local, ...r }) => {
          const res = r[estacion];
          const sel = local.id === seleccion;
          const grande = local.fondo > 1.5;
          const destino = sobre === local.id;
          return (
            <button type="button" key={local.id} onClick={() => onSeleccion(local.id)} aria-pressed={sel}
              aria-label={`${local.nombre}, ${kW(res.total)} kW`} data-local={local.id}
              onDragOver={(e) => aceptar(e, local.id)} onDragEnter={(e) => aceptar(e, local.id)}
              onDragLeave={() => setSobre((s) => (s === local.id ? null : s))} onDrop={(e) => soltar(e, local.id)}
              style={{ left: pct(local.x, ancho), top: pct(local.y, fondo), width: pct(local.ancho, ancho), height: pct(local.fondo, fondo), background: tono(res.ratio, estacion) }}
              className={`absolute -m-px flex overflow-hidden border-2 border-[#1F2937] text-left text-slate-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-sky-500/60
                ${grande ? 'flex-col justify-between p-2.5' : 'flex-row items-center gap-3 px-2.5'}
                ${sel ? 'z-10 shadow-[inset_0_0_0_3px_#2563EB]' : 'hover:shadow-[inset_0_0_0_2px_rgba(37,99,235,.35)]'}
                ${destino ? 'shadow-[inset_0_0_0_3px_#0EA5E9]' : ''}
                ${colocando ? 'cursor-copy' : ''}`}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[13px] font-bold">{local.nombre}</span>
                {grande && <span className="font-mono text-xs tabular-nums text-slate-500">{num(superficieLocal(local), 1)} m²</span>}
              </span>
              {local.climatizado ? (
                <span className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-xs tabular-nums ${grande ? 'self-start' : ''} ${sel ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}>
                  {kW(res.total)} kW · {res.ratio} W/m²
                </span>
              ) : (
                <span className="self-start whitespace-nowrap rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-xs text-slate-500">Sin climatizar</span>
              )}
              {local.equipos.length > 0 && (
                <span className={`flex gap-1 ${grande ? 'absolute right-2 top-2' : 'ml-auto'}`}>
                  {local.equipos.map((v, i) => {
                    const { el, iconSrc } = resolver(v);
                    return <IconoEquipo key={`${v}-${i}`} el={el} iconSrc={iconSrc} size={grande ? 48 : 28} className="shadow-sm ring-1 ring-slate-200" />;
                  })}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-none flex-col items-center gap-1.5 text-center text-[11px] text-slate-500">
        <IconoEquipo el={exterior.el} iconSrc={exterior.iconSrc} size={56} className="shadow-sm ring-1 ring-slate-200" />
        <span>Unidad exterior<br /><b className="font-mono tabular-nums text-slate-800">{exteriorKw ? `${num(exteriorKw, 1)} kW` : 'fuera de gama'}</b></span>
      </div>
    </main>
  );
}
