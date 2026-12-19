import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal, Snowflake, Sun, Undo2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { elementoDe } from '@/lib/planoFrigorificoCatalogo';
import { cargasProyecto, kW, num, potenciaExterior } from '@/lib/cargasTermicasLocales';
import { CONDICIONES_EJEMPLO, LOCALES_EJEMPLO } from '@/lib/cargasTermicasEjemplo';
import BibliotecaDock from '@/components/cargas_termicas/BibliotecaDock';
import CampoNumero from '@/components/cargas_termicas/CampoNumero';
import InspectorCargas from '@/components/cargas_termicas/InspectorCargas';
import PlanoCargas from '@/components/cargas_termicas/PlanoCargas';
import { cq, ANCHO_AMPLIO } from '@/components/cargas_termicas/clases';

/*
 * Cargas térmicas sobre plano (opción C, «canvas técnico»).
 * El plano ocupa casi toda la pantalla sobre una retícula de puntos; la
 * biblioteca de equipos flota a la izquierda y el inspector, plegable, a la
 * derecha. Los iconos son los del catálogo del plano frigorífico (los mismos
 * símbolos y, si existen, sus versiones IA), nunca iconos genéricos.
 * De momento guarda en este navegador (localStorage).
 */

const CLAVE = 'gpt-cargas-termicas-plano-v1';

function cargarGuardado() {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (Array.isArray(d?.locales) && d?.condiciones) return d;
  } catch { /* sin almacenamiento local */ }
  return { locales: LOCALES_EJEMPLO, condiciones: CONDICIONES_EJEMPLO };
}

const btnBarra = 'flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent aria-pressed:bg-sky-50 aria-pressed:text-sky-700';
const fondoPuntos = { backgroundColor: '#F8FAFC', backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)', backgroundSize: '16px 16px' };

