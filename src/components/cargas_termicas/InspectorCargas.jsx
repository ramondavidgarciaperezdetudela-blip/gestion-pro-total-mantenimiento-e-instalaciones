import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { kW, num, superficieLocal, potenciaComercial, RADIACION_SOLAR } from '@/lib/cargasTermicasLocales';
import CampoNumero from './CampoNumero';
import { IconoEquipo } from './EquipmentIconCard';
import { cq } from './clases';

const PARTES = {
  solar: ['Radiación solar', '#F59E0B'],
  transmision: ['Transmisión', '#64748B'],
  ocupantesSensible: ['Ocupantes sensible', '#0EA5E9'],
  ventilacionSensible: ['Ventilación sensible', '#06B6D4'],
  ocupantesLatente: ['Ocupantes latente', '#8B5CF6'],
  ventilacionLatente: ['Ventilación latente', '#A78BFA'],
  iluminacion: ['Iluminación', '#EAB308'],
  equipos: ['Equipos', '#94A3B8'],
  intermitencia: ['Suplemento intermitencia', '#B45309'],
};


const panel = 'z-20 rounded-xl border border-slate-200 bg-white/95 shadow-lg backdrop-blur-md';

/** Inspector plegable del local seleccionado: totales, desglose de cargas y datos editables. */
export default function InspectorCargas({ abierto, onAlternar, fila, estacion, resolver, onCambio, amplio = true }) {
  if (!abierto) {
    return (
      <aside className={cq(amplio, `${panel} p-2 lg:absolute lg:right-3 lg:top-16`)}>
        <button type="button" onClick={onAlternar} aria-label="Abrir inspector"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
      </aside>
    );
  }
  if (!fila) return null;
  const { local } = fila;
  const res = fila[estacion];
  const max = Math.max(1, ...Object.values(res.partes));
  const ventana = local.ventanas?.[0];
  const cambiarVentana = (c) => {
    const base = ventana ?? { area: 0, orientacion: 'S', g: 0.5 };
    onCambio({ ventanas: [{ ...base, ...c }, ...(local.ventanas ?? []).slice(1)] });
  };
  const interior = potenciaComercial(fila.verano.total);

  return (
    <aside aria-label="Inspector del local"
      className={cq(amplio, `${panel} flex flex-col gap-3 p-4 lg:absolute lg:bottom-14 lg:right-3 lg:top-16 lg:w-[320px] lg:overflow-y-auto`)}>
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Inspector</span>
        <button type="button" onClick={onAlternar} aria-label="Plegar inspector"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div>
        <h1 className="text-lg font-bold">{local.nombre}</h1>
        <p className="font-mono tabular-nums text-xs text-slate-500">{num(local.ancho, 2)} x {num(local.fondo, 2)} m · {num(superficieLocal(local), 1)} m² · h {num(local.altura, 2)} m</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className={`rounded-lg border bg-cyan-50 px-2.5 py-2 ${estacion === 'verano' ? 'border-cyan-300' : 'border-transparent'}`}>
          <div className="text-[11px] text-cyan-700">Verano</div>
          <div className="font-mono tabular-nums text-[21px] font-semibold">{kW(fila.verano.total)} kW</div>
        </div>
        <div className={`rounded-lg border bg-amber-50 px-2.5 py-2 ${estacion === 'invierno' ? 'border-amber-300' : 'border-transparent'}`}>
          <div className="text-[11px] text-amber-700">Invierno</div>
          <div className="font-mono tabular-nums text-[21px] font-semibold">{kW(fila.invierno.total)} kW</div>
        </div>
      </div>
      {estacion === 'verano' && local.climatizado && (
        <dl className="font-mono tabular-nums grid grid-cols-3 gap-1 text-[11px] text-slate-500">
          <div><dt>Sensible</dt><dd className="text-slate-900">{num(res.sensible)} W</dd></div>
          <div><dt>Latente</dt><dd className="text-slate-900">{num(res.latente)} W</dd></div>
          <div><dt>FCS</dt><dd className="text-slate-900">{num(res.fcs, 2)}</dd></div>
        </dl>
      )}

      <div className="flex flex-col gap-2">
        {Object.entries(res.partes).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
          <div key={k}>
            <div className="flex justify-between text-xs"><span>{PARTES[k][0]}</span><b className="font-mono tabular-nums">{num(v)} W</b></div>
            <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded" style={{ width: `${(v / max) * 100}%`, background: PARTES[k][1] }} /></div>
          </div>
        ))}
        {!local.climatizado && <p className="text-xs text-slate-500">Local sin climatizar: no suma carga.</p>}
      </div>

      {local.climatizado && (
        <p className="text-xs">Unidad interior propuesta: <b className="font-mono tabular-nums">{interior ? `${num(interior, 1)} kW` : 'fuera de gama'}</b></p>
      )}

      {local.equipos.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-slate-500">Equipos colocados</span>
          <div className="flex flex-wrap gap-1.5">
            {local.equipos.map((c, i) => (
              <span key={`${c}-${i}`} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1 pl-1 pr-0.5">
                <IconoEquipo el={resolver(c).el} iconSrc={resolver(c).iconSrc} size={24} />
                <span className="font-mono text-[11px] font-semibold text-[#0284C7]">{resolver(c).el?.glyph || c}</span>
                <button type="button" aria-label={`Quitar ${resolver(c).el?.label ?? c}`} onClick={() => onCambio({ equipos: local.equipos.filter((_, j) => j !== i) })}
                  className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <details open className="grid gap-2 border-t border-slate-200 pt-3">
        <summary className="mb-2 cursor-pointer text-[13px] font-semibold">Datos del local</summary>
        <div className="grid gap-2">
          <label htmlFor="l-clim" className="flex items-center justify-between text-xs text-slate-700">
            <span>Climatizado</span>
            <input id="l-clim" type="checkbox" checked={local.climatizado} onChange={(e) => onCambio({ climatizado: e.target.checked })} className="h-5 w-5 accent-sky-600" />
          </label>
          <CampoNumero id="l-ancho" etiqueta="Ancho" unidad="m" valor={local.ancho} min={0} onChange={(v) => onCambio({ ancho: v })} />
          <CampoNumero id="l-fondo" etiqueta="Fondo" unidad="m" valor={local.fondo} min={0} onChange={(v) => onCambio({ fondo: v })} />
          <CampoNumero id="l-ocup" etiqueta="Ocupantes" unidad="pers." valor={local.ocupantes} min={0} onChange={(v) => onCambio({ ocupantes: Math.round(v) })} />
          <CampoNumero id="l-vent" etiqueta="Ventilación" unidad="m³/h" valor={local.ventilacion} min={0} onChange={(v) => onCambio({ ventilacion: v })} />
          <CampoNumero id="l-ilum" etiqueta="Iluminación" unidad="W/m²" valor={local.iluminacion} min={0} onChange={(v) => onCambio({ iluminacion: v })} />
          <CampoNumero id="l-equi" etiqueta="Equipos interiores" unidad="W" valor={local.equiposW} min={0} onChange={(v) => onCambio({ equiposW: v })} />
          <CampoNumero id="l-muro" etiqueta="Muro exterior" unidad="m²" valor={local.muro?.area ?? 0} min={0} onChange={(v) => onCambio({ muro: { U: local.muro?.U ?? 0.49, area: v } })} />
          <CampoNumero id="l-umuro" etiqueta="U muro" unidad="W/m²K" valor={local.muro?.U ?? 0} min={0} onChange={(v) => onCambio({ muro: { area: local.muro?.area ?? 0, U: v } })} />
          <CampoNumero id="l-vidrio" etiqueta="Ventana" unidad="m²" valor={ventana?.area ?? 0} min={0} onChange={(v) => cambiarVentana({ area: v })} />
          <label htmlFor="l-orient" className="grid grid-cols-[minmax(0,1fr)_136px] items-center gap-2 text-xs text-slate-700">
            <span>Orientación</span>
            <select id="l-orient" value={ventana?.orientacion ?? 'S'} onChange={(e) => cambiarVentana({ orientacion: e.target.value })}
              className="h-9 rounded-md border border-slate-300 bg-white px-2 text-base">
              {Object.keys(RADIACION_SOLAR).map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <CampoNumero id="l-g" etiqueta="Factor solar g" valor={ventana?.g ?? 0.5} min={0} onChange={(v) => cambiarVentana({ g: v })} />
        </div>
      </details>
    </aside>
  );
}
