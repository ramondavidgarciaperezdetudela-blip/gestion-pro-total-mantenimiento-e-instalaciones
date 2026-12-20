import React, { useState, useEffect, useRef } from 'react';
import { Stethoscope, Undo2, Download } from 'lucide-react';
import { MEDIDAS, diagnosticar, formatoMedida } from '@/lib/simulador/diagnostico';

/**
 * Panel de diagnóstico del simulador. Se escriben las medidas reales (presiones, temperaturas, intensidad...) y el simulador
 * se pone en la situación que las explica y avisa de las averías probables. También funciona al revés: lo que mide el
 * simulador ahora se ve en cada casilla (como valor actual) y se puede copiar con un botón.
 */
export default function PanelDiagnostico({ cfg, s, iniciales }) {
  const medidas = MEDIDAS[cfg.familia || cfg.id] || [];
  const [texto, setTexto] = useState({});
  const [res, setRes] = useState(null);
  const anterior = useRef(null);

  // Datos que llegan desde la pantalla de diagnóstico de carga.
  useEffect(() => {
    if (iniciales && Object.keys(iniciales).length) {
      const t = {};
      for (const [k, v] of Object.entries(iniciales)) t[k] = String(v);
      setTexto(t);
    }
  }, [iniciales]);

  const vivo = (md) => { try { const x = md.leer(s.m || {}, s.ent); return Number.isFinite(x) ? x : null; } catch { return null; } };
  const valores = () => {
    const v = {};
    for (const md of medidas) { const x = parseFloat(String(texto[md.k] ?? '').replace(',', '.')); if (Number.isFinite(x)) v[md.k] = x; }
    return v;
  };

  const simular = () => {
    const r = diagnosticar(cfg, s.ent, valores());
    setRes(r);
    if (!r.ok) return;
    anterior.current = { ...s.ent };
    s.cambia(r.parche);
    if (r.estado && Object.keys(r.estado).length) s.ponEstado(r.estado);
  };
  const volver = () => { if (anterior.current) { s.cambia(anterior.current); anterior.current = null; setRes(null); } };
  const copiarVivo = () => {
    const t = {};
    for (const md of medidas) { const x = vivo(md); if (x != null) t[md.k] = formatoMedida(md, x); }
    setTexto(t); setRes(null);
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3" data-prueba="sim-diagnostico">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Stethoscope className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold">Diagnóstico: simular con mis medidas</h3>
        <button type="button" onClick={copiarVivo} data-prueba="diag-copiar" className="ml-auto flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px]"><Download className="h-3 w-3" />Copiar lo que mide el simulador</button>
      </div>
      <p className="mb-2 text-[11px] text-muted-foreground">Escribe lo que has medido en el equipo (mínimo dos presiones o temperaturas). El simulador se pone como tu equipo y te dice qué revisar. Debajo de cada casilla se ve el valor actual del simulador.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {medidas.map((md) => {
          const x = vivo(md);
          return (
            <label key={md.k} className="flex flex-col gap-0.5 text-[11px]">
              <span className="font-medium">{md.label} ({md.unit})</span>
              <input type="text" inputMode="decimal" value={texto[md.k] ?? ''} onChange={(e) => setTexto((t) => ({ ...t, [md.k]: e.target.value }))} data-prueba={`diag-${md.k}`} placeholder="sin dato" className="rounded border border-border bg-background px-2 py-1 text-xs" />
              <span className="text-[10px] text-muted-foreground">Simulador: {x == null ? '-' : formatoMedida(md, x)}</span>
            </label>
          );
        })}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={simular} data-prueba="diag-simular" className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">Simular con estos datos</button>
        <button type="button" onClick={volver} disabled={!anterior.current} data-prueba="diag-volver" className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-40"><Undo2 className="h-3 w-3" />Volver a como estaba</button>
      </div>
      {res && !res.ok && <p className="mt-2 rounded border border-amber-400 bg-amber-50 p-2 text-xs text-amber-900" data-prueba="diag-aviso">{res.motivo}</p>}
      {res?.ok && (
        <div className="mt-2 rounded border border-border p-2 text-xs" data-prueba="diag-resultado">
          {res.bien
            ? <p className="font-medium text-green-700">Con estas medidas el equipo parece sano: no se detecta ninguna avería.</p>
            : <><p className="mb-1 font-bold text-red-700">Fallos probables a revisar:</p>
              <ul className="flex flex-col gap-1">{res.causas.map((c) => <li key={c.k}><b>{c.texto}.</b> <span className="text-muted-foreground">{c.revisar}</span></li>)}</ul></>}
          {!res.buena && <p className="mt-1 text-[11px] text-amber-800">Las medidas no encajan del todo con un solo fallo: revisa que estén bien tomadas o añade más datos.</p>}
          <p className="mt-1 text-[11px] text-muted-foreground">El simulador ya está puesto con estos datos: mira las alarmas y las gráficas, y cambia cualquier control para ver cómo varía.</p>
        </div>
      )}
    </div>
  );
}