export default function CargasTermicasPlano() {
  const inicial = useMemo(cargarGuardado, []);
  const [locales, setLocales] = useState(inicial.locales);
  const [condiciones, setCondiciones] = useState(inicial.condiciones);
  const [estacion, setEstacion] = useState('verano');
  const [seleccion, setSeleccion] = useState('salon');
  const [herramienta, setHerramienta] = useState(null);
  const [inspector, setInspector] = useState(true);
  const [verCondiciones, setVerCondiciones] = useState(false);
  const [historial, setHistorial] = useState([]);
  const [catalogoExtra, setCatalogoExtra] = useState([]);
  const raiz = useRef(null);
  const [amplio, setAmplio] = useState(true);
  const [alto, setAlto] = useState(null);
  const inspectorDecidido = useRef(false);
  const [holgado, setHolgado] = useState(true);

  // Modo canvas según el hueco real (dentro del Layout) y alto hasta el pie de la ventana.
  useEffect(() => {
    const el = raiz.current;
    if (!el) return undefined;
    const medir = () => {
      const r = el.getBoundingClientRect();
      setAmplio(r.width >= ANCHO_AMPLIO);
      setHolgado(r.width >= 1280);
      // En huecos medianos (portátil con el menú abierto) el inspector empieza plegado
      // y, al abrirse, flota sobre el plano en vez de estrecharlo.
      if (!inspectorDecidido.current) { inspectorDecidido.current = true; if (r.width >= ANCHO_AMPLIO && r.width < 1280) setInspector(false); }
      setAlto(Math.max(560, Math.round(window.innerHeight - (r.top + window.scrollY) - 24)));
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    window.addEventListener('resize', medir);
    return () => { obs.disconnect(); window.removeEventListener('resize', medir); };
  }, []);

  // Iconos propios e IA del usuario (los mismos que usa el plano frigorífico).
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const res = await base44.entities.PlanoCatalogItem.filter({ is_active: true }, { limit: 200 });
        if (vivo) setCatalogoExtra(res?.items || []);
      } catch { /* sin conexión: solo el catálogo de fábrica */ }
    })();
    return () => { vivo = false; };
  }, []);
  const iaIcons = useMemo(() => {
    const m = {};
    catalogoExtra.forEach((r) => { if (r.std_id && r.image_url) m[r.std_id] = r.image_url; });
    return m;
  }, [catalogoExtra]);
  const extraElementos = useMemo(() => catalogoExtra.filter((r) => !r.std_id).map((r) => ({
    id: 'custom_' + r.id, cat: r.cat, label: r.name, w_m: r.w_m || 0.6, h_m: r.h_m || 0.6,
    glyph: r.glyph || (r.name || '').slice(0, 3).toUpperCase(), image_url: r.image_url,
  })), [catalogoExtra]);

  // De lo guardado en un local («id» o «id#ia») al elemento y su imagen.
  const resolver = useCallback((valor) => {
    const [id, version] = String(valor).split('#');
    const extra = extraElementos.find((e) => e.id === id);
    const el = elementoDe(id) || extra || null;
    const iconSrc = version === 'ia' ? (iaIcons[id] || null) : (extra?.image_url || null);
    return { el, iconSrc };
  }, [extraElementos, iaIcons]);

  useEffect(() => {
    try { localStorage.setItem(CLAVE, JSON.stringify({ locales, condiciones })); } catch { /* sin almacenamiento local */ }
  }, [locales, condiciones]);

  const proyecto = useMemo(() => cargasProyecto(locales, condiciones), [locales, condiciones]);
  const fila = proyecto.filas.find((f) => f.local.id === seleccion);
  const exterior = potenciaExterior(proyecto.verano);

  const cambiarLocales = (fn) => {
    setHistorial((h) => [...h.slice(-29), locales]);
    setLocales(fn);
  };
  const actualizarLocal = (id, cambios) => cambiarLocales((ls) => ls.map((l) => (l.id === id ? { ...l, ...cambios } : l)));
  const anadirEquipo = (id, valor) => {
    const local = locales.find((l) => l.id === id);
    if (local) actualizarLocal(id, { equipos: [...local.equipos, valor] });
    setSeleccion(id);
  };
  const deshacer = () => {
    if (!historial.length) return;
    setLocales(historial[historial.length - 1]);
    setHistorial((h) => h.slice(0, -1));
  };
  const pulsarLocal = (id) => {
    if (herramienta) { anadirEquipo(id, herramienta); setHerramienta(null); } else setSeleccion(id);
    setInspector(true);
  };
  const setCond = (est, clave, valor) => setCondiciones((c) => ({ ...c, [est]: { ...c[est], [clave]: valor } }));

  return (
    <div ref={raiz} style={{ ...fondoPuntos, height: amplio && alto ? alto : undefined }}
      className={cq(amplio, 'relative overflow-hidden rounded-xl border border-slate-200 text-sm text-slate-900 max-lg:flex max-lg:flex-col max-lg:gap-3 max-lg:p-3')}>
      <div className={cq(amplio, `max-lg:order-3 lg:absolute lg:bottom-12 lg:left-[244px] lg:top-16 ${inspector && holgado ? 'lg:right-[344px]' : 'lg:right-20'}`)}>
        <PlanoCargas filas={proyecto.filas} estacion={estacion} seleccion={seleccion} colocando={!!herramienta}
          exteriorKw={exterior} resolver={resolver} onSeleccion={pulsarLocal} onSoltarEquipo={anadirEquipo} amplio={amplio} />
      </div>

      <div role="toolbar" aria-label="Herramientas de cálculo"
        className={cq(amplio, 'z-30 flex flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white/90 p-1.5 shadow-lg backdrop-blur-md max-lg:order-1 lg:absolute lg:left-1/2 lg:top-2.5 lg:w-max lg:-translate-x-1/2')}>
        <strong className="px-2 text-[13px]">Cargas térmicas</strong>
        <div className="flex gap-0.5 rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Estación">
          <button type="button" aria-pressed={estacion === 'verano'} onClick={() => setEstacion('verano')}
            className="flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-slate-600 aria-pressed:bg-white aria-pressed:text-cyan-700 aria-pressed:shadow-sm">
            <Sun className="h-4 w-4" aria-hidden />Verano
          </button>
          <button type="button" aria-pressed={estacion === 'invierno'} onClick={() => setEstacion('invierno')}
            className="flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium text-slate-600 aria-pressed:bg-white aria-pressed:text-amber-700 aria-pressed:shadow-sm">
            <Snowflake className="h-4 w-4" aria-hidden />Invierno
          </button>
        </div>
        <span className="mx-1 h-6 w-px bg-slate-200" />
        <button type="button" className={btnBarra} aria-pressed={verCondiciones} onClick={() => setVerCondiciones((v) => !v)}>
          <SlidersHorizontal className="h-4 w-4" aria-hidden />Condiciones
        </button>
        <button type="button" className={btnBarra} onClick={deshacer} disabled={!historial.length}>
          <Undo2 className="h-4 w-4" aria-hidden />Deshacer
        </button>
        <button type="button" className={btnBarra} onClick={() => { cambiarLocales(() => LOCALES_EJEMPLO); setCondiciones(CONDICIONES_EJEMPLO); }}>
          <RotateCcw className="h-4 w-4" aria-hidden />Restablecer
        </button>
      </div>

      {verCondiciones && (
        <section aria-label="Condiciones de cálculo"
          className={cq(amplio, 'z-30 grid grid-cols-1 gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-md max-lg:order-2 sm:grid-cols-2 lg:absolute lg:left-1/2 lg:top-[68px] lg:w-[580px] lg:-translate-x-1/2')}>
          <h2 className="text-sm font-semibold sm:col-span-2">Condiciones de cálculo</h2>
          <CampoNumero id="c-vext" etiqueta="Exterior verano" unidad="°C" valor={condiciones.verano.ext} onChange={(v) => setCond('verano', 'ext', v)} />
          <CampoNumero id="c-vint" etiqueta="Interior verano" unidad="°C" valor={condiciones.verano.int} onChange={(v) => setCond('verano', 'int', v)} />
          <CampoNumero id="c-wext" etiqueta="Hum. abs. exterior" unidad="g/kg" valor={condiciones.verano.wExt} onChange={(v) => setCond('verano', 'wExt', v)} />
          <CampoNumero id="c-wint" etiqueta="Hum. abs. interior" unidad="g/kg" valor={condiciones.verano.wInt} onChange={(v) => setCond('verano', 'wInt', v)} />
          <CampoNumero id="c-iext" etiqueta="Exterior invierno" unidad="°C" valor={condiciones.invierno.ext} onChange={(v) => setCond('invierno', 'ext', v)} />
          <CampoNumero id="c-iint" etiqueta="Interior invierno" unidad="°C" valor={condiciones.invierno.int} onChange={(v) => setCond('invierno', 'int', v)} />
          <CampoNumero id="c-sup" etiqueta="Supl. intermitencia" unidad="%" valor={Math.round(condiciones.invierno.suplemento * 100)} min={0} onChange={(v) => setCond('invierno', 'suplemento', v / 100)} />
        </section>
      )}

      <div className={cq(amplio, 'max-lg:order-2')}>
        <BibliotecaDock iaIcons={iaIcons} extraElementos={extraElementos} seleccionado={herramienta} onSeleccion={setHerramienta} amplio={amplio} />
      </div>

      <div className={cq(amplio, 'max-lg:order-4')}>
        <InspectorCargas abierto={inspector} onAlternar={() => setInspector((v) => !v)} fila={fila} estacion={estacion}
          resolver={resolver} onCambio={(c) => actualizarLocal(seleccion, c)} amplio={amplio} />
      </div>

      <footer className={cq(amplio, 'z-30 flex flex-wrap items-center gap-x-6 gap-y-1 bg-slate-900 px-5 py-2.5 text-[13px] text-slate-200 max-lg:order-5 max-lg:-mx-3 max-lg:-mb-3 lg:absolute lg:inset-x-0 lg:bottom-0 lg:h-11 lg:overflow-hidden')}>
        <span>Total verano <b className="font-mono tabular-nums text-cyan-300">{kW(proyecto.verano)} kW</b></span>
        <span>Total invierno <b className="font-mono tabular-nums text-amber-300">{kW(proyecto.invierno)} kW</b></span>
        <span>Ratio <b className="font-mono tabular-nums">{proyecto.ratio} W/m²</b></span>
        <span>Superficie <b className="font-mono tabular-nums">{num(proyecto.area, 1)} m²</b></span>
        <span className="text-slate-400">Unidad exterior <b className="font-mono tabular-nums text-slate-200">{exterior ? `${num(exterior, 1)} kW` : 'fuera de gama'}</b></span>
        <span className="flex-1" />
        <span className="font-mono tabular-nums text-slate-400">Ext. {num(condiciones.verano.ext, 1)} °C · Int. {num(condiciones.verano.int, 0)} °C · RITE · CTE DB-HE</span>
      </footer>
    </div>
  );
}
