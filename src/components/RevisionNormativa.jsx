import React, { useMemo } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { revisarNormativa } from '@/lib/normativa';

const ICONO = { ok: [CheckCircle2, 'text-emerald-600'], aviso: [AlertTriangle, 'text-amber-600'], error: [XCircle, 'text-red-600'], info: [Info, 'text-sky-600'] };
const ORDEN = { error: 0, aviso: 1, ok: 2, info: 3 };

export default function RevisionNormativa({ cuadro, onImprimir, onUso }) {
  const r = useMemo(() => revisarNormativa(cuadro), [cuadro]);
  const grupos = ['REBT', 'Solar'].filter((g) => r.items.some((i) => i.grupo === g));
  const d = r.solar?.dim; const a = r.solar?.anual;
  return (
    <div className="space-y-3" data-prueba="revision-normativa">
      <section className={`rounded-xl border p-3 ${r.cumple ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'}`}>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold" data-prueba="veredicto">{r.cumple ? (r.cuenta.aviso ? 'Sin incumplimientos graves, con avisos' : 'Sin incumplimientos detectados') : `${r.cuenta.error} incumplimiento(s) que corregir`}</h2>
          <span className="text-xs">✔ {r.cuenta.ok} correctos · ⚠ {r.cuenta.aviso} avisos · ✖ {r.cuenta.error} errores · ℹ {r.cuenta.info} notas</span>
          <label className="ml-auto text-xs">Uso de la instalación
            <select className="ml-2 rounded border px-2 py-1 text-sm" value={cuadro.uso || 'vivienda'} onChange={(e) => onUso(e.target.value)}><option value="vivienda">Vivienda (ITC-BT-25)</option><option value="otro">Local, industria u otro</option></select></label>
          {onImprimir && <Button size="sm" onClick={onImprimir} data-prueba="imprimir-memoria"><Printer className="mr-1 h-4 w-4" />Imprimir memoria</Button>}
        </div>
        <p className="mt-1 text-xs text-slate-600">{r.aviso}</p>
      </section>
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
              <li key={k} className="flex gap-2 text-sm" data-estado={i.estado}><Ic className={`mt-0.5 h-4 w-4 shrink-0 ${col}`} /><div><div><span className="font-medium">{i.titulo}</span> <span className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-600">{i.ref}</span></div>{i.detalle && <div className="text-xs text-slate-600">{i.detalle}</div>}</div></li>); })}
          </ul>
        </section>
      ))}
    </div>
  );
}
