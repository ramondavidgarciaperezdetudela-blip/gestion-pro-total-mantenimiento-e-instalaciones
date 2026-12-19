import React from 'react';
import { AlertTriangle, OctagonAlert, Info, CheckCircle2 } from 'lucide-react';
import { fmtTiempo } from '@/lib/simulador/alarmas';
import { NOMBRE_OBJETIVO } from '@/lib/simulador/configuracion';

const cls = 'rounded-md border border-border bg-input px-2 py-1 text-xs';

export function Control({ c, valor, onChange }) {
  if (c.tipo === 'sw') {
    return (
      <label className="flex items-center justify-between gap-2 py-0.5 text-xs" data-prueba={`ctl-${c.k}`}>
        <span>{c.label}</span>
        <input type="checkbox" checked={!!valor} onChange={(e) => onChange({ [c.k]: e.target.checked })} className="h-4 w-4" />
      </label>
    );
  }
  if (c.tipo === 'sel') {
    return (
      <label className="flex flex-col gap-0.5 py-0.5 text-xs" data-prueba={`ctl-${c.k}`}>
        <span className="text-muted-foreground">{c.label}</span>
        <select className={cls} value={valor} onChange={(e) => onChange({ [c.k]: e.target.value })}>
          {c.opciones.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
        </select>
      </label>
    );
  }
  return (
    <div className="flex flex-col gap-0.5 py-0.5 text-xs" data-prueba={`ctl-${c.k}`}>
      <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground">{c.label}</span>
        <span className="flex items-center gap-1"><input type="number" className={`${cls} w-20 text-right`} value={valor} min={c.min} max={c.max} step={c.step} onChange={(e) => { const n = parseFloat(e.target.value); if (Number.isFinite(n)) onChange({ [c.k]: n }); }} /><span className="w-8 text-[10px] text-muted-foreground">{c.unit}</span></span></div>
      <input type="range" min={c.min} max={c.max} step={c.step} value={valor} onChange={(e) => onChange({ [c.k]: parseFloat(e.target.value) })} className="w-full accent-cyan-600" />
    </div>
  );
}

export function GrupoControles({ g, ent, onChange, abierto }) {
  return (
    <details open={abierto} className="rounded-lg border border-border bg-card" data-prueba={`grupo-${g.id}`}>
      <summary className="cursor-pointer select-none px-3 py-2 text-xs font-bold">{g.nombre}</summary>
      <div className="flex flex-col gap-1 border-t border-border px-3 py-2">{g.campos.map((c) => <Control key={c.k} c={c} valor={ent[c.k]} onChange={onChange} />)}</div>
    </details>
  );
}

const ICONO = { disparo: OctagonAlert, aviso: AlertTriangle, info: Info };
const COLOR = { disparo: 'border-red-500/60 bg-red-500/10 text-red-700', aviso: 'border-amber-500/60 bg-amber-500/10 text-amber-800', info: 'border-sky-500/50 bg-sky-500/10 text-sky-800' };

export function PanelAlarmas({ alarmas, validaciones, est, m, onRearmar, onSilenciar }) {
  const disparos = alarmas.filter((a) => a.nivel === 'disparo').length;
  return (
    <div className="flex flex-col gap-2" data-prueba="panel-alarmas">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold">Alarmas y seguridades</h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${alarmas.some((a) => a.nivel !== 'info') ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'}`} data-prueba="estado-global">
          {alarmas.some((a) => a.nivel !== 'info') ? `${alarmas.filter((a) => a.nivel !== 'info').length} activa(s)` : 'Sin alarmas'}</span>
        <button type="button" onClick={onRearmar} data-prueba="btn-rearmar" className="ml-auto rounded-md border border-border px-2 py-1 text-xs">Rearmar protecciones</button>
        <button type="button" onClick={onSilenciar} data-prueba="btn-silenciar" className="rounded-md border border-border px-2 py-1 text-xs">{est.sirenaSilenciada ? 'Activar sirena' : 'Silenciar sirena'}</button>
      </div>
      {m.sirena && <div className="rounded border border-red-500 bg-red-600 p-2 text-center text-xs font-bold text-white" style={{ animation: 'simblink 0.7s infinite' }}>SIRENA ACTIVA</div>}
      {m.ventEmergencia && <div className="rounded border border-amber-500 bg-amber-500/20 p-2 text-center text-xs font-bold text-amber-800">Ventilación de emergencia en marcha</div>}
      {m.paradas?.size > 0 && <div className="rounded border border-border bg-muted p-2 text-[11px]" data-prueba="paradas">Elementos parados por el sistema de emergencia: <b>{[...m.paradas].filter((p) => NOMBRE_OBJETIVO[p]).map((p) => NOMBRE_OBJETIVO[p]).join(', ') || 'ninguno'}</b></div>}
      {!alarmas.length && <div className="flex items-center gap-2 rounded border border-emerald-500/40 bg-emerald-500/10 p-2 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4" />Todo funciona dentro de lo previsto.</div>}
      {alarmas.map((a) => { const I = ICONO[a.nivel] || Info; return (
        <div key={a.id} className={`rounded-md border p-2 text-xs ${COLOR[a.nivel]}`} data-prueba="alarma-activa" data-alarma={a.id}>
          <div className="flex items-center gap-1.5 font-bold"><I className="h-4 w-4" />{a.nombre}<span className="ml-auto font-mono text-[10px] font-normal">desde {fmtTiempo(a.desde || 0)}</span></div>
          {a.causa && <div className="mt-1">{a.causa}</div>}
          {a.revisar && <div className="mt-0.5 opacity-80">Revisar: {a.revisar}</div>}
          {a.enclava && <div className="mt-0.5 text-[10px] font-semibold">Enclavada: hay que rearmarla a mano cuando la causa esté resuelta.</div>}
        </div>); })}
      {validaciones.length > 0 && (
        <div className="flex flex-col gap-1" data-prueba="validaciones">
          <h4 className="text-xs font-bold">Revisión de los datos introducidos</h4>
          {validaciones.map((v, i) => <div key={i} className={`rounded border p-1.5 text-[11px] ${v.nivel === 'mal' ? COLOR.disparo : v.nivel === 'aviso' ? COLOR.aviso : COLOR.info}`}>{v.texto}</div>)}
        </div>)}
      <span className="sr-only">{disparos}</span>
    </div>
  );
}

export function MatrizEmergencia({ cfg, ent, onChange }) {
  const defs = cfg.defs.filter((d) => d.nivel !== 'info' && (d.parada?.length || d.nivel === 'disparo'));
  return (
    <details className="rounded-lg border border-border bg-card" data-prueba="matriz-emergencia">
      <summary className="cursor-pointer select-none px-3 py-2 text-xs font-bold">Sistema de emergencia: qué para cada alarma</summary>
      <div className="overflow-x-auto border-t border-border p-2">
        <table className="w-full text-[11px]">
          <thead><tr><th className="p-1 text-left">Alarma</th>{cfg.objetivos.map((o) => <th key={o} className="p-1 text-center font-semibold">{NOMBRE_OBJETIVO[o]}</th>)}</tr></thead>
          <tbody>{defs.map((d) => { const lista = ent.matriz?.[d.id] ?? d.parada ?? []; return (
            <tr key={d.id} className="border-t border-border"><td className="p-1">{d.nombre}</td>
              {cfg.objetivos.map((o) => <td key={o} className="p-1 text-center"><input type="checkbox" checked={lista.includes(o)} data-prueba={`mx-${d.id}-${o}`}
                onChange={(e) => onChange({ matriz: { ...(ent.matriz || {}), [d.id]: e.target.checked ? [...lista, o] : lista.filter((x) => x !== o) } })} /></td>)}</tr>); })}</tbody>
        </table>
      </div>
    </details>
  );
}

export function Lecturas({ filas }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4" data-prueba="lecturas">
      {filas.map(([a, b]) => <div key={a} className="rounded-md border border-border bg-card px-2 py-1.5"><div className="text-[10px] text-muted-foreground">{a}</div><div className="text-sm font-bold tabular-nums">{b}</div></div>)}
    </div>
  );
}

