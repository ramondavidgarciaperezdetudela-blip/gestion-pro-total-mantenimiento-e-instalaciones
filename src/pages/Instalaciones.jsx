import React, { lazy, Suspense, useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PenTool, Download, Printer, Plus, Trash2, CheckCircle2, Info, XCircle, FileText, Box, Map as MapaIcono } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MODELO_DEF, nuevaEstancia, TIPOS_ESTANCIA, APARATOS, APARATOS_GAS, num } from '@/lib/instalaciones/modelo';
import { calcular, TIPOS_INSTALACION, CALEF_DEF, ZONAS_CLIMA, VENT_DEF, IDA, AGUA_DEF, DESAGUE_DEF, GAS_DEF, COMBUSTIBLES } from '@/lib/instalaciones/calculos';
import { svgPlanoInstalacion, planoInstalacionADxf } from '@/lib/instalaciones/plano';
import { tablaResultados, cifrasClave, memoriaInstalaciones } from '@/lib/instalaciones/resultados';
import { printDocument } from '@/lib/printHelper';
import ProyectoCliente from '@/components/ProyectoCliente';

const Vista3DInstalacion = lazy(() => import('@/components/Vista3DInstalacion'));
const CLAVE = 'gpt_instalaciones_actual';
const cargar = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch { return null; } };
const bajar = (nombre, contenido, tipo) => { const u = URL.createObjectURL(new Blob([contenido], { type: tipo })); const a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
const DEFECTO = { calefaccion: CALEF_DEF, ventilacion: VENT_DEF, agua: AGUA_DEF, desague: DESAGUE_DEF, gas: GAS_DEF };
const ICONO = { ok: <CheckCircle2 className="h-4 w-4 text-emerald-600" />, aviso: <Info className="h-4 w-4 text-amber-600" />, error: <XCircle className="h-4 w-4 text-red-600" /> };

export default function Instalaciones() {
  const [sp, setSp] = useSearchParams();
  const tipo = TIPOS_INSTALACION[sp.get('tipo')] ? sp.get('tipo') : 'calefaccion';
  const [proy, setProy] = useState(() => { const g = cargar(); return g && g.modelo ? g : { modelo: MODELO_DEF(), pars: {} }; });
  const [vista, setVista] = useState(sp.get('vista') === '3d' ? '3d' : 'plano');
  useEffect(() => { if (sp.get('vista') === '3d') setVista('3d'); else if (sp.get('vista') === 'plano') setVista('plano'); }, [sp]);
  const [fallo3d, setFallo3d] = useState(false);
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(proy)); } catch { /* sin espacio */ } }, [proy]);

  const modelo = proy.modelo; const par = { ...DEFECTO[tipo], ...(proy.pars[tipo] || {}) };
  const res = useMemo(() => calcular(tipo, modelo, par), [tipo, modelo, proy.pars]); // eslint-disable-line react-hooks/exhaustive-deps
  const opciones = { cliente: proy.cliente?.nombre, nombre: modelo.nombre };
  const svg = useMemo(() => svgPlanoInstalacion(tipo, modelo, res, opciones), [tipo, modelo, res, proy.cliente]); // eslint-disable-line react-hooks/exhaustive-deps
  const nombreArch = `${tipo}_${String(modelo.nombre).replace(/[^\w-]+/g, '_')}`;

  const editar = (fn) => setProy((p) => { const c = JSON.parse(JSON.stringify(p)); fn(c); return c; });
  const ponPar = (k, v) => editar((c) => { c.pars[tipo] = { ...(c.pars[tipo] || {}), [k]: v }; });
  const ponEst = (i, k, v) => editar((c) => { c.modelo.estancias[i][k] = v; });
  const ponCant = (i, grupo, k, v) => editar((c) => { const e = c.modelo.estancias[i]; e[grupo] = { ...(e[grupo] || {}), [k]: v === '' ? 0 : num(v) }; });
  const cambiarTipo = (t) => { setSp(sp.get('vista') ? { tipo: t, vista: sp.get('vista') } : { tipo: t }); setFallo3d(false); };

  const abrirCad = async () => {
    const dxf = planoInstalacionADxf(tipo, modelo, res, opciones); const puente = window.gptCadcraft;
    if (puente?.abrirLibre) { const r = await puente.abrirLibre({ dxf, nombre: nombreArch }).catch((e) => ({ ok: false, error: String(e?.message || e) })); if (r?.ok) { toast.success('Plano abierto en CADCraft'); return; } toast.error(r?.error || 'No se pudo abrir CADCraft; se descarga el DXF.'); }
    bajar(`${nombreArch}.dxf`, dxf, 'application/dxf'); toast.success('DXF descargado: ábrelo en CADCraft o en cualquier programa CAD');
  };
  const imprimirPlano = () => printDocument(`<!doctype html><html><head><meta charset="utf-8"><title>${nombreArch}</title><style>@page{size:A4 landscape;margin:8mm}html,body{margin:0}svg{display:block;width:100%;height:194mm}</style></head><body>${svg}</body></html>`, nombreArch);
  const memoria = () => {
    const todos = {}; const svgs = {}; Object.keys(TIPOS_INSTALACION).forEach((t) => { const p = { ...DEFECTO[t], ...(proy.pars[t] || {}) }; todos[t] = calcular(t, modelo, p); svgs[t] = svgPlanoInstalacion(t, modelo, todos[t], opciones); });
    printDocument(memoriaInstalaciones(modelo, todos, svgs, { cliente: proy.cliente?.nombre }), `memoria_${modelo.nombre}`);
  };
  const tb = tablaResultados(tipo, res);
  const resumenProy = { ok: res.ok, aviso: res.aviso, error: res.error, todoOk: res.todoOk };
  const inp = 'w-full rounded border bg-white px-2 py-1 text-sm';

  const camposPar = {
    calefaccion: (<>
      <Cp l="Zona climática (T. ext. de proyecto)"><select className={inp} onChange={(e) => ponPar('tExt', ZONAS_CLIMA[e.target.value])} value={Object.entries(ZONAS_CLIMA).find(([, v]) => v === par.tExt)?.[0] || ''}><option value="">Personalizada</option>{Object.keys(ZONAS_CLIMA).map((z) => <option key={z} value={z}>Zona {z} ({ZONAS_CLIMA[z]} °C)</option>)}</select></Cp>
      <Cp l="T. exterior (°C)"><input type="number" className={inp} value={par.tExt} onChange={(e) => ponPar('tExt', num(e.target.value))} /></Cp>
      <Cp l="U muro (W/m²K)"><input type="number" step="0.05" className={inp} value={par.uMuro} onChange={(e) => ponPar('uMuro', num(e.target.value, 0.6))} /></Cp>
      <Cp l="U ventana"><input type="number" step="0.1" className={inp} value={par.uVent} onChange={(e) => ponPar('uVent', num(e.target.value, 2))} /></Cp>
      <Cp l="Sistema"><select className={inp} value={par.sistema} onChange={(e) => ponPar('sistema', e.target.value)}><option value="radiadores">Radiadores</option><option value="suelo">Suelo radiante</option></select></Cp>
      <Cp l="Salto térmico ΔT (K)"><input type="number" className={inp} value={par.dT} onChange={(e) => ponPar('dT', num(e.target.value, 20))} /></Cp>
      <Cp l="Agua caliente"><select className={inp} value={par.acs} onChange={(e) => ponPar('acs', e.target.value)}><option value="mixta">Caldera mixta</option><option value="aparte">Aparte</option></select></Cp>
    </>),
    ventilacion: (<>
      <Cp l="Uso"><select className={inp} value={par.uso} onChange={(e) => ponPar('uso', e.target.value)}><option value="vivienda">Vivienda (DB-HS3)</option><option value="otro">Otros usos (RITE)</option></select></Cp>
      <Cp l="Categoría de aire (RITE)"><select className={inp} value={par.ida} onChange={(e) => ponPar('ida', e.target.value)}>{Object.keys(IDA).map((k) => <option key={k} value={k}>{k} · {IDA[k]} l/s·persona</option>)}</select></Cp>
      <Cp l="Velocidad máx. en conducto (m/s)"><input type="number" step="0.5" className={inp} value={par.vmax} onChange={(e) => ponPar('vmax', num(e.target.value, 5))} /></Cp>
    </>),
    agua: (<>
      <Cp l="Presión de red (kPa)"><input type="number" className={inp} value={par.presionRed} onChange={(e) => ponPar('presionRed', num(e.target.value, 300))} /></Cp>
      <Cp l="Material"><select className={inp} value={par.material} onChange={(e) => ponPar('material', e.target.value)}><option value="cobre">Cobre</option><option value="pex">PE-X / multicapa</option></select></Cp>
      <Cp l="Velocidad máx. (m/s)"><input type="number" step="0.1" className={inp} value={par.vmax} onChange={(e) => ponPar('vmax', num(e.target.value, 1.5))} /></Cp>
      <Cp l="Temperatura ACS (°C)"><input type="number" className={inp} value={par.tAcs} onChange={(e) => ponPar('tAcs', num(e.target.value, 60))} /></Cp>
    </>),
    desague: (<>
      <Cp l="Pendiente colectores (%)"><input type="number" step="0.5" className={inp} value={par.pendiente} onChange={(e) => ponPar('pendiente', num(e.target.value, 2))} /></Cp>
      <Cp l="Superficie de cubierta (m²)"><input type="number" className={inp} value={par.cubierta} onChange={(e) => ponPar('cubierta', num(e.target.value, 80))} /></Cp>
      <Cp l="Intensidad de lluvia (mm/h)"><input type="number" className={inp} value={par.intensidad} onChange={(e) => ponPar('intensidad', num(e.target.value, 100))} /></Cp>
    </>),
    gas: (<>
      <Cp l="Combustible"><select className={inp} value={par.combustible} onChange={(e) => ponPar('combustible', e.target.value)}>{Object.entries(COMBUSTIBLES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}</select></Cp>
      <Cp l="Presión de operación (mbar)"><input type="number" className={inp} value={par.presion} onChange={(e) => ponPar('presion', num(e.target.value, 22))} /></Cp>
      <Cp l="Pérdida máx. (% de la presión)"><input type="number" className={inp} value={par.perdidaMaxPct} onChange={(e) => ponPar('perdidaMaxPct', num(e.target.value, 10))} /></Cp>
      <Cp l="Coef. de simultaneidad"><input type="number" step="0.1" min="0.1" max="1" className={inp} value={par.simult} onChange={(e) => ponPar('simult', num(e.target.value, 1))} /></Cp>
    </>),
  }[tipo];

  return (
    <div className="mx-auto max-w-[1500px] space-y-3 p-3" data-prueba="instalaciones">
      <div className="flex flex-wrap gap-1 rounded-xl border bg-white p-1" role="tablist">
        {Object.entries(TIPOS_INSTALACION).map(([k, v]) => (
          <button key={k} role="tab" aria-selected={tipo === k} data-prueba={`inst-${k}`} onClick={() => cambiarTipo(k)} className={`rounded-lg px-3 py-2 text-sm font-medium ${tipo === k ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{v}</button>
        ))}
      </div>
      <ProyectoCliente cuadro={{ ...proy, nombre: modelo.nombre, resumen: resumenProy }} tipo="instalaciones" etiqueta="Instalaciones"
        onCliente={(cli, pid) => setProy((p) => ({ ...p, cliente: cli || undefined, proyectoId: pid || p.proyectoId }))}
        onAbrir={(q) => { setProy({ modelo: q.modelo, pars: q.pars || {}, cliente: q.cliente, proyectoId: q.proyectoId }); }} />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="rounded-xl border bg-white p-3">
            <label className="text-xs text-slate-500">Nombre del proyecto
              <input className={inp} value={modelo.nombre} onChange={(e) => editar((c) => { c.modelo.nombre = e.target.value; })} data-prueba="inst-nombre" />
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="text-xs text-slate-500">Plantas del edificio<input type="number" min="1" className={inp} value={modelo.plantas} onChange={(e) => editar((c) => { c.modelo.plantas = Math.max(1, num(e.target.value, 1)); })} /></label>
              <label className="text-xs text-slate-500">Planta de la vivienda<input type="number" min="1" className={inp} value={modelo.planta} onChange={(e) => editar((c) => { c.modelo.planta = Math.max(1, num(e.target.value, 1)); })} /></label>
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={!!modelo.ultimaPlanta} onChange={(e) => editar((c) => { c.modelo.ultimaPlanta = e.target.checked; })} />Es la última planta (pierde calor por la cubierta)</label>
          </div>
          <div className="rounded-xl border bg-white p-3">
            <h3 className="mb-2 text-sm font-semibold">Parámetros de {TIPOS_INSTALACION[tipo].toLowerCase()}</h3>
            <div className="grid grid-cols-2 gap-2">{camposPar}</div>
          </div>
          <div className="rounded-xl border bg-white p-3" data-prueba="inst-estancias">
            <div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Estancias y aparatos</h3>
              <Button size="sm" variant="outline" onClick={() => editar((c) => { c.modelo.estancias.push(nuevaEstancia({ nombre: `Estancia ${c.modelo.estancias.length + 1}` })); })}><Plus className="mr-1 h-4 w-4" />Añadir</Button></div>
            <div className="space-y-2">
              {modelo.estancias.map((e, i) => (
                <details key={e.id} className="rounded-lg border p-2" open={i === 0}>
                  <summary className="cursor-pointer text-sm font-medium">{e.nombre} <span className="text-xs text-slate-500">· {num(e.largo)}×{num(e.ancho)} m</span></summary>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="col-span-2 text-xs text-slate-500">Nombre<input className={inp} value={e.nombre} onChange={(ev) => ponEst(i, 'nombre', ev.target.value)} /></label>
                    <label className="text-xs text-slate-500">Tipo<select className={inp} value={e.tipo} onChange={(ev) => ponEst(i, 'tipo', ev.target.value)}>{Object.entries(TIPOS_ESTANCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                    <label className="text-xs text-slate-500">Ocupantes<input type="number" min="0" className={inp} value={e.ocupantes} onChange={(ev) => ponEst(i, 'ocupantes', num(ev.target.value))} /></label>
                    <label className="text-xs text-slate-500">Largo (m)<input type="number" step="0.1" min="0.8" className={inp} value={e.largo} onChange={(ev) => ponEst(i, 'largo', ev.target.value === '' ? '' : num(ev.target.value))} data-prueba="est-largo" /></label>
                    <label className="text-xs text-slate-500">Ancho (m)<input type="number" step="0.1" min="0.8" className={inp} value={e.ancho} onChange={(ev) => ponEst(i, 'ancho', ev.target.value === '' ? '' : num(ev.target.value))} data-prueba="est-ancho" /></label>
                    <label className="text-xs text-slate-500">Alto (m)<input type="number" step="0.1" className={inp} value={e.alto} onChange={(ev) => ponEst(i, 'alto', num(ev.target.value, 2.5))} /></label>
                    <label className="text-xs text-slate-500">Paredes exteriores (0-4)<input type="number" min="0" max="4" className={inp} value={e.fachadas} onChange={(ev) => ponEst(i, 'fachadas', num(ev.target.value))} /></label>
                    <label className="col-span-2 flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={e.calefaccion !== false} onChange={(ev) => ponEst(i, 'calefaccion', ev.target.checked)} />Con calefacción</label>
                    {(tipo === 'agua' || tipo === 'desague') && <div className="col-span-2 grid grid-cols-3 gap-1">{Object.entries(APARATOS).map(([k, a]) => <label key={k} className="text-[11px] text-slate-500">{a.nombre}<input type="number" min="0" className={inp} value={(e.aparatos || {})[k] || 0} onChange={(ev) => ponCant(i, 'aparatos', k, ev.target.value)} /></label>)}</div>}
                    {tipo === 'gas' && <div className="col-span-2 grid grid-cols-3 gap-1">{Object.entries(APARATOS_GAS).map(([k, a]) => <label key={k} className="text-[11px] text-slate-500">{a.nombre} ({a.kw} kW)<input type="number" min="0" className={inp} value={(e.gas || {})[k] || 0} onChange={(ev) => ponCant(i, 'gas', k, ev.target.value)} /></label>)}</div>}
                    <div className="col-span-2 text-right"><button className="text-xs text-red-600" onClick={() => editar((c) => { c.modelo.estancias.splice(i, 1); })}><Trash2 className="mr-1 inline h-3 w-3" />Quitar</button></div>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border bg-white p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Button size="sm" variant={vista === 'plano' ? 'default' : 'outline'} onClick={() => setVista('plano')} data-prueba="inst-ver-plano"><MapaIcono className="mr-1 h-4 w-4" />Plano 2D</Button>
              <Button size="sm" variant={vista === '3d' ? 'default' : 'outline'} onClick={() => setVista('3d')} data-prueba="inst-ver-3d"><Box className="mr-1 h-4 w-4" />Vista 3D</Button>
              <span className="mx-1 h-5 w-px bg-slate-200" />
              <Button size="sm" onClick={abrirCad} data-prueba="inst-cad"><PenTool className="mr-1 h-4 w-4" />Abrir en CADCraft (CAD)</Button>
              <Button size="sm" variant="outline" onClick={() => bajar(`${nombreArch}.dxf`, planoInstalacionADxf(tipo, modelo, res, opciones), 'application/dxf')}><Download className="mr-1 h-4 w-4" />DXF</Button>
              <Button size="sm" variant="outline" onClick={() => bajar(`${nombreArch}.svg`, svg, 'image/svg+xml')}><Download className="mr-1 h-4 w-4" />SVG</Button>
              <Button size="sm" variant="outline" onClick={imprimirPlano}><Printer className="mr-1 h-4 w-4" />Plano A4 / PDF</Button>
              <Button size="sm" variant="outline" onClick={memoria} data-prueba="inst-memoria"><FileText className="mr-1 h-4 w-4" />Memoria técnica A4</Button>
            </div>
            {vista === 'plano' || fallo3d
              ? <div className="overflow-hidden rounded-lg border bg-white" data-prueba="inst-plano" dangerouslySetInnerHTML={{ __html: svg.replace(/ width="\d+" height="\d+"/, ' style="width:100%;height:auto;display:block"') }} />
              : <Suspense fallback={<p className="p-6 text-sm text-slate-500">Cargando la vista 3D…</p>}><Vista3DInstalacion tipo={tipo} modelo={modelo} res={res} onFallo={() => setFallo3d(true)} nombreArchivo={`${nombreArch}-3d`} /></Suspense>}
            {fallo3d && <p className="mt-2 text-xs text-amber-700">Este equipo no permite la vista 3D (WebGL); se muestra el plano 2D.</p>}
          </div>
          <div className="rounded-xl border bg-white p-3" data-prueba="inst-resultados">
            <div className="mb-2 flex flex-wrap items-center gap-2"><h3 className="text-base font-semibold">{TIPOS_INSTALACION[tipo]}: resultados</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs ${res.todoOk ? 'bg-emerald-100 text-emerald-800' : res.error ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`} data-prueba="inst-veredicto">{res.todoOk ? '✔ Todo correcto' : `${res.error} errores · ${res.aviso} avisos`}</span></div>
            <div className="mb-2 flex flex-wrap gap-2">{cifrasClave(tipo, res).map(([a, b]) => <div key={a} className="rounded-lg border bg-slate-50 px-3 py-1.5 text-xs text-slate-500">{a}<b className="block text-sm text-slate-900">{b}</b></div>)}</div>
            <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr>{tb.cab.map((c) => <th key={c} className="border-b px-2 py-1 text-left font-medium text-slate-500">{c}</th>)}</tr></thead>
              <tbody>{tb.filas.map((f, i) => <tr key={i} className="border-b last:border-0">{f.map((x, j) => <td key={j} className="px-2 py-1">{x}</td>)}</tr>)}</tbody></table></div>
            <ul className="mt-3 space-y-1" data-prueba="inst-normativa">{res.items.map((x, i) => <li key={i} className="flex items-start gap-2 text-sm">{ICONO[x.estado]}<span><b>{x.titulo}</b> <span className="text-xs text-slate-500">({x.ref})</span><br /><span className="text-slate-600">{x.detalle}</span></span></li>)}</ul>
            <p className="mt-2 text-[11px] text-slate-400">Cálculo orientativo con los métodos del CTE, RITE y reglamento de gas. No sustituye al proyecto de un técnico competente.</p>
          </div>

        </div>
      </div>
    </div>
  );
}
function Cp({ l, children }) { return <label className="text-xs text-slate-500">{l}{children}</label>; }
