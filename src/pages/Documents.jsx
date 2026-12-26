import { buscarPorTexto, articuloDeTarifa, articuloDePropio } from '@/lib/buscarArticulos';
import { totalesDocumento, MODOS_IVA, modoDeLinea, etiquetaIva } from '@/lib/ivaLineas';
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { cargarTodo } from '@/lib/cargarTodo';
import BuscadorCliente from '@/components/BuscadorCliente';
import { base44 } from '@/api/base44Client';
import VistaPreviaDocumento from '@/components/VistaPreviaDocumento';
import EnviarCopiaFirmada from '@/components/EnviarCopiaFirmada';
import { useAvisoQueSeVa } from '@/lib/avisoTemporal';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Plus, Search, FileText, Trash2, Edit, ShoppingCart, Copy,
  ChevronDown, ChevronUp, Save, Phone, Mail, AlertCircle, CheckCircle, Clock, Printer, FileDown, Bell, X, Link, Send, MessageCircle, XCircle, Layers, Loader2, ShieldCheck, Snowflake, FileUp, Eye, Car } from
'lucide-react';
import QRCodeLib from 'qrcode';
import CargaDeGas from '@/components/CargaDeGas';
import SupplierProductSearch from '../components/SupplierProductSearch';
import PriceItemSelector from '../components/PriceItemSelector';
import { BuscarEnProveedores } from '../components/BuscadorArticulos';
import ElegirFotosImpresion, { modoFotosGuardado, lineasConFoto } from '../components/ElegirFotosImpresion';
import { fotosParaLineas } from '@/lib/articulosProveedores';
import ImportarPresupuestoDialog from '../components/ImportarPresupuestoDialog';
import ArticuloNuevoDialog from '../components/ArticuloNuevoDialog';
import { cargarPropios, diferenciasConBase } from '../lib/miBaseDatos';
import ActualizarBaseDialog from '../components/ActualizarBaseDialog';
import TuberiasEquiposPanel from '../components/TuberiasEquiposPanel';
import { analizarEquipo } from '../lib/tuberiaEquipos';
import { cargarFichas } from '../lib/fichasMaquinasDB';
import { diasPlazo, guardarDiasPlazo, debeVencer, conAvisoVencido, diasDeRetraso, cambiosAlVencer, cambiosAlRecuperar, cambiosAlAmpliar } from '../lib/vencimientos';
import { parecido } from '../lib/importarPresupuesto';
import AdvancedPriceSearch from '../components/AdvancedPriceSearch';
import MaterialAutocomplete from '../components/MaterialAutocomplete';
import MaterialsExportButton from '../components/MaterialsExportButton';
import { format, startOfMonth } from 'date-fns';
import { getNextAvailableNumber } from '../components/autoNumber';
import CompanyHeader from '../components/CompanyHeader';
import SignatureCanvas from '../components/SignaturePad';
import { useToast } from "@/components/ui/use-toast";
import { useParametrosUrl } from '@/lib/parametrosUrl';
import { direccionPublica, AVISO_SIN_DIRECCION, faltaParaAvisos } from '@/lib/copiaFirmada';
import { abrirEnlaceAvisando, enlaceWhatsApp } from '@/lib/abrirEnlace';
import { compartirDocumentoWhatsApp } from '@/lib/compartirDocumentoWhatsApp';
import { borrarCopias } from '@/lib/copiasDocumentos';
import DialogoDesplazamiento from '@/components/DialogoDesplazamiento';
import { configDesplazamiento, estimarHorasTrabajo, aplicarLineasAuto } from '@/lib/desplazamiento';
import { parametroClave } from '@/lib/clavePublica';

const DOC_TYPES = ['factura', 'presupuesto', 'recibo'];
const STATUSES = ['borrador', 'enviado', 'pagado', 'vencido', 'cancelado'];
const WORK_TYPES = ['electrico', 'clima', 'refrigeracion_industrial', 'solar', 'otro'];

const STATUS_COLORS = {
  borrador: 'bg-gray-100 text-gray-600',
  enviado: 'bg-blue-100 text-blue-700',
  pagado: 'bg-green-100 text-green-700',
  vencido: 'bg-red-100 text-red-700',
  cancelado: 'bg-orange-100 text-orange-700'
};

const STATUS_ICONS = {
  borrador: Clock,
  enviado: FileText,
  pagado: CheckCircle,
  vencido: AlertCircle,
  cancelado: AlertCircle
};

const NORMATIVE_MAP = {
  electrico: 'REBT (Reglamento Electrotécnico de Baja Tensión), RD 842/2002',
  clima: 'RITE (Reglamento de Instalaciones Térmicas en los Edificios), RD 1027/2007. F-Gas RD 115/2017',
  refrigeracion_industrial: 'Reglamento de Seguridad para Instalaciones Frigoríficas, F-Gas RD 115/2017',
  solar: 'CTE DB HE, RD 244/2019 Autoconsumo, REBT',
  otro: ''
};

const PAYMENT_TERMS = "Forma de pago: Máximo 3 pagos.\n1º Pago: 100% material + 50% mano de obra (al aceptar presupuesto)\n2º Pago: 25% mano de obra (al iniciar trabajos)\n3º Pago: 25% mano de obra restante (al finalizar)";

let _itemId = 0;
const newItem = () => ({ _id: ++_itemId, description: '', quantity: 1, unit_price: 0, discount: 0, total: 0 });

const EMPTY_FORM = {
  doc_type: 'presupuesto', doc_number: '', doc_reference: '', contact_id: '', contact_name: '', contact_nif: '', contact_address: '',
  date: format(new Date(), 'yyyy-MM-dd'), due_date: '', status: 'borrador', work_type: 'otro',
  items: [],  // Sin línea inicial — el usuario las añade manualmente o desde plantilla
  subtotal: 0, iva_rate: 21, iva_amount: 0, total: 0, observations: '', payment_terms: PAYMENT_TERMS, normative_references: ''
};

function recalculate(items, iva_rate) {
  const updatedItems = items.map((item) => ({
    ...item,
    total: (item.quantity || 0) * (item.unit_price || 0) * (1 - (item.discount || 0) / 100)
  }));
  return { items: updatedItems, ...totalesDocumento(updatedItems, iva_rate) };
}

