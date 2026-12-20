import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Plus, Ruler, Edit, Trash2, Zap, Eye, FileUp, Box, Calculator, FileText } from 'lucide-react';
import { exportarEsquemaElectrico } from '@/lib/planoEsquemaElectrico';
import { normalizarNombre } from '@/lib/vinculos';

const comoLista = (r) => (Array.isArray(r) ? r : (r?.items || []));

// Pestaña de planos frigoríficos vinculados a un cliente.
// Carga los RefrigerationPlan del contacto y permite crear uno nuevo (abre
// el diseñador con el cliente ya preseleccionado), editar uno existente y,
// desde aquí mismo, generar el esquema eléctrico normalizado del plano sin
// tener que abrir el editor. Así el historial de esquemas y planos técnicos
// se consulta desde la ficha del propio cliente.
export default function ClientPlanosTab({ contactId, contactName }) {
  const [planos, setPlanos] = useState([]);
  const [huerfanos, setHuerfanos] = useState([]);
  const [sinCliente, setSinCliente] = useState([]);
  const [docs, setDocs] = useState({}); // plan_id -> documentos (presupuestos, facturas...) unidos a ese plano
  const [loading, setLoading] = useState(true);

  const cargar = async () => {
    setLoading(true);
    try {
      // filter devuelve una lista; antes se leía «.items» y, al no existir, la
      // pestaña salía siempre vacía aunque el plano estuviera bien vinculado.
      const res = await base44.entities.RefrigerationPlan.filter({ contact_id: contactId }, '-created_date', 100);
      setPlanos(comoLista(res));
      // Planos con el nombre de este cliente pero sin vínculo válido (por ejemplo,
      // tras restaurar una copia antigua): se ofrecen para vincularlos con un clic.
      const nombre = normalizarNombre(contactName);
      if (nombre) {
        const todos = comoLista(await base44.entities.RefrigerationPlan.filter({}, '-created_date', 500).catch(() => []));
        setHuerfanos(todos.filter((p) => p.contact_id !== contactId && normalizarNombre(p.contact_name) === nombre));
      } else setHuerfanos([]);
      // Planos que no están unidos a ningún cliente: se pueden unir a este con un clic.
      try {
        const libres = comoLista(await base44.entities.RefrigerationPlan.filter({}, '-created_date', 500));
        setSinCliente(libres.filter((p) => !p.contact_id && normalizarNombre(p.contact_name) !== nombre));
      } catch { setSinCliente([]); }
      // Documentos unidos a cada plano (se ven aquí para tener todo del plano junto).
      try {
        const lista = comoLista(res);
        const d = {};
        const facturas = comoLista(await base44.entities.Invoice.filter({ contact_id: contactId }, '-created_date', 300).catch(() => []));
        for (const f of facturas) if (f.plan_id && lista.some((p) => p.id === f.plan_id)) (d[f.plan_id] ||= []).push(f);
        setDocs(d);
      } catch { setDocs({}); }
    } catch { setPlanos([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar();   }, [contactId]);

  const vincular = async (p) => {
    try {
      await base44.entities.RefrigerationPlan.update(p.id, { contact_id: contactId, contact_name: contactName });
      toast.success('Plano vinculado a este cliente');
      cargar();
    } catch (e) { toast.error('No se pudo vincular', { description: String(e?.message || e) }); }
  };

  const borrar = async (id) => {
    if (!confirm('¿Borrar este plano? No se puede deshacer.')) return;
    try { await base44.entities.RefrigerationPlan.delete(id); cargar(); }
    catch { alert('No se pudo borrar'); }
  };

  const esquema = async (p) => {
    try {
      // Si el plano no tiene elementos/connections guardados en el registro
      // (puede venir con arrays vacíos), los usamos tal cual.
      exportarEsquemaElectrico(p, p.elements || [], p.connections || [], {});
      toast.success('Esquema eléctrico generado');
    } catch (e) {
      toast.error('No se pudo generar el esquema', { description: String(e?.message || e) });
    }
  };

  if (loading) return <p className="text-center text-gray-400 py-6 text-sm">Cargando planos…</p>;

  return (
    <div className="space-y-2 mt-2">
      <Link to={createPageUrl(`PlanoFrigorifico?contact=${contactId}`)}>
        <button className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-white" style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
          <Plus className="w-4 h-4" /> Nuevo plano frigorífico
        </button>
      </Link>

      {planos.length === 0 && (
        <p className="text-gray-400 text-sm text-center py-4">Este cliente todavía no tiene planos frigoríficos.</p>
      )}

      {huerfanos.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900">
          <p className="font-semibold">Planos con el nombre de este cliente que no están vinculados</p>
          {huerfanos.map((p) => (
            <div key={p.id} className="mt-1.5 flex items-center gap-2">
              <span className="flex-1 truncate">{p.name || 'Sin nombre'}</span>
              <button onClick={() => vincular(p)} className="rounded bg-amber-600 px-2 py-1 text-white hover:bg-amber-700">Vincular a este cliente</button>
            </div>
          ))}
        </div>
      )}

      {sinCliente.length > 0 && (
        <div className="rounded-lg border border-sky-300 bg-sky-50 p-2.5 text-xs text-sky-900" data-prueba="planos-sin-cliente">
          <p className="font-semibold">Planos sin cliente ({sinCliente.length})</p>
          {sinCliente.slice(0, 8).map((p) => (
            <div key={p.id} className="mt-1.5 flex items-center gap-2">
              <span className="flex-1 truncate">{p.name || 'Sin nombre'}</span>
              <button onClick={() => vincular(p)} className="rounded bg-sky-600 px-2 py-1 text-white hover:bg-sky-700">Unir a este cliente</button>
            </div>
          ))}
        </div>
      )}

      {planos.map((p) => (
        <div key={p.id} className="rounded-lg border border-border bg-card p-2.5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
              <Ruler className="w-4 h-4 text-black" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{p.name || 'Sin nombre'}</p>
              <p className="text-[11px] text-muted-foreground">
                {(p.elements || []).length} equipos · {(p.walls || []).length} paredes · {(p.connections || []).length} conexiones
                {p.status ? ` · ${p.status}` : ''}
                {p.description ? ` · ${p.description.slice(0, 60)}` : ''}
              </p>
            </div>
            <Link to={createPageUrl(`PlanoFrigorifico?plano=${p.id}`)}>
              <button className="p-1.5 rounded-md hover:bg-muted" title="Editar"><Edit className="w-3.5 h-3.5" /></button>
            </Link>
          </div>
          {p.vista3d_url && (
            <a href={p.vista3d_url} target="_blank" rel="noreferrer" className="mt-2 block">
              <img src={p.vista3d_url} alt={`Vista 3D de ${p.name || 'plano'}`} loading="lazy" className="max-h-40 w-full rounded-md border border-border object-contain bg-muted/30" />
            </a>
          )}
          {p.calculos?.resumen?.length > 0 && (
            <div className="mt-2 rounded-md bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-900" data-prueba="plano-calculos">
              <p className="font-semibold">Último cálculo{p.calculos.fecha ? ` (${new Date(p.calculos.fecha).toLocaleDateString('es-ES')})` : ''}</p>
              {(p.calculos.necesidades || []).slice(0, 6).map((n, i) => <p key={i}>{n.titulo}{n.detalle ? `: ${n.detalle}` : ''}</p>)}
              <p className="mt-0.5 text-emerald-800">{p.calculos.resumen.slice(0, 6).join(' · ')}</p>
            </div>
          )}
          {(docs[p.id] || []).length > 0 && (
            <div className="mt-2 text-[11px]" data-prueba="plano-documentos">
              <p className="font-semibold text-muted-foreground">Documentos de este plano</p>
              {docs[p.id].map((d) => (
                <p key={d.id} className="flex items-center gap-1"><FileText className="h-3 w-3" />{(d.doc_type || 'documento')} {d.doc_number || ''} · {Number(d.total || 0).toFixed(2)} EUR</p>
              ))}
            </div>
          )}
          <div className="flex gap-1 mt-2 flex-wrap">
            <Link to={createPageUrl(`PlanoFrigorifico?plano=${p.id}`)}>
              <button className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-blue-50 text-blue-700 hover:bg-blue-100">
                <Eye className="w-3 h-3" /> Abrir plano
              </button>
            </Link>
            <Link to={createPageUrl(`PlanoFrigorifico?plano=${p.id}&vista=3d`)}>
              <button className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-violet-50 text-violet-700 hover:bg-violet-100" data-prueba="plano-ver-3d">
                <Box className="w-3 h-3" /> Vista 3D
              </button>
            </Link>
            <Link to={createPageUrl(`PlanoFrigorifico?plano=${p.id}&calculo=1`)}>
              <button className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-emerald-50 text-emerald-700 hover:bg-emerald-100" data-prueba="plano-ver-calculo">
                <Calculator className="w-3 h-3" /> Cálculo y equipos
              </button>
            </Link>
            <button onClick={() => esquema(p)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-amber-50 text-amber-700 hover:bg-amber-100"
              title="Esquema eléctrico normalizado (IEC)">
              <Zap className="w-3 h-3" /> Esquema eléctrico
            </button>
            {p.cad_file_url && <a href={p.cad_file_url} target="_blank" rel="noreferrer" download={p.cad_file_name} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-sky-50 text-sky-700 hover:bg-sky-100"><FileUp className="w-3 h-3" /> CAD original</a>}
            <button onClick={() => borrar(p.id)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-red-50 text-red-700 hover:bg-red-100 ml-auto">
              <Trash2 className="w-3 h-3" /> Borrar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}