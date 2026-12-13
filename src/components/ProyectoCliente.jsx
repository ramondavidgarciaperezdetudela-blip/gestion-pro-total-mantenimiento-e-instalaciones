import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Save, FolderOpen, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { revisarNormativa } from '@/lib/normativa';

const MARCA = 'gpt-proyecto-v1';
const MAX_IMG = 400000; // la imagen del plano de situación solo se guarda si no es enorme

/** Prepara el cuadro/solar para guardarlo en la ficha del cliente (recortando imágenes muy grandes). */
export function empaquetarProyecto(cuadro, tipo) {
  const generico = tipo === 'instalaciones';
  const copia = JSON.parse(JSON.stringify(cuadro));
  let sinImagen = false;
  const m = generico ? null : copia.solar?.sim?.mapa;
  if (m?.img && m.img.length > MAX_IMG) { delete m.img; sinImagen = true; }
  const r = generico ? null : revisarNormativa(cuadro);
  const resumen = generico ? { ...(cuadro.resumen || {}) } : { ok: r.cuenta.ok, aviso: r.cuenta.aviso, error: r.cuenta.error, todoOk: !!r.todoOk };
  if (generico) delete copia.resumen;
  return { texto: JSON.stringify({ marca: MARCA, tipo, resumen, cuadro: copia }), sinImagen };
}
export function leerProyecto(descripcion) {
  try { const o = JSON.parse(descripcion); return o && o.marca === MARCA && o.cuadro ? o : null; } catch { return null; }
}

/**
 * Barra para vincular el cuadro / la instalación solar a un cliente: guarda el proyecto en su ficha
 * (documentos del cliente) y permite recuperarlo después.
 */
export default function ProyectoCliente({ cuadro, tipo, onCliente, onAbrir, etiqueta }) {
  const [clientes, setClientes] = useState([]);
  const [lista, setLista] = useState([]);
  const [ocupado, setOcupado] = useState(false);
  const cli = cuadro.cliente || null;
  const primera = useRef(true);

  useEffect(() => { let vivo = true; (async () => { try { const c = await base44.entities.Contact.list(); if (vivo) setClientes((c || []).filter((x) => x?.name).sort((a, b) => String(a.name).localeCompare(String(b.name), 'es'))); } catch { /* sin conexión */ } })(); return () => { vivo = false; }; }, []);

  const cargarLista = async (id) => {
    if (!id) { setLista([]); return; }
    try { const d = await base44.entities.ClientDocument.filter({ contact_id: id }); setLista((d || []).filter((x) => String(x.reference_id || '').startsWith(tipo === 'instalaciones' ? 'gpt-instalaciones:' : 'gpt-') && (tipo === 'instalaciones' || !String(x.reference_id).startsWith('gpt-instalaciones:'))).sort((a, b) => String(b.updated_date || b.date || '').localeCompare(String(a.updated_date || a.date || '')))); } catch { setLista([]); }
  };
  useEffect(() => { cargarLista(cli?.id); }, [cli?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = async (silencioso = false) => {
    if (!cli) return;
    setOcupado(true);
    try {
      const pid = cuadro.proyectoId || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      if (!cuadro.proyectoId) onCliente({ ...cli }, pid);
      const ref = `gpt-${tipo}:${pid}`;
      const { texto, sinImagen } = empaquetarProyecto({ ...cuadro, proyectoId: pid, cliente: cli }, tipo);
      const datos = { contact_id: cli.id, contact_name: cli.nombre, title: `${etiqueta || (tipo === 'solar' ? 'Instalación solar' : 'Cuadro eléctrico')} — ${cuadro.nombre || 'sin nombre'}`, doc_type: tipo === 'solar' ? 'calculo_solar' : 'informe', date: new Date().toISOString().slice(0, 10), reference_id: ref, description: texto };
      const previos = await base44.entities.ClientDocument.filter({ reference_id: ref });
      if (previos && previos[0]) await base44.entities.ClientDocument.update(previos[0].id, datos); else await base44.entities.ClientDocument.create(datos);
      await cargarLista(cli.id);
      if (!silencioso) toast.success(`Guardado en la ficha de ${cli.nombre}${sinImagen ? ' (sin la imagen del plano, por su tamaño)' : ''}`);
    } catch (e) { toast.error(`No se pudo guardar en la ficha del cliente: ${e?.message || e}`); }
    setOcupado(false);
  };

  // Con cliente asignado, el proyecto se va guardando solo.
  useEffect(() => {
    if (primera.current) { primera.current = false; return undefined; }
    if (!cli) return undefined;
    const t = setTimeout(() => guardar(true), 4000); return () => clearTimeout(t);
  }, [cuadro]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-2 text-sm" data-prueba="proyecto-cliente">
      <UserRound className="h-4 w-4 text-slate-500" />
      <span className="font-medium">Cliente:</span>
      <select className="rounded border px-2 py-1" value={cli?.id || ''} data-prueba="cliente-select"
        onChange={(e) => { const c = clientes.find((x) => String(x.id) === e.target.value); onCliente(c ? { id: c.id, nombre: c.name } : null, cuadro.proyectoId); }}>
        <option value="">Sin cliente asignado</option>
        {cli && !clientes.some((x) => x.id === cli.id) && <option value={cli.id}>{cli.nombre}</option>}
        {clientes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <Button size="sm" variant="outline" disabled={!cli || ocupado} onClick={() => guardar(false)} data-prueba="guardar-cliente"><Save className="mr-1 h-4 w-4" />Guardar en su ficha</Button>
      {cli && <span className="text-xs text-slate-500">Se guarda solo al editar.</span>}
      {cli && lista.length > 0 && (
        <span className="flex items-center gap-1" data-prueba="proyectos-cliente"><FolderOpen className="h-4 w-4 text-slate-500" />
          <select className="rounded border px-2 py-1" defaultValue="" onChange={(e) => { const d = lista.find((x) => String(x.id) === e.target.value); const o = d && leerProyecto(d.description); if (o) { onAbrir(o.cuadro, o.tipo); toast.success('Proyecto recuperado'); } e.target.value = ''; }} data-prueba="recuperar-proyecto">
            <option value="">Recuperar proyecto de este cliente…</option>
            {lista.map((d) => <option key={d.id} value={d.id}>{d.title} · {d.date}</option>)}
          </select>
        </span>
      )}
    </div>
  );
}
