import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { createPortal } from 'react-dom';
import { Sparkles, Plus, Trash2, Download, Printer, Sun, Zap, ClipboardList, Scale, PenTool, Loader2, ImagePlus, ArrowLeft, ArrowRight, Maximize2, Minimize2, Wand2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import NavBar from '@/components/NavBar';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { printDocument } from '@/lib/printHelper';
import { reducirImagen } from '@/components/plano_frigorifico/DialogoBocetoIA';
import { esIAApagada } from '@/lib/modoSinIA';
import {
  TIPOS, nuevoCuadro, nuevaFila, nuevoModulo, svgCuadro, svgEsquemaSolar, resumenCuadro, equilibrarFases, unidadesDe, U_POR_FILA,
  circuitosDeTexto, cuadroDeCircuitos, cuadroSolar, cuadroADxf, svgLeyendaSuelta, dibujarCuadroIA, EJEMPLO_VIVIENDA, equiposSolar,
} from '@/lib/cuadroElectrico';
import { SIM_DEF, normalizarSim } from '@/lib/solarSim';
import { dimensionadoSolar } from '@/lib/normativa';
import { memoriaHtml } from '@/lib/memoriaSolar';
import { corregirNormativa, rellenarSecciones, seccionCircuito, completarCuadro, anadirTermico, anadirGrupo, anadirSobretension, grupoDe } from '@/lib/normativaAuto';
import { svgUnifilar } from '@/lib/unifilar';
import { unifilarADxf } from '@/lib/dxfEsquemas';
import { revisarNormativa } from '@/lib/normativa';
import ProyectoCliente from '@/components/ProyectoCliente';

const Vista3DCuadro = lazy(() => import('@/components/Vista3DCuadro'));
const SimuladorSolar = lazy(() => import('@/components/SimuladorSolar'));
const RevisionNormativa = lazy(() => import('@/components/RevisionNormativa'));
const CLAVE = 'gpt_cuadro_actual';
const CLAVE_SOLAR = 'gpt_cuadro_solar_actual';
const cargar = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
// El cuadro eléctrico y la instalación solar se guardan por separado (un cuadro antiguo con solar pasa a «solar»).
const inicial = () => { const v = cargar(CLAVE); const s = cargar(CLAVE_SOLAR); return { e: v && !v.solar ? v : nuevoCuadro('Cuadro de vivienda'), s: s || (v && v.solar ? v : null) }; };
const bajar = (nombre, contenido, tipo) => {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

export default function CuadroElectrico() {
  const busqueda = useLocation().search;
  const [tipo, setTipo] = useState(() => (new URLSearchParams(busqueda).get('tipo') === 'solar' ? 'solar' : 'cuadro')); // cuadro | solar
  const [dos, setDos] = useState(inicial);
  const cuadro = (tipo === 'solar' ? dos.s : dos.e) || nuevoCuadro('Instalación fotovoltaica');
  const hayCuadro = tipo === 'cuadro' || !!dos.s;
  const setCuadro = (fn) => setDos((d) => { const k = tipo === 'solar' ? 's' : 'e'; return { ...d, [k]: typeof fn === 'function' ? fn(d[k]) : fn }; });
  useEffect(() => { const t = new URLSearchParams(busqueda).get('tipo'); if (t === 'solar' || t === 'cuadro') { setTipo(t); setVista('cuadro'); setSel(null); } }, [busqueda]);
  const [fila, setFila] = useState(0);
  const [sel, setSel] = useState(null); // id del módulo elegido
  const [texto, setTexto] = useState(EJEMPLO_VIVIENDA);
  const [modo, setModo] = useState('grupos');
  const [notasIA, setNotasIA] = useState('');
  const [foto, setFoto] = useState(null);
  const [trabajando, setTrabajando] = useState(false);
  const [vista, setVista] = useState('cuadro'); // cuadro | cuadro3d | esquema | solar3d
  const [falloWebgl, setFalloWebgl] = useState('');
  const [solar, setSolar] = useState({ cadenas: 2, paneles: 10, wp: 450, kw: 5, tri: false, bateria: false });
  const entrada = useRef(null);

  const [equipo, setEquipo] = useState(null);
  const [pant, setPant] = useState(false); // pantalla completa: el editor ocupa toda la ventana
  useEffect(() => {
    if (!pant) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') setPant(false); };
    window.addEventListener('keydown', tecla);
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* el navegador no lo permite: queda a ventana completa */ }
    return () => { window.removeEventListener('keydown', tecla); try { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); } catch { /* nada */ } };
  }, [pant]);
  const [auto, setAuto] = useState(null); // {previo, cambios, pendientes} de la última corrección automática
  useEffect(() => { setAuto(null); }, [tipo]);
  const ancho = vista === 'simulador' || vista === 'normativa' || vista === 'unifilar' || (vista === 'esquema' && !!cuadro.solar);
  const poner = (q) => setCuadro(q);
  useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem(CLAVE, JSON.stringify(dos.e)); if (dos.s) localStorage.setItem(CLAVE_SOLAR, JSON.stringify(dos.s)); } catch { /* sin espacio */ } }, 400); return () => clearTimeout(t); }, [dos]);
  const sim = useMemo(() => normalizarSim(cuadro.solar?.sim), [cuadro.solar?.sim]);
  const setSim = (fn) => setCuadro((prev) => (prev?.solar ? { ...prev, solar: { ...prev.solar, sim: typeof fn === 'function' ? fn(normalizarSim(prev.solar.sim)) : fn } } : prev));
  const cambiar = (fn) => { const q = JSON.parse(JSON.stringify(cuadro)); fn(q); if (!q.solar) completarCuadro(q); poner(q); }; // a mano o automático: siempre numerado, repartido en filas y con secciones
  const svg = useMemo(() => svgCuadro(cuadro), [cuadro]);
  const unifilar = useMemo(() => (vista === 'unifilar' ? svgUnifilar(cuadro) : ''), [cuadro, vista]);
  const corregir = () => { const r = corregirNormativa(cuadro); setAuto({ previo: cuadro, cambios: r.cambios, pendientes: r.pendientes }); poner(r.cuadro); setSel(null); toast.success(r.cambios.length ? `${r.cambios.length} corrección(es) aplicadas` : 'No hacía falta corregir nada'); };
  const asignarCliente = (cli, pid) => setCuadro((q) => ({ ...q, cliente: cli || undefined, proyectoId: pid || q.proyectoId }));
  const abrirProyecto = (q, t) => { setDos((d) => ({ ...d, [t === 'solar' ? 's' : 'e']: q })); setTipo(t === 'solar' ? 'solar' : 'cuadro'); setVista('cuadro'); setSel(null); setFila(0); setAuto(null); };
  const cambiarGrado = (g) => cambiar((q) => { q.electrificacion = g || undefined; const gen = q.filas.flatMap((f) => f.modulos).find((m) => m.tipo === 'general'); const min = g === 'elevada' ? 40 : g === 'basica' ? 25 : 0; if (gen && min && Number(gen.amp) < min) gen.amp = min; });
  const confirmar = (k) => cambiar((q) => { q.confirmado = { ...(q.confirmado || {}), [k]: true }; });
  const deshacerAuto = () => { if (auto) { poner(auto.previo); setAuto(null); } };
  const dim = useMemo(() => (cuadro.solar ? dimensionadoSolar(cuadro.solar, cuadro.solar.sim) : null), [cuadro.solar]);
  const esquema = useMemo(() => (cuadro.solar ? svgEsquemaSolar({ cadenas: cuadro.solar.cadenas, inversorKw: cuadro.solar.inversorKw, trifasico: cuadro.solar.trifasico, bateria: cuadro.solar.bateria, nombre: cuadro.nombre, sim, dim }) : ''), [cuadro, sim, dim]);
  const equipos = useMemo(() => (cuadro.solar ? equiposSolar({ cadenas: cuadro.solar.cadenas, inversorKw: cuadro.solar.inversorKw, trifasico: cuadro.solar.trifasico, bateria: cuadro.solar.bateria, sim, dim }) : []), [cuadro, sim, dim]);
  const res = useMemo(() => resumenCuadro(cuadro), [cuadro]);
  const modulo = cuadro.filas.flatMap((f) => f.modulos).find((m) => m.id === sel) || null;
  const f = cuadro.filas[Math.min(fila, cuadro.filas.length - 1)];

  const desdeTexto = () => {
    const c = circuitosDeTexto(texto);
    if (!c.length) { toast.error('Escribe al menos un circuito (una línea por circuito).'); return; }
    { const q = cuadroDeCircuitos(c, { modo }); rellenarSecciones(q); poner(q); } setFila(0); setSel(null); setVista('cuadro');
    toast.success(`Cuadro con ${c.length} circuitos`, { description: 'Hecho sin internet. Ajusta lo que quieras a la derecha.' });
  };
  const hacerSolar = () => {
    const q = cuadroSolar({ cadenas: Array.from({ length: solar.cadenas }, () => ({ paneles: solar.paneles, wp: solar.wp })), inversorKw: solar.kw, trifasico: solar.tri, bateria: solar.bateria, sim: cuadro.solar?.sim || SIM_DEF() });
    poner(q); setFila(0); setSel(null); setVista('cuadro');
  };
  const conIA = async () => {
    setTrabajando(true);
    try {
      const archivos = [];
      if (foto) { const r = await base44.integrations.Core.UploadFile({ file: new File([foto.blob], 'cuadro.jpg', { type: 'image/jpeg' }) }); archivos.push(r.file_url || r.url); }
      const q = await dibujarCuadroIA({ invocar: (a) => base44.integrations.Core.InvokeLLM(a), notas: notasIA, archivos });
      poner(q); setFila(0); setSel(null); setVista('cuadro');
      toast.success('Cuadro dibujado por la IA', { description: 'Revísalo: la IA puede equivocarse en calibres o en el reparto.' });
    } catch (e) {
      toast.error(String(e?.message || e), { description: esIAApagada(e) ? 'Sin IA puedes usar «Desde una lista de circuitos», que funciona sin internet.' : undefined });
    } finally { setTrabajando(false); }
  };
  const abrirCad = async (que = 'cuadro') => {
    const dxf = que === 'unifilar' ? unifilarADxf(cuadro) : cuadroADxf(cuadro); const nombre = `${(cuadro.nombre || 'cuadro').replace(/[^\w-]+/g, '_')}${que === 'unifilar' ? '_unifilar' : ''}`;
    const puente = typeof window !== 'undefined' ? window.gptCadcraft : null;
    if (puente?.abrirLibre) {
      const r = await puente.abrirLibre({ dxf, nombre }).catch((e) => ({ ok: false, error: String(e?.message || e) }));
      if (r?.ok) { toast.success('Cuadro abierto en CADCraft'); return; }
      toast.error(r?.error || 'No se pudo abrir CADCraft; se descarga el DXF.');
    }
    bajar(`${nombre}.dxf`, dxf, 'application/dxf');
  };
  const imprimirMemoria = () => printDocument(memoriaHtml(cuadro), `Memoria ${cuadro.nombre || ''}`);
  const imprimirUnifilar = () => printDocument(`<!doctype html><html><head><meta charset="utf-8"><title>Unifilar ${cuadro.nombre}</title><style>@page{size:A3 landscape;margin:8mm}body{margin:0}svg{width:100%;height:auto}</style></head><body>${svgUnifilar(cuadro)}</body></html>`, `Unifilar ${cuadro.nombre || ''}`);
  const imprimir = () => printDocument(`<!doctype html><html><head><meta charset="utf-8"><title>${cuadro.nombre}</title><style>@page{size:A3 landscape;margin:8mm}body{margin:0}svg{width:100%;height:auto}</style></head><body>${svg}${esquema}</body></html>`, cuadro.nombre || 'Cuadro eléctrico');
  const png = async () => {
    const im = new Image(); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    await new Promise((ok, mal) => { im.onload = ok; im.onerror = mal; im.src = url; });
    const k = 2; const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); c.toBlob((b) => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${cuadro.nombre || 'cuadro'}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); });
  };

  const campo = (k, tipo = 'text') => (
    <input type={tipo} className="w-full rounded border px-2 py-1 text-sm" value={modulo?.[k] ?? ''}
      onChange={(e) => cambiar((q) => { const m = q.filas.flatMap((x) => x.modulos).find((y) => y.id === sel); if (m) { if (k === 'longitud') delete m.longitudEstimada; m[k] = tipo === 'number' ? (e.target.value === '' ? undefined : Number(e.target.value)) : e.target.value; if (['longitud', 'amp', 'potencia'].includes(k) && ['magneto', 'magneto_dif'].includes(m.tipo)) { const antes = m.seccion; rellenarSecciones({ ...q, filas: [{ nombre: 'x', modulos: [m] }] }); if (antes && m.seccion > antes) toast.info(`Sección subida a ${m.seccion} mm² por caída de tensión o calibre`); } } })} />
  );
  const mover = (d) => cambiar((q) => { const fl = q.filas.find((x) => x.modulos.some((m) => m.id === sel)); const i = fl.modulos.findIndex((m) => m.id === sel); const j = i + d; if (j < 0 || j >= fl.modulos.length) return; [fl.modulos[i], fl.modulos[j]] = [fl.modulos[j], fl.modulos[i]]; });

  const contenido = (
    <div className={pant ? 'fixed inset-0 z-[9999] overflow-auto bg-slate-50' : 'min-h-screen bg-slate-50'} data-prueba="cuadro-electrico" data-pantalla-completa={pant ? '1' : '0'}>
      {!pant && <NavBar title={tipo === 'solar' ? 'Instalación solar' : 'Cuadro eléctrico'} />}
      <div className={`mx-auto px-3 pt-3 ${pant ? 'max-w-none' : 'max-w-[1500px]'}`}><div className="inline-flex overflow-hidden rounded-lg border text-sm font-medium" data-prueba="tipo-trabajo">
        <button className={`px-4 py-2 ${tipo === 'cuadro' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => { setTipo('cuadro'); setVista('cuadro'); setSel(null); }} data-prueba="tipo-cuadro"><Zap className="mr-1 inline h-4 w-4" />Cuadro eléctrico</button>
        <button className={`px-4 py-2 ${tipo === 'solar' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => { setTipo('solar'); setVista('cuadro'); setSel(null); }} data-prueba="tipo-solar"><Sun className="mr-1 inline h-4 w-4" />Instalación solar</button>
      </div></div>
      {hayCuadro && <div className={`mx-auto px-3 pt-2 ${pant ? 'max-w-none' : 'max-w-[1500px]'}`}><ProyectoCliente cuadro={cuadro} tipo={tipo} onCliente={asignarCliente} onAbrir={abrirProyecto} /></div>}
      <div className={`mx-auto space-y-3 p-3 ${pant ? 'max-w-none' : 'max-w-[1500px]'}`}>
        <div className={`grid gap-3 ${ancho ? '' : 'lg:grid-cols-[340px_1fr_300px]'}`}>
          {/* Crear */}
          <div className={`space-y-3 ${ancho ? 'hidden' : ''}`}>
            {tipo === 'cuadro' && <section className="rounded-xl border bg-white p-3">
              <h2 className="mb-1 flex items-center gap-2 font-semibold"><ClipboardList className="h-4 w-4" />Desde una lista de circuitos</h2>
              <p className="mb-2 text-xs text-slate-500">Una línea por circuito: nombre, calibre (C16 o 16A), polos (1P, 3P) y potencia (W). Sin internet ni IA.</p>
              <textarea className="h-36 w-full rounded border p-2 text-sm" value={texto} onChange={(e) => setTexto(e.target.value)} data-prueba="lista-circuitos" />
              <select className="mt-2 w-full rounded border px-2 py-1 text-sm" value={modo} onChange={(e) => setModo(e.target.value)}>
                <option value="grupos">Magnetotérmicos con un diferencial por cada grupo de hasta 5 (ITC-BT-25)</option>
                <option value="rcbo">Magnetotérmico + diferencial en cada circuito (solo casos especiales)</option>
              </select>
              <Button className="mt-2 w-full" onClick={desdeTexto} data-prueba="crear-cuadro"><Zap className="mr-1 h-4 w-4" />Dibujar el cuadro</Button>
            </section>}
            {tipo === 'solar' && <section className="rounded-xl border bg-white p-3">
              <h2 className="mb-2 flex items-center gap-2 font-semibold"><Sun className="h-4 w-4" />Placas solares</h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label>Cadenas<input type="number" min="1" max="6" className="w-full rounded border px-2 py-1" value={solar.cadenas} onChange={(e) => setSolar({ ...solar, cadenas: Math.max(1, Math.min(6, Number(e.target.value) || 1)) })} /></label>
                <label>Paneles por cadena<input type="number" min="1" max="30" className="w-full rounded border px-2 py-1" value={solar.paneles} onChange={(e) => setSolar({ ...solar, paneles: Math.max(1, Number(e.target.value) || 1) })} /></label>
                <label>Wp por panel<input type="number" min="100" className="w-full rounded border px-2 py-1" value={solar.wp} onChange={(e) => setSolar({ ...solar, wp: Number(e.target.value) || 450 })} /></label>
                <label>Inversor (kW)<input type="number" min="1" step="0.5" className="w-full rounded border px-2 py-1" value={solar.kw} onChange={(e) => setSolar({ ...solar, kw: Number(e.target.value) || 5 })} /></label>
              </div>
              <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={solar.tri} onChange={(e) => setSolar({ ...solar, tri: e.target.checked })} />Trifásico</label>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={solar.bateria} onChange={(e) => setSolar({ ...solar, bateria: e.target.checked })} />Con batería</label>
              <Button className="mt-2 w-full" variant="outline" onClick={hacerSolar} data-prueba="crear-solar">{dos.s ? 'Redibujar la instalación solar' : 'Dibujar cuadro y esquema solar'}</Button>
            </section>}
            {tipo === 'cuadro' && <section className="rounded-xl border bg-white p-3">
              <h2 className="mb-1 flex items-center gap-2 font-semibold"><Sparkles className="h-4 w-4" />Con IA (boceto o descripción)</h2>
              <textarea className="h-20 w-full rounded border p-2 text-sm" placeholder="Describe el cuadro, o sube una foto de tu boceto…" value={notasIA} onChange={(e) => setNotasIA(e.target.value)} />
              <input ref={entrada} type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) { try { setFoto(await reducirImagen(a)); } catch (er) { toast.error(String(er?.message || er)); } } }} />
              <div className="mt-2 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => entrada.current?.click()}><ImagePlus className="mr-1 h-4 w-4" />{foto ? 'Cambiar foto' : 'Foto del boceto'}</Button>
                <Button size="sm" onClick={conIA} disabled={trabajando} data-prueba="cuadro-ia">{trabajando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}Dibujar con IA</Button>
              </div>
            </section>}
          </div>

          {/* Dibujo */}
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input className="rounded border px-2 py-1 text-sm font-semibold" value={cuadro.nombre} onChange={(e) => cambiar((q) => { q.nombre = e.target.value; })} />
              <div className="flex overflow-hidden rounded border text-sm" data-prueba="vistas">
                <button className={`px-3 py-1 ${vista === 'cuadro' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVista('cuadro')}>{tipo === 'solar' ? 'Cuadro solar' : 'Cuadro 2D'}</button>
                <button className={`px-3 py-1 ${vista === 'cuadro3d' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => { setFalloWebgl(''); setVista('cuadro3d'); }} data-prueba="ver-3d">Cuadro 3D</button>
                {tipo === 'solar' && cuadro.solar && <button className={`px-3 py-1 ${vista === 'esquema' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVista('esquema')}>Conexionado</button>}
                {tipo === 'solar' && cuadro.solar && <button className={`px-3 py-1 ${vista === 'solar3d' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => { setFalloWebgl(''); setVista('solar3d'); }} data-prueba="ver-solar-3d">Solar 3D</button>}
                {tipo === 'solar' && cuadro.solar && <button className={`px-3 py-1 ${vista === 'simulador' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVista('simulador')} data-prueba="ver-simulador">Simulador y sombras</button>}
                <button className={`px-3 py-1 ${vista === 'unifilar' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVista('unifilar')} data-prueba="ver-unifilar">Unifilar</button>
                <button className={`px-3 py-1 ${vista === 'normativa' ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVista('normativa')} data-prueba="ver-normativa">Normativa</button>
              </div>
              <div className="ml-auto flex flex-wrap gap-1">
                <Button size="sm" variant={pant ? 'default' : 'outline'} onClick={() => setPant((v) => !v)} data-prueba="pantalla-completa">{pant ? <Minimize2 className="mr-1 h-4 w-4" /> : <Maximize2 className="mr-1 h-4 w-4" />}{pant ? 'Salir de pantalla completa' : 'Pantalla completa'}</Button>
                <Button size="sm" variant="outline" onClick={() => cambiar((q) => { equilibrarFases(q); })}><Scale className="mr-1 h-4 w-4" />Equilibrar fases</Button>
                <Button size="sm" variant="outline" onClick={() => bajar(`${cuadro.nombre || 'cuadro'}${vista === 'unifilar' ? '-unifilar' : ''}.svg`, vista === 'unifilar' ? unifilar : vista === 'esquema' && esquema ? esquema : svg, 'image/svg+xml')}><Download className="mr-1 h-4 w-4" />SVG</Button>
                <Button size="sm" variant="outline" onClick={png}><Download className="mr-1 h-4 w-4" />PNG</Button>
                <Button size="sm" variant="outline" onClick={vista === 'unifilar' ? imprimirUnifilar : imprimir}><Printer className="mr-1 h-4 w-4" />Imprimir / PDF</Button>
                <Button size="sm" variant="outline" onClick={imprimirMemoria} data-prueba="memoria"><Printer className="mr-1 h-4 w-4" />Memoria</Button>
                <Button size="sm" onClick={() => abrirCad('cuadro')} data-prueba="cuadro-cad"><PenTool className="mr-1 h-4 w-4" />Cuadro en CADCraft</Button>
                <Button size="sm" onClick={() => abrirCad('unifilar')} data-prueba="unifilar-cad"><PenTool className="mr-1 h-4 w-4" />Unifilar en CADCraft</Button>
              </div>
            </div>
            {vista === 'unifilar' && hayCuadro && (() => { const rv = revisarNormativa(cuadro); return rv.cuenta.error + rv.cuenta.aviso > 0 ? <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2 text-xs" data-prueba="unifilar-fallos"><span>El esquema tiene {rv.cuenta.error} incumplimiento(s) y {rv.cuenta.aviso} aviso(s) de normativa.</span><Button size="sm" onClick={corregir} data-prueba="unifilar-corregir"><Wand2 className="mr-1 h-4 w-4" />Corregir y redibujar</Button></div> : <p className="rounded-xl border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-800" data-prueba="unifilar-ok">El esquema cumple la revisión de normativa.</p>; })()}
            {!hayCuadro ? (
              <p className="rounded-xl border bg-white p-6 text-sm text-slate-600" data-prueba="solar-vacio">Rellena las placas y el inversor a la izquierda y pulsa «Dibujar cuadro y esquema solar». Después tendrás el cuadro, el conexionado, el 3D, el simulador de sombras y la revisión de normativa.</p>
            ) : vista === 'simulador' && cuadro.solar ? (
              <Suspense fallback={<div className="h-[360px] animate-pulse rounded-xl bg-slate-100" />}><SimuladorSolar sim={sim} setSim={setSim} solar={cuadro.solar} /></Suspense>
            ) : vista === 'normativa' ? (
              <Suspense fallback={<div className="h-[360px] animate-pulse rounded-xl bg-slate-100" />}><RevisionNormativa cuadro={cuadro} onImprimir={imprimirMemoria} onUso={(u) => cambiar((q) => { q.uso = u; })} onCorregir={corregir} auto={auto} onDeshacer={deshacerAuto} onGrado={cambiarGrado} onConfirmar={confirmar} /></Suspense>
            ) : (vista === 'cuadro3d' || vista === 'solar3d') && !falloWebgl ? (
              <>
              <Suspense fallback={<div className="h-[360px] animate-pulse rounded-xl bg-slate-100" />}>
                <Vista3DCuadro key={vista} modo={vista === 'solar3d' ? 'solar' : 'cuadro'} cuadro={cuadro} solar={cuadro.solar ? { cadenas: cuadro.solar.cadenas, inversorKw: cuadro.solar.inversorKw, bateria: cuadro.solar.bateria } : undefined}
                  onFallo={(e) => setFalloWebgl(String(e?.message || e || 'sin WebGL'))} nombreArchivo={`${cuadro.nombre || 'cuadro'}-3d`} />
              </Suspense>
              {vista === 'cuadro3d' && <div className="mt-2 overflow-auto rounded-xl border bg-white p-2" data-prueba="leyenda-3d" dangerouslySetInnerHTML={{ __html: svgLeyendaSuelta(cuadro, 1000) }} />}
              </>
            ) : (
              <>
                {falloWebgl && <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">Este dispositivo no puede mostrar el 3D ({falloWebgl.slice(0, 80)}). Se muestra la vista 2D.</p>}
                <div className={`overflow-auto rounded-xl border bg-white p-2 [&_svg]:h-auto ${vista === 'esquema' || vista === 'unifilar' ? '[&_svg]:w-full' : '[&_svg]:max-w-none'}`} style={{ maxHeight: pant ? '86vh' : '78vh' }} data-prueba="dibujo-cuadro"
                  onClick={(e) => { const q = e.target.closest?.('[data-equipo]'); if (q) { setEquipo(q.getAttribute('data-equipo')); return; } const g = e.target.closest?.('[data-modulo]'); setSel(g ? g.getAttribute('data-modulo') : null); if (g) { const i = cuadro.filas.findIndex((x) => x.modulos.some((m) => m.id === g.getAttribute('data-modulo'))); if (i >= 0) setFila(i); } }}
                  dangerouslySetInnerHTML={{ __html: vista === 'unifilar' ? unifilar : ((vista === 'esquema' || (vista === 'solar3d' && falloWebgl)) && esquema ? esquema : svg) }} />
              </>
            )}
            {vista === 'esquema' && equipo && (() => { const e = equipos.find((x) => x.id === equipo); return e ? <div className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-sm" data-prueba="detalle-equipo"><b>{e.n}. {e.nombre}</b><div className="text-xs text-slate-700">{e.detalle}</div></div> : null; })()}
            {res.avisos.map((a, i) => <p key={i} className="rounded bg-amber-50 p-2 text-xs text-amber-800">{a}</p>)}
          </div>

          {/* Edición */}
          <div className={`space-y-3 ${ancho ? 'hidden' : ''}`}>
            {tipo === 'cuadro' && <section className="rounded-xl border border-sky-300 bg-sky-50 p-3 text-xs" data-prueba="dibujo-manual">
              <h2 className="mb-1 text-sm font-semibold">Dibujo manual</h2>
              <p className="mb-2 text-slate-600">Hace lo mismo que el modo automático: numera C1, D1…, rellena secciones y reparte en filas.</p>
              <div className="grid gap-1">
                <button className="rounded border bg-white px-2 py-1 text-left hover:bg-sky-100" data-prueba="man-grupo" onClick={() => cambiar((q) => { const d = anadirGrupo(q, fila, 3); setSel(d.id); })}>+ Diferencial con 3 térmicos debajo</button>
                <button className="rounded border bg-white px-2 py-1 text-left hover:bg-sky-100 disabled:opacity-40" disabled={modulo?.tipo !== 'diferencial'} data-prueba="man-termico" onClick={() => cambiar((q) => { anadirTermico(q, sel); })}>+ Térmico bajo el diferencial seleccionado</button>
                <div className="flex gap-1">
                  <button className="flex-1 rounded border bg-white px-2 py-1 hover:bg-sky-100" data-prueba="man-spd-t" onClick={() => cambiar((q) => { anadirSobretension(q, 'transitoria'); })}>+ SPD transitorias</button>
                  <button className="flex-1 rounded border bg-white px-2 py-1 hover:bg-sky-100" data-prueba="man-spd-p" onClick={() => cambiar((q) => { anadirSobretension(q, 'permanente'); })}>+ Permanentes</button>
                  <button className="flex-1 rounded border bg-white px-2 py-1 hover:bg-sky-100" data-prueba="man-spd-a" onClick={() => cambiar((q) => { anadirSobretension(q, 'ambas'); })}>+ Ambas</button>
                </div>
              </div>
              {modulo?.tipo === 'diferencial' && <p className="mt-2 rounded bg-white p-2" data-prueba="grupo-protege"><b>{modulo.codigo}</b> protege: {grupoDe(cuadro, modulo.id).map((m) => m.codigo).join(', ') || 'ningún térmico todavía'}</p>}
            </section>}
            <section className="rounded-xl border bg-white p-3">
              <h2 className="mb-2 font-semibold">Añadir módulo</h2>
              <div className="mb-2 flex flex-wrap items-center gap-1 text-xs">
                {cuadro.filas.map((fl, i) => <button key={fl.id} className={`rounded border px-2 py-1 ${i === fila ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setFila(i)}>{fl.nombre || `Fila ${i + 1}`}</button>)}
                <button className="rounded border px-2 py-1" onClick={() => { cambiar((q) => { q.filas.push(nuevaFila(`Fila ${q.filas.length + 1}`)); }); setFila(cuadro.filas.length); }}><Plus className="inline h-3 w-3" />Fila</button>
              </div>
              <p className="mb-1 text-xs text-slate-500">{f ? `${f.modulos.reduce((a, m) => a + unidadesDe(m), 0)} / ${U_POR_FILA} módulos en esta fila` : ''}</p>
              <div className="grid max-h-56 grid-cols-1 gap-1 overflow-auto">
                {Object.entries(TIPOS).map(([id, t]) => (
                  <button key={id} className="rounded border px-2 py-1 text-left text-xs hover:bg-slate-100" data-prueba={`anadir-${id}`}
                    onClick={() => cambiar((q) => { const m = nuevoModulo(id); const fl = q.filas.find((x) => x.modulos.some((y) => y.id === sel)); if (fl) fl.modulos.splice(fl.modulos.findIndex((y) => y.id === sel) + 1, 0, m); else q.filas[Math.min(fila, q.filas.length - 1)].modulos.push(m); setSel(m.id); })}>
                    + {t.nombre}
                  </button>
                ))}
              </div>
            </section>
            {modulo ? (
              <section className="space-y-2 rounded-xl border bg-white p-3" data-prueba="editar-modulo">
                <h2 className="font-semibold">{TIPOS[modulo.tipo]?.nombre}</h2>
                <label className="block text-xs">Nombre del circuito{campo('etiqueta')}</label>
                <label className="block text-xs">Polos
                  <select className="w-full rounded border px-2 py-1 text-sm" value={modulo.polos} onChange={(e) => cambiar((q) => { const m = q.filas.flatMap((x) => x.modulos).find((y) => y.id === sel); m.polos = e.target.value; })}>
                    {TIPOS[modulo.tipo].polos.map((p) => <option key={p}>{p}</option>)}
                  </select></label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs">Calibre (A){campo('amp', 'number')}</label>
                  {['general', 'magneto', 'magneto_dif'].includes(modulo.tipo) && <label className="text-xs">Poder de corte (kA){campo('pdc', 'number')}</label>}
                  <label className="text-xs">Potencia (W){campo('potencia', 'number')}</label>
                  {'curva' in modulo && <label className="text-xs">Curva (B/C/D){campo('curva')}</label>}
                  {'sens' in modulo && <label className="text-xs">Sensib. (mA){campo('sens', 'number')}</label>}
                  {modulo.tipo === 'spd' && <label className="text-xs">Tipo de SPD
                    <select className="w-full rounded border px-2 py-1 text-sm" value={modulo.clase || 'T2'} onChange={(e) => cambiar((q) => { const m = q.filas.flatMap((x) => x.modulos).find((y) => y.id === sel); m.clase = e.target.value; })} data-prueba="spd-clase">
                      <option value="T1">Tipo 1 (rayo directo)</option><option value="T1+2">Tipo 1+2</option><option value="T2">Tipo 2 (cuadro)</option><option value="T3">Tipo 3 (final)</option></select></label>}
                  {modulo.tipo === 'inversor' && <label className="text-xs">kW{campo('kw', 'number')}</label>}
                </div>
                {['magneto', 'magneto_dif'].includes(modulo.tipo) && <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs">Sección cable (mm²){campo('seccion', 'number')}</label>
                  <label className="text-xs">Longitud (m){campo('longitud', 'number')}</label>
                  {(() => { const r = seccionCircuito(modulo, (cuadro.uso || 'vivienda') === 'vivienda'); return r.caida != null ? <p className={`col-span-2 text-xs ${r.caida > r.lim ? 'text-red-600' : 'text-emerald-700'}`} data-prueba="caida-circuito">Caída de tensión {r.caida.toFixed(2)} % (límite {r.lim} %){r.caida > r.lim ? ': sube la sección' : ''}</p> : <p className="col-span-2 text-xs text-slate-500">Pon la longitud para calcular la caída de tensión.</p>; })()}
                </div>}
                <label className="block text-xs">Fase
                  <select className="w-full rounded border px-2 py-1 text-sm" value={modulo.fase || 'L1'} onChange={(e) => cambiar((q) => { const m = q.filas.flatMap((x) => x.modulos).find((y) => y.id === sel); m.fase = e.target.value; })}>
                    <option>L1</option><option>L2</option><option>L3</option></select></label>
                <div className="flex gap-1">
                  <Button size="sm" variant="outline" onClick={() => mover(-1)}><ArrowLeft className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" onClick={() => mover(1)}><ArrowRight className="h-4 w-4" /></Button>
                  <Button size="sm" variant="outline" className="ml-auto text-red-600" onClick={() => { cambiar((q) => { q.filas.forEach((x) => { x.modulos = x.modulos.filter((m) => m.id !== sel); }); }); setSel(null); }}><Trash2 className="mr-1 h-4 w-4" />Quitar</Button>
                </div>
              </section>
            ) : <p className="rounded-xl border bg-white p-3 text-xs text-slate-500">Toca un módulo del dibujo para editarlo.</p>}
            <section className="rounded-xl border bg-white p-3 text-xs">
              <h2 className="mb-1 font-semibold">Resumen</h2>
              {Object.entries(res.porTipo).map(([t, n]) => <div key={t} className="flex justify-between"><span>{TIPOS[t]?.nombre || t}</span><b>{n}</b></div>)}
              <div className="mt-2 border-t pt-1">Potencia: L1 {Math.round(res.potencia.L1)} W · L2 {Math.round(res.potencia.L2)} W · L3 {Math.round(res.potencia.L3)} W</div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
  return pant ? createPortal(contenido, document.body) : contenido; // en pantalla completa se saca del marco de la aplicación
}
