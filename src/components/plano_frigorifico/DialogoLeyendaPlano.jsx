import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import PlanoSimbolo from '@/components/plano_frigorifico/PlanoSimbolo';
import { elementoDe } from '@/lib/planoFrigorificoCatalogo';
import { numerarElementos, codigosConexiones } from '@/lib/planoNumeracion';
import { datosDeElemento, datosDeConexion } from '@/lib/planoPaquete';
import { longitudConexion } from '@/lib/planoCalculo';
import { LINEAS } from '@/lib/planoLineas';

const NOMBRE_LINEA = { refrigerante: 'Tubería frigorífica', electrica: 'Línea eléctrica', conducto: 'Conducto', desague: 'Desagüe', agua_fria: 'Agua fría', acs: 'ACS', calefaccion: 'Calefacción', gas: 'Gas', solar_ida: 'Circuito solar - ida', solar_retorno: 'Circuito solar - retorno', retorno_acs: 'Retorno de ACS' };
const fmt = (n, d = 2) => Number(n || 0).toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: d });
const nombreDe = (e) => e?.label || elementoDe(e?.type || e?.id)?.label || e?.type || '?';

/** Filas de la leyenda completa: equipos numerados y líneas con su código, medidas y datos. */
export function filasLeyenda(plan) {
  const elements = plan.elements || [], connections = plan.connections || [], scale = plan.scale || 50;
  const nums = numerarElementos(elements), cods = codigosConexiones(connections);
  const equipos = elements.filter((e) => nums.has(e.id)).map((e) => {
    const def = elementoDe(e.type || e.id);
    return { el: e, def, n: nums.get(e.id), nombre: nombreDe(e), datos: datosDeElemento(e), precio: Number(e.datos?.precio_proveedor) || 0, proveedor: e.datos?.proveedor || '' };
  });
  const lineas = connections.map((c) => {
    const a = elements.find((e) => e.id === c.from_id), b = elements.find((e) => e.id === c.to_id);
    return { c, codigo: cods.get(c.id), tipo: NOMBRE_LINEA[c.type] || 'Línea', desde: nombreDe(a), hasta: nombreDe(b), metros: longitudConexion(c, elements, scale), datos: datosDeConexion(c), color: LINEAS[c.type]?.color || '#64748b' };
  });
  const porTipo = {};
  lineas.forEach((l) => { porTipo[l.tipo] = (porTipo[l.tipo] || 0) + l.metros; });
  return { equipos, lineas, metrosPorTipo: Object.entries(porTipo).map(([tipo, m]) => ({ tipo, m })) };
}

export default function DialogoLeyendaPlano({ open, onClose, plan }) {
  const f = useMemo(() => (open ? filasLeyenda(plan) : null), [open, plan]);
  if (!open) return null;
  return createPortal(
    <div className="leyenda-print-root fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-3" onClick={onClose} data-prueba="dialogo-leyenda">
      <style>{'@media print { body > *:not(.leyenda-print-root) { display: none !important; } .leyenda-print-root { position: static !important; background: #fff !important; padding: 0 !important; } .leyenda-print-root .no-imprimir { display: none !important; } .leyenda-print-root > div { max-height: none !important; box-shadow: none !important; } }'}</style>
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center gap-2">
          <h3 className="flex-1 text-sm font-bold">Leyenda del plano: símbolos, equipos, tuberías y cables</h3>
          <button type="button" className="no-imprimir flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs" onClick={() => window.print()} data-prueba="imprimir-leyenda"><Printer className="h-3.5 w-3.5" />Imprimir</button>
          <button type="button" className="no-imprimir rounded p-1 hover:bg-muted" onClick={onClose} aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </div>
        <h4 className="mb-1 text-xs font-bold">Equipos ({f.equipos.length})</h4>
        <table className="mb-4 w-full text-[11px]" data-prueba="leyenda-equipos">
          <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="w-8 p-1">N.º</th><th className="w-14 p-1">Símbolo</th><th className="p-1">Equipo</th><th className="p-1">Datos</th><th className="p-1 text-right">Precio</th></tr></thead>
          <tbody>{f.equipos.map((r) => (
            <tr key={r.el.id} className="border-b border-border/50 align-top">
              <td className="p-1"><span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">{r.n}</span></td>
              <td className="p-1">{r.def && <svg width="48" height="36" viewBox="-24 -18 48 36"><PlanoSimbolo el={{ ...r.def, type: r.def.id, id: `ley-${r.el.id}`, datos: {}, w_m: r.def.w_m || 0.6, h_m: r.def.h_m || 0.6 }} scale={36 / Math.max(r.def.w_m || 0.6, r.def.h_m || 0.6)} mini /></svg>}</td>
              <td className="p-1 font-semibold">{r.nombre}{r.proveedor ? <div className="text-[10px] font-normal text-muted-foreground">{r.proveedor}</div> : null}</td>
              <td className="p-1 text-muted-foreground">{r.datos.map(([k, v]) => `${k}: ${v}`).join(' · ') || '-'}</td>
              <td className="p-1 text-right tabular-nums">{r.precio ? `${fmt(r.precio, 2)} €` : '-'}</td>
            </tr>))}
          </tbody>
        </table>
        <h4 className="mb-1 text-xs font-bold">Tuberías, conductos y cables ({f.lineas.length})</h4>
        <table className="w-full text-[11px]" data-prueba="leyenda-lineas">
          <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="w-12 p-1">Código</th><th className="p-1">Línea</th><th className="p-1">Recorrido</th><th className="p-1">Datos</th><th className="p-1 text-right">Metros</th></tr></thead>
          <tbody>{f.lineas.map((l) => (
            <tr key={l.c.id} className="border-b border-border/50 align-top">
              <td className="p-1"><span className="inline-block rounded-full px-1.5 text-[10px] font-bold text-white" style={{ background: l.color }}>{l.codigo}</span></td>
              <td className="p-1 font-semibold">{l.tipo}</td>
              <td className="p-1">{l.desde} {'->'} {l.hasta}</td>
              <td className="p-1 text-muted-foreground">{l.datos.join(' · ') || '-'}</td>
              <td className="p-1 text-right tabular-nums">{fmt(l.metros, 1)} m</td>
            </tr>))}
          </tbody>
        </table>
        {f.metrosPorTipo.length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">Total: {f.metrosPorTipo.map((x) => `${x.tipo} ${fmt(x.m, 1)} m`).join(' · ')}</p>}
      </div>
    </div>,
    document.body,
  );
}
