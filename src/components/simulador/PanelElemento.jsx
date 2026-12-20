import React from 'react';
import { X, RotateCcw } from 'lucide-react';
import { ELEMENTOS } from '@/lib/simulador/elementos';

/** Ventana con las opciones del elemento pulsado en el esquema: qué hace, cómo está y qué pasará con cada opción. */
export default function PanelElemento({ cfg, id, s, onCerrar }) {
  const el = ELEMENTOS[cfg.familia || cfg.id]?.[id];
  if (!el) return null;
  const puesta = (o) => o.patch && Object.entries(o.patch).every(([k, v]) => s.ent[k] === v);
  const normal = el.opciones.find((o) => o.normal);
  return (
    <div className="absolute right-2 top-12 z-20 w-[340px] max-w-[92%] rounded-xl border border-sky-500/60 bg-card p-3 shadow-2xl" data-prueba="panel-elemento" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold">{el.titulo}</h3>
          <p className="text-xs font-semibold text-sky-700" data-prueba="elem-lee">{el.lee(s.m, s.ent)}</p>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">{el.queEs}</p>
      <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Qué quieres hacer (se explica qué pasará)</p>
      <div className="mt-1 flex max-h-[46vh] flex-col gap-1.5 overflow-y-auto pr-1">
        {el.opciones.map((o) => {
          const on = puesta(o);
          return (
            <button key={o.label} type="button" data-prueba="elem-opcion" aria-pressed={on}
              onClick={() => { if (o.patch) s.cambia(o.patch); else s.accion(o.accion, o.arg); }}
              className={`rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${on ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-500' : 'border-border hover:bg-muted'}`}>
              <span className="flex items-center justify-between gap-2 font-semibold">{o.label}{on && <span className="rounded bg-sky-600 px-1.5 text-[10px] text-white">puesto</span>}</span>
              <span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">{o.efecto}</span>
            </button>
          );
        })}
      </div>
      {normal && !puesta(normal) && (
        <button type="button" onClick={() => s.cambia(normal.patch)} data-prueba="elem-normal" className="mt-2 flex w-full items-center justify-center gap-1 rounded-md border border-green-600 px-2 py-1.5 text-xs font-bold text-green-700">
          <RotateCcw className="h-3.5 w-3.5" />Volver a su estado normal
        </button>
      )}
    </div>
  );
}