export default function Documents() {
  const urlParams = useParametrosUrl();
  const preContactId = urlParams.get('contact_id');
  const preType = urlParams.get('type');
  const preEditId = urlParams.get('edit');

  const [docs, setDocs] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [lineTemplates, setLineTemplates] = useState([]);
  const [showLineTemplates, setShowLineTemplates] = useState(false);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState(preType || 'all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterWorkType, setFilterWorkType] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  // El documento que se está mirando antes de imprimirlo o mandarlo.
  const [vistaPrevia, setVistaPrevia] = useState(null);
  // Los datos de la empresa: de ahí sale la dirección pública con la que se
  // arma el QR de verificación.
  const [company, setCompany] = useState(null);
  // Ajustes de impresión/PDF (A4): margen y escala para cuadrar en la impresora
  const [pdfMargin, setPdfMargin] = useState(() => { try { return parseInt(localStorage.getItem('gpt_pdf_margin')) || 10; } catch { return 10; } });
  const [pdfScale, setPdfScale] = useState(() => { try { return parseInt(localStorage.getItem('gpt_pdf_scale')) || 100; } catch { return 100; } });
  const [supplierSearchOpen, setSupplierSearchOpen] = useState(false);
  const [cargaGasAbierta, setCargaGasAbierta] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [autoSaved, setAutoSaved] = useState(false);
  const autoSaveTimer = useRef(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, doc_type: preType || 'presupuesto', contact_id: preContactId || '' });
  const [activeTab, setActiveTab] = useState('all'); // all | facturas | presupuestos
  const printRef = useRef(null);
  const { toast } = useToast();

  useAvisoQueSeVa(saveError, setSaveError);

  // Suscripción en tiempo real: si el cliente firma, actualiza automáticamente
  useEffect(() => {
    const unsubscribe = base44.entities.Invoice.subscribe((event) => {
      if (event.type === 'update' && event.data?.signature_client) {
        setDocs(prev => prev.map(d => d.id === event.id ? { ...d, ...event.data } : d));
        setPreviewDoc(prev => prev && prev.id === event.id ? { ...prev, ...event.data } : prev);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    Promise.all([
    cargarTodo('Invoice', '-date'),
    cargarTodo('Contact', 'name'),
    base44.entities.DocumentTemplate.list('name', 50),
    base44.entities.LineTemplate.list('name', 100),
    base44.entities.CompanySettings.list()]
    ).then(([d, c, t, lt, cs]) => {
      setDocs(d);
      setContacts(c);
      setCompany(cs?.[0] || {});
      setTemplates(t);
      setLineTemplates(lt);
      if (preContactId && preType) {
        const contact = c.find((co) => co.id === preContactId);
        if (contact) {
          const tpl = t.find((tp) => tp.doc_type === preType && tp.is_default);
          openNew(preType, contact, tpl);
        }
      } else if (preEditId) {
        const docToEdit = d.find(doc => doc.id === preEditId);
        if (docToEdit) {
          // Abre directamente en modo edición
          const draft = (() => { try { const r = localStorage.getItem('doc_draft'); return r ? JSON.parse(r) : null; } catch { return null; } })();
          if (draft && draft.editing === docToEdit.id) {
            setEditing(docToEdit);
            setForm(draft.form);
          } else {
            const items = (docToEdit.items?.length ? docToEdit.items : [newItem()]).map((it, idx) => ({ _id: idx, ...it }));
            setEditing(docToEdit);
            setForm({ ...EMPTY_FORM, ...docToEdit, items });
          }
          setDialogOpen(true);
        }
      }
    });
  }, []);

  // Autoguardado en localStorage cada vez que cambia el formulario
  useEffect(() => {
    if (!dialogOpen) return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      localStorage.setItem('doc_draft', JSON.stringify({ form, editing: editing?.id || null }));
      setAutoSaved(true);
      setTimeout(() => setAutoSaved(false), 1500);
    }, 800);
    return () => clearTimeout(autoSaveTimer.current);
  }, [form, dialogOpen]);

  // Al abrir el dialog, intentar restaurar borrador si existe y coincide
  const restoreDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem('doc_draft');
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }, []);

  const clearDraft = useCallback(() => {
    localStorage.removeItem('doc_draft');
  }, []);

  const openNew = (docType = 'presupuesto', contact = null, tpl = null) => {
    const baseForm = { ...EMPTY_FORM, doc_type: docType };
    if (tpl) {baseForm.iva_rate = tpl.iva_rate || 21;baseForm.observations = tpl.notes_template || '';}
    if (contact) {
      baseForm.contact_id = contact.id;
      baseForm.contact_name = `${contact.name} ${contact.surname || ''}`.trim();
      baseForm.contact_nif = contact.nif || '';
      baseForm.contact_address = `${contact.address || ''}, ${contact.city || ''} ${contact.postal_code || ''} ${contact.province || ''}`.trim();
    }
    // Auto-numerar por tipo: cada tipo tiene su propia secuencia
    const sameType = docs.filter((d) => d.doc_type === docType).map((d) => d.doc_number || '');
    baseForm.doc_number = getNextAvailableNumber(sameType);
    // Comprobar si hay borrador para nuevo doc del mismo tipo
    const draft = restoreDraft();
    if (draft && !draft.editing && draft.form?.doc_type === docType) {
      setForm(draft.form);
    } else {
      setForm(baseForm);
      clearDraft();
    }
    setEditing(null);setDialogOpen(true);setShowAdvanced(false);
  };

  // Cambio directo de campo de item (string mientras escribe, parseo al blur)
  const handleItemChange = useCallback((index, field, value) => {
    setForm((prev) => {
      const newItems = prev.items.map((item, i) => i === index ? { ...item, [field]: value } : item);
      return { ...prev, ...recalculate(newItems, prev.iva_rate) };
    });
  }, []);

  const handleItemLocalChange = useCallback((index, field, strValue) => {
    // Guarda el string tal cual para que el input no bloquee
    setForm((prev) => {
      const newItems = prev.items.map((item, i) => i === index ? { ...item, [field]: strValue } : item);
      // No recalcular mientras escribe para no interrumpir
      return { ...prev, items: newItems };
    });
  }, []);

  const handleItemBlur = useCallback((index, field) => {
    setForm((prev) => {
      const newItems = prev.items.map((item, i) => {
        if (i !== index) return item;
        const parsed = parseFloat(String(item[field]).replace(',', '.')) || 0;
        return { ...item, [field]: parsed };
      });
      return { ...prev, ...recalculate(newItems, prev.iva_rate) };
    });
  }, []);

  const getItemDisplayValue = useCallback((index, field, formValue) => formValue ?? '', []);

  // ── Añadir línea buscando por REFERENCIA de proveedor ──────────────────────
  const [refBusca, setRefBusca] = useState('');
  const [refBuscando, setRefBuscando] = useState(false);
  const [refMsg, setRefMsg] = useState('');
  const [refOpciones, setRefOpciones] = useState([]);
  const [refNoEncontrada, setRefNoEncontrada] = useState('');
  const articulosCache = useRef(null); // tarifas + Mi base de datos, cargados una vez para buscar por texto

  const ponerLineaDeReferencia = useCallback((o) => {
    setForm((prev) => {
      const precio = Number(o.precio) || 0;
      const newItems = [...prev.items, { _id: ++_itemId, description: o.descripcion, reference: o.ref || '', supplier_name: o.proveedor || '', delivery_days: o.plazo ?? null, quantity: 1, unit_price: precio, discount: 0, total: precio }];
      return { ...prev, ...recalculate(newItems, prev.iva_rate) };
    });
    setRefBusca(''); setRefOpciones([]); setRefNoEncontrada('');
    setRefMsg('✅ Añadido: ' + o.descripcion);
  }, []);

  // Busca la referencia en Mi base de datos y en TODAS las tarifas de proveedores.
  // Si hay varias, pregunta de qué proveedor quieres el precio; si no hay ninguna, ofrece guardarla.
  const addLineaPorReferencia = useCallback(async () => {
    const ref = refBusca.trim();
    if (!ref) return;
    setRefBuscando(true); setRefMsg(''); setRefOpciones([]); setRefNoEncontrada('');
    try {
      const opciones = [];
      const sp = await base44.entities.SupplierPrice.filter({ product_code: ref }).catch(() => []);
      (sp || []).forEach((m) => opciones.push({ proveedor: m.supplier_name || '', ref: m.product_code, descripcion: m.product_name, precio: m.sale_price || m.cost_price || 0, origen: 'Tarifa de proveedor' }));
      const [p1, p2] = await Promise.all([
        base44.entities.PriceItem.filter({ supplier_ref: ref }).catch(() => []),
        base44.entities.PriceItem.filter({ reference: ref }).catch(() => []),
      ]);
      const vistos = new Set();
      [...(p1 || []), ...(p2 || [])].filter((p) => p.is_active !== false && !vistos.has(p.id) && vistos.add(p.id))
        .forEach((p) => opciones.push({ proveedor: p.supplier_name || '', ref: p.reference || p.supplier_ref, descripcion: p.description, precio: p.unit_price || 0, plazo: p.delivery_days, origen: 'Mi base de datos' }));
      if (opciones.length === 1) ponerLineaDeReferencia(opciones[0]);
      else if (opciones.length > 1) { setRefOpciones(opciones); setRefMsg('Esta referencia está en varios sitios. ¿De cuál quieres el precio?'); }
      else {
        // No es una referencia exacta: se busca por nombre o por un trozo de la descripción.
        if (!articulosCache.current) {
          const [tarifas, propios] = await Promise.all([cargarTodo('SupplierPrice').catch(() => []), cargarPropios().catch(() => [])]);
          articulosCache.current = [
            ...(tarifas || []).filter((m) => m.is_active !== false).map(articuloDeTarifa),
            ...(propios || []).filter((p) => p.is_active !== false).map(articuloDePropio),
          ];
        }
        const hallados = buscarPorTexto(articulosCache.current, ref, 15);
        if (hallados.length === 1) ponerLineaDeReferencia({ ...hallados[0], descripcion: hallados[0].nombre });
        else if (hallados.length > 1) { setRefOpciones(hallados.map((h) => ({ ...h, descripcion: h.nombre }))); setRefMsg(`${hallados.length} artículos encajan con «${ref}». Elige uno:`); }
        else { setRefNoEncontrada(ref); setRefMsg('⚠ No hay ningún artículo con «' + ref + '» en la referencia, el nombre ni la descripción'); }
      }
    } catch {
      setRefMsg('⚠ Error al buscar la referencia');
    }
    setRefBuscando(false);
  }, [refBusca, ponerLineaDeReferencia]);

  // ── Desplazamiento, dietas y alojamiento (desde la base de la empresa) ─────
  const [despAbierto, setDespAbierto] = useState(false);
  const [despCfg, setDespCfg] = useState(null);
  const despCfgRef = useRef(null); despCfgRef.current = despCfg;
  const editingRef = useRef(null); editingRef.current = editing;
  useEffect(() => { base44.entities.CompanySettings.list().then((l) => setDespCfg(configDesplazamiento(l?.[0]?.desplazamiento_config))).catch(() => setDespCfg(configDesplazamiento(null))); }, []);
  const aplicarDesplazamiento = useCallback((r) => {
    setForm((prev) => {
      const items = aplicarLineasAuto(prev.items, r.lineas, newItem);
      const { desplazamiento: _antes, ...resto } = prev;
      return { ...resto, ...recalculate(items, prev.iva_rate), ...(r.datos ? { desplazamiento: r.datos } : {}) };
    });
  }, []);

  const addItem = useCallback(() => {
    setForm((prev) => ({ ...prev, items: [...prev.items, newItem()] }));
  }, []);

  // ── Importar de fichero y comprobar artículos en la base de datos ─────────
  const [importarAbierto, setImportarAbierto] = useState(false);
  const [articuloNuevo, setArticuloNuevo] = useState(null); // { indice, inicial }
  const [propiosCache, setPropiosCache] = useState(null);
  const [difBase, setDifBase] = useState(null); // artículos de Mi base de datos modificados en el documento
  const [avisosLinea, setAvisosLinea] = useState({}); // _id → { tipo, ... }

  const asegurarPropios = useCallback(async () => {
    if (propiosCache) return propiosCache;
    const lista = await cargarPropios().catch(() => []);
    setPropiosCache(lista);
    return lista;
  }, [propiosCache]);

  const alImportar = useCallback((lineas) => {
    setForm((prev) => {
      const nuevas = lineas.map((l) => ({ _id: ++_itemId, ...l }));
      return { ...prev, ...recalculate([...prev.items, ...nuevas], prev.iva_rate) };
    });
  }, []);

  // ── Tubería de los equipos frigoríficos / de clima que se van añadiendo ───
  const [tuberiaResueltas, setTuberiaResueltas] = useState(() => new Set());
  const itemsIniciales = useRef(new Set()); // líneas que ya estaban al abrir el documento: no se preguntan
  const [itemsEstables, setItemsEstables] = useState([]);
  const [fichasMaq, setFichasMaq] = useState(null); // Fichas técnicas de máquinas guardadas
  useEffect(() => {
    if (!dialogOpen) return;
    itemsIniciales.current = new Set(form.items.map((it) => `${it._id}|${it.description}`));
    setTuberiaResueltas(new Set());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogOpen]);
  useEffect(() => {
    const t = setTimeout(() => setItemsEstables(form.items), 2500); // espera a que termines de escribir
    return () => clearTimeout(t);
  }, [form.items]);
  const equiposTuberia = useMemo(() => {
    if (!dialogOpen || fichasMaq === null) return []; // se espera a saber qué fichas hay guardadas
    return itemsEstables
      .filter((it) => String(it.description || '').trim().length >= 4 && !itemsIniciales.current.has(`${it._id}|${it.description}`) && !tuberiaResueltas.has(it._id))
      .map((it) => ({ key: it._id, item: it, analisis: analizarEquipo(it, fichasMaq || []) }))
      .filter((e) => e.analisis);
  }, [itemsEstables, tuberiaResueltas, dialogOpen, fichasMaq]);
  useEffect(() => { if (equiposTuberia.length) asegurarPropios(); }, [equiposTuberia.length, asegurarPropios]);
  const hayEquipos = useMemo(() => dialogOpen && itemsEstables.some((it) => analizarEquipo(it)), [itemsEstables, dialogOpen]);
  useEffect(() => { if (hayEquipos && fichasMaq === null) cargarFichas().then(setFichasMaq); }, [hayEquipos, fichasMaq]);
  const resolverTuberia = useCallback((key) => setTuberiaResueltas((p) => new Set(p).add(key)), []);

  // Al salir de la descripción de una línea escrita a mano: ¿existe ya en Mi base de datos?
  const comprobarLinea = useCallback(async (item) => {
    const desc = String(item.description || '').trim();
    if (desc.length < 4 || avisosLinea[item._id]?.descartado) return;
    const lista = await asegurarPropios();
    const mejor = lista.map((p) => ({ p, sim: parecido(desc, p.description) })).filter((x) => x.sim >= 0.8).sort((a, b) => b.sim - a.sim)[0];
    setAvisosLinea((prev) => ({ ...prev, [item._id]: mejor ? { tipo: 'existe', articulo: mejor.p } : { tipo: 'nuevo' } }));
  }, [asegurarPropios, avisosLinea]);

  const removeItem = useCallback((i) => {
    setForm((prev) => {
      const newItems = prev.items.filter((_, idx) => idx !== i);
      return { ...prev, ...recalculate(newItems, prev.iva_rate) };
    });
  }, []);

  const addItemFromSupplier = useCallback((item) => {
    setForm((prev) => {
      const newItems = [...prev.items, item];
      return { ...prev, ...recalculate(newItems, prev.iva_rate) };
    });
  }, []);

  const handleContactSelect = useCallback((contactId) => {
    setForm((prev) => {
      const c = contacts.find((co) => co.id === contactId);
      if (!c) return prev;
      return {
        ...prev, contact_id: contactId,
        contact_name: `${c.name} ${c.surname || ''}`.trim(),
        contact_nif: c.nif || '',
        contact_address: `${c.address || ''}, ${c.city || ''} ${c.postal_code || ''}`.trim()
      };
    });
    // Documento nuevo: al elegir cliente se pregunta por el desplazamiento (se puede cerrar con «Ahora no»).
    if (!editingRef.current && despCfgRef.current?.auto_preguntar) setTimeout(() => setDespAbierto(true), 200);
  }, [contacts]);

  const handleIvaChange = useCallback((val) => {
    setForm((prev) => {
      const iva_rate = parseFloat(val) || 0;
      return { ...prev, iva_rate, ...recalculate(prev.items, iva_rate) };
    });
  }, []);

  const handleWorkTypeChange = useCallback((wt) => {
    setForm((prev) => ({ ...prev, work_type: wt, normative_references: NORMATIVE_MAP[wt] || '' }));
  }, []);

  // Limpia el formulario antes de enviarlo a la API:
  //  - quita el _id interno de cada línea (sólo para React) y los campos
  //    built-in del entity (id, created_date, updated_date, created_by_id)
  //  - fuerza tipos numéricos en las líneas (quantity, unit_price, discount,
  //    total) para que el valor que se está escribiendo al pulsar "Guardar"
  //    (aún como string) se envíe como número y no rompa la validación.
  const sanitizeForm = (f) => {
    const { id, created_date, updated_date, created_by_id, ...rest } = f || {};
    const toNum = (v) => {
      const n = parseFloat(String(v ?? 0).replace(',', '.'));
      return isFinite(n) ? n : 0;
    };
    const items = (rest.items || []).map((it) => ({
      description: it.description ?? '',
      quantity: toNum(it.quantity),
      unit_price: toNum(it.unit_price),
      discount: toNum(it.discount),
      total: toNum(it.total),
      ...(it.reference ? { reference: String(it.reference) } : {}),
      ...(it.delivery_days != null && it.delivery_days !== '' ? { delivery_days: toNum(it.delivery_days) } : {}),
      ...(it.delivery_text ? { delivery_text: String(it.delivery_text) } : {}),
      ...(it.supplier_name ? { supplier_name: String(it.supplier_name) } : {}),
    }));
    return { ...rest, items };
  };

  /**
   * Salir del formulario SIN tirar lo escrito.
   *
   * Antes, la X hacía clearDraft() antes de cerrar: se llevaba por delante el
   * borrador. Si el guardado había fallado —por ejemplo porque el servidor
   * contestó mal— y se cerraba para reintentar, al volver a abrir el documento
   * salía en blanco, como si no se hubiera rellenado nada. El borrador está
   * justo para eso: para que lo escrito sobreviva a un cierre.
   */
  const cerrarFormulario = useCallback(() => {
    setDialogOpen(false);
    setEditing(null);
    setShowAdvanced(false);
    setSaveError('');
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');
    const payload = sanitizeForm(form);
    // Si se saca un documento de «vencido» al editarlo, se cierra el aviso (y se renueva el plazo si hace falta)
    if (editing?.status === 'vencido' && form.status !== 'vencido') Object.assign(payload, cambiosAlRecuperar({ ...editing, ...form }, form.status, { dias: diasPlazo() }));
    const docLabel = form.doc_type === 'factura' ? 'Factura' : form.doc_type === 'presupuesto' ? 'Presupuesto' : 'Recibo';
    let savedDoc = null;
    const wasEditing = !!editing;
    const editingId = editing?.id;

    // ── 1) El guardado en sí (lo único que de verdad importa) ──────────────
    // Se aisla en su propio try/catch: si falla, se avisa y se queda el
    // formulario abierto para reintentar. Nada más cuelga el spinner.
    try {
      if (editing) {
        savedDoc = await base44.entities.Invoice.update(editing.id, payload);
      } else {
        // La verificación por QR se activa de salida, con la validez elegida
        // en Configuración → Impresión. Antes había que acordarse de darle a
        // un botón escondido al final de la ventana de ver el documento, así
        // que en la práctica los documentos salían sin verificación.
        if (payload.verify_enabled === undefined) {
          const dias = company?.verify_default_days;
          const porDefecto = dias === undefined || dias === null ? 365 : Number(dias);
          payload.verify_enabled = true;
          payload.verify_expires = porDefecto > 0
            ? new Date(Date.now() + porDefecto * 86400000).toISOString()
            : null;
        }
        savedDoc = await base44.entities.Invoice.create(payload);
        if (form.contact_id) {
          await base44.entities.ClientDocument.create({
            contact_id: form.contact_id, contact_name: form.contact_name,
            title: `${docLabel} ${form.doc_number || ''}`,
            doc_type: form.doc_type, date: form.date,
            reference_id: savedDoc?.id,
            description: `Total: ${form.total?.toFixed(2)} € | Estado: ${form.status}`
          }).catch(() => {}); // No bloquea el guardado del documento
        }
      }
    } catch (err) {
      console.error('[Documents] Error al guardar:', err);
      const msg = err?.message || 'No se pudo guardar el documento. Inténtalo de nuevo.';
      setSaveError(msg);
      toast({ variant: 'destructive', title: 'Error al guardar', description: msg, duration: 4000 });
      setSaving(false); // libera el botón para reintentar
      return;
    }

    // ── 2) Confirmación inmediata: el documento SÍ se ha guardado ─────────
    // Antes se esperaba a recargar TODA la lista antes de cerrar el formulario
    // y avisar. Si la recarga se colaba por rate-limiting, el spinner se quedaba
    // girando para siempre y parecía que no había guardado nada. Ahora se
    // confirma en cuanto el servidor contesta, y la recarga va en segundo plano.
    clearDraft();
    setDialogOpen(false);
    setEditing(null);
    setSaving(false);
    toast({ title: wasEditing ? 'Documento actualizado' : 'Documento guardado', description: `${docLabel} ${form.doc_number || ''}`, duration: 2500 });
    // Si se ha tocado un artículo cuya referencia ya está en Mi base de datos, se ofrece actualizarlo allí
    cargarPropios().then((lista) => {
      const dif = diferenciasConBase(form.items, lista);
      if (dif.length) setDifBase(dif);
    }).catch(() => {});

    // ── 3) Recarga de la lista + apertura de la vista previa (en segundo plano)
    // Si la red va lenta o salta el limitador, lo que ya está guardado no se
    // pierde y el usuario no se queda esperando: se le muestra el documento
    // tal como lo devolvió el servidor.
    const savedId = savedDoc?.id || editingId;
    if (savedDoc) setPreviewDoc(savedDoc);
    (async () => {
      try {
        const d = await cargarTodo('Invoice', '-date');
        setDocs(d);
        const fresh = (savedId && d.find(x => x.id === savedId)) || savedDoc;
        if (fresh) setPreviewDoc(fresh);
      } catch (e) {
        // La lista no se actualizó, pero el documento está guardado. No se
        // asusta al usuario: basta con refrescar a mano si hace falta.
        console.warn('[Documents] Recarga en segundo plano falló:', e);
      }
    })();
  };

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este documento?')) return;
    const doc = docs.find((d) => d.id === id);
    await base44.entities.Invoice.delete(id);
    // Y su copia en Documentación del cliente, para que no se quede huérfana.
    try {
      if (doc?.contact_id) {
        const delCliente = await base44.entities.ClientDocument.filter({ contact_id: doc.contact_id });
        await borrarCopias(base44, delCliente, doc);
      }
    } catch (e) { console.warn('[Documents] No se pudo limpiar la copia en Documentación:', e); }
    setDocs(docs.filter((d) => d.id !== id));
  };

  const handleDuplicate = async (doc) => {
    const { id, created_date, updated_date, ...rest } = doc;
    await base44.entities.Invoice.create({ ...rest, doc_number: `${rest.doc_number}-COPIA`, status: 'borrador', date: format(new Date(), 'yyyy-MM-dd') });
    const d = await cargarTodo('Invoice', '-date');
    setDocs(d);
  };

  const handleEdit = (doc) => {
    setEditing(doc);
    // Comprobar si hay borrador para este mismo documento
    const draft = restoreDraft();
    if (draft && draft.editing === doc.id) {
      setForm(draft.form);
    } else {
      // Al editar, mantener líneas tal cual están (sin añadir línea vacía)
      const items = (doc.items || []).map((it, idx) => ({ _id: idx, ...it }));
      setForm({ ...EMPTY_FORM, ...doc, items });
      clearDraft();
    }
    setDialogOpen(true);
  };

  const handleStatusChange = async (doc, newStatus) => {
    let cambios = { status: newStatus };
    if (doc.status === 'vencido' && newStatus !== 'vencido') cambios = cambiosAlRecuperar(doc, newStatus, { dias: diasPlazo() });
    else if (newStatus === 'vencido') cambios = cambiosAlVencer();
    await base44.entities.Invoice.update(doc.id, cambios);
    setDocs(docs.map((d) => d.id === doc.id ? { ...d, ...cambios } : d));
  };

  // ── Documentos sin respuesta: vencen solos al pasar el plazo ──────────────
  const [plazoRespuesta, setPlazoRespuesta] = useState(() => diasPlazo());
  const vencidosProcesados = useRef(new Set());

  const resolverVencido = async (doc, cambios, mensaje) => {
    try {
      await base44.entities.Invoice.update(doc.id, cambios);
      setDocs((prev) => prev.map((d) => d.id === doc.id ? { ...d, ...cambios } : d));
      toast({ title: mensaje, description: `${doc.doc_type} ${doc.doc_number}`, duration: 3500 });
    } catch (e) {
      toast({ title: 'No se pudo actualizar el documento', description: String(e?.message || e), variant: 'destructive' });
    }
  };

  useEffect(() => {
    if (!docs.length) return;
    const nuevos = docs.filter((d) => !vencidosProcesados.current.has(d.id) && debeVencer(d, new Date(), plazoRespuesta));
    if (!nuevos.length) return;
    nuevos.forEach((d) => vencidosProcesados.current.add(d.id));
    (async () => {
      const hechos = [];
      for (const d of nuevos) {
        try { const c = cambiosAlVencer(); await base44.entities.Invoice.update(d.id, c); hechos.push([d.id, c]); } catch { /* se reintenta al volver a abrir */ vencidosProcesados.current.delete(d.id); }
      }
      if (hechos.length) {
        const mapa = new Map(hechos);
        setDocs((prev) => prev.map((d) => mapa.has(d.id) ? { ...d, ...mapa.get(d.id) } : d));
        toast({ title: `${hechos.length} documento${hechos.length > 1 ? 's' : ''} sin respuesta ha${hechos.length > 1 ? 'n' : ''} vencido`, description: 'Mira el aviso de arriba para recuperarlos o descartarlos.', duration: 7000 });
      }
    })();
  }, [docs, plazoRespuesta]); // eslint-disable-line react-hooks/exhaustive-deps

  /*
   * El enlace que se le manda al cliente para aceptar o rechazar.
   *
   * Tiene que salir de la dirección PÚBLICA configurada, no de la del propio
   * aparato: en el móvil esa es «https://localhost» y en el programa instalado
   * es un fichero del disco, así que al cliente le llegaba un enlace que no
   * abría en ninguna parte. Si no hay dirección puesta se devuelve vacío y
   * quien lo use avisa, en vez de mandar algo roto.
   */
  /*
   * Antes de mandar nada: si falta algo para que el aviso de vuelta funcione,
   * se dice ahora y no cuando el cliente ya ha firmado y no llega nada.
   */
  const avisarSiFaltaAlgo = () => {
    const faltan = faltaParaAvisos(company);
    if (!faltan.length) return true;
    toast({
      title: 'Falta configurar algo para que te llegue la respuesta',
      description: faltan.join('. ') + '.',
      variant: 'destructive',
      duration: 10000,
    });
    return false;
  };

  const getSignLink = (doc, method = 'web') => {
    const base = direccionPublica(company);
    return base ? `${base}/presupuesto-publico?id=${doc.id}&method=${method}${parametroClave(doc, 'Invoice')}` : '';
  };

  const sendWhatsApp = (doc) => {
    const c = contacts.find((x) => x.id === doc.contact_id);
    const phone = c?.phone?.replace(/[^0-9]/g, '') || '';
    // Con el ENLACE, no solo con el resumen. Antes al cliente le llegaban
    // cuatro líneas de texto: no podía ni verlo entero, ni imprimirlo, ni
    // guardárselo. Con el enlace lo abre en su navegador, y allí tiene el
    // botón de imprimir y de guardar en PDF.
    const enlace = getSignLink(doc, 'whatsapp');
    if (!enlace) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; }
    const msg = encodeURIComponent(
      `*${doc.doc_type?.toUpperCase()} Nº${doc.doc_number}*${doc.doc_reference ? ' (' + doc.doc_reference + ')' : ''}\n`
      + `Cliente: ${doc.contact_name}\n`
      + `Fecha: ${doc.date}\n`
      + `Total: ${doc.total?.toFixed(2)} €\n\n`
      + `Puede verlo, imprimirlo o guardarlo en PDF aquí:\n${enlace}`,
    );
    abrirEnlaceAvisando(enlaceWhatsApp(phone, decodeURIComponent(msg)), (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
  };

  const sendEmail = (doc) => {
    const c = contacts.find((x) => x.id === doc.contact_id);
    const email = c?.email || '';
    const subject = encodeURIComponent(`${doc.doc_type?.toUpperCase()} Nº${doc.doc_number}${doc.doc_reference ? ' - ' + doc.doc_reference : ''}`);
    const body = encodeURIComponent(`Estimado/a ${doc.contact_name},\n\nAdjunto ${doc.doc_type} Nº${doc.doc_number} de fecha ${doc.date}.\nTotal: ${doc.total?.toFixed(2)} €\n\nQuedamos a su disposición.`);
    abrirEnlaceAvisando(`mailto:${email}?subject=${subject}&body=${body}`, (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
  };

  const sendReminderWhatsApp = (doc) => {
    const c = contacts.find((x) => x.id === doc.contact_id);
    const phone = c?.phone?.replace(/[^0-9]/g, '') || '';
    const diasPendiente = Math.floor((new Date() - new Date(doc.date)) / (1000 * 60 * 60 * 24));
    const link = getSignLink(doc);

    if (!link) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; }
    const msg = encodeURIComponent(
      `Estimado/a *${doc.contact_name}*,\n\nLe recordamos que tiene pendiente de respuesta nuestro *PRESUPUESTO Nº${doc.doc_number}* de fecha ${doc.date} por importe de *${doc.total?.toFixed(2)} €*.\n\nHace ${diasPendiente} días que está pendiente de confirmación.\n\nPuede *ACEPTAR o RECHAZAR* el presupuesto y firmarlo digitalmente aquí:\n${link}\n\nQuedamos a su disposición para cualquier consulta.`
    );
    abrirEnlaceAvisando(enlaceWhatsApp(phone, decodeURIComponent(msg)), (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
  };

  const sendSignLink = (doc, via) => {
    // Si falta el correo de la empresa, el cliente podrá firmar pero el aviso
    // de vuelta no llegará. Mejor saberlo ahora que después.
    if (!avisarSiFaltaAlgo()) return;
    const c = contacts.find((x) => x.id === doc.contact_id);
    const link = getSignLink(doc, via);
    if (!link) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; }
    const isAlreadySent = !!doc.signature_client || doc.status === 'enviado';
    const avisoReenvio = isAlreadySent
      ? `\n\n⚠️ *AVISO: Este presupuesto ya fue enviado anteriormente. Este enlace es únicamente para aceptarlo o rechazarlo digitalmente y dejar constancia firmada.*`
      : '';

    if (via === 'whatsapp') {
      const phone = c?.phone?.replace(/[^0-9]/g, '') || '';
      const msg = encodeURIComponent(
        `Estimado/a *${doc.contact_name}*,\n\nLe enviamos el enlace para *ACEPTAR o RECHAZAR* el presupuesto con su firma digital:\n\n📄 *${doc.doc_type?.toUpperCase()} Nº${doc.doc_number}*\n💶 Total: *${doc.total?.toFixed(2)} €*\n📅 Fecha: ${doc.date}\n\n🔗 *Firmar aquí:*\n${link}${avisoReenvio}`
      );
      abrirEnlaceAvisando(enlaceWhatsApp(phone, decodeURIComponent(msg)), (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
    } else {
      const email = c?.email || '';
      const subject = encodeURIComponent(`Solicitud de firma - ${doc.doc_type?.toUpperCase()} Nº${doc.doc_number}`);
      const avisoEmail = isAlreadySent
        ? `\n\n⚠️ AVISO: Este presupuesto ya fue enviado anteriormente. Este enlace es únicamente para aceptarlo o rechazarlo digitalmente y dejar constancia firmada.`
        : '';
      const body = encodeURIComponent(
        `Estimado/a ${doc.contact_name},\n\nLe enviamos el enlace para ACEPTAR o RECHAZAR el presupuesto con su firma digital:\n\n${doc.doc_type?.toUpperCase()} Nº${doc.doc_number}\nTotal: ${doc.total?.toFixed(2)} €\nFecha: ${doc.date}\n\nFirmar aquí:\n${link}${avisoEmail}\n\nQuedamos a su disposición.`
      );
      abrirEnlaceAvisando(`mailto:${email}?subject=${subject}&body=${body}`, (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
    }
  };

  const sendChangeOpinionLink = (doc, via) => {
    const c = contacts.find((x) => x.id === doc.contact_id);
    const presupuestoUrl = getSignLink(doc, via);
    if (!presupuestoUrl) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; }

    if (via === 'whatsapp') {
      const phone = c?.phone?.replace(/[^0-9]/g, '') || '';
      const msg = encodeURIComponent(
        `📄 *PRESUPUESTO - Opción de cambio de opinión*\n\nHola *${doc.contact_name}*,\n\nTienes la opción de cambiar tu decisión anterior sobre el presupuesto *Nº${doc.doc_number}* por *${(doc.total || 0).toFixed(2)} €*.\n\nAccede aquí para revisar y actualizar tu respuesta:\n${presupuestoUrl}\n\nGracias`
      );
      abrirEnlaceAvisando(enlaceWhatsApp(phone, decodeURIComponent(msg)), (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
    } else {
      const email = c?.email || '';
      const subject = encodeURIComponent(`Opción de cambio de opinión - Presupuesto Nº${doc.doc_number}`);
      const body = encodeURIComponent(
        `Estimado/a ${doc.contact_name},\n\nTienes la opción de cambiar tu decisión anterior sobre el presupuesto Nº${doc.doc_number} por ${(doc.total || 0).toFixed(2)} €.\n\nAccede aquí para revisar y actualizar tu respuesta:\n${presupuestoUrl}\n\nGracias`
      );
      abrirEnlaceAvisando(`mailto:${email}?subject=${subject}&body=${body}`, (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
    }
  };

  const sendReminderEmail = (doc) => {
    const c = contacts.find((x) => x.id === doc.contact_id);
    const email = c?.email || '';
    const diasPendiente = Math.floor((new Date() - new Date(doc.date)) / (1000 * 60 * 60 * 24));
    const link = getSignLink(doc);

    if (!link) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; }
    const subject = encodeURIComponent(`Recordatorio: Presupuesto Nº${doc.doc_number} pendiente de confirmación`);
    const body = encodeURIComponent(`Estimado/a ${doc.contact_name},\n\nLe recordamos que tiene pendiente de respuesta nuestro Presupuesto Nº${doc.doc_number} de fecha ${doc.date} por importe de ${doc.total?.toFixed(2)} €.\n\nHace ${diasPendiente} días que está pendiente de confirmación.\n\nPuede aceptar o rechazar el presupuesto y firmarlo digitalmente aquí:\n${link}\n\nQuedamos a su disposición para cualquier consulta.`);
    abrirEnlaceAvisando(`mailto:${email}?subject=${subject}&body=${body}`, (m) => toast({ title: 'No se ha podido abrir', description: m, variant: 'destructive', duration: 12000 }));
  };

  // Presupuestos pendientes >7 días
  const presupuestosPendientes = docs.filter(d => {
    if (d.doc_type !== 'presupuesto') return false;
    if (!['borrador', 'enviado'].includes(d.status)) return false;
    const dias = Math.floor((new Date() - new Date(d.date)) / (1000 * 60 * 60 * 24));
    return dias > 7;
  }).sort((a, b) => new Date(a.date) - new Date(b.date));

  const [showPendientes, setShowPendientes] = useState(true);

  // Construye el HTML maquetado del documento (se usa para imprimir y para
  // mandarlo por WhatsApp con el PDF adjunto). Antes era el cuerpo entero de
  // exportPDF; ahora va aparte para poder reaprovecharlo sin abrir la vista
  // previa cuando lo que se quiere es enviarlo, no mirarlo.
  // `fotos`: { mapa: Map línea→foto, con: Set de líneas que llevan foto }. Sin él, según lo último que elegiste
  // (lo que se manda por WhatsApp sale con todas las fotos solo si dijiste «todas»).
  const construirHtmlDocumento = async (doc, fotos = null) => {
    if (!fotos && modoFotosGuardado() === 'todas') {
      const mapa = await fotosParaLineas(doc.items || []);
      fotos = { mapa, con: lineasConFoto('todas', mapa, new Set()) };
    }
    const fotoDe = (i) => (fotos?.con?.has(i) ? fotos.mapa.get(i) : '');
    const hayFotos = (doc.items || []).some((_, i) => fotoDe(i));
    const csArr = await base44.entities.CompanySettings.list();
    const cs = csArr?.[0] || {};
    // QR de verificación del documento (abre la página pública de verificación).
    /*
     * Sin dirección pública NO se pinta el QR.
     *
     * Antes se generaba igual, con lo cual el código llevaba dentro
     * «/verificar-documento?id=…» sin dominio delante: al escanearlo el móvil
     * no iba a ninguna parte. Un QR que no lleva a ningún sitio es peor que no
     * ponerlo, porque el cliente cree que el documento no es auténtico.
     */
    const base = direccionPublica(cs);
    let verifyQR = '';
    if (base) {
      const verifyUrl = `${base}/verificar-documento?id=${doc.id}`;
      try { verifyQR = await QRCodeLib.toDataURL(verifyUrl, { width: 220, margin: 1 }); } catch { verifyQR = ''; }
    } else {
      toast({
        title: 'El documento sale sin QR de verificación',
        description: AVISO_SIN_DIRECCION,
        variant: 'destructive',
        duration: 10000,
      });
    }
    const validezTxt = doc.verify_expires ? `Verificable hasta ${new Date(doc.verify_expires).toLocaleDateString('es-ES')}` : 'Verificable online';
    const verifyBoxHtml = verifyQR ? `
      <div style="margin-top:16px;display:flex;gap:12px;align-items:center;border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;background:#f9fafb">
        <img src="${verifyQR}" width="72" height="72" style="border-radius:4px;background:#fff;padding:3px" />
        <div style="font-size:8px;color:#555;line-height:1.5">
          <div style="font-weight:700;color:#1e3a5f;font-size:10px">Verificación del documento</div>
          <div>Escanea el QR para comprobar su autenticidad y estado.</div>
          <div>Código: <b>${(doc.id||'').toString().slice(-10)}</b></div>
          <div>${validezTxt}</div>
        </div>
      </div>` : '';
    const hasDiscount = doc.items?.some(i => i.discount > 0);
    const hasRef = doc.items?.some(i => i.reference);
    const hasPlazo = doc.items?.some(i => i.delivery_days != null || i.delivery_text);
    const plazoTxt = (i) => (i.delivery_days === 0 ? 'Inmediata' : i.delivery_days != null ? (i.delivery_days >= 30 && i.delivery_days % 30 === 0 ? `${i.delivery_days / 30} mes${i.delivery_days / 30 === 1 ? '' : 'es'}` : `${i.delivery_days} día${i.delivery_days === 1 ? '' : 's'}`) : (i.delivery_text || ''));
    const itemsHtml = (doc.items || []).map((item, i) => `
      <tr style="background:${i % 2 === 0 ? '#f9fafb' : '#fff'}">
        ${hayFotos ? `<td style="padding:4px 6px;border-bottom:1px solid #e5e7eb;width:54px;text-align:center">${fotoDe(i) ? `<img src="${fotoDe(i)}" style="max-width:48px;max-height:48px;object-fit:contain" alt="" />` : ''}</td>` : ''}
        ${hasRef ? `<td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;color:#555">${item.reference || ''}</td>` : ''}
        <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb">${item.description || ''}${etiquetaIva(item) ? ` <span style="font-size:8px;background:#fef3c7;color:#92400e;border-radius:3px;padding:1px 4px;white-space:nowrap">${etiquetaIva(item)}</span>` : ''}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:center">${item.quantity}</td>
        <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right">${(item.unit_price||0).toFixed(2)} €</td>
        ${hasDiscount ? `<td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;color:#d97706">${item.discount > 0 ? item.discount + '%' : '-'}</td>` : ''}
        ${hasPlazo ? `<td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:center;color:#555">${plazoTxt(item)}</td>` : ''}
        <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">${(item.total||0).toFixed(2)} €</td>
      </tr>`).join('');
    const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${doc.doc_type?.toUpperCase()} ${doc.doc_number||''}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;font-size:10px;color:#111;padding:20px;max-width:800px;margin:0 auto}
    .header{display:flex;align-items:flex-start;justify-content:space-between;border-bottom:2px solid #1e3a5f;padding-bottom:12px;margin-bottom:16px}
    .company-name{font-size:14px;font-weight:700;color:#1e3a5f}.doc-title{font-size:20px;font-weight:800;text-transform:uppercase;color:#1e3a5f}
    .client-box{background:#f0f4ff;border-left:4px solid #1e3a5f;padding:10px 14px;margin:12px 0;border-radius:4px}
    table{width:100%;border-collapse:collapse;margin:12px 0;font-size:9px}th{background:#1e3a5f;color:white;padding:7px 8px;text-align:left}
    th.right{text-align:right}th.center{text-align:center}
    .totals{text-align:right;padding:8px 0;border-top:2px solid #e5e7eb;margin-top:8px}
    .footer{margin-top:20px;border-top:1px solid #e5e7eb;padding-top:8px;font-size:8px;color:#aaa;text-align:center}
    .logo{max-height:50px;max-width:120px;object-fit:contain}
    body{zoom:${(pdfScale||100)/100};} /* escala para cuadrar en la impresora */
    @media print{body{padding:${pdfMargin||10}px}@page{margin:${pdfMargin||10}mm;size:A4}}</style></head><body>
    <div class="header">
      <div>${cs.logo_url ? `<img src="${cs.logo_url}" class="logo" alt="Logo" /><br/>` : ''}
        <span class="company-name">${cs.company_name||''}</span>
        <div style="font-size:9px;color:#555;line-height:1.6">${cs.nif?`NIF: ${cs.nif}<br/>`:''}${cs.address?`${cs.address}${cs.city?', '+cs.city:''}${cs.postal_code?' '+cs.postal_code:''}<br/>`:''}${cs.phone?`Tel: ${cs.phone}`:''} ${cs.email?'· '+cs.email:''}</div></div>
      <div style="text-align:right"><div class="doc-title">${doc.doc_type?.toUpperCase()||''}</div>
        <div style="font-size:9px;color:#666">Nº: <strong>${doc.doc_number||'-'}</strong></div>
        ${doc.doc_reference?`<div style="font-size:9px;color:#666">Ref.: <strong>${doc.doc_reference}</strong></div>`:''}
        <div style="font-size:9px;color:#666">Fecha: <strong>${doc.date||'-'}</strong></div>
        ${doc.due_date?`<div style="font-size:9px;color:#666">Vencimiento: ${doc.due_date}</div>`:''}
      </div>
    </div>
    <div class="client-box"><div style="font-size:12px;font-weight:700">${doc.contact_name||'Sin cliente'}</div>
      ${doc.contact_nif?`<div style="font-size:9px;color:#555">NIF: ${doc.contact_nif}</div>`:''}
      ${doc.contact_address?`<div style="font-size:9px;color:#555">${doc.contact_address}</div>`:''}
    </div>
    <table><thead><tr>${hayFotos?'<th></th>':''}${hasRef?'<th>Ref.</th>':''}<th>Descripción</th><th class="center">Cant.</th><th class="right">P.Unit.</th>${hasDiscount?'<th class="right">Dto%</th>':''}${hasPlazo?'<th class="center">Plazo</th>':''}<th class="right">Total</th></tr></thead>
    <tbody>${itemsHtml}</tbody></table>
    <div class="totals">
      <div style="display:flex;justify-content:flex-end;gap:20px;font-size:9px;color:#555"><span>${(doc.items||[]).some(i => modoDeLinea(i) !== 'aparte') ? 'Base imponible:' : 'Subtotal:'}</span><span><strong>${(doc.subtotal||0).toFixed(2)} €</strong></span></div>
      <div style="display:flex;justify-content:flex-end;gap:20px;font-size:9px;color:#555"><span>IVA (${doc.iva_rate||21}%):</span><span><strong>${(doc.iva_amount||0).toFixed(2)} €</strong></span></div>
      <div style="display:flex;justify-content:flex-end;gap:20px;font-size:14px;font-weight:800;color:#1e3a5f"><span>TOTAL:</span><span>${(doc.total||0).toFixed(2)} €</span></div>
    </div>
    ${doc.observations?`<div style="background:#f9fafb;border-radius:4px;padding:8px 12px;font-size:8px;color:#555;white-space:pre-wrap;margin-top:10px"><strong>Observaciones:</strong>\n${doc.observations}</div>`:''}
    ${doc.payment_terms?`<div style="background:#f9fafb;border-radius:4px;padding:8px 12px;font-size:8px;color:#555;white-space:pre-wrap;margin-top:6px">${doc.payment_terms}</div>`:''}
    ${doc.signature_client ? `
    <div style="margin-top:20px;padding-top:12px;border-top:1px solid #e5e7eb">
      <p style="font-size:9px;font-weight:600;color:#555;margin-bottom:6px">Conformidad del cliente:</p>
      <img src="${doc.signature_client}" style="max-height:60px;border:1px solid #e5e7eb;border-radius:4px;background:#fff" alt="Firma" />
      <p style="font-size:8px;color:#555;margin-top:3px">${doc.contact_name}${doc.sign_datetime ? ` · 🕐 ${doc.sign_datetime}` : ` · ${doc.date}`}</p>
    </div>` : ''}
    ${verifyBoxHtml}
    <div class="footer">Documento generado · ${cs.company_name||''} · ${cs.phone||''} · ${cs.email||''}</div>
    </body></html>`;
    // Se enseña ANTES de imprimir. Un presupuesto o una factura se le manda a
    // un cliente: hay que poder mirar cómo ha quedado. Y en el móvil y en el
    // programa instalado la ventana nueva muchas veces ni se abría, así que
    // no pasaba nada y parecía que el botón estaba roto.
    return {
      html,
      nombreFichero: `${doc.doc_type || 'documento'}-${doc.doc_number || ''}.html`,
      titulo: `${doc.doc_type === 'factura' ? 'Factura' : doc.doc_type === 'recibo' ? 'Recibo' : 'Presupuesto'} ${doc.doc_number || ''}${doc.doc_reference ? ' (' + doc.doc_reference + ')' : ''} — ${doc.contact_name || ''}`,
      cs,
    };
  };

  const [fotosDlg, setFotosDlg] = useState(null); // { doc, mapa }
  const abrirVistaPrevia = async (doc, fotos) => {
    const v = await construirHtmlDocumento(doc, fotos);
    setVistaPrevia({ titulo: v.titulo, html: v.html, nombreFichero: v.nombreFichero, doc });
  };
  // Si algún artículo tiene foto, se pregunta si el documento sale con fotos (todas, ninguna o las elegidas).
  const exportPDF = async (doc) => {
    const mapa = await fotosParaLineas(doc.items || []);
    if (mapa.size === 0) return abrirVistaPrevia(doc, null);
    setFotosDlg({ doc, mapa });
  };

  // Enviar el presupuesto o la factura por WhatsApp con el PDF adjunto.
  // En el móvil lo entrega como archivo (el cliente lo recibe en el chat); en
  // el ordenador, donde WhatsApp Web no admite archivos por enlace, cae en un
  // wa.me con el enlace público del documento.
  const [enviandoWaPdf, setEnviandoWaPdf] = useState(false);
  const enviarWhatsAppPDF = async (doc, soloEnlace = false) => {
    setEnviandoWaPdf(true);
    try {
      const { html, cs } = await construirHtmlDocumento(doc);
      const c = contacts.find((x) => x.id === doc.contact_id);
      const enlace = getSignLink(doc, 'whatsapp');
      const r = await compartirDocumentoWhatsApp({
        doc, html,
        telefono: c?.phone,
        enlacePublico: enlace || undefined,
        soloEnlace,
        onMensaje: (m) => toast({ title: 'WhatsApp', description: m, duration: 9000 }),
      });
      if (r.ok && r.via !== 'enlace' && r.via !== 'enlace-pdf' && r.via !== 'cancelado' && r.via !== 'sin-teléfono') {
        toast({ title: 'Documento enviado por WhatsApp', description: 'El PDF se ha adjuntado en WhatsApp.', duration: 6000 });
      }
    } catch (e) {
      toast({ title: 'No se ha podido enviar por WhatsApp', description: String(e?.message || e), variant: 'destructive', duration: 9000 });
    } finally {
      setEnviandoWaPdf(false);
    }
  };

  // Filtrado
  let filtered = docs.filter((d) => {
    const matchSearch = `${d.doc_number} ${d.doc_reference || ''} ${d.contact_name} ${d.work_type}`.toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || d.doc_type === filterType;
    const matchStatus = filterStatus === 'all' || d.status === filterStatus;
    const matchWork = filterWorkType === 'all' || d.work_type === filterWorkType;
    return matchSearch && matchType && matchStatus && matchWork;
  });

  // KPIs
  const facturas = docs.filter((d) => d.doc_type === 'factura');
  const presupuestos = docs.filter((d) => d.doc_type === 'presupuesto');
  const totalFacturado = facturas.reduce((s, d) => s + (d.total || 0), 0);
  const pendienteCobro = facturas.filter((d) => ['enviado', 'vencido'].includes(d.status)).reduce((s, d) => s + (d.total || 0), 0);
  const cobradoMes = facturas.filter((d) => d.status === 'pagado' && d.date >= format(startOfMonth(new Date()), 'yyyy-MM-dd')).reduce((s, d) => s + (d.total || 0), 0);
  const vencidas = facturas.filter((d) => d.status === 'vencido').length;

  return (
    <div className="space-y-4">
      <ElegirFotosImpresion abierto={!!fotosDlg} items={fotosDlg?.doc?.items || []} fotos={fotosDlg?.mapa}
        onCancelar={() => setFotosDlg(null)}
        onConfirmar={(con) => { const d = fotosDlg; setFotosDlg(null); abrirVistaPrevia(d.doc, { mapa: d.mapa, con }); }} />
      {vistaPrevia && (
      <VistaPreviaDocumento
          titulo={vistaPrevia.titulo}
          html={vistaPrevia.html}
          nombreFichero={vistaPrevia.nombreFichero}
          onVolver={() => setVistaPrevia(null)}
          onEditar={vistaPrevia.doc ? () => { setVistaPrevia(null); setPreviewDoc(null); handleEdit(vistaPrevia.doc); } : undefined}
        />
      )}

      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <FileText className="w-6 h-6 text-violet-500" />Documentos
        </h1>
        <div className="flex gap-2">
          <Button className="bg-blue-600 text-primary-foreground px-5 py-2 text-xl font-extrabold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow h-8 hover:bg-blue-700" size="sm" onClick={() => openNew('presupuesto', null, templates.find((t) => t.doc_type === 'presupuesto' && t.is_default))}>
            <Plus className="w-4 h-4 mr-1" />Presupuesto
          </Button>
          <Button className="bg-violet-600 text-primary-foreground px-5 py-2 text-xl font-extrabold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow h-8 hover:bg-violet-700" size="sm" onClick={() => openNew('factura', null, templates.find((t) => t.doc_type === 'factura' && t.is_default))}>
            <Plus className="w-4 h-4 mr-1" />Factura
          </Button>
          <Button className="bg-green-600 text-primary-foreground px-5 py-2 text-lg font-extrabold rounded-md inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow h-8 hover:bg-green-700" size="sm" onClick={() => openNew('recibo')}>
            <Plus className="w-4 h-4 mr-1" />Recibo
          </Button>
        </div>
      </div>

      {/* KPIs financieros */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-l-4 border-violet-400">
          <CardContent className="p-3">
            <p className="text-gray-500 mb-0.5 text-sm font-extrabold">Total facturado</p>
            <p className="text-violet-700 text-3xl font-bold">{totalFacturado.toFixed(0)} €</p>
            <p className="text-gray-400 font-extrabold">{facturas.length} facturas</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-green-400">
          <CardContent className="p-3">
            <p className="text-gray-500 mb-0.5 text-sm font-black">Cobrado este mes</p>
            <p className="text-green-700 text-3xl font-bold">{cobradoMes.toFixed(0)} €</p>
            <p className="text-gray-400 font-extrabold">Facturas pagadas</p>
          </CardContent>
        </Card>
        <Card className={`border-l-4 ${pendienteCobro > 0 ? 'border-orange-400' : 'border-gray-300'}`}>
          <CardContent className="p-3">
            <p className="text-gray-500 mb-0.5 text-base font-extrabold">Pendiente cobro</p>
            <p className="text-gray-400 text-3xl font-bold">{pendienteCobro.toFixed(0)} €</p>
            {vencidas > 0 && <p className="text-[10px] text-red-500 font-medium">{vencidas} vencidas</p>}
          </CardContent>
        </Card>
        <Card className="border-l-4 border-blue-400">
          <CardContent className="p-3">
            <p className="text-gray-500 mb-0.5 text-sm font-extrabold">Presupuestos</p>
            <p className="text-blue-700 text-3xl font-bold">{presupuestos.length}</p>
            <p className="text-gray-400 font-black">{presupuestos.filter((d) => d.status === 'enviado').length} enviados</p>
          </CardContent>
        </Card>
      </div>

      {/* Aviso de documentos vencidos (sin respuesta al pasar el plazo) */}
      {conAvisoVencido(docs).length > 0 && (
        <div className="border border-red-300 rounded-xl bg-red-50 overflow-hidden" data-prueba="aviso-vencidos">
          <div className="flex items-center justify-between gap-2 flex-wrap px-4 py-2.5 bg-red-100">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span className="font-semibold text-red-800 text-sm">
                {conAvisoVencido(docs).length} documento{conAvisoVencido(docs).length > 1 ? 's' : ''} vencido{conAvisoVencido(docs).length > 1 ? 's' : ''} sin respuesta
              </span>
            </div>
            <label className="text-xs text-red-800 flex items-center gap-1.5">Plazo para responder
              <input type="number" min="1" max="365" defaultValue={plazoRespuesta} key={plazoRespuesta} className="w-14 h-7 border border-red-200 rounded px-1 text-center bg-white"
                onBlur={(e) => { const v = guardarDiasPlazo(e.target.value); if (v !== plazoRespuesta) setPlazoRespuesta(v); }}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /> días
            </label>
          </div>
          <div className="divide-y divide-red-100">
            {conAvisoVencido(docs).map((doc) => (
              <div key={doc.id} className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap bg-white/70">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-slate-800 truncate capitalize">
                    {doc.doc_type} Nº{doc.doc_number} — {doc.contact_name}{doc.doc_reference ? ` · Ref.: ${doc.doc_reference}` : ''}
                  </p>
                  <p className="text-xs text-gray-500">
                    Fecha: {doc.date} · Total: <strong>{doc.total?.toFixed(2)} €</strong>
                    <span className="ml-2 text-red-600 font-semibold">⏱ {diasDeRetraso(doc, new Date(), plazoRespuesta)} días de retraso</span>
                  </p>
                </div>
                <div className="flex gap-1.5 flex-wrap items-center">
                  <Button size="sm" variant="outline" className="h-7 text-xs px-2 border-blue-200 text-blue-700"
                    onClick={() => resolverVencido(doc, cambiosAlAmpliar(doc, plazoRespuesta), `Plazo ampliado ${plazoRespuesta} días`)}>Ampliar plazo</Button>
                  <select className="h-7 text-xs border border-input rounded-md px-1 bg-white" value="" aria-label="Pasar a otro estado"
                    onChange={(e) => e.target.value && resolverVencido(doc, cambiosAlRecuperar(doc, e.target.value, { dias: plazoRespuesta }), `Pasado a ${e.target.value}`)}>
                    <option value="">Pasar a…</option>
                    {STATUSES.filter((st) => st !== 'vencido').map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                  {doc.doc_type === 'presupuesto' && (
                    <Button size="sm" variant="outline" className="h-7 text-xs px-2 border-green-200 text-green-700" onClick={() => sendReminderWhatsApp(doc)}>
                      <Phone className="w-3 h-3 mr-1" />Recordar
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="h-7 text-xs px-2 text-gray-500"
                    onClick={() => resolverVencido(doc, { vencido_aviso_cerrado: true }, 'Aviso descartado')}>Descartar aviso</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panel presupuestos pendientes >7 días */}
      {presupuestosPendientes.length > 0 && (
        <div className="border border-orange-200 rounded-xl bg-orange-50 overflow-hidden">
          <div
            className="flex items-center justify-between px-4 py-2.5 cursor-pointer hover:bg-orange-100 transition-colors"
            onClick={() => setShowPendientes(v => !v)}
          >
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-500" />
              <span className="font-semibold text-orange-800 text-sm">
                {presupuestosPendientes.length} presupuesto{presupuestosPendientes.length > 1 ? 's' : ''} sin respuesta hace más de 7 días
              </span>
            </div>
            <ChevronDown className={`w-4 h-4 text-orange-400 transition-transform ${showPendientes ? 'rotate-180' : ''}`} />
          </div>
          {showPendientes && (
            <div className="divide-y divide-orange-100">
              {presupuestosPendientes.map(doc => {
                const diasPendiente = Math.floor((new Date() - new Date(doc.date)) / (1000 * 60 * 60 * 24));
                const c = contacts.find(x => x.id === doc.contact_id);
                return (
                  <div key={doc.id} className="px-4 py-3 flex items-center justify-between gap-3 flex-wrap bg-white/60">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-800 truncate">
                        Presupuesto Nº{doc.doc_number} — {doc.contact_name}{doc.doc_reference ? ` · Ref.: ${doc.doc_reference}` : ''}
                      </p>
                      <p className="text-xs text-gray-500">
                        Fecha: {doc.date} · Total: <strong>{doc.total?.toFixed(2)} €</strong>
                        <span className="ml-2 text-orange-600 font-semibold">⏱ {diasPendiente} días pendiente</span>
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-700 border-green-200 hover:bg-green-50 h-7 text-xs px-2"
                        onClick={() => sendReminderWhatsApp(doc)}
                        title={c?.phone ? `WhatsApp a ${c.phone}` : 'WhatsApp (sin teléfono)'}
                      >
                        <Phone className="w-3 h-3 mr-1" />
                        {c?.phone ? 'WhatsApp' : 'WhatsApp (sin tel.)'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-blue-700 border-blue-200 hover:bg-blue-50 h-7 text-xs px-2"
                        onClick={() => sendReminderEmail(doc)}
                        title={c?.email ? `Email a ${c.email}` : 'Email (sin dirección)'}
                      >
                        <Mail className="w-3 h-3 mr-1" />
                        {c?.email ? 'Email' : 'Email (sin dirección)'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Filtros */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-36">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input placeholder="Buscar nº, cliente, tipo trabajo..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Tipo doc." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            {DOC_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos estados</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterWorkType} onValueChange={setFilterWorkType}>
          <SelectTrigger className="w-32"><SelectValue placeholder="Trabajo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos trabajos</SelectItem>
            {WORK_TYPES.map((w) => <SelectItem key={w} value={w}>{w.replace(/_/g, ' ')}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <p className="text-xs text-gray-400">{filtered.length} documento{filtered.length !== 1 ? 's' : ''} · Total: <strong>{filtered.reduce((s, d) => s + (d.total || 0), 0).toFixed(2)} €</strong></p>

      {/* ===== DIALOG CREAR/EDITAR ===== */}
      <Dialog open={dialogOpen} onOpenChange={(o) => {
        // Solo cerrar si el usuario pulsa X explícitamente (no al hacer click fuera)
        if (o === false) return; // bloquear cierre por click fuera
        setDialogOpen(o);
        if (!o) { setEditing(null); setShowAdvanced(false); }
      }}>
        <DialogContent
          className="max-w-5xl w-[98vw] max-h-[98vh] overflow-y-auto"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onVolver={cerrarFormulario}
          textoVolver="Volver (se guarda el borrador)"
        >
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <DialogTitle>{editing ? `Editar ${editing.doc_type} ${editing.doc_number}` : 'Nuevo documento'}</DialogTitle>
              <div className="flex items-center gap-2">
                {autoSaved && <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle className="w-3 h-3" />Borrador guardado</span>}
                <button
                  className="text-gray-400 hover:text-gray-700 p-1 rounded"
                  onClick={cerrarFormulario}
                  title="Cerrar (el borrador se guarda)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <Select value={form.doc_type} onValueChange={(v) => {
                // Al cambiar tipo, recalcular número automáticamente solo si es documento nuevo
                if (!editing) {
                  const sameType = docs.filter((d) => d.doc_type === v).map((d) => d.doc_number || '');
                  setForm((p) => ({ ...p, doc_type: v, doc_number: getNextAvailableNumber(sameType) }));
                } else {
                  setForm((p) => ({ ...p, doc_type: v }));
                }
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{DOC_TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
              </Select>
              <Input placeholder="Nº documento" value={form.doc_number}
              onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, doc_number: v }));}} />
              <Select value={form.status} onValueChange={(v) => setForm((p) => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <Input placeholder="Referencia del presupuesto (ej.: Reforma cocina, Cámara nave 2, Obra Calle Sol…)" value={form.doc_reference || ''}
              data-prueba="referencia-documento" maxLength={80}
              onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, doc_reference: v }));}} />

            <BuscadorCliente
                contacts={contacts}
                value={form.contact_id || ''}
                onValueChange={handleContactSelect}
                placeholder="Seleccionar cliente (opcional)"
              />

            {/* Si no hay cliente seleccionado, permitir introducir datos manualmente */}
            {!form.contact_id &&
            <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Nombre cliente (libre)" value={form.contact_name}
              onChange={(e) => setForm((p) => ({ ...p, contact_name: e.target.value }))} />
                <Input placeholder="NIF / CIF" value={form.contact_nif}
              onChange={(e) => setForm((p) => ({ ...p, contact_nif: e.target.value }))} />
              </div>
            }

            {form.contact_name &&
            <div className="bg-blue-50 border border-blue-100 p-2 rounded text-xs text-gray-600">
                <strong>{form.contact_name}</strong>{form.contact_nif ? ` · NIF: ${form.contact_nif}` : ''}
                {form.contact_address && <><br />{form.contact_address}</>}
              </div>
            }

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs text-gray-500">Fecha</label>
                <Input type="date" value={form.date} onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, date: v }));}} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Vencimiento</label>
                <Input type="date" value={form.due_date || ''} onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, due_date: v }));}} />
              </div>
              <div>
                <label className="text-xs text-gray-500">IVA (%)</label>
                <Select value={String(form.iva_rate)} onValueChange={handleIvaChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">0% (Exento)</SelectItem>
                    <SelectItem value="4">4% (Super reducido)</SelectItem>
                    <SelectItem value="10">10% (Reducido)</SelectItem>
                    <SelectItem value="21">21% (General)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Select value={form.work_type} onValueChange={handleWorkTypeChange}>
              <SelectTrigger><SelectValue placeholder="Tipo de trabajo" /></SelectTrigger>
              <SelectContent>{WORK_TYPES.map((w) => <SelectItem key={w} value={w}>{w.replace(/_/g, ' ')}</SelectItem>)}</SelectContent>
            </Select>

            {/* Líneas */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Líneas del documento</label>
              {/* Añadir artículo por REFERENCIA de proveedor (rellena descripción y precio) */}
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-2">
                <Search className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <input
                  className="flex-1 text-xs h-8 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="Buscar artículo por referencia, nombre o parte de la descripción → se añade con su precio"
                  value={refBusca}
                  onChange={(e) => setRefBusca(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLineaPorReferencia(); } }}
                />
                <Button size="sm" onClick={addLineaPorReferencia} disabled={refBuscando || !refBusca.trim()} className="bg-blue-600 hover:bg-blue-700 text-white gap-1">
                  {refBuscando ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}Buscar
                </Button>
              </div>
              {refMsg && <p className="text-xs px-1 text-gray-600">{refMsg}</p>}
              {refOpciones.length > 0 && (
                <div className="flex flex-col gap-1">
                  {refOpciones.map((o, k) => (
                    <button key={k} type="button" onClick={() => ponerLineaDeReferencia(o)} className="text-left text-xs border rounded-md px-2 py-1 hover:bg-blue-50 flex justify-between gap-2">
                      <span className="truncate">{o.ref && <span className="text-gray-500">[{o.ref}] </span>}{o.descripcion} <span className="text-gray-400">· {o.proveedor || o.origen}</span></span>
                      <b className="text-green-700 flex-shrink-0">{Number(o.precio).toFixed(2)} €</b>
                    </button>
                  ))}
                </div>
              )}
              {refNoEncontrada && (
                <Button size="sm" variant="outline" className="text-xs border-amber-300 text-amber-800" onClick={() => setArticuloNuevo({ indice: -1, inicial: { reference: refNoEncontrada } })}>
                  Guardar «{refNoEncontrada}» en una tarifa o en Mi base de datos
                </Button>
              )}
              <div className="hidden md:grid grid-cols-12 gap-1 text-[10px] text-gray-400 px-1">
                <span className="col-span-5">Descripción</span>
                <span className="col-span-2">Cant.</span>
                <span className="col-span-2">€/ud</span>
                <span className="col-span-1">Dto%</span>
                <span className="col-span-1 text-right">Total</span>
                <span className="col-span-1"></span>
              </div>
              {form.items.map((item, i) =>
              <div key={item._id ?? i} className="grid grid-cols-12 gap-1 items-center">
                   <div className="col-span-5" onBlur={() => setTimeout(() => comprobarLinea(item), 250)}>
                    <MaterialAutocomplete
                      value={item.description}
                      onChange={(v) => handleItemChange(i, 'description', v)}
                      onSelectItem={(sel) => {
                        setForm((prev) => {
                          const newItems = prev.items.map((it, idx) => idx === i
                            ? { ...it, description: sel.description, unit_price: sel.unit_price || it.unit_price }
                            : it);
                          return { ...prev, ...recalculate(newItems, prev.iva_rate) };
                        });
                      }}
                    />
                  </div>
                
                   <input
                  className="col-span-2 text-xs h-8 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                  inputMode="decimal" placeholder="Cant."
                  value={getItemDisplayValue(i, 'quantity', item.quantity)}
                  onChange={(e) => handleItemLocalChange(i, 'quantity', e.target.value)}
                  onBlur={() => handleItemBlur(i, 'quantity')} />
                   <input
                  className="col-span-2 text-xs h-8 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                  inputMode="decimal" placeholder="Precio"
                  value={getItemDisplayValue(i, 'unit_price', item.unit_price)}
                  onChange={(e) => handleItemLocalChange(i, 'unit_price', e.target.value)}
                  onBlur={() => handleItemBlur(i, 'unit_price')} />
                   <input
                  className="col-span-1 text-xs h-8 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                  inputMode="decimal" placeholder="Dto%"
                  value={getItemDisplayValue(i, 'discount', item.discount || 0)}
                  onChange={(e) => handleItemLocalChange(i, 'discount', e.target.value)}
                  onBlur={() => handleItemBlur(i, 'discount')} />
                   <span className="col-span-1 text-xs text-right font-medium text-green-700">{item.total?.toFixed(2)}</span>
                   <button className="col-span-1 text-red-400 hover:text-red-600 text-lg leading-none text-center" onClick={() => removeItem(i)}>×</button>
                   <input className="col-span-5 text-[11px] h-7 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Referencia del artículo"
                     value={item.reference || ''} onChange={(e) => handleItemChange(i, 'reference', e.target.value)} />
                   <input className="col-span-2 text-[11px] h-7 border border-input rounded-md px-2 focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Plazo (días)" inputMode="numeric"
                     value={item.delivery_days ?? ''} onChange={(e) => handleItemChange(i, 'delivery_days', e.target.value === '' ? null : e.target.value)} />
                   <select className="col-span-3 text-[11px] h-7 border border-input rounded-md px-1 bg-white focus:outline-none focus:ring-1 focus:ring-ring" title="IVA de esta línea" data-prueba="iva-linea"
                     value={modoDeLinea(item)} onChange={(e) => handleItemChange(i, 'iva_modo', e.target.value)}>
                     {Object.entries(MODOS_IVA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                   </select>
                   <span className="col-span-2 text-[10px] text-gray-400 truncate">{item.supplier_name ? `Precio de ${item.supplier_name}` : ''}</span>
                   {avisosLinea[item._id]?.tipo === 'nuevo' && !avisosLinea[item._id]?.descartado && String(item.description || '').trim().length >= 4 && (
                     <div className="col-span-12 flex flex-wrap items-center gap-2 text-[11px] bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
                       <span className="text-amber-800">Este artículo no está en Mi base de datos.</span>
                       <button type="button" className="text-blue-700 underline" onClick={() => setArticuloNuevo({ indice: i, inicial: { description: item.description, reference: item.reference, unit_price: item.unit_price, delivery_days: item.delivery_days } })}>Guardarlo…</button>
                       <button type="button" className="text-gray-400 underline" onClick={() => setAvisosLinea((p) => ({ ...p, [item._id]: { descartado: true } }))}>No</button>
                     </div>
                   )}
                   {avisosLinea[item._id]?.tipo === 'existe' && (
                     <div className="col-span-12 flex flex-wrap items-center gap-2 text-[11px] bg-green-50 border border-green-200 rounded-md px-2 py-1">
                       <span className="text-green-800">En tu base de datos: «{avisosLinea[item._id].articulo.description}» — {Number(avisosLinea[item._id].articulo.unit_price).toFixed(2)} €{avisosLinea[item._id].articulo.supplier_name ? ` (${avisosLinea[item._id].articulo.supplier_name})` : ''}</span>
                       <button type="button" className="text-blue-700 underline" onClick={() => {
                         const a = avisosLinea[item._id].articulo;
                         setForm((prev) => {
                           const newItems = prev.items.map((it, idx) => idx === i ? { ...it, unit_price: a.unit_price, reference: it.reference || a.reference || a.supplier_ref || '', delivery_days: it.delivery_days ?? a.delivery_days ?? null, supplier_name: a.supplier_name || '' } : it);
                           return { ...prev, ...recalculate(newItems, prev.iva_rate) };
                         });
                         setAvisosLinea((p) => ({ ...p, [item._id]: { descartado: true } }));
                       }}>Usar su precio</button>
                       <button type="button" className="text-gray-400 underline" onClick={() => setAvisosLinea((p) => ({ ...p, [item._id]: { descartado: true } }))}>No</button>
                     </div>
                   )}
                 </div>
              )}
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={addItem}><Plus className="w-3 h-3 mr-1" />Línea</Button>
                <Button size="sm" variant="outline" onClick={() => setDespAbierto(true)} data-prueba="abrir-desplazamiento"
                  className="border-teal-300 text-teal-700 gap-1"><Car className="w-3 h-3" />Desplazamiento y dietas</Button>
                <Button size="sm" variant="outline" onClick={() => setImportarAbierto(true)} data-prueba="importar-fichero"
                  className="border-blue-300 text-blue-700 gap-1"><FileUp className="w-3 h-3" />Importar de fichero</Button>
                {/* Carga de gas: el gas, los kilos, el precio y el impuesto,
                    con la normativa en observaciones. */}
                <Button size="sm" variant="outline" onClick={() => setCargaGasAbierta(true)}
                  data-prueba="abrir-carga-gas" className="border-sky-300 text-sky-700">
                  <Snowflake className="w-3 h-3 mr-1" />Carga de gas
                </Button>
                <BuscarEnProveedores onSelect={(a) => ponerLineaDeReferencia({ ...a, descripcion: a.nombre })} />
                <PriceItemSelector onSelect={(item) => {
                  setForm((prev) => {
                    const newItems = [...prev.items, { _id: ++_itemId, description: item.description, quantity: item.quantity || 1, unit_price: item.unit_price, discount: 0, total: item.unit_price }];
                    return { ...prev, ...recalculate(newItems, prev.iva_rate) };
                  });
                }} />
                {lineTemplates.length > 0 && (
                  <div className="relative">
                    <Button size="sm" variant="outline" className="text-purple-600 border-purple-200 hover:bg-purple-50 gap-1"
                      onClick={() => setShowLineTemplates(v => !v)}>
                      <Layers className="w-3 h-3" />Plantillas
                      {lineTemplates.filter(lt => lt.doc_type === 'todos' || lt.doc_type === form.doc_type).length > 0 && (
                        <span className="bg-purple-600 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                          {lineTemplates.filter(lt => lt.doc_type === 'todos' || lt.doc_type === form.doc_type).length}
                        </span>
                      )}
                    </Button>
                    {showLineTemplates && (
                      <div className="absolute z-50 top-full left-0 mt-1 bg-white border rounded-xl shadow-2xl min-w-64 max-h-80 overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b px-3 py-2 flex items-center justify-between">
                          <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-purple-500" />
                            Cargar plantilla de líneas
                          </p>
                          <button onClick={() => setShowLineTemplates(false)} className="text-gray-400 hover:text-gray-600">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {lineTemplates.filter(lt => lt.doc_type === 'todos' || lt.doc_type === form.doc_type).length === 0 ? (
                          <p className="text-xs text-gray-400 text-center py-6">No hay plantillas para este tipo de documento</p>
                        ) : (
                          lineTemplates
                            .filter(lt => lt.doc_type === 'todos' || lt.doc_type === form.doc_type)
                            .map(lt => {
                              const subtotal = (lt.items || []).reduce((s, it) => s + (it.quantity || 0) * (it.unit_price || 0) * (1 - (it.discount || 0) / 100), 0);
                              return (
                                <button key={lt.id} className="w-full text-left px-3 py-2.5 hover:bg-purple-50 border-b last:border-0 group transition-colors"
                                  onClick={() => {
                                    const newItems = (lt.items || []).map((it) => ({ _id: ++_itemId, ...it }));
                                    setForm(prev => {
                                      const merged = [...prev.items, ...newItems];
                                      return { ...prev, ...recalculate(merged, prev.iva_rate), observations: lt.notes_template ? (prev.observations ? prev.observations + '\n' + lt.notes_template : lt.notes_template) : prev.observations };
                                    });
                                    setShowLineTemplates(false);
                                  }}>
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-purple-700 text-sm group-hover:text-purple-800">{lt.name}</p>
                                      <p className="text-[10px] text-gray-400 mt-0.5">{lt.items?.length || 0} líneas · {lt.doc_type === 'todos' ? 'Todos los tipos' : lt.doc_type}</p>
                                      {lt.items?.slice(0, 2).map((it, i) => (
                                        <p key={i} className="text-[10px] text-gray-500 truncate">· {it.description}</p>
                                      ))}
                                    </div>
                                    <span className="text-xs font-bold text-green-700 shrink-0">~{subtotal.toFixed(0)} €</span>
                                  </div>
                                </button>
                              );
                            })
                        )}
                        <div className="sticky bottom-0 bg-gray-50 border-t px-3 py-1.5">
                          <p className="text-[10px] text-gray-400">Las líneas se añaden al documento actual</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <AdvancedPriceSearch onSelect={(item) => {
                  setForm((prev) => {
                    const newItems = [...prev.items, { _id: ++_itemId, description: item.description, quantity: 1, unit_price: item.unit_price, discount: 0, total: item.unit_price }];
                    return { ...prev, ...recalculate(newItems, prev.iva_rate) };
                  });
                }} triggerLabel="Buscar precio BD" />
                <Button size="sm" variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50" onClick={() => setSupplierSearchOpen(true)}>
                  <ShoppingCart className="w-3 h-3 mr-1" />Buscar en distribuidor
                </Button>
              </div>
            </div>

            <TuberiasEquiposPanel equipos={equiposTuberia} propios={propiosCache || []}
              onAnadir={(lineas, _item, key) => { alImportar(lineas); resolverTuberia(key); }} onDescartar={resolverTuberia}
              onFichaGuardada={(f) => setFichasMaq((p) => [...(p || []).filter((x) => x.id !== f.id), f])} />

            <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg space-y-1 text-sm">
              <div className="flex justify-between text-gray-600"><span>{form.items?.some((i) => modoDeLinea(i) !== 'aparte') ? 'Base imponible:' : 'Subtotal:'}</span><span>{form.subtotal?.toFixed(2)} €</span></div>
              <div className="flex justify-between text-gray-600"><span>IVA ({form.iva_rate}%):</span><span>{form.iva_amount?.toFixed(2)} €</span></div>
              <div className="flex justify-between font-bold text-lg text-blue-800"><span>TOTAL:</span><span>{form.total?.toFixed(2)} €</span></div>
            </div>

            {/* Observaciones - siempre visible */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-600">Observaciones del documento</label>
              <textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Añade aquí cualquier aclaración o nota sobre este documento..." value={form.observations || ''} onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, observations: v }));}} rows={3} />
            </div>

            <button className="text-xs text-gray-500 flex items-center gap-1" onClick={() => setShowAdvanced((v) => !v)}>
              {showAdvanced ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              Condiciones de pago y normativa
            </button>
            {showAdvanced &&
            <div className="space-y-2">
                <textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-y focus:outline-none focus:ring-1 focus:ring-ring" placeholder="Condiciones de pago" value={form.payment_terms || ''} onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, payment_terms: v }));}} rows={4} />
                {form.normative_references &&
              <div className="bg-blue-50 p-3 rounded-lg text-xs">
                    <p className="font-medium text-blue-700 mb-1">Normativa aplicable:</p>
                    <textarea className="w-full border border-input rounded-md px-3 py-2 text-xs resize-y focus:outline-none focus:ring-1 focus:ring-ring" value={form.normative_references || ''} onChange={(e) => {const v = e.target.value;setForm((p) => ({ ...p, normative_references: v }));}} rows={2} />
                  </div>
              }
              </div>
            }

            <div className="pt-2 border-t mt-2 space-y-2">
              {saveError && (
                <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span className="flex-1">No se pudo guardar: {saveError}. Revisa los datos e inténtalo de nuevo.</span>
                </div>
              )}
              <Button onClick={handleSave} disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700 gap-2 h-11 text-base font-semibold">
                <Save className="w-4 h-4" />
                {saving ? 'Guardando...' : editing ? '💾 Actualizar documento' : '💾 Guardar documento'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ActualizarBaseDialog diferencias={difBase} onClose={() => setDifBase(null)} onDone={() => setPropiosCache(null)} />
      <ImportarPresupuestoDialog open={importarAbierto} onClose={() => setImportarAbierto(false)} onAdd={alImportar} />
      <ArticuloNuevoDialog
        open={!!articuloNuevo}
        inicial={articuloNuevo?.inicial}
        onClose={() => setArticuloNuevo(null)}
        onSaved={(it) => { if (articuloNuevo?.indice === -1) ponerLineaDeReferencia({ proveedor: it.supplier_name, ref: it.reference, descripcion: it.description, precio: it.unit_price, plazo: it.delivery_days }); setPropiosCache((c) => (c ? [...c, it] : c)); setAvisosLinea((p) => { const n = { ...p }; const linea = form.items[articuloNuevo?.indice]; if (linea) n[linea._id] = { descartado: true }; return n; }); }}
      />
      <DialogoDesplazamiento open={despAbierto} onClose={() => setDespAbierto(false)} config={despCfg} direccion={form.contact_address}
        horasTrabajo={estimarHorasTrabajo(form.items)} inicial={form.desplazamiento || null} onAplicar={aplicarDesplazamiento} onConfigGuardada={(c) => setDespCfg(configDesplazamiento(c))} />
      <SupplierProductSearch open={supplierSearchOpen} onClose={() => setSupplierSearchOpen(false)} onAddItem={addItemFromSupplier} />

      {/* La carga de gas añade sus líneas y deja la normativa en observaciones:
          es lo que pide un cliente cuando ve una línea de impuesto. */}
      <CargaDeGas
        abierto={cargaGasAbierta}
        onCerrar={() => setCargaGasAbierta(false)}
        onAnadir={(r) => setForm((prev) => {
          const nuevas = [...prev.items, ...r.lineas.map((l) => ({ ...l, _id: ++_itemId }))];
          return {
            ...prev,
            ...recalculate(nuevas, prev.iva_rate),
            observations: prev.observations
              ? `${prev.observations}\n\n${r.observaciones}`
              : r.observaciones,
          };
        })}
      />

      {/* ===== PREVIEW ===== */}
      <Dialog open={!!previewDoc} onOpenChange={() => {}}>
        <DialogContent className="max-w-5xl w-[98vw] max-h-[98vh] overflow-y-auto p-3 sm:p-6" onVolver={() => setPreviewDoc(null)} textoVolver="Volver a documentos" onPointerDownOutside={e => e.preventDefault()} onInteractOutside={e => e.preventDefault()}>
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="capitalize">{previewDoc?.doc_type} {previewDoc?.doc_number}</DialogTitle>
              <button className="text-gray-400 hover:text-gray-700 p-1 rounded" onClick={() => setPreviewDoc(null)}>✕</button>
            </div>
          </DialogHeader>
          {previewDoc &&
          <>
              <div ref={printRef} className="bg-white">
                <CompanyHeader className="mb-4 pb-4 border-b" />
                <div className="space-y-4 p-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h2 className="text-xl font-bold uppercase tracking-wide">{previewDoc.doc_type}</h2>
                      <p className="text-sm text-gray-500">Nº: {previewDoc.doc_number}</p>
                      {previewDoc.doc_reference && <p className="text-sm text-gray-500">Ref.: <strong>{previewDoc.doc_reference}</strong></p>}
                    </div>
                    <div className="text-right text-sm text-gray-600">
                      <p>Fecha: <strong>{previewDoc.date}</strong></p>
                      {previewDoc.due_date && <p>Vencimiento: {previewDoc.due_date}</p>}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded text-sm border-l-4 border-blue-500">
                    <p className="font-bold">{previewDoc.contact_name || 'Sin cliente'}</p>
                    {previewDoc.contact_nif && <p className="text-gray-500">NIF: {previewDoc.contact_nif}</p>}
                    {previewDoc.contact_address && <p className="text-gray-500">{previewDoc.contact_address}</p>}
                  </div>
                  <div className="overflow-x-auto -mx-1">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-gray-800 text-white">
                        <th className="text-left p-2 w-full">Descripción</th>
                        <th className="p-2 text-center whitespace-nowrap">Cant.</th>
                        <th className="p-2 text-right whitespace-nowrap">P.Unit.</th>
                        {previewDoc.items?.some((i) => i.discount > 0) && <th className="p-2 text-right whitespace-nowrap">Dto%</th>}
                        <th className="p-2 text-right whitespace-nowrap">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewDoc.items?.map((item, i) =>
                    <tr key={i} className={`border-b ${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                          <td className="p-2">{item.description}{etiquetaIva(item) && <span className="ml-1.5 text-[10px] rounded bg-amber-100 text-amber-800 px-1 py-0.5 whitespace-nowrap">{etiquetaIva(item)}</span>}</td>
                          <td className="p-2 text-center whitespace-nowrap">{item.quantity}</td>
                          <td className="p-2 text-right whitespace-nowrap">{item.unit_price?.toFixed(2)} €</td>
                          {previewDoc.items?.some((i) => i.discount > 0) && <td className="p-2 text-right whitespace-nowrap text-orange-600">{item.discount > 0 ? `${item.discount}%` : '-'}</td>}
                          <td className="p-2 text-right whitespace-nowrap font-medium">{item.total?.toFixed(2)} €</td>
                        </tr>
                    )}
                    </tbody>
                  </table>
                  </div>
                  <div className="text-right space-y-1 text-sm border-t pt-3">
                    <p className="text-gray-600">{previewDoc.items?.some((i) => modoDeLinea(i) !== 'aparte') ? 'Base imponible' : 'Subtotal'}: <strong>{previewDoc.subtotal?.toFixed(2)} €</strong></p>
                    <p className="text-gray-600">IVA ({previewDoc.iva_rate}%): <strong>{previewDoc.iva_amount?.toFixed(2)} €</strong></p>
                    <p className="font-bold text-xl text-gray-900">TOTAL: {previewDoc.total?.toFixed(2)} €</p>
                  </div>
                  {previewDoc.observations && <div className="bg-gray-50 p-3 rounded text-xs text-gray-600 whitespace-pre-wrap"><strong>Observaciones:</strong> {previewDoc.observations}</div>}
                  {previewDoc.payment_terms && <p className="text-xs text-gray-500 whitespace-pre-wrap border-t pt-2">{previewDoc.payment_terms}</p>}
                  {previewDoc.normative_references && <p className="text-xs text-blue-600 border-t pt-2">Normativa: {previewDoc.normative_references}</p>}

                  {/* Firma digital del cliente */}
                  <div className="mt-4 pt-4 border-t">
                    {previewDoc.signature_history && previewDoc.signature_history.length > 0 && (
                      <div className="mb-4 space-y-2">
                        <h4 className="font-bold text-sm text-gray-700 flex items-center gap-2">
                          📋 Historial de firmas ({previewDoc.signature_history.length})
                        </h4>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {previewDoc.signature_history.map((item, idx) => {
                            const isChangeOfOpinion = idx > 0;
                            const isAccepted = item.action === 'aceptar';
                            const bgColor = isChangeOfOpinion ? 'bg-orange-50 border-l-4 border-l-orange-500' : isAccepted ? 'bg-green-50 border-l-4 border-l-green-500' : 'bg-red-50 border-l-4 border-l-red-500';
                            const textColor = isChangeOfOpinion ? 'text-orange-700' : isAccepted ? 'text-green-700' : 'text-red-700';
                            const label = isChangeOfOpinion ? (isAccepted ? 'CAMBIO → ACEPTADO' : 'CAMBIO → RECHAZADO') : (isAccepted ? 'ACEPTADO' : 'RECHAZADO');
                            return (
                              <div key={idx} className={`${bgColor} rounded p-3`}>
                                <div className="flex items-center gap-2 mb-2">
                                  {isAccepted ? <CheckCircle className="w-4 h-4 text-green-600" /> : <XCircle className="w-4 h-4 text-red-600" />}
                                  <span className={`font-bold text-sm ${textColor}`}>{label}</span>
                                  <span className="text-xs text-gray-500 ml-auto">🕐 {item.datetime}</span>
                                </div>
                                {item.signature_url && (
                                  <img src={item.signature_url} alt={`Firma ${label}`} className="max-h-16 rounded border border-gray-300 bg-white p-1" />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {previewDoc.signature_client ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-sm font-semibold text-green-700">Firmado por el cliente</span>
                          <span className="text-xs text-gray-400">· {previewDoc.contact_name}</span>
                        </div>
                        <div className="border border-green-200 rounded-lg bg-green-50 p-3">
                          <img src={previewDoc.signature_client} alt="Firma cliente" className="max-h-20 rounded border border-gray-200 bg-white" />
                          {previewDoc.sign_datetime && (
                            <p className="text-[10px] text-gray-500 font-mono mt-1 text-center">🕐 Firmado: {previewDoc.sign_datetime}</p>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">Esta firma puede imprimirse con el documento exportando el PDF.</p>
                        <EnviarCopiaFirmada
                          doc={previewDoc}
                          empresa={company}
                          tipo="documento"
                          email={contacts.find(x => x.id === previewDoc.contact_id)?.email}
                          telefono={contacts.find(x => x.id === previewDoc.contact_id)?.phone}
                        />
                      </div>
                    ) : (
                      <SignatureCanvas
                        label="✍️ Conformidad del cliente"
                        value={previewDoc.signature_client}
                        existingDatetime={previewDoc.sign_datetime || null}
                        onSave={async (dataUrl, signDt) => {
                          // Guardamos el dataURL directamente en el campo de la
                          // firma (es una imagen pequeña JPEG). Así evitamos la
                          // subida a la nube (que falla si no hay créditos de
                          // integración o red) y la firma queda siempre guardada.
                          const updateData = { signature_client: dataUrl, sign_datetime: signDt };
                          await base44.entities.Invoice.update(previewDoc.id, updateData);
                          const updated = { ...previewDoc, ...updateData };
                          setPreviewDoc(updated);
                          setDocs(prev => prev.map(d => d.id === previewDoc.id ? updated : d));
                          // La copia firmada NO se manda por el servidor.
                          //
                          // Ese correo lo mandaba una función de Base44 y gasta
                          // créditos: cuando se acababan, saltaba un cartel rojo
                          // con el cliente delante y encima se quedaba sin copia.
                          // Ahora se manda desde el propio aparato —WhatsApp o el
                          // correo del móvil, con el enlace donde el cliente puede
                          // imprimirlo o guardarlo en PDF— con los botones que
                          // salen aquí debajo en cuanto queda firmado.
                          toast({
                            title: 'Firma guardada',
                            description: 'Abajo tienes los botones para mandarle su copia al cliente.',
                            duration: 3000,
                          });
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>
              {/* Bloque enviar enlace de firma para presupuestos */}
              {previewDoc?.doc_type === 'presupuesto' && (
                <div className="mt-3 pt-3 border-t no-print space-y-3">
                  {(previewDoc.signature_client || previewDoc.status === 'enviado') && (
                    <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-700">
                        <strong>Aviso:</strong> Este presupuesto ya fue enviado anteriormente. El enlace es únicamente para que el cliente lo <strong>acepte o rechace digitalmente</strong> y quede constancia firmada con fecha y hora.
                      </p>
                    </div>
                  )}
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => sendSignLink(previewDoc, 'whatsapp')}>
                      <Send className="w-3.5 h-3.5 mr-1" />Enviar enlace firma (WhatsApp)
                    </Button>
                    <Button size="sm" variant="outline" className="text-blue-700 border-blue-200 hover:bg-blue-50" onClick={() => sendSignLink(previewDoc, 'email')}>
                      <Mail className="w-3.5 h-3.5 mr-1" />Enviar enlace firma (Email)
                    </Button>
                    <Button size="sm" variant="outline" className="text-gray-500" onClick={() => { const l = getSignLink(previewDoc); if (!l) { toast({ title: 'Falta la dirección pública', description: AVISO_SIN_DIRECCION, variant: 'destructive', duration: 8000 }); return; } navigator.clipboard.writeText(l); toast({ title: 'Enlace copiado', duration: 2000 }); }}>
                      <Link className="w-3.5 h-3.5 mr-1" />Copiar enlace
                    </Button>
                  </div>

                  {previewDoc.signature_history && previewDoc.signature_history.length > 0 && (
                    <div className="flex gap-2 flex-wrap pt-2 border-t">
                      <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => sendChangeOpinionLink(previewDoc, 'whatsapp')}>
                        <MessageCircle className="w-3.5 h-3.5 mr-1" />Cambio de opinión (WhatsApp)
                      </Button>
                      <Button size="sm" variant="outline" className="text-yellow-700 border-yellow-200 hover:bg-yellow-50" onClick={() => sendChangeOpinionLink(previewDoc, 'email')}>
                        <Mail className="w-3.5 h-3.5 mr-1" />Cambio de opinión (Email)
                      </Button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-2 mt-3 pt-3 border-t flex-wrap no-print">
                <MaterialsExportButton
                  items={previewDoc.items || []}
                  title={`${previewDoc.doc_type?.toUpperCase()} ${previewDoc.doc_number} — ${previewDoc.contact_name}`}
                />
                <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white font-semibold" onClick={() => exportPDF(previewDoc)}>
                  <FileDown className="w-4 h-4 mr-1" />Exportar PDF
                </Button>
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="w-4 h-4 mr-1" />Imprimir
                </Button>
                <Button variant="outline" size="sm" onClick={() => {setPreviewDoc(null);handleEdit(previewDoc);}}>
                  <Edit className="w-4 h-4 mr-1" />Editar
                </Button>
                <Button variant="outline" size="sm" className="text-green-700" onClick={() => enviarWhatsAppPDF(previewDoc, true)}>
                  <Phone className="w-4 h-4 mr-1" />WhatsApp
                </Button>
                <Button variant="outline" size="sm" className="text-blue-700" onClick={() => sendEmail(previewDoc)}>
                  <Mail className="w-4 h-4 mr-1" />Email
                </Button>
                <Button variant="outline" size="sm" onClick={() => {setPreviewDoc(null);handleDuplicate(previewDoc);}}>
                  <Copy className="w-4 h-4 mr-1" />Duplicar
                </Button>
              </div>
              {/* Ajustes de impresión / PDF (cuadrar en A4) */}
              <div className="mt-3 border-t pt-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">🖨️ Ajuste de impresión / PDF (A4)</p>
                <div className="flex items-center gap-4 flex-wrap text-xs">
                  <label className="flex items-center gap-2">
                    Margen: <b>{pdfMargin} mm</b>
                    <input type="range" min="3" max="25" value={pdfMargin}
                      onChange={(e) => { const v = parseInt(e.target.value); setPdfMargin(v); try { localStorage.setItem('gpt_pdf_margin', String(v)); } catch {} }} />
                  </label>
                  <label className="flex items-center gap-2">
                    Escala: <b>{pdfScale}%</b>
                    <input type="range" min="60" max="130" step="5" value={pdfScale}
                      onChange={(e) => { const v = parseInt(e.target.value); setPdfScale(v); try { localStorage.setItem('gpt_pdf_scale', String(v)); } catch {} }} />
                  </label>
                  <Button size="sm" variant="outline" className="text-xs"
                    onClick={() => { setPdfMargin(10); setPdfScale(100); try { localStorage.setItem('gpt_pdf_margin','10'); localStorage.setItem('gpt_pdf_scale','100'); } catch {} }}>
                    Ajustar a A4 (por defecto)
                  </Button>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">Si el documento se sale o queda pequeño en tu impresora, ajusta margen y escala y vuelve a Exportar PDF/Imprimir.</p>
              </div>

              {/* Verificación del documento (QR): caducidad configurable */}
              <div className="mt-3 border-t pt-3">
                <p className="text-xs font-semibold text-gray-600 mb-1">🔐 Verificación por QR (validez del enlace)</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {[['90 días', 90], ['6 meses', 182], ['1 año', 365], ['Sin caducidad', 0]].map(([lbl, dias]) => (
                    <Button key={lbl} size="sm" variant="outline" className="text-xs"
                      onClick={async () => {
                        const exp = dias > 0 ? new Date(Date.now() + dias * 86400000).toISOString() : null;
                        await base44.entities.Invoice.update(previewDoc.id, { verify_enabled: true, verify_expires: exp });
                        setPreviewDoc({ ...previewDoc, verify_enabled: true, verify_expires: exp });
                        setDocs(docs.map(d => d.id === previewDoc.id ? { ...d, verify_enabled: true, verify_expires: exp } : d));
                      }}>{lbl}</Button>
                  ))}
                  <span className="text-[11px] text-gray-500">
                    {previewDoc.verify_expires ? `Válido hasta ${new Date(previewDoc.verify_expires).toLocaleDateString('es-ES')}` : 'Sin caducidad'}
                  </span>
                </div>
                <p className="text-[10px] text-gray-400 mt-1">El QR va en el PDF y abre la página de verificación. Si editas el documento, la verificación se actualiza sola.</p>
                {/* Poder VER la página, no solo configurarla a ciegas. Antes no
                    había manera de comprobar qué le sale al cliente al escanear. */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm" variant="outline" className="text-xs gap-1"
                    data-prueba="ver-verificacion"
                    onClick={() => {
                      const base = direccionPublica(company);
                      if (!base) {
                        alert('Falta la dirección pública del programa.\n\n'
                          + 'Ponla en Configuración → Impresión → Verificación de documentos. '
                          + 'Sin ella el QR se genera con la dirección de este aparato '
                          + '(en el móvil, "localhost"), y al cliente no le abre nada.');
                        return;
                      }
                      window.open(`${base}/verificar-documento?id=${previewDoc.id}`, '_blank', 'noopener');
                    }}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Ver lo que verá quien escanee el QR
                  </Button>
                  <span className="text-[10px] text-gray-400">
                    Se configura en Configuración → Impresión → Verificación de documentos.
                  </span>
                </div>
              </div>
            </>
          }
        </DialogContent>
      </Dialog>

      {/* ===== LISTA ===== */}
      <div className="space-y-2">
        {filtered.length === 0 &&
        <div className="text-center py-12 text-gray-400">
            <FileText className="w-12 h-12 mx-auto mb-2 opacity-30" />
            <p>No hay documentos</p>
          </div>
        }
        {filtered.map((doc) => {
          const StatusIcon = STATUS_ICONS[doc.status] || FileText;
          const isPresupuesto = doc.doc_type === 'presupuesto';
          const isAceptado = isPresupuesto && doc.signature_client && doc.status !== 'cancelado';
          const isRechazado = isPresupuesto && doc.status === 'cancelado' && doc.signature_client;
          return (
            <Card key={doc.id} className={`hover:shadow-md transition-shadow cursor-pointer group ${isAceptado ? 'border-green-300 bg-green-50/30' : isRechazado ? 'border-red-300 bg-red-50/30' : ''}`} onClick={() => setPreviewDoc(doc)}>
              {/* En móvil la tarjeta va en dos filas (datos arriba, importe y
                  acciones abajo). En una sola fila, el bloque de botones no
                  encoge y aplastaba el número y el cliente hasta dejar solo
                  el precio a la vista. */}
              <CardContent className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-3 w-full sm:w-auto sm:flex-1 min-w-0" data-prueba="datos-documento-lista">
                  <div className={`p-2 rounded-lg flex-shrink-0 ${isAceptado ? 'bg-green-100' : isRechazado ? 'bg-red-100' : doc.doc_type === 'factura' ? 'bg-violet-100' : doc.doc_type === 'presupuesto' ? 'bg-blue-100' : 'bg-green-100'}`}>
                    <FileText className={`w-4 h-4 ${isAceptado ? 'text-green-600' : isRechazado ? 'text-red-500' : doc.doc_type === 'factura' ? 'text-violet-600' : doc.doc_type === 'presupuesto' ? 'text-blue-600' : 'text-green-600'}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-lg font-extrabold capitalize truncate">{doc.doc_type} {doc.doc_number}</p>
                      {doc.doc_reference && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 max-w-[60%] truncate" data-prueba="referencia-en-lista" title={doc.doc_reference}>Ref.: {doc.doc_reference}</span>}
                      {isAceptado && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200 flex-shrink-0">✅ ACEPTADO</span>}
                      {isRechazado && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600 border border-red-200 flex-shrink-0">❌ RECHAZADO</span>}
                    </div>
                    <p className="text-gray-700 sm:text-gray-500 text-sm font-medium sm:font-normal break-words sm:truncate" data-prueba="cliente-en-lista">{doc.contact_name || 'Sin cliente'} · {doc.date} {doc.work_type && doc.work_type !== 'otro' ? `· ${doc.work_type}` : ''}</p>
                    {/* La decisión del cliente, con su fecha y su hora, en la
                        propia lista: para verlo de un vistazo sin abrir nada
                        ni tener que buscarlo en el correo. */}
                    {(isAceptado || isRechazado) && (
                      <p
                        className={`text-xs font-semibold ${isAceptado ? 'text-green-700' : 'text-red-600'}`}
                        data-prueba="firma-en-lista"
                      >
                        {isAceptado ? '✅ Aceptado' : '❌ Rechazado'} y firmado
                        {doc.sign_datetime ? ` el ${doc.sign_datetime}` : ''}
                        {doc.signature_history?.length > 1
                          ? ` · cambió de opinión ${doc.signature_history.length - 1} ${doc.signature_history.length - 1 === 1 ? 'vez' : 'veces'}`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto sm:flex-shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0" onClick={(e) => e.stopPropagation()}>
                  <span className="text-base font-extrabold mr-auto sm:mr-0">{doc.total?.toFixed(2)} €</span>
                  {/* Botón grande para abrir el documento en el móvil */}
                  <button onClick={(e) => { e.stopPropagation(); setPreviewDoc(doc); }} className="sm:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-blue-600 text-white text-sm font-semibold" data-prueba="ver-documento-movil" title="Ver documento"><Eye className="w-4 h-4" /> Ver</button>
                  <Select value={doc.status} onValueChange={(v) => handleStatusChange(doc, v)}>
                    <SelectTrigger className="bg-blue-100 text-blue-700 px-3 py-2 text-base rounded-md flex items-center justify-between whitespace-nowrap border-input shadow-sm ring-offset-background data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 h-6 w-24 border-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((s) => <SelectItem key={s} value={s} className="text-xs capitalize">{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {/* Acciones rápidas SIEMPRE visibles: enviar / imprimir / PDF */}
                  <button onClick={(e) => { e.stopPropagation(); enviarWhatsAppPDF(doc, true); }} disabled={enviandoWaPdf} className="text-green-600 hover:text-green-800 p-1 disabled:opacity-40" title="Enviar por WhatsApp (enlace al PDF)"><MessageCircle className="w-4 h-4" /></button>
                  <button onClick={(e) => { e.stopPropagation(); enviarWhatsAppPDF(doc); }} disabled={enviandoWaPdf} className="text-emerald-600 hover:text-emerald-800 p-1 disabled:opacity-40" title="Enviar el PDF por WhatsApp"><FileDown className="w-4 h-4" /></button>
                  <button onClick={(e) => { e.stopPropagation(); sendEmail(doc); }} className="text-blue-600 hover:text-blue-800 p-1" title="Enviar por Email"><Mail className="w-4 h-4" /></button>
                  <button onClick={(e) => { e.stopPropagation(); exportPDF(doc); }} className="text-red-600 hover:text-red-800 p-1" title="Imprimir o guardar en PDF"><Printer className="w-4 h-4" /></button>
                  {isPresupuesto && (
                    <button onClick={(e) => { e.stopPropagation(); sendSignLink(doc, 'whatsapp'); }} className="text-emerald-500 hover:text-emerald-700 p-1" title="Enviar enlace de firma (aceptar/rechazar)"><Send className="w-4 h-4" /></button>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); handleEdit(doc); }} className="text-gray-400 hover:text-blue-600 p-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" title="Editar"><Edit className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDuplicate(doc)} className="text-gray-400 hover:text-blue-600 p-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity" title="Duplicar"><Copy className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(doc.id)} className="text-red-300 hover:text-red-500 p-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </CardContent>
            </Card>);

        })}
      </div>
    </div>);

}