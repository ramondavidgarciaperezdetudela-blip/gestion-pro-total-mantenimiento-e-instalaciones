import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAvisoQueSeVa } from '@/lib/avisoTemporal';
import { cargarTodo } from '@/lib/cargarTodo';
import BuscadorCliente from '@/components/BuscadorCliente';
import { base44 } from '@/api/base44Client';
import PullToRefresh from '../components/PullToRefresh';
import DialogoDesplazamiento from '@/components/DialogoDesplazamiento';
import { configDesplazamiento, calcularDesplazamiento } from '@/lib/desplazamiento';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Wrench, Trash2, Search, Edit, Eye, Phone, Mail, Calendar, BarChart3, Clock, CheckCircle2, AlertTriangle, Save, RefreshCw, FileText, Link2, ClipboardList, X, Snowflake, Car } from 'lucide-react';
import SATTechReport from '../components/SATTechReport';
import TechnicianSelect from '../components/TechnicianSelect';
import SATSignaturePanel from '../components/SATSignaturePanel';
import SATSharePanel from '../components/SATSharePanel';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { format, parseISO, differenceInDays } from 'date-fns';
import { getNextAvailableNumber } from '../components/autoNumber';
import PrintButton from '../components/PrintButton';
import CompanyHeader from '../components/CompanyHeader';
import PhotoGallery from '../components/PhotoGallery';
import CargaDeGas from '@/components/CargaDeGas';
import PriceItemSelector from '../components/PriceItemSelector';
import { BuscarEnProveedores } from '../components/BuscadorArticulos';
import SATTemplateSelector from '../components/SATTemplateSelector';
import { withTimeout, getFallbackPhotosSize, MAX_TOTAL_FALLBACK_PAYLOAD, PHOTOS_TOO_LARGE_MESSAGE } from '@/lib/uploadImage';
import { describeSaveError, esErrorDeFotoDemasiadoGrande, reducirFotos, tamanoFotoMayor, guardarLimiteAprendido } from '@/lib/saveErrorMessage';
import { useParametrosUrl } from '@/lib/parametrosUrl';
import { direccionPublica, AVISO_SIN_DIRECCION } from '@/lib/copiaFirmada';
import { toast } from 'sonner';
import { abrirEnlaceAvisando } from '@/lib/abrirEnlace';
import { parametroClave } from '@/lib/clavePublica';
const TYPES = ['reparacion', 'mantenimiento', 'instalacion', 'revision', 'urgencia'];
const EQUIPMENT = ['aire_acondicionado', 'bomba_calor', 'camara_frigorifica', 'electrico', 'solar', 'otro'];
const STATUSES = ['pendiente', 'en_curso', 'completada', 'cancelada'];
const PRIORITIES = ['baja', 'normal', 'alta', 'urgente'];

const STATUS_COLORS = {
  pendiente: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  en_curso: 'bg-blue-100 text-blue-700 border-blue-300',
  completada: 'bg-green-100 text-green-700 border-green-300',
  cancelada: 'bg-gray-100 text-gray-600 border-gray-300',
};
const PRIORITY_COLORS = {
  baja: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-50 text-blue-600',
  alta: 'bg-orange-100 text-orange-700',
  urgente: 'bg-red-100 text-red-700',
};

const EMPTY_FORM = {
  order_number: '', contact_id: '', contact_name: '', date: format(new Date(), 'yyyy-MM-dd'),
  scheduled_date: '', scheduled_time: '', priority: 'normal',
  type: 'reparacion', equipment_type: 'otro', description: '', diagnosis: '', solution: '',
  status: 'pendiente', photos_before: [], photos_after: [],
  materials_used: [], labor_hours: 0, labor_rate: 35, desplazamiento_importe: 0, dietas_importe: 0, total: 0, technician: '', notes: '',
  equipment_brand: '', equipment_model: '', equipment_serial: '', equipment_location: ''
};

function TarjetaSAT({ icono: Icono, titulo, children }) {
  return (
    <section className="rounded-lg border bg-card">
      <header className="flex items-center gap-2 border-b px-3 py-2"><Icono className="h-4 w-4 text-muted-foreground" /><h3 className="text-sm font-semibold">{titulo}</h3></header>
      <div className="space-y-3 p-3">{children}</div>
    </section>
  );
}
function CampoSAT({ etiqueta, obligatorio, children }) {
  return (
    <label className="block">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{etiqueta}{obligatorio && <span className="ml-0.5 text-destructive">*</span>}</span>
      <div className="mt-0.5">{children}</div>
    </label>
  );
}