export function Grafica({ hist, titulo, etiquetaA, etiquetaB, claveA = 'tCam', claveB = 'te' }) {
  if (hist.length < 2) return <div className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">La gráfica se va dibujando con el tiempo simulado.</div>;
  const W = 600; const H = 150;
  const serie = (k) => hist.map((h) => h[k]);
  const a = serie(claveA); const b = serie(claveB);
  const t0 = hist[0].t; const t1 = hist[hist.length - 1].t || 1;
  const lim = (arr) => { const lo = Math.min(...arr); const hi = Math.max(...arr); return [lo, hi === lo ? lo + 1 : hi]; };
  const pl = (arr) => { const [lo, hi] = lim(arr); return arr.map((v, i) => `${(((hist[i].t - t0) / Math.max(1, t1 - t0)) * (W - 50) + 40).toFixed(1)},${(H - 18 - ((v - lo) / (hi - lo)) * (H - 34)).toFixed(1)}`).join(' '); };
  const [la, ha] = lim(a); const [lb, hb] = lim(b);
  return (
    <div data-prueba="grafica"><div className="mb-1 text-xs font-bold">{titulo}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-md border border-border bg-white">
        <polyline points={pl(a)} fill="none" stroke="#0e7490" strokeWidth="2" /><polyline points={pl(b)} fill="none" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />
        <text x="4" y="14" fontSize="10" fill="#0e7490">{etiquetaA} {ha.toFixed(1)}</text><text x="4" y={H - 20} fontSize="10" fill="#0e7490">{la.toFixed(1)}</text>
        <text x={W - 4} y="14" fontSize="10" fill="#dc2626" textAnchor="end">{etiquetaB} {hb.toFixed(1)} / {lb.toFixed(1)}</text>
        <text x={W - 4} y={H - 4} fontSize="10" fill="#64748b" textAnchor="end">{fmtTiempo(t1)}</text>
      </svg></div>
  );
}

export function Registro({ log }) {
  return (
    <details className="rounded-lg border border-border bg-card" open data-prueba="registro">
      <summary className="cursor-pointer select-none px-3 py-2 text-xs font-bold">Registro de sucesos ({log.length})</summary>
      <ul className="max-h-48 overflow-auto border-t border-border p-2 text-[11px]">
        {!log.length && <li className="text-muted-foreground">Aún no ha pasado nada.</li>}
        {log.map((l, i) => <li key={i} className="flex gap-2 border-b border-border/50 py-0.5"><span className="font-mono text-muted-foreground">{fmtTiempo(l.t)}</span><span className={l.nivel === 'disparo' ? 'font-semibold text-red-700' : l.nivel === 'aviso' ? 'text-amber-700' : l.nivel === 'ok' ? 'text-emerald-700' : ''}>{l.texto}</span></li>)}
      </ul>
    </details>
  );
}
