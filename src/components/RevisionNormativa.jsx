import React, { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Printer, Wand2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { revisarNormativa } from '@/lib/normativa';

const ICONO = { ok: [CheckCircle2, 'text-emerald-600'], aviso: [AlertTriangle, 'text-amber-600'], error: [XCircle, 'text-red-600'], info: [Info, 'text-sky-600'] };
const ORDEN = { error: 0, aviso: 1, ok: 2, info: 3 };

export default function RevisionNormativa({ cuadro, onImprimir, onUso, onCorregir, auto, onDeshacer, onGrado, onConfirmar }) {
  const r = useMemo(() => revisarNormativa(cuadro), [cuadro]);
  const grupos = ['REBT', 'Solar'].filter((g) => r.items.some((i) => i.grupo === g));
  const d = r.solar?.dim; const a = r.solar?.anual;
  return (
    <div className="space-y-3" data-prueba="revision-normativa">
      <section className={`rounded-xl border p-3 ${r.cumple ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold" data-prueba="veredicto">{r.todoOk ? '✔ Todo correcto: cumple la normativa revisada' : r.cumple ? (r.cuenta.aviso ? 'Sin incumplimientos graves, con avisos' : 'Sin incumplimientos detectados') : `${r.cuenta.error} incumplimiento(s) que corregir`}</h2>
          <span className="text-xs">✔ {r.cuenta.ok} correctos · ⚠ {r.cuenta.aviso} avisos · ✖ {r.cuenta.error} errores · ℹ {r.cuenta.info} notas</span>
          <label className="ml-auto text-xs">Uso de la instalación
            <select className="ml-2 rounded border px-2 py-1 text-sm" value={cuadro.uso || 'vivienda'} onChange={(e) => onUso(e.target.value)}><option value="vivienda">Vivienda (ITC-BT-25)</option><option value="otro">Local, industria u otro</option></select></label>
          {onImprimir && <Button size="sm" onClick={onImprimir} data-prueba="imprimir-memoria"><Printer className="mr-1 h-4 w-4" />Imprimir memoria</Button>}
        </div>
        {onGrado && (cuadro.uso || 'vivienda') === 'vivienda' && (
          <label className="mt-2 block text-xs">Grado de electrificación (ITC-BT-10)
            <select className="ml-2 rounded border px-2 py-1 text-sm" value={cuadro.electrificacion || ''} onChange={(e) => onGrado(e.target.value)} data-prueba="grado-electrificacion"><option value="">Sin definir</option><option value="basica">Básica (5.750 W, general ≥ 25 A)</option><option value="elevada">Elevada (9.200 W, general ≥ 40 A)</option></select>
          </label>
        )}
        {onCorregir && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={onCorregir} data-prueba="autocorregir"><Wand2 className="mr-1 h-4 w-4" />Corregir automáticamente según el reglamento</Button>
            {auto && onDeshacer && <Button size="sm" variant="outline" onClick={onDeshacer} data-prueba="deshacer-auto"><Undo2 className="mr-1 h-4 w-4" />Deshacer la corrección</Button>}
          </div>
        )}
        <p className="mt-1 text-xs text-slate-600">{r.aviso}</p>
      </section>
      {auto && (
        <section className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-sm" data-prueba="cambios-auto">
          <h3 className="mb-1 font-semibold">{auto.cambios.length ? `Corrección automática: ${auto.cambios.length} cambio(s) aplicados` : 'Corrección automática: no hacía falta cambiar nada'}</h3>
          {auto.cambios.length > 0 && <ul className="list-disc space-y-0.5 pl-5 text-xs">{auto.cambios.map((c, i) => <li key={i}>{c}</li>)}</ul>}
          {auto.pendientes.length > 0 && <div className="mt-2 text-xs"><b>Queda por resolver a mano</b> (no se puede inventar):<ul className="list-disc pl-5">{auto.pendientes.map((p, i) => <li key={i}>{p.titulo}</li>)}</ul></div>}
          <p className="mt-2 text-xs text-slate-600">Revisa los cambios: es una propuesta orientativa y el instalador autorizado o el técnico titulado es quien firma.</p>
        </section>
      )}
      {d && (
        <section className="rounded-xl border bg-white p-3 text-xs">
          <h3 className="mb-2 text-sm font-semibold">Dimensionado de la instalación solar</h3>
          <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            <div>Generador: <b>{d.N} placas · {d.kwp.toFixed(2)} kWp</b></div><div>Cadenas: <b>{d.nStr} × {d.porStr}</b> placas</div><div>Inversor: <b>{d.kw} kW {d.tri ? 'trifásico' : 'monofásico'}</b></div>
            <div>Tensión en frío: <b>{Math.round(d.vocFrio)} V</b></div><div>Tensión en caliente: <b>{Math.round(d.vmpCal)} V</b></div><div>Relación DC/AC: <b>{d.ratio.toFixed(2)}</b></div>
            <div>Cable de cadena: <b>{d.secDc} mm²</b> (caída {d.caidaDc.toFixed(1)} %)</div><div>Cable de salida AC: <b>{d.secAc} mm²</b> ({d.iAc.toFixed(1)} A, caída {d.caidaAc.toFixed(1)} %)</div>
            {a && <div>Producción: <b>{Math.round(a.kwh).toLocaleString('es-ES')} kWh/año</b> ({Math.round(a.kwhPorKwp)} kWh/kWp)</div>}
          </div>
        </section>
      )}
      {grupos.map((g) => (
        <section key={g} className="rounded-xl border bg-white p-3">
          <h3 className="mb-2 text-sm font-semibold">{g === 'REBT' ? 'Instalación eléctrica (REBT)' : 'Instalación solar fotovoltaica'}</h3>
          <ul className="space-y-1.5">
            {r.items.filter((i) => i.grupo === g).sort((x, y) => ORDEN[x.estado] - ORDEN[y.estado]).map((i, k) => { const [Ic, col] = ICONO[i.estado]; return (
              <li key={k} className="flex gap-2 text-sm" data-estado={i.estado}><Ic className={`mt-0.5 h-4 w-4 shrink-0 ${col}`} /><div><div><span className="font-medium">{i.titulo}</span> <span className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-600">{i.ref}</span></div>{i.detalle && <div className="text-xs text-slate-600">{i.detalle}</div>}{i.confirmar && onConfirmar && <label className="mt-0.5 flex items-center gap-1.5 text-xs text-sky-800"><input type="checkbox" onChange={() => onConfirmar(i.confirmar)} data-prueba={`confirmar-${i.confirmar}`} />Lo he comprobado y cumple (queda marcado en verde)</label>}</div></li>); })}
          </ul>
        </section>
      ))}
    </div>
  );
}
