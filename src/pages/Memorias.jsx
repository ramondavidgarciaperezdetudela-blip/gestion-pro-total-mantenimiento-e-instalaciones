import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { FileText, FolderOpen, Printer, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { leerProyecto } from '@/components/ProyectoCliente';
import { memoriaHtml } from '@/lib/memoriaSolar';
import { calcular, TIPOS_INSTALACION } from '@/lib/instalaciones/calculos';
import { svgPlanoInstalacion } from '@/lib/instalaciones/plano';
import { memoriaInstalaciones } from '@/lib/instalaciones/resultados';
import { printDocument } from '@/lib/printHelper';

const ETIQUETA = { cuadro: 'Cuadro eléctrico', solar: 'Instalación solar', instalaciones: 'Instalaciones (calefacción, ventilación, agua, desagüe y gas)' };
const NUEVAS = [
  ['Instalaciones?tipo=calefaccion', 'Calefacción'], ['Instalaciones?tipo=ventilacion', 'Ventilación'], ['Instalaciones?tipo=agua', 'Fontanería'],
  ['Instalaciones?tipo=desague', 'Evacuación de aguas'], ['Instalaciones?tipo=gas', 'Gas'], ['CuadroElectrico?tipo=cuadro', 'Cuadro eléctrico'], ['CuadroElectrico?tipo=solar', 'Instalación solar'],
  ['ColdRoomCalc', 'Cámara frigorífica'], ['ThermalCalc', 'Aire acondicionado'],
];

/** Todas las memorias y proyectos guardados, agrupados por cliente: se abren, se recuperan o se imprimen en A4. */
export default function Memorias() {
  const nav = useNavigate();
  const [clientes, setClientes] = useState([]); const [docs, setDocs] = useState([]); const [cliente, setCliente] = useState(''); const [cargando, setCargando] = useState(true);
  useEffect(() => {
    let vivo = true;
    (async () => {
      try { const c = await base44.entities.Contact.list(); if (vivo) setClientes((c || []).filter((x) => x?.name).sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'))); } catch { /* sin conexión */ }
      try { const d = await base44.entities.ClientDocument.list(); if (vivo) setDocs((d || []).filter((x) => String(x.reference_id || '').startsWith('gpt-'))); } catch { /* sin conexión */ }
      if (vivo) setCargando(false);
    })();
    return () => { vivo = false; };
  }, []);

  const lista = useMemo(() => docs
    .filter((d) => !cliente || String(d.contact_id) === cliente)
    .map((d) => ({ d, o: leerProyecto(d.description) })).filter((x) => x.o)
    .sort((a, b) => String(b.d.updated_date || b.d.date || '').localeCompare(String(a.d.updated_date || a.d.date || ''))), [docs, cliente]);

  const abrir = ({ d, o }) => {
    try {
      if (o.tipo === 'instalaciones') { localStorage.setItem('gpt_instalaciones_actual', JSON.stringify({ ...o.cuadro, cliente: { id: d.contact_id, nombre: d.contact_name }, proyectoId: o.cuadro.proyectoId })); nav(`${createPageUrl('Instalaciones')}?tipo=calefaccion`); }
      else if (o.tipo === 'solar') { localStorage.setItem('gpt_cuadro_solar_actual', JSON.stringify(o.cuadro)); nav(`${createPageUrl('CuadroElectrico')}?tipo=solar`); }
      else { localStorage.setItem('gpt_cuadro_actual', JSON.stringify(o.cuadro)); nav(`${createPageUrl('CuadroElectrico')}?tipo=cuadro`); }
      toast.success('Proyecto recuperado');
    } catch (e) { toast.error(`No se pudo abrir: ${e?.message || e}`); }
  };
  const memoria = ({ d, o }) => {
    try {
      if (o.tipo === 'instalaciones') {
        const m = o.cuadro.modelo; const pars = o.cuadro.pars || {}; const res = {}; const svgs = {};
        Object.keys(TIPOS_INSTALACION).forEach((t) => { res[t] = calcular(t, m, pars[t]); svgs[t] = svgPlanoInstalacion(t, m, res[t], { cliente: d.contact_name, nombre: m.nombre }); });
        printDocument(memoriaInstalaciones(m, res, svgs, { cliente: d.contact_name }), `memoria_${m.nombre}`);
      } else printDocument(memoriaHtml(o.cuadro), `memoria_${o.cuadro.nombre || 'proyecto'}`);
    } catch (e) { toast.error(`No se pudo generar la memoria: ${e?.message || e}`); }
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-3 p-3" data-prueba="memorias">
      <div className="rounded-xl border bg-white p-3">
        <h2 className="text-lg font-semibold">Memorias y proyectos por cliente</h2>
        <p className="text-sm text-slate-600">Aquí están juntos todos los proyectos guardados en la ficha de cada cliente (cuadros, solar e instalaciones). Ábrelos para seguir editando o imprime su memoria técnica en A4.</p>
        <div className="mt-2 flex flex-wrap items-center gap-2"><UserRound className="h-4 w-4 text-slate-500" />
          <select className="rounded border px-2 py-1 text-sm" value={cliente} onChange={(e) => setCliente(e.target.value)} data-prueba="memorias-cliente">
            <option value="">Todos los clientes</option>{clientes.map((c) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
          </select></div>
      </div>
      <div className="rounded-xl border bg-white p-3" data-prueba="memorias-lista">
        {cargando ? <p className="text-sm text-slate-500">Cargando…</p> : !lista.length ? <p className="text-sm text-slate-500">Todavía no hay proyectos guardados{cliente ? ' para este cliente' : ''}. Asigna un cliente en cualquier cálculo o plano y se guardará aquí.</p> : (
          <ul className="divide-y">{lista.map((x) => (
            <li key={x.d.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <FileText className="h-4 w-4 text-blue-600" />
              <div className="min-w-0 flex-1"><b>{x.d.title}</b><br /><span className="text-xs text-slate-500">{x.d.contact_name} · {ETIQUETA[x.o.tipo] || x.o.tipo} · {x.d.date}{x.o.resumen ? ` · ${x.o.resumen.todoOk ? '✔ todo correcto' : `${x.o.resumen.error || 0} errores, ${x.o.resumen.aviso || 0} avisos`}` : ''}</span></div>
              <Button size="sm" variant="outline" onClick={() => abrir(x)}><FolderOpen className="mr-1 h-4 w-4" />Abrir</Button>
              <Button size="sm" onClick={() => memoria(x)}><Printer className="mr-1 h-4 w-4" />Memoria A4 / PDF</Button>
            </li>))}</ul>)}
      </div>
      <div className="rounded-xl border bg-white p-3">
        <h3 className="mb-2 text-sm font-semibold">Crear una memoria nueva</h3>
        <div className="flex flex-wrap gap-2">{NUEVAS.map(([ruta, t]) => { const [pag, q] = ruta.split('?'); return <Button key={ruta} size="sm" variant="outline" onClick={() => nav(`${createPageUrl(pag)}${q ? `?${q}` : ''}`)}>{t}</Button>; })}</div>
      </div>
    </div>
  );
}
