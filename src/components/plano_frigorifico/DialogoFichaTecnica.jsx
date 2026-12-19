import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardList } from 'lucide-react';

/**
 * Ficha técnica de un equipo recién colocado (compresor, grupo de frío, evaporador,
 * condensadora, puerta de cámara...). Pide los datos del catálogo (gas refrigerante,
 * potencia, medidas...) en el momento, para no tener que buscarlos luego en el panel.
 * Va en un portal sobre <body> para que salga también en pantalla completa.
 */
export default function DialogoFichaTecnica({ elemento, def, onSave, onClose }) {
  const [vals, setVals] = useState(() => {
    const v = {};
    (def?.campos || []).forEach((c) => {
      const actual = elemento?.datos?.[c.id];
      v[c.id] = actual ?? c.porDefecto ?? '';
    });
    return v;
  });
  const [marca, setMarca] = useState(elemento?.brand || '');
  const [modelo, setModelo] = useState(elemento?.model || '');
  const [etiqueta, setEtiqueta] = useState(elemento?.label || '');
  if (!elemento || !def) return null;
  const poner = (k, v) => setVals((p) => ({ ...p, [k]: v }));
  const guardar = () => {
    const datos = { ...(elemento.datos || {}) };
    Object.entries(vals).forEach(([k, v]) => { if (v !== '' && v !== undefined) datos[k] = v; });
    const cambio = { datos, brand: marca, model: modelo, label: etiqueta || elemento.label };
    // En los huecos, el ancho de la ficha manda sobre el del icono.
    if (vals.ancho_cm) cambio.w_m = Number(String(vals.ancho_cm).replace(',', '.')) / 100 || elemento.w_m;
    onSave(cambio);
  };
  const cls = 'w-full rounded-md border border-border bg-input px-2 py-1.5 text-xs';
  return createPortal(
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-4" onClick={onClose} data-prueba="dialogo-ficha">
      <div className="w-full max-w-md rounded-xl bg-card border border-border p-4 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary/15"><ClipboardList className="w-4 h-4 text-primary" /></div>
          <div>
            <h3 className="text-sm font-bold">Datos técnicos: {def.label}</h3>
            <p className="text-[11px] text-muted-foreground">Rellena lo que sepas; se puede cambiar luego en el panel del equipo.</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Etiqueta</span>
            <input value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} className={cls} data-prueba="ficha-etiqueta" /></label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Marca</span>
              <input value={marca} onChange={(e) => setMarca(e.target.value)} className={cls} data-prueba="ficha-marca" /></label>
            <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Modelo</span>
              <input value={modelo} onChange={(e) => setModelo(e.target.value)} className={cls} data-prueba="ficha-modelo" /></label>
          </div>
          {(def.campos || []).map((c) => (
            <label key={c.id} className="flex flex-col gap-0.5 text-[11px]">
              <span className="text-muted-foreground">{c.etiqueta}</span>
              {c.tipo === 'opcion' ? (
                <select value={vals[c.id] ?? ''} onChange={(e) => poner(c.id, e.target.value)} className={cls} data-prueba={`ficha-${c.id}`}>
                  <option value="">—</option>
                  {c.opciones.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input inputMode={c.tipo === 'numero' ? 'decimal' : undefined} value={vals[c.id] ?? ''} onChange={(e) => poner(c.id, e.target.value)}
                  className={cls} data-prueba={`ficha-${c.id}`} />
              )}
              {c.ayuda && <span className="text-[10px] text-muted-foreground">{c.ayuda}</span>}
            </label>
          ))}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md border border-border px-3 py-1.5 text-xs" data-prueba="ficha-omitir">Rellenar después</button>
          <button type="button" onClick={guardar} className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground" data-prueba="ficha-guardar">Guardar datos</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
