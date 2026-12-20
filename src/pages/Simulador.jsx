import React, { useMemo, useState, useRef } from 'react';
import { Play, Pause, RotateCcw, FastForward, Siren, Snowflake, Image as Imagen, Workflow, Maximize2, Minimize2, AirVent, Fan, Droplets, Building2, Waves, Warehouse, ArrowLeft, Network, Flame, Sun } from 'lucide-react';
import { SISTEMAS } from '@/lib/simulador/configuracion';
import { useSimulador } from '@/components/simulador/useSimulador';
import EsquemaFrio from '@/components/simulador/EsquemaFrio';
import EsquemaClima from '@/components/simulador/EsquemaClima';
import EsquemaVent from '@/components/simulador/EsquemaVent';
import EsquemaChiller from '@/components/simulador/EsquemaChiller';
import EsquemaUTA from '@/components/simulador/EsquemaUTA';
import EsquemaVRF from '@/components/simulador/EsquemaVRF';
import { EsquemaCalefaccion, EsquemaGas, EsquemaFontaneria, EsquemaFV, EsquemaSolarTermica } from '@/components/simulador/EsquemasInstalaciones';
import { GrupoControles, PanelAlarmas, MatrizEmergencia, Lecturas, Grafica, Registro } from '@/components/simulador/Paneles';
import { fmtTiempo } from '@/lib/simulador/alarmas';
import PanelElemento from '@/components/simulador/PanelElemento';
import PanelDiagnostico from '@/components/simulador/PanelDiagnostico';
import { useParametrosUrl } from '@/lib/parametrosUrl';

const ESQUEMAS = { frio: EsquemaFrio, clima: EsquemaClima, vent: EsquemaVent, chiller: EsquemaChiller, chiller_agua: EsquemaChiller, uta: EsquemaUTA, vrf: EsquemaVRF, calefaccion: EsquemaCalefaccion, gas: EsquemaGas, fontaneria: EsquemaFontaneria, fv: EsquemaFV, solar_termica: EsquemaSolarTermica };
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
  const Esquema = ESQUEMAS[cfg.familia || cfg.id];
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

const TIPOS = [
  { id: 'frio', titulo: 'Cámara frigorífica', icono: Snowflake, texto: 'Conservación y congelación con compresor, condensador, evaporador, desescarche y seguridades.' },
  { id: 'grupo', titulo: 'Grupo de frío (central)', icono: Warehouse, texto: 'Grupo condensador de media potencia para obradores y cámaras grandes, con R-449A.' },
  { id: 'clima', titulo: 'Split y bomba de calor', icono: AirVent, texto: 'Unidad interior y exterior en frío y en calor, con desescarche, válvula de 4 vías y comunicación.' },
  { id: 'conducto', titulo: 'Climatización por conductos', icono: AirVent, texto: 'Equipo de conductos trifásico de mayor potencia y caudal de aire.' },
  { id: 'chiller', titulo: 'Enfriadora por aire (chiller)', icono: Waves, texto: 'Producción de agua fría con circuito hidráulico, bomba, flujostato, antihielo y condensador de aire.' },
  { id: 'chiller_agua', titulo: 'Enfriadora por agua con torre', icono: Droplets, texto: 'Chiller con condensador de agua, bomba de condensación y torre de refrigeración.' },
  { id: 'uta', titulo: 'UTA (climatizadora)', icono: Building2, texto: 'Unidad de tratamiento de aire con batería de agua, filtros, ventilador y compuertas.' },
  { id: 'vrf', titulo: 'VRV / VRF', icono: Network, texto: 'Unidad exterior de caudal variable con varias unidades interiores y bus de comunicación.' },
  { id: 'calefaccion', titulo: 'Calefacción (caldera de gas)', icono: Flame, texto: 'Caldera de condensación, circulador, radiadores, vaso de expansión, presión y seguridades de combustión.' },
  { id: 'gas', titulo: 'Instalación de gas', icono: Flame, texto: 'Regulador, contador, electroválvula, detector, aparatos, ventilación, fugas y CO.' },
  { id: 'fontaneria', titulo: 'Fontanería y agua caliente', icono: Droplets, texto: 'Acometida, depósito, grupo de presión con vaso, fugas y termo de agua caliente.' },
  { id: 'fv', titulo: 'Solar fotovoltaica', icono: Sun, texto: 'Cadenas de módulos, sombras, aislamiento, inversor, red y producción.' },
  { id: 'solar_termica', titulo: 'Solar térmica', icono: Sun, texto: 'Captadores, bomba, centralita, acumulador, estancamiento y apoyo eléctrico.' },
  { id: 'vent', titulo: 'Ventilación y conductos', icono: Fan, texto: 'Ventilador, compuertas, filtros, cortafuegos y calidad del aire (CO2).' },
];

function Selector({ onElige }) {
  return (
    <div className="flex flex-col gap-3" data-prueba="selector-simulador">
      <h2 className="text-lg font-bold">¿Qué quieres simular?</h2>
      <p className="text-xs text-muted-foreground">Cada simulador tiene sus propios datos, averías y elementos que se pueden pulsar. Elige uno para empezar.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {TIPOS.filter((t) => SISTEMAS[t.id]).map((t) => {
          const Ico = t.icono;
          return (
            <button key={t.id} type="button" onClick={() => onElige(t.id)} data-prueba={`sel-${t.id}`} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary hover:bg-muted">
              <span className="rounded-lg bg-primary/10 p-2 text-primary"><Ico className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block text-sm font-bold">{t.titulo}</span><span className="mt-0.5 block text-xs text-muted-foreground">{t.texto}</span>
                <span className="mt-1 block text-[11px] font-semibold text-primary">{SISTEMAS[t.id].averias.length} averías para provocar</span></span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Simulador() {
  const url = useParametrosUrl();
  const idUrl = url.get ? url.get('sistema') : null;
  const [id, setId] = useState(SISTEMAS[idUrl] ? idUrl : (url.get && ['pBaja', 'pAlta'].some((k) => url.get(k)) ? 'frio' : null));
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
      {id ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setId(null)} data-prueba="cambiar-simulador" className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"><ArrowLeft className="h-3.5 w-3.5" />Cambiar de simulador</button>
          <span className="text-sm font-bold" data-prueba="titulo-simulador">{SISTEMAS[id].nombre}</span>
        </div>
      ) : <Selector onElige={setId} />}
      {id && <Sistema key={id} cfg={SISTEMAS[id]} iniciales={iniciales} />}
    </div>
  );
}