export default function SAT() {
  const urlParams = useParametrosUrl();
  const preContactId = urlParams.get('contact_id');
  const preViewId = urlParams.get('view');
  const preEditId = urlParams.get('edit');

  const [orders, setOrders] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cargaGasAbierta, setCargaGasAbierta] = useState(false);
  const [editing, setEditing] = useState(null);
  const [previewOrder, setPreviewOrder] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  useAvisoQueSeVa(saveError, setSaveError);
  const [form, setForm] = useState({ ...EMPTY_FORM, ...(preContactId ? { contact_id: preContactId } : {}) });
  const [activeTab, setActiveTab] = useState('lista');
  const [autoGenerateInvoice, setAutoGenerateInvoice] = useState(false);
  const [filterSignatureStatus, setFilterSignatureStatus] = useState('all'); // all, aceptadas, rechazadas
  const [company, setCompany] = useState(null);
  const [techReportOrder, setTechReportOrder] = useState(null);
  const printRef = useRef(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    // allSettled: si una entidad falla (p.ej. CompanySettings 404) no bloquea
    // la carga de órdenes y contactos.
    const results = await Promise.allSettled([
      cargarTodo('SATOrder', '-date'),
      cargarTodo('Contact', 'name'),
      base44.entities.CompanySettings.list(),
    ]);
    const o = results[0].status === 'fulfilled' ? results[0].value : [];
    const c = results[1].status === 'fulfilled' ? results[1].value : [];
    const comp = results[2].status === 'fulfilled' ? (results[2].value?.[0] || null) : null;
    setOrders(o);
    setContacts(c);
    setCompany(comp);

    // Abrir orden desde URL params
    if (preViewId) {
      const found = o.find(ord => ord.id === preViewId);
      if (found) setPreviewOrder(found);
    }
    if (preEditId) {
      const found = o.find(ord => ord.id === preEditId);
      if (found) { setEditing(found); setForm({ ...EMPTY_FORM, ...found, materials_used: (found.materials_used || []).filter(m => m.material?.trim()), photos_before: found.photos_before || [], photos_after: found.photos_after || [] }); setDialogOpen(true); }
    }
    if (preContactId && !preEditId && !preViewId) {
      const ct = c.find(co => co.id === preContactId);
      if (ct) {
        setForm({ ...EMPTY_FORM, contact_id: preContactId, contact_name: `${ct.name} ${ct.surname || ''}`.trim(), order_number: getNextAvailableNumber(o.map(x => x.order_number || '')) });
        setDialogOpen(true);
      }
    }
  };

  const [despAbierto, setDespAbierto] = useState(false);
  const despCfg = useMemo(() => configDesplazamiento(company?.desplazamiento_config), [company]);
  const aplicarDesplazamiento = (r) => setForm((prev) => {
    const { desplazamiento: _antes, ...resto } = prev;
    return { ...resto, desplazamiento_importe: r.importeDesplazamiento || 0, dietas_importe: (r.importeDietas || 0) + (r.importeAlojamiento || 0), ...(r.datos ? { desplazamiento: r.datos } : {}) };
  });
  // Direccion del sitio: la del cliente del aviso (o donde está el equipo).
  const direccionAviso = (() => { const c = contacts.find((x) => x.id === form.contact_id); const d = c ? `${c.address || ''}, ${c.city || ''} ${c.postal_code || ''}`.trim() : ''; return form.equipment_location && /\d{5}|,/.test(form.equipment_location) ? form.equipment_location : d; })();

  const calcTotal = (f) =>
    (Number(f.desplazamiento_importe) || 0) + (Number(f.dietas_importe) || 0) +
    (f.labor_hours || 0) * (f.labor_rate || 0) +
    (f.materials_used || []).reduce((s, m) => s + (m.quantity || 0) * (m.unit_price || 0), 0);

  // Campos que se guardan por su cuenta (firmas) y que el formulario de
  // edición NO debe pisar al actualizar la orden.
  const CAMPOS_FIRMA = [
    'signature_technician', 'sign_datetime_technician',
    'signature_client', 'sign_datetime_client',
  ];

  /**
   * Propaga a TODA la pantalla una orden actualizada desde fuera del
   * formulario (al firmar, por ejemplo).
   *
   * Antes solo se refrescaba la vista previa: la lista y el formulario de
   * edición se quedaban con la versión anterior, así que la orden seguía
   * apareciendo sin firmar y, al pulsar "Actualizar orden", se enviaba un
   * formulario sin la firma y se perdía.
   */
  const aplicarActualizacionOrden = (updated) => {
    setPreviewOrder(prev => (prev && prev.id === updated.id ? updated : prev));
    setOrders(prev => prev.map(o => (o.id === updated.id ? { ...o, ...updated } : o)));
    setEditing(prev => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
    setForm(prev => {
      if (!editing || editing.id !== updated.id) return prev;
      const soloFirmas = {};
      for (const k of CAMPOS_FIRMA) if (k in updated) soloFirmas[k] = updated[k];
      return { ...prev, ...soloFirmas };
    });
  };

  const handleSave = async (fotosReducidas = null, intento = 0) => {
    setSaveError('');
    // Antes de intentar guardar: si varias fotos cayeron en el fallback local
    // (subida a la nube no disponible), su suma puede superar lo que admite
    // el guardado del documento en una sola petición. Avisamos con un mensaje
    // real en vez de dejar que falle tras 30s pareciendo un problema de red.
    if (!fotosReducidas &&
        getFallbackPhotosSize(form.photos_before, form.photos_after) > MAX_TOTAL_FALLBACK_PAYLOAD) {
      setSaveError(PHOTOS_TOO_LARGE_MESSAGE);
      return;
    }
    setSaving(true);
    const total = calcTotal(form);
    const base = fotosReducidas ? { ...form, ...fotosReducidas } : form;
    const data = { ...base, total, materials_used: (base.materials_used || []).filter(m => m.material?.trim()) };
    // Las firmas se guardan por su cuenta desde el panel de firma. Si el
    // formulario se abrió antes de firmar, no las tiene, y enviarlo vacías
    // borraba la firma recién hecha. Se conserva siempre el valor conocido
    // más reciente en lugar de mandar un hueco.
    for (const k of CAMPOS_FIRMA) {
      const actual = data[k] ?? editing?.[k];
      if (actual) data[k] = actual; else delete data[k];
    }
    let savedOrder = null;

    try {
    await withTimeout((async () => {
    if (editing) {
      await base44.entities.SATOrder.update(editing.id, data);
      savedOrder = { ...data, id: editing.id };
      // Actualizar el documento vinculado si existe
      if (form.contact_id) {
        const docs = await base44.entities.ClientDocument.filter({ contact_id: form.contact_id, doc_type: 'orden_sat' });
        const linked = docs.find(d => d.title?.includes(editing.order_number || editing.id.slice(-6)));
        if (linked) {
          await base44.entities.ClientDocument.update(linked.id, {
            title: `Orden SAT #${form.order_number || editing.id.slice(-6)} - ${form.type}`,
            description: `${form.type} | ${form.equipment_type?.replace(/_/g, ' ')} | ${form.description || ''} | Estado: ${form.status} | Total: ${total.toFixed(2)} €`,
            date: form.date,
          });
        }
      }
    } else {
      // Recalcular número justo antes de guardar por si hubo concurrencia
      const latest = await cargarTodo('SATOrder', '-date');
      if (!data.order_number) {
        data.order_number = getNextAvailableNumber(latest.map(x => x.order_number || ''));
      }
      const saved = await base44.entities.SATOrder.create(data);
      savedOrder = saved;
      if (form.contact_id) {
        await base44.entities.ClientDocument.create({
          contact_id: form.contact_id,
          contact_name: form.contact_name,
          title: `Orden SAT #${data.order_number || saved.id.slice(-6)} - ${form.type}`,
          doc_type: 'orden_sat',
          date: form.date,
          description: `${form.type} | ${form.equipment_type?.replace(/_/g, ' ')} | ${form.description || ''} | Estado: ${form.status} | Total: ${total.toFixed(2)} €`,
        });
      }
    }

    // Auto-generar factura si orden está completada y opción activa
    if (autoGenerateInvoice && form.status === 'completada' && form.contact_id && savedOrder) {
      try {
        await base44.entities.Invoice.create({
          doc_type: 'factura',
          contact_id: form.contact_id,
          contact_name: form.contact_name,
          date: form.date,
          status: 'borrador',
          work_type: form.equipment_type || 'otro',
          items: [...(form.materials_used?.length > 0 ? form.materials_used.map(m => ({
            description: m.material,
            quantity: m.quantity,
            unit_price: m.unit_price,
            total: (m.quantity || 0) * (m.unit_price || 0)
          })) : [{
            description: form.description,
            quantity: 1,
            unit_price: (form.labor_hours || 0) * (form.labor_rate || 0),
            total: (form.labor_hours || 0) * (form.labor_rate || 0)
          }]), ...(form.desplazamiento ? calcularDesplazamiento(form.desplazamiento, despCfg).lineas.map(l => ({ ...l, total: l.quantity * l.unit_price })) : [])],
          subtotal: total,
          iva_rate: 21,
          iva_amount: total * 0.21,
          total: total * 1.21,
          observations: `Generada automáticamente desde Orden SAT #${form.order_number || savedOrder.id.slice(-6)}`
        });
      } catch (e) {
        console.log('Auto-invoice creation skipped');
      }
    }
    })(), 30000, 'El guardado ha tardado demasiado. Comprueba tu conexión e inténtalo de nuevo.');

    setDialogOpen(false);
    setEditing(null);
    setAutoGenerateInvoice(false);
    // Actualizar estado local sin recargar todo
    if (editing) {
      setOrders(prev => prev.map(o => o.id === savedOrder.id ? { ...o, ...savedOrder } : o));
    } else {
      setOrders(prev => [savedOrder, ...prev]);
    }
    if (savedOrder) setPreviewOrder(savedOrder);
    // Si hubo que reducir las fotos para que entraran, dejar la ficha con las
    // fotos ya reducidas (son las que están guardadas) y recordar el tamaño
    // que el servidor ha aceptado, para no repetir el tropiezo.
    if (fotosReducidas) {
      setForm(prev => ({ ...prev, ...fotosReducidas }));
      guardarLimiteAprendido(
        Math.max(20 * 1024, tamanoFotoMayor(fotosReducidas.photos_before, fotosReducidas.photos_after))
      );
    }
    } catch (err) {
      // El servidor limita el tamaño de CADA foto por separado, y ese tope no
      // está documentado. En vez de dar el error y perder el trabajo, se
      // reduce la foto y se reintenta, hasta 3 veces, bajando cada vez.
      if (esErrorDeFotoDemasiadoGrande(err) && intento < 3) {
        const mayor = tamanoFotoMayor(
          (fotosReducidas || form).photos_before, (fotosReducidas || form).photos_after
        );
        const nuevoLimite = Math.max(20 * 1024, Math.round((mayor || 48 * 1024) * 0.6));
        setSaveError(`Las fotos eran demasiado grandes para el servidor. Reduciéndolas e intentándolo de nuevo (${intento + 1}/3)…`);
        const [antes, despues] = await Promise.all([
          reducirFotos((fotosReducidas || form).photos_before, nuevoLimite),
          reducirFotos((fotosReducidas || form).photos_after, nuevoLimite),
        ]);
        setSaving(false);
        return handleSave({ photos_before: antes, photos_after: despues }, intento + 1);
      }
      console.error('[SAT] Error real al guardar la orden:', err);
      setSaveError(describeSaveError(err, 'la orden'));
    } finally {
      setSaving(false);
    }
  };

  const getNextSATNumber = (currentOrders) => {
    const nums = currentOrders.map(o => o.order_number || '');
    return getNextAvailableNumber(nums);
  };

  const handleEdit = (order) => {
    setEditing(order);
    setForm({ ...EMPTY_FORM, ...order, materials_used: (order.materials_used || []).filter(m => m.material?.trim()), photos_before: order.photos_before || [], photos_after: order.photos_after || [] });
    setDialogOpen(true);
  };

  useEffect(() => {
    if (!previewOrder) return;
    const unsubscribe = base44.entities.SATOrder.subscribe((event) => {
      if (event.id === previewOrder.id) {
        base44.entities.SATOrder.filter({ id: previewOrder.id }).then(updated => {
          if (updated[0]) setPreviewOrder(updated[0]);
        });
      }
    });
    return unsubscribe;
  }, [previewOrder?.id]);

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar esta orden SAT?')) return;
    await base44.entities.SATOrder.delete(id);
    setOrders(prev => prev.filter(o => o.id !== id));
  };

  const sendEmail = (order) => {
    const c = contacts.find(x => x.id === order.contact_id);
    if (!c?.email) return alert('Este cliente no tiene email registrado');
    const subject = encodeURIComponent(`Orden SAT #${order.order_number} - ${order.type}`);
    const body = encodeURIComponent(`Estimado/a ${order.contact_name},\n\nLe informamos del estado de su orden SAT:\n\nNº: ${order.order_number}\nTipo: ${order.type}\nEstado: ${order.status}\nDescripción: ${order.description || '-'}\nSolución: ${order.solution || '-'}\nTotal: ${order.total?.toFixed(2)} €\n\nQuedamos a su disposición.`);
    abrirEnlaceAvisando(`mailto:${c.email}?subject=${subject}&body=${body}`, (m) => toast.error(m, { duration: 12000 }));
  };

  const sendWhatsApp = (order) => {
    const c = contacts.find(x => x.id === order.contact_id);
    const phone = c?.phone?.replace(/[^0-9]/g, '') || '';
    const msg = encodeURIComponent(`*Orden SAT #${order.order_number}*\nCliente: ${order.contact_name}\nFecha: ${order.date}\nTipo: ${order.type}\nEstado: ${order.status}\n\nDescripción: ${order.description || '-'}\nSolución: ${order.solution || '-'}\nTotal: ${order.total?.toFixed(2)} €`);
    const url = phone ? `https://wa.me/34${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(url, '_blank');
  };

  const addMaterial = () => setForm(prev => ({ ...prev, materials_used: [...(prev.materials_used || []), { material: '', quantity: '', unit_price: '' }] }));
  const updateMaterial = (i, field, val) => setForm(prev => ({ ...prev, materials_used: prev.materials_used.map((m, idx) => idx === i ? { ...m, [field]: val } : m) }));
  const removeMaterial = (i) => setForm(prev => ({ ...prev, materials_used: prev.materials_used.filter((_, idx) => idx !== i) }));

  // Helpers de display — simplificados: muestran el valor tal cual (string o número)
  const getMatDisplay = (i, field, val) => val ?? '';
  const onMatLocalChange = (i, field, str) => updateMaterial(i, field, str);
  const onMatBlur = (i, field) => {
    setForm(prev => ({
      ...prev,
      materials_used: prev.materials_used.map((m, idx) =>
        idx === i ? { ...m, [field]: parseFloat(String(m[field]).replace(',', '.')) || 0 } : m
      )
    }));
  };

  const getLaborDisplay = (field) => form[field] ?? '';
  const onLaborLocalChange = (field, str) => setForm(f => ({ ...f, [field]: str }));
  const onLaborBlur = (field) => setForm(f => ({ ...f, [field]: parseFloat(String(f[field]).replace(',', '.')) || 0 }));

  const filtered = useMemo(() => orders.filter(o => {
    const matchSearch = !search || `${o.order_number} ${o.contact_name} ${o.description} ${o.technician}`.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === 'all' || o.status === filterStatus;
    const matchPriority = filterPriority === 'all' || o.priority === filterPriority;
    let matchSignatureStatus = true;
    if (filterSignatureStatus === 'aceptadas') matchSignatureStatus = o.status === 'en_curso' && o.signature_client;
    else if (filterSignatureStatus === 'rechazadas') matchSignatureStatus = o.status === 'cancelada' && o.signature_client;
    return matchSearch && matchStatus && matchPriority && matchSignatureStatus;
  }), [orders, search, filterStatus, filterPriority, filterSignatureStatus]);

  const stats = useMemo(() => ({
    total: orders.length,
    pendiente: orders.filter(o => o.status === 'pendiente').length,
    en_curso: orders.filter(o => o.status === 'en_curso').length,
    urgentes: orders.filter(o => o.priority === 'urgente' && o.status !== 'completada').length,
    aceptadas: orders.filter(o => o.status === 'en_curso' && o.signature_client).length,
    rechazadas: orders.filter(o => o.status === 'cancelada' && o.signature_client).length,
  }), [orders]);

  const scheduled = useMemo(() => orders
    .filter(o => o.scheduled_date && o.status !== 'completada' && o.status !== 'cancelada')
    .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date))
  , [orders]);

  return (
    <>
    <PullToRefresh onRefresh={loadAll}>
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Wrench className="w-6 h-6 text-orange-600" /> Órdenes SAT
        </h1>
        <Button className="bg-orange-600 hover:bg-orange-700" onClick={() => {
          if (dialogOpen && (form.description || form.contact_id) && !confirm('¿Descartar los cambios y crear una nueva orden?')) return;
          setEditing(null); setForm({ ...EMPTY_FORM, order_number: getNextSATNumber(orders) }); setDialogOpen(true);
        }}>
          <Plus className="w-4 h-4 mr-1" />Nueva orden
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Total', value: stats.total, icon: BarChart3, color: 'text-gray-700', bg: 'bg-gray-50' },
          { label: 'Pendientes', value: stats.pendiente, icon: Clock, color: 'text-yellow-700', bg: 'bg-yellow-50' },
          { label: 'Aceptadas', value: stats.aceptadas, icon: CheckCircle2, color: 'text-green-700', bg: 'bg-green-50' },
          { label: 'Rechazadas', value: stats.rechazadas, icon: AlertTriangle, color: 'text-red-700', bg: 'bg-red-50' },
        ].map((s, i) => {
          const Icon = s.icon;
          return (
            <Card key={i} className={s.bg}>
              <CardContent className="p-3 flex items-center gap-3">
                <Icon className={`w-7 h-7 ${s.color} opacity-70`} />
                <div>
                  <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-gray-500">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-36">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input className="pl-9" placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Prioridad</SelectItem>
            {PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterSignatureStatus} onValueChange={setFilterSignatureStatus}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las firmas</SelectItem>
            <SelectItem value="aceptadas">✅ Aceptadas</SelectItem>
            <SelectItem value="rechazadas">❌ Rechazadas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="lista">Lista ({filtered.length})</TabsTrigger>
          <TabsTrigger value="aceptadas">✅ Aceptadas ({stats.aceptadas})</TabsTrigger>
          <TabsTrigger value="rechazadas">❌ Rechazadas ({stats.rechazadas})</TabsTrigger>
          <TabsTrigger value="planificacion">📅 Planificación ({scheduled.length})</TabsTrigger>
        </TabsList>

        {/* ===== LISTA ===== */}
        <TabsContent value="lista" className="space-y-2 pt-2">
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <Wrench className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No hay órdenes SAT</p>
            </div>
          )}
          {filtered.map(order => (
            <Card key={order.id} className={`hover:shadow-md transition-shadow border-l-4 ${
              order.priority === 'urgente' ? 'border-l-red-500' :
              order.priority === 'alta' ? 'border-l-orange-400' :
              order.status === 'completada' ? 'border-l-green-400' :
              order.status === 'en_curso' ? 'border-l-blue-500' :
              'border-l-gray-200'
            }`}>
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <Wrench className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">#{order.order_number || 'S/N'} — {order.contact_name}</p>
                      <p className="text-xs text-gray-500">{order.date} | {order.type?.replace(/_/g, ' ')} | {order.equipment_type?.replace(/_/g, ' ')}</p>
                      {order.description && <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{order.description}</p>}
                      {order.technician && <p className="text-xs text-blue-600">👷 {order.technician}</p>}
                      {order.scheduled_date && <p className="text-xs text-purple-600">📅 Programado: {order.scheduled_date} {order.scheduled_time}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge className={STATUS_COLORS[order.status]}>{order.status}</Badge>
                    {order.priority && order.priority !== 'normal' && <Badge className={PRIORITY_COLORS[order.priority]}>{order.priority}</Badge>}
                    {order.total > 0 && <span className="text-xs font-semibold text-gray-700">{order.total?.toFixed(2)} €</span>}
                  </div>
                </div>
                <div className="flex gap-1 mt-2 pt-2 border-t flex-wrap">
                  <button onClick={() => setPreviewOrder(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-orange-50 text-orange-700 hover:bg-orange-100">
                    <Eye className="w-3 h-3" />Ver
                  </button>
                  <button onClick={() => handleEdit(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-blue-50 text-blue-700 hover:bg-blue-100">
                    <Edit className="w-3 h-3" />Editar
                  </button>
                  <button onClick={() => sendWhatsApp(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-50 text-green-700 hover:bg-green-100">
                    <Phone className="w-3 h-3" />WA
                  </button>
                  <button onClick={() => sendEmail(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-purple-50 text-purple-700 hover:bg-purple-100">
                    <Mail className="w-3 h-3" />Email
                  </button>
                  <button onClick={() => handleDelete(order.id)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-red-50 text-red-700 hover:bg-red-100 ml-auto">
                    <Trash2 className="w-3 h-3" />Eliminar
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ===== ACEPTADAS ===== */}
        <TabsContent value="aceptadas" className="space-y-2 pt-2">
          {stats.aceptadas === 0 && (
            <div className="text-center py-12 text-gray-400">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No hay órdenes aceptadas y firmadas</p>
            </div>
          )}
          {orders
            .filter(o => o.status === 'en_curso' && o.signature_client)
            .map(order => (
            <Card key={order.id} className="border-l-4 border-l-green-500 hover:shadow-md transition-shadow">
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">#{order.order_number || 'S/N'} — {order.contact_name}</p>
                      <p className="text-xs text-gray-500">{order.date} | ✅ Aceptada el {order.sign_datetime_client}</p>
                      {order.description && <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{order.description}</p>}
                      {order.technician && <p className="text-xs text-blue-600">👷 {order.technician}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge className="bg-green-100 text-green-700 border-green-300">{order.status}</Badge>
                    {order.total > 0 && <span className="text-xs font-semibold text-gray-700">{order.total?.toFixed(2)} €</span>}
                  </div>
                </div>
                <div className="flex gap-1 mt-2 pt-2 border-t flex-wrap">
                  <button onClick={() => setPreviewOrder(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-50 text-green-700 hover:bg-green-100">
                    <Eye className="w-3 h-3" />Ver
                  </button>
                  <button onClick={() => handleEdit(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-blue-50 text-blue-700 hover:bg-blue-100">
                    <Edit className="w-3 h-3" />Editar
                  </button>
                  <button onClick={() => sendWhatsApp(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-50 text-green-700 hover:bg-green-100">
                    <Phone className="w-3 h-3" />WA
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ===== RECHAZADAS ===== */}
        <TabsContent value="rechazadas" className="space-y-2 pt-2">
          {stats.rechazadas === 0 && (
            <div className="text-center py-12 text-gray-400">
              <AlertTriangle className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No hay órdenes rechazadas y firmadas</p>
            </div>
          )}
          {orders
            .filter(o => o.status === 'cancelada' && o.signature_client)
            .map(order => (
            <Card key={order.id} className="border-l-4 border-l-red-500 hover:shadow-md transition-shadow">
              <CardContent className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 flex-1 min-w-0">
                    <X className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm truncate">#{order.order_number || 'S/N'} — {order.contact_name}</p>
                      <p className="text-xs text-gray-500">{order.date} | ❌ Rechazada el {order.sign_datetime_client}</p>
                      {order.description && <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{order.description}</p>}
                      {order.technician && <p className="text-xs text-blue-600">👷 {order.technician}</p>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge className="bg-red-100 text-red-700 border-red-300">{order.status}</Badge>
                    {order.total > 0 && <span className="text-xs font-semibold text-gray-700">{order.total?.toFixed(2)} €</span>}
                  </div>
                </div>
                <div className="flex gap-1 mt-2 pt-2 border-t flex-wrap">
                  <button onClick={() => setPreviewOrder(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-red-50 text-red-700 hover:bg-red-100">
                    <Eye className="w-3 h-3" />Ver
                  </button>
                  <button onClick={() => handleEdit(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-blue-50 text-blue-700 hover:bg-blue-100">
                    <Edit className="w-3 h-3" />Editar
                  </button>
                  <button onClick={() => sendWhatsApp(order)} className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-green-50 text-green-700 hover:bg-green-100">
                    <Phone className="w-3 h-3" />WA
                  </button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ===== PLANIFICACIÓN ===== */}
        <TabsContent value="planificacion" className="pt-2 space-y-3">
          <p className="text-sm text-gray-500">Órdenes con fecha programada, ordenadas cronológicamente.</p>
          {scheduled.length === 0 && (
            <div className="text-center py-10 text-gray-400">
              <Calendar className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No hay órdenes planificadas</p>
              <p className="text-xs mt-1">Añade fecha programada al crear o editar una orden SAT</p>
            </div>
          )}
          <div className="space-y-2">
            {scheduled.map(order => {
              const daysUntil = differenceInDays(parseISO(order.scheduled_date), new Date());
              return (
                <Card key={order.id} className={`border-l-4 ${
                  order.priority === 'urgente' ? 'border-l-red-500' :
                  daysUntil <= 1 ? 'border-l-orange-400' :
                  'border-l-blue-400'
                }`}>
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">#{order.order_number || 'S/N'}</span>
                          <span className="text-sm text-gray-700">{order.contact_name}</span>
                          <Badge className={STATUS_COLORS[order.status]}>{order.status}</Badge>
                          {order.priority && order.priority !== 'normal' && <Badge className={PRIORITY_COLORS[order.priority]}>{order.priority}</Badge>}
                        </div>
                        <p className="text-xs text-purple-700 font-semibold mt-1">
                          📅 {order.scheduled_date} {order.scheduled_time && `a las ${order.scheduled_time}`}
                          {daysUntil === 0 && <span className="ml-2 text-orange-600">— HOY</span>}
                          {daysUntil === 1 && <span className="ml-2 text-orange-500">— Mañana</span>}
                          {daysUntil < 0 && <span className="ml-2 text-red-600">— Vencida ({Math.abs(daysUntil)}d)</span>}
                          {daysUntil > 1 && <span className="ml-2 text-gray-400">— en {daysUntil}d</span>}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">{order.type?.replace(/_/g, ' ')} | {order.equipment_type?.replace(/_/g, ' ')}</p>
                        {order.description && <p className="text-xs text-gray-600 line-clamp-1">{order.description}</p>}
                        {order.technician && <p className="text-xs text-blue-600">👷 {order.technician}</p>}
                      </div>
                      <div className="flex flex-col gap-1 flex-shrink-0">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setPreviewOrder(order)}><Eye className="w-3 h-3 mr-1" />Ver</Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleEdit(order)}><Edit className="w-3 h-3 mr-1" />Editar</Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs text-green-700" onClick={() => sendWhatsApp(order)}><Phone className="w-3 h-3 mr-1" />WA</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* ===== DIALOG EDITAR/CREAR ===== */}
      <Dialog open={dialogOpen} onOpenChange={() => {}}>
        <DialogContent className="max-w-5xl w-[98vw] max-h-[98vh] overflow-y-auto" onVolver={() => setDialogOpen(false)} textoVolver="Volver sin guardar" onOpenAutoFocus={e => e.preventDefault()} onPointerDownOutside={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()}>
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>{editing ? `Editar Orden SAT #${editing.order_number || editing.id.slice(-6)}` : 'Nueva Orden SAT'}</DialogTitle>
              <Button size="sm" variant="ghost" onClick={() => { setDialogOpen(false); }} className="text-gray-400 hover:text-gray-600">✕</Button>
            </div>
          </DialogHeader>
          <div className="space-y-3">
            {/* Datos de la orden */}
            <TarjetaSAT icono={ClipboardList} titulo="Datos de la orden">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <CampoSAT etiqueta="Nº de orden"><Input value={form.order_number} onChange={e => setForm({ ...form, order_number: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Fecha"><Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Estado">
                  <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map(st => <SelectItem key={st} value={st}>{st.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                  </Select>
                </CampoSAT>
                <CampoSAT etiqueta="Prioridad">
                  <Select value={form.priority || 'normal'} onValueChange={v => setForm({ ...form, priority: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{PRIORITIES.map(pr => <SelectItem key={pr} value={pr}>{pr}</SelectItem>)}</SelectContent>
                  </Select>
                </CampoSAT>
              </div>
              <CampoSAT etiqueta="Cliente" obligatorio>
                <BuscadorCliente
                  contacts={contacts}
                  value={form.contact_id || ''}
                  onValueChange={v => {
                    const c = contacts.find(co => co.id === v);
                    setForm({ ...form, contact_id: v, contact_name: c ? `${c.name} ${c.surname || ''}`.trim() : '' });
                  }}
                  placeholder="Seleccionar cliente *"
                />
              </CampoSAT>
            </TarjetaSAT>

            {/* Equipo */}
            <TarjetaSAT icono={Wrench} titulo="Equipo y tipo de intervención">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <CampoSAT etiqueta="Tipo de intervención">
                  <Select value={form.type} onValueChange={v => setForm({ ...form, type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </CampoSAT>
                <CampoSAT etiqueta="Tipo de equipo">
                  <Select value={form.equipment_type} onValueChange={v => setForm({ ...form, equipment_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{EQUIPMENT.map(e => <SelectItem key={e} value={e}>{e.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
                  </Select>
                </CampoSAT>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <CampoSAT etiqueta="Marca"><Input value={form.equipment_brand || ''} onChange={e => setForm({ ...form, equipment_brand: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Modelo"><Input value={form.equipment_model || ''} onChange={e => setForm({ ...form, equipment_model: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Nº de serie"><Input value={form.equipment_serial || ''} onChange={e => setForm({ ...form, equipment_serial: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Ubicación en el edificio"><Input value={form.equipment_location || ''} onChange={e => setForm({ ...form, equipment_location: e.target.value })} /></CampoSAT>
              </div>
            </TarjetaSAT>

            {/* Planificación y técnico */}
            <TarjetaSAT icono={Calendar} titulo="Planificación y técnico">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <CampoSAT etiqueta="Fecha programada"><Input type="date" value={form.scheduled_date || ''} onChange={e => setForm({ ...form, scheduled_date: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Hora programada"><Input type="time" value={form.scheduled_time || ''} onChange={e => setForm({ ...form, scheduled_time: e.target.value })} /></CampoSAT>
                <CampoSAT etiqueta="Técnico">
                  <TechnicianSelect
                    value={form.technician}
                    onChange={v => setForm({ ...form, technician: v })}
                    placeholder="Seleccionar técnico"
                  />
                </CampoSAT>
              </div>
            </TarjetaSAT>

            {/* Trabajo */}
            <TarjetaSAT icono={FileText} titulo="Descripción del trabajo">
            {/* Plantillas de trabajo */}
            <div className="flex items-center gap-2 py-1 ">
              <span className="text-xs text-gray-500">Rellenar desde plantilla:</span>
              <SATTemplateSelector onApply={(tpl) => {
                setForm(prev => ({
                  ...prev,
                  type: tpl.type || prev.type,
                  equipment_type: tpl.equipment_type || prev.equipment_type,
                  description: tpl.description || prev.description,
                  diagnosis: tpl.diagnosis || prev.diagnosis,
                  solution: tpl.solution || prev.solution,
                  materials_used: tpl.materials_used?.length > 0
                    ? tpl.materials_used
                    : prev.materials_used,
                  labor_hours: tpl.labor_hours || prev.labor_hours,
                  labor_rate: tpl.labor_rate || prev.labor_rate,
                  notes: tpl.notes || prev.notes,
                }));
              }} />
            </div>

              <CampoSAT etiqueta="Descripción del problema" obligatorio><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></CampoSAT>
              <CampoSAT etiqueta="Diagnóstico"><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.diagnosis} onChange={e => setForm({ ...form, diagnosis: e.target.value })} rows={2} /></CampoSAT>
              <CampoSAT etiqueta="Solución aplicada"><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.solution} onChange={e => setForm({ ...form, solution: e.target.value })} rows={2} /></CampoSAT>
            </TarjetaSAT>

            <TarjetaSAT icono={Snowflake} titulo="Materiales">
            {/* Materiales */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium">Materiales utilizados</label>
                <div className="flex gap-1">
                  <BuscarEnProveedores onSelect={a => setForm(prev => ({ ...prev, materials_used: [...(prev.materials_used || []), { material: a.nombre, quantity: 1, unit_price: a.precio || 0 }] }))} />
                  <PriceItemSelector onSelect={item => setForm(prev => ({ ...prev, materials_used: [...(prev.materials_used || []), { material: item.description, quantity: item.quantity || 1, unit_price: item.unit_price }] }))} />
                  <Button size="sm" variant="outline" onClick={addMaterial}><Plus className="w-3 h-3 mr-1" />Manual</Button>
                  {/* Carga de gas: el gas, los kilos, el precio y el impuesto,
                      con la normativa en las notas del parte. */}
                  <Button size="sm" variant="outline" onClick={() => setCargaGasAbierta(true)}
                    data-prueba="abrir-carga-gas" className="border-sky-300 text-sky-700">
                    <Snowflake className="w-3 h-3 mr-1" />Gas
                  </Button>
                </div>
              </div>
              {form.materials_used?.map((m, i) => (
                <div key={i} className="grid grid-cols-4 gap-1 mb-1">
                  <input className="col-span-2 h-7 text-xs border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Material" value={m.material} onChange={e => updateMaterial(i, 'material', e.target.value)} />
                  <input inputMode="decimal" className="h-7 text-xs border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Cant"
                    value={getMatDisplay(i, 'quantity', m.quantity)}
                    onChange={e => onMatLocalChange(i, 'quantity', e.target.value)}
                    onBlur={() => onMatBlur(i, 'quantity')} />
                  <div className="flex gap-1">
                    <input inputMode="decimal" className="h-7 text-xs flex-1 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring" placeholder="€/ud"
                      value={getMatDisplay(i, 'unit_price', m.unit_price)}
                      onChange={e => onMatLocalChange(i, 'unit_price', e.target.value)}
                      onBlur={() => onMatBlur(i, 'unit_price')} />
                    <button onClick={() => removeMaterial(i)} className="text-red-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>

            </TarjetaSAT>

            <TarjetaSAT icono={Clock} titulo="Mano de obra y total">
            {/* Horas */}
            <div className="grid grid-cols-2 gap-2">
              <input inputMode="decimal" className="h-9 text-sm border border-input rounded-md px-3 focus:outline-none focus:ring-1 focus:ring-ring w-full" aria-label="Horas de trabajo"
                value={getLaborDisplay('labor_hours')}
                onChange={e => onLaborLocalChange('labor_hours', e.target.value)}
                onBlur={() => onLaborBlur('labor_hours')} />
              <input inputMode="decimal" className="h-9 text-sm border border-input rounded-md px-3 focus:outline-none focus:ring-1 focus:ring-ring w-full" aria-label="Precio por hora"
                value={getLaborDisplay('labor_rate')}
                onChange={e => onLaborLocalChange('labor_rate', e.target.value)}
                onBlur={() => onLaborBlur('labor_rate')} />
            </div>
            <button type="button" onClick={() => setDespAbierto(true)} data-prueba="sat-desplazamiento" className="flex w-full items-center justify-center gap-1.5 rounded-md border border-teal-300 py-1.5 text-xs text-teal-700 hover:bg-teal-50"><Car className="h-3.5 w-3.5" />Desplazamiento y dietas{(form.desplazamiento_importe || form.dietas_importe) ? `: ${((form.desplazamiento_importe || 0) + (form.dietas_importe || 0)).toFixed(2)} €` : ''}</button>
            <DialogoDesplazamiento open={despAbierto} onClose={() => setDespAbierto(false)} config={company?.desplazamiento_config} direccion={direccionAviso} horasTrabajo={form.labor_hours || 0} inicial={form.desplazamiento || null} onAplicar={aplicarDesplazamiento} onConfigGuardada={(c) => setCompany((x) => ({ ...(x || {}), desplazamiento_config: c }))} />
            <p className="text-xs text-right text-gray-500">Total estimado: <strong className="text-orange-700">{calcTotal(form).toFixed(2)} €</strong></p>

            </TarjetaSAT>

            <TarjetaSAT icono={Eye} titulo="Fotos del trabajo">
              <PhotoGallery photos={form.photos_before} onChange={p => setForm({ ...form, photos_before: p })} label="Fotos antes de reparación" maxPhotos={200} />
              <PhotoGallery photos={form.photos_after} onChange={p => setForm({ ...form, photos_after: p })} label="Fotos después de reparación" maxPhotos={200} />
            </TarjetaSAT>

            <TarjetaSAT icono={ClipboardList} titulo="Notas internas">
              <textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" aria-label="Notas internas" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} />
            </TarjetaSAT>

            {/* Auto-generar factura */}
            {form.contact_id && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between">
                <div>
                  <label className="text-xs font-medium text-blue-900">Auto-generar factura</label>
                  <p className="text-[10px] text-blue-700">Si marca, genera factura automáticamente al completar</p>
                </div>
                <input
                  type="checkbox"
                  checked={autoGenerateInvoice}
                  onChange={e => setAutoGenerateInvoice(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
              </div>
            )}

            {saveError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2 py-1.5">{saveError}</p>
            )}
            <div className="flex gap-2">
              <Button onClick={() => handleSave()} disabled={saving} className="flex-1 bg-orange-600 hover:bg-orange-700 gap-2">
                {saving ? <><RefreshCw className="w-4 h-4 animate-spin" />Guardando...</> : <><Save className="w-4 h-4" />{editing ? 'Actualizar orden' : 'Guardar orden'}</>}
              </Button>
              {editing && (
                <Button variant="outline" onClick={() => { setPreviewOrder(editing); setDialogOpen(false); }} className="gap-2">
                  <Eye className="w-4 h-4" />Vista previa
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== PREVIEW / IMPRIMIR ===== */}
      <Dialog open={!!previewOrder} onOpenChange={() => {}}>
        <DialogContent className="max-w-5xl w-[98vw] max-h-[98vh] overflow-y-auto" onVolver={() => setPreviewOrder(null)} textoVolver="Volver a las órdenes" onPointerDownOutside={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()}>
          {previewOrder && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <DialogTitle>Orden SAT #{previewOrder.order_number || 'S/N'}</DialogTitle>
                  <button className="text-gray-400 hover:text-gray-700 p-1 rounded" onClick={() => setPreviewOrder(null)}>✕</button>
                </div>
              </DialogHeader>
              <div ref={printRef} className="space-y-3">
                <CompanyHeader />
                <div className="border-b pb-2 flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-orange-700">Orden SAT #{previewOrder.order_number || 'S/N'}</h2>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <Badge className={STATUS_COLORS[previewOrder.status]}>{previewOrder.status}</Badge>
                      {previewOrder.priority && previewOrder.priority !== 'normal' && <Badge className={PRIORITY_COLORS[previewOrder.priority]}>{previewOrder.priority}</Badge>}
                    </div>
                  </div>
                  <p className="text-sm text-gray-500">Fecha: {previewOrder.date}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-gray-500 text-xs font-medium">CLIENTE</p><p className="font-semibold">{previewOrder.contact_name}</p></div>
                  <div><p className="text-gray-500 text-xs font-medium">TIPO / EQUIPO</p><p className="capitalize">{previewOrder.type?.replace(/_/g,' ')} / {previewOrder.equipment_type?.replace(/_/g, ' ')}</p></div>
                  {[['MARCA', previewOrder.equipment_brand], ['MODELO', previewOrder.equipment_model], ['Nº DE SERIE', previewOrder.equipment_serial], ['UBICACIÓN', previewOrder.equipment_location]].filter(([, v]) => v).map(([t, v]) => <div key={t}><p className="text-gray-500 text-xs font-medium">{t}</p><p>{v}</p></div>)}
                  {previewOrder.technician && <div><p className="text-gray-500 text-xs font-medium">TÉCNICO</p><p>{previewOrder.technician}</p></div>}
                  {previewOrder.scheduled_date && <div><p className="text-gray-500 text-xs font-medium">FECHA PROGRAMADA</p><p>{previewOrder.scheduled_date} {previewOrder.scheduled_time}</p></div>}
                </div>
                {previewOrder.description && <div className="bg-gray-50 rounded p-3"><p className="text-xs font-medium text-gray-500 uppercase mb-1">Descripción del problema</p><p className="text-sm whitespace-pre-wrap">{previewOrder.description}</p></div>}
                {previewOrder.diagnosis && <div className="bg-blue-50 rounded p-3"><p className="text-xs font-medium text-blue-500 uppercase mb-1">Diagnóstico</p><p className="text-sm whitespace-pre-wrap">{previewOrder.diagnosis}</p></div>}
                {previewOrder.solution && <div className="bg-green-50 rounded p-3"><p className="text-xs font-medium text-green-500 uppercase mb-1">Solución aplicada</p><p className="text-sm whitespace-pre-wrap">{previewOrder.solution}</p></div>}
                {previewOrder.materials_used?.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">Materiales utilizados</p>
                    <table className="w-full text-xs border-collapse">
                      <thead><tr className="bg-gray-100"><th className="border p-1 text-left">Material</th><th className="border p-1 text-right">Cant.</th><th className="border p-1 text-right">€/ud</th><th className="border p-1 text-right">Total</th></tr></thead>
                      <tbody>{previewOrder.materials_used.map((m, i) => (
                        <tr key={i}><td className="border p-1">{m.material}</td><td className="border p-1 text-right">{m.quantity}</td><td className="border p-1 text-right">{m.unit_price}</td><td className="border p-1 text-right">{((m.quantity || 0) * (m.unit_price || 0)).toFixed(2)}</td></tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
                <div className="border-t pt-2 text-sm flex justify-between items-end">
                  <div><p>Mano de obra: {previewOrder.labor_hours}h × {previewOrder.labor_rate} €/h = <strong>{((previewOrder.labor_hours || 0) * (previewOrder.labor_rate || 0)).toFixed(2)} €</strong></p>
                    {(previewOrder.desplazamiento_importe > 0) && <p>Desplazamiento: <strong>{Number(previewOrder.desplazamiento_importe).toFixed(2)} €</strong></p>}
                    {(previewOrder.dietas_importe > 0) && <p>Dietas y alojamiento: <strong>{Number(previewOrder.dietas_importe).toFixed(2)} €</strong></p>}</div>
                  <p className="text-lg font-bold text-orange-700">TOTAL: {previewOrder.total?.toFixed(2)} €</p>
                </div>
                {previewOrder.photos_before?.length > 0 && (
                  <div><p className="text-xs text-gray-500 font-medium mb-1">Fotos antes:</p><div className="flex flex-wrap gap-2">{previewOrder.photos_before.map((p, i) => <img key={i} src={p} alt="" className="w-24 h-24 object-cover rounded border" />)}</div></div>
                )}
                {previewOrder.photos_after?.length > 0 && (
                  <div><p className="text-xs text-gray-500 font-medium mb-1">Fotos después:</p><div className="flex flex-wrap gap-2">{previewOrder.photos_after.map((p, i) => <img key={i} src={p} alt="" className="w-24 h-24 object-cover rounded border" />)}</div></div>
                )}
                {previewOrder.notes && <div className="bg-amber-50 rounded p-3 text-sm"><p className="text-xs font-medium text-amber-600 mb-1">Notas</p>{previewOrder.notes}</div>}

                {/* Firmas digitales interactivas */}
                <SATSignaturePanel
                    order={previewOrder}
                    onUpdate={aplicarActualizacionOrden}
                    contactEmail={contacts.find(c => c.id === previewOrder.contact_id)?.email || null}
                    contactPhone={contacts.find(c => c.id === previewOrder.contact_id)?.phone || null}
                    empresa={company}
                  />

                  {/* Panel de compartir SAT */}
                  <div className="bg-blue-50 border border-blue-200 rounded p-3">
                    <p className="text-xs font-medium text-blue-900 mb-2">📤 Compartir con cliente</p>
                    <SATSharePanel sat={previewOrder} company={company} />
                  </div>
              </div>
              <div className="flex gap-2 mt-3 flex-wrap no-print">
                <PrintButton contentRef={printRef} title={`SAT_${previewOrder.order_number || 'orden'}`} />
                <Button
                  size="sm"
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  onClick={() => { setTechReportOrder(previewOrder); }}
                >
                  <ClipboardList className="w-4 h-4 mr-1" />Informe Técnico
                </Button>
                <Button variant="outline" size="sm" onClick={() => { handleEdit(previewOrder); setPreviewOrder(null); }}>
                  <Edit className="w-4 h-4 mr-1" />Editar
                </Button>
                <Button variant="outline" size="sm" className="text-green-700" onClick={() => sendWhatsApp(previewOrder)}>
                  <Phone className="w-4 h-4 mr-1" />WhatsApp
                </Button>
                <Button variant="outline" size="sm" className="text-purple-700" onClick={() => sendEmail(previewOrder)}>
                  <Mail className="w-4 h-4 mr-1" />Email
                </Button>
                {previewOrder.contact_id && (
                  <Link to={createPageUrl(`Documents?contact_id=${previewOrder.contact_id}&from_sat=${previewOrder.id}&type=factura`)}>
                    <Button variant="outline" size="sm" className="text-violet-700 border-violet-300">
                      <FileText className="w-4 h-4 mr-1" />Generar Factura
                    </Button>
                  </Link>
                )}
                {previewOrder.contact_id && (
                  <Link to={createPageUrl(`ContactDetail?id=${previewOrder.contact_id}`)}>
                    <Button variant="outline" size="sm" className="text-blue-700 border-blue-300">
                      <Link2 className="w-4 h-4 mr-1" />Ver Cliente
                    </Button>
                  </Link>
                )}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="text-purple-700 border-purple-300"
                  onClick={() => {
                    // De la dirección pública, no de la del aparato: si no,
                    // al cliente le llega un enlace a «localhost».
                    const baseSat = direccionPublica(company);
                    if (!baseSat) { toast.error(AVISO_SIN_DIRECCION); return; }
                    const satPublicoUrl = `${baseSat}/sat-publico?id=${previewOrder.id}${parametroClave(previewOrder, 'SATOrder')}`;
                    const msg = encodeURIComponent(`Hola ${previewOrder.contact_name},\n\nLE PRESENTAMOS LA ORDEN SAT Nº${previewOrder.order_number}:\n\n🔧 Tipo: ${previewOrder.type?.replace(/_/g, ' ')}\n💶 Importe: ${previewOrder.total?.toFixed(2)} €\n\n➡️ Enlace para aceptar o rechazar:\n${satPublicoUrl}\n\nGracias por confiar en nosotros.`);
                    abrirEnlaceAvisando(`https://wa.me/${previewOrder.contact_id}?text=${msg}`, (m) => toast.error(m, { duration: 12000 }));
                  }}
                  title="Enviar SAT público por WhatsApp"
                >
                  🔗 Enviar SAT
                </Button>
                </div>
                </>
                )}
                </DialogContent>
                </Dialog>

      {/* La carga de gas añade sus líneas de material y deja la normativa en
          las notas: es lo que pide un cliente cuando ve el impuesto. */}
      <CargaDeGas
        abierto={cargaGasAbierta}
        onCerrar={() => setCargaGasAbierta(false)}
        onAnadir={(r) => setForm((prev) => ({
          ...prev,
          materials_used: [
            ...(prev.materials_used || []),
            ...r.lineas.map((l) => ({ material: l.description, quantity: l.quantity, unit_price: l.unit_price })),
          ],
          notes: prev.notes ? `${prev.notes}\n\n${r.observaciones}` : r.observaciones,
        }))}
      />


      {/* ===== INFORME TÉCNICO POST-VISITA ===== */}
      {techReportOrder && (
        <SATTechReport
          order={techReportOrder}
          open={!!techReportOrder}
          onClose={() => setTechReportOrder(null)}
        />
      )}

                </div>
                </PullToRefresh>
                </>
                );
                }