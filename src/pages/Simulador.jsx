import React, { useMemo, useState, useRef } from 'react';
import { Play, Pause, RotateCcw, FastForward, Siren, Snowflake, Image as Imagen, Workflow, Maximize2, Minimize2 } from 'lucide-react';
import { SISTEMAS } from '@/lib/simulador/configuracion';
import { useSimulador } from '@/components/simulador/useSimulador';
import EsquemaFrio from '@/components/simulador/EsquemaFrio';
import EsquemaClima from '@/components/simulador/EsquemaClima';
import EsquemaVent from '@/components/simulador/EsquemaVent';
import { GrupoControles, PanelAlarmas, MatrizEmergencia, Lecturas, Grafica, Registro } from '@/components/simulador/Paneles';
import { fmtTiempo } from '@/lib/simulador/alarmas';
import PanelElemento from '@/components/simulador/PanelElemento';
import PanelDiagnostico from '@/components/simulador/PanelDiagnostico';
import { useParametrosUrl } from '@/lib/parametrosUrl';

const ESQUEMAS = { frio: EsquemaFrio, clima: EsquemaClima, vent: EsquemaVent };
const VELOCIDADES = [[1, '×1'], [10, '×10'], [60, '×60'], [300, '×300'], [1200, '×1200']];

function Sistema({ cfg, iniciales }) {
  const s = useSimulador(cfg);
  // Averías que se pueden quitar: al pulsar otra vez vuelve el valor que había antes.
  const previos = useRef({});
  const activa = (patch) => Object.entries(patch).every(([k, v]) => s.ent[k] === v);
  const alternar = (t, patch) => {
    if (activa(patch) && previos.current[t]) { s.cambia(previos.current[t]); delete previos.current[t]; return; }
    previos.current[t] = Object.fromEntries(Object.keys(patch).map((k) => [k, s.ent[k]]));
    s.cambia(patch);
  };
  const quitarTodas = () => {
    const total = {};
    for (const [, patch] of cfg.averias) for (const k of Object.keys(patch)) total[k] = cfg.entradas[k];
    previos.current = {}; s.cambia(total);
  };
  const [modo, setModo] = useState('simbolo');
  const [sel, setSel] = useState(null);
  const [grande, setGrande] = useState(false);
  const Esquema = ESQUEMAS[cfg.id];
  const validaciones = useMemo(() => cfg.validar(s.ent), [cfg, s.ent]);
  const hay = s.alarmas.some((a) => a.nivel !== 'info');
  return (
    <div className="flex flex-col gap-3" data-prueba={`sim-${cfg.id}`}>
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2">
        <button type="button" onClick={() => s.setCorre(!s.corre)} data-prueba="btn-play" className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
          {s.corre ? <><Pause className="h-3.5 w-3.5" />Pausar</> : <><Play className="h-3.5 w-3.5" />Seguir</>}</button>
        <div className="flex items-center gap-1 text-xs"><FastForward className="h-3.5 w-3.5 text-muted-foreground" />
          {VELOCIDADES.map(([v, t]) => <button key={v} type="button" onClick={() => s.setVel(v)} data-prueba={`vel-${v}`} className={`rounded px-2 py-1 ${s.vel === v ? 'bg-primary text-primary-foreground' : 'border border-border'}`}>{t}</button>)}</div>
        <button type="button" onClick={() => s.avanza(1800)} data-prueba="btn-avanza" className="rounded-md border border-border px-2 py-1.5 text-xs">+30 min</button>
        <button type="button" onClick={s.reinicia} data-prueba="btn-reiniciar" className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-xs"><RotateCcw className="h-3.5 w-3.5" />Restablecer</button>
        {cfg.tieneDesescarche && <button type="button" onClick={s.desescarche} data-prueba="btn-desescarche" className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-xs"><Snowflake className="h-3.5 w-3.5" />Forzar desescarche</button>}
        {'seta' in s.ent && <button type="button" onClick={() => s.cambia({ seta: !s.ent.seta })} data-prueba="btn-seta" className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-bold ${s.ent.seta ? 'bg-red-600 text-white' : 'border border-red-500 text-red-600'}`}><Siren className="h-3.5 w-3.5" />{s.ent.seta ? 'Soltar seta' : 'Seta de emergencia'}</button>}
        <button type="button" onClick={() => setGrande((v) => !v)} data-prueba="btn-grande" className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-xs">{grande ? <><Minimize2 className="h-3.5 w-3.5" />Mostrar datos</> : <><Maximize2 className="h-3.5 w-3.5" />Esquema grande</>}</button>
        <span className="ml-auto font-mono text-xs" data-prueba="reloj">t = {fmtTiempo(s.est.t)}</span>
        <div className="flex overflow-hidden rounded-md border border-border text-xs">
          <button type="button" data-prueba="vista-simbolo" onClick={() => setModo('simbolo')} className={`flex items-center gap-1 px-2 py-1.5 ${modo === 'simbolo' ? 'bg-primary text-primary-foreground' : ''}`}><Workflow className="h-3.5 w-3.5" />Símbolos</button>
          <button type="button" data-prueba="vista-imagen" onClick={() => setModo('imagen')} className={`flex items-center gap-1 px-2 py-1.5 ${modo === 'imagen' ? 'bg-primary text-primary-foreground' : ''}`}><Imagen className="h-3.5 w-3.5" />Imágenes reales</button>
        </div>
      </div>
      <div className={`grid gap-3 ${grande ? '' : 'lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]'}`}>
        <div className={`flex flex-col gap-2 lg:max-h-[calc(100vh-170px)] lg:overflow-y-auto lg:pr-1 ${grande ? 'hidden' : ''}`} data-prueba="controles">
          {cfg.grupos.map((g, i) => <GrupoControles key={g.id} g={g} ent={s.ent} onChange={s.cambia} abierto={i === 0} />)}
          <MatrizEmergencia cfg={cfg} ent={s.ent} onChange={s.cambia} />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className={`relative ${hay ? 'rounded-xl ring-2 ring-red-500/60' : ''}`}><Esquema m={s.m} ent={s.ent} est={s.est} modo={modo} alarmas={s.alarmas} onSelect={setSel} seleccion={sel} />{sel && <PanelElemento cfg={cfg} id={sel} s={s} onCerrar={() => setSel(null)} />}</div>
          <Lecturas filas={cfg.lecturas(s.m, s.ent)} />
          <div className="grid gap-3 xl:grid-cols-2">
            <PanelAlarmas alarmas={s.alarmas} validaciones={validaciones} est={s.est} m={s.m} onRearmar={s.rearma} onSilenciar={s.silencia} />
            <div className="flex flex-col gap-3">
              <Grafica hist={s.est.hist} titulo={cfg.id === 'vent' ? 'CO₂ del local (azul) y caudal (rojo)' : `${cfg.unidadTemp} (azul) y evaporación (rojo)`} etiquetaA={cfg.id === 'vent' ? 'CO₂' : '°C'} etiquetaB={cfg.id === 'vent' ? 'm³/h' : 'Te'} />
              <Registro log={s.est.log} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5" data-prueba="averias"><span className="py-1 text-[11px] font-bold text-muted-foreground">Provocar:</span>
        {cfg.averias.map(([t, patch]) => { const on = activa(patch); return <button key={t} type="button" aria-pressed={on} onClick={() => alternar(t, patch)} data-prueba="averia" className={`rounded-full border px-2.5 py-1 text-[11px] ${on ? 'border-red-600 bg-red-600 text-white' : 'border-border bg-card hover:bg-muted'}`}>{on ? '✓ ' : ''}{t}</button>; })}
        <button type="button" onClick={quitarTodas} data-prueba="averias-quitar" className="rounded-full border border-green-600 px-2.5 py-1 text-[11px] font-bold text-green-700">Quitar todas las averías</button></div>
      <PanelDiagnostico cfg={cfg} s={s} iniciales={iniciales} />
    </div>
  );
}

export default function Simulador() {
  const url = useParametrosUrl();
  const idUrl = url.get ? url.get('sistema') : null;
  const [id, setId] = useState(SISTEMAS[idUrl] ? idUrl : 'frio');
  // Medidas que llegan desde el diagnóstico de carga (?pBaja=1.2&pAlta=19...).
  const iniciales = useMemo(() => {
    const o = {};
    if (url.get) for (const k of ['pBaja', 'pAlta', 'SH', 'SC', 'Td', 'I', 'tAmb', 'tExt', 'tInt', 'tImpulsion', 'tCam']) { const v = parseFloat(url.get(k)); if (Number.isFinite(v)) o[k] = v; }
    return o;
  }, [url]);
  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-3 p-3">
      <div><h1 className="text-xl font-bold">Simulador de sistemas</h1>
        <p className="text-xs text-muted-foreground">Cambia cualquier dato y el circuito, las presiones, las alarmas y las paradas de emergencia se recalculan al momento. Valores orientativos para entender qué pasa, no sustituyen a las tablas del fabricante.</p></div>
      <div className="flex gap-1" role="tablist">
        {Object.values(SISTEMAS).map((c) => <button key={c.id} role="tab" aria-selected={id === c.id} type="button" onClick={() => setId(c.id)} data-prueba={`tab-${c.id}`} className={`rounded-md px-4 py-2 text-sm font-medium ${id === c.id ? 'bg-primary text-primary-foreground' : 'border border-border bg-card'}`}>{c.nombre}</button>)}
      </div>
      <Sistema key={id} cfg={SISTEMAS[id]} iniciales={iniciales} />
    </div>
  );
}
