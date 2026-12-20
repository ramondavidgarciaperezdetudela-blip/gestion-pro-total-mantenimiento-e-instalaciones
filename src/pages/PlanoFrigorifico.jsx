import { cambiarLargoPared } from '@/lib/planoParedes';
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Plus, Save, Sparkles, FileDown, Link2, Trash2, Mail, Spline, AlertTriangle, Grid3x3, Ruler, Eye, EyeOff, ShieldCheck, Maximize2, Minimize2, Eraser, Table2, Box, ZoomIn, Wand2, Move, FileUp, PanelTopClose, PanelTopOpen } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import BuscadorCliente from '@/components/BuscadorCliente';
import { getNextAvailableNumber } from '@/components/autoNumber';
import PlanoCanvas from '@/components/plano_frigorifico/PlanoCanvas';
import PlanoPaleta from '@/components/plano_frigorifico/PlanoPaleta';
import PlanoEquipoDetalles from '@/components/plano_frigorifico/PlanoEquipoDetalles';
import { construirPDF, exportarPDF, imprimirPlano, exportarCAD } from '@/components/plano_frigorifico/PlanoExporter';
import DialogoExportarPlano from '@/components/plano_frigorifico/DialogoExportarPlano';
import DistanciasEquipo from '@/components/plano_frigorifico/DistanciasEquipo';
import PlanoListaElementos from '@/components/plano_frigorifico/PlanoListaElementos';
import DialogoMaterialesPlano from '@/components/plano_frigorifico/DialogoMaterialesPlano';
import { reescalarPlano, textoEscala } from '@/lib/planoLista';
import InformeAseguradoraDialog from '@/components/plano_frigorifico/InformeAseguradoraDialog';
import DialogoNuevaConexion from '@/components/plano_frigorifico/DialogoNuevaConexion';
import { uploadFile } from '@/lib/uploadImage';
import DialogoSala from '@/components/plano_frigorifico/DialogoSala';
import PlanoBarraCad, { catDeCapa } from '@/components/plano_frigorifico/PlanoBarraCad';
import { editarSeleccion, seleccionDe } from '@/lib/planoCadEdicion';
import { cotasAutomaticas, cotasAuto } from '@/lib/planoCad';
import { exportarDXFModelo } from '@/lib/planoCadDxf';
import DialogoImportarCAD from '@/components/plano_frigorifico/DialogoImportarCAD';
import DialogoBocetoIA from '@/components/plano_frigorifico/DialogoBocetoIA';
import DialogoCamara from '@/components/plano_frigorifico/DialogoCamara';
import GestorCatalogoPlano from '@/components/plano_frigorifico/GestorCatalogoPlano';
import GestorIconosPlano from '@/components/plano_frigorifico/GestorIconosPlano';
import DialogoFichaTecnica from '@/components/plano_frigorifico/DialogoFichaTecnica';
import LeyendaPlano from '@/components/plano_frigorifico/LeyendaPlano';
import PlanoBarraSuperior from '@/components/plano_frigorifico/PlanoBarraSuperior';
// El visor 3D se carga de forma perezosa y envuelta en su propio ErrorBoundary
// (Vista3DSegura): si falla, el editor de planos sigue funcionando.
import { construirDXFCadcraft } from '@/lib/planoCadcraftExport';
import CadcraftWebPlano from '@/components/plano_frigorifico/CadcraftWebPlano';
import { guardarPlano, compartirPlano } from '@/lib/planosCadcraft';
import { parsearDXF, capasSugeridas, dxfAParedes, fusionarDesdeCadcraft } from '@/lib/planoDxfImport';
import PlanoPanelCatalogo from '@/components/plano_frigorifico/PlanoPanelCatalogo';
import Vista3DPlanoFrigorifico from '@/components/plano_frigorifico/Vista3DSegura';
import ControlMoverFlotante from '@/components/plano_frigorifico/ControlMoverFlotante';
import { autoConectar, resumenTuberias } from '@/lib/planoCalculo';
import { CAT_COLOR, CATEGORIAS, CAPAS, elementoDe, pideFichaAlColocar } from '@/lib/planoFrigorificoCatalogo';
import { useCompacto } from '@/hooks/useCompacto';
import { generarIconoPlano, guardarIconoPlano, iconoPropio } from '@/lib/iconoPlanoIA';
import { clientePorNombre } from '@/lib/vinculos';
import { parametrosDeUrl } from '@/lib/parametrosUrl';
import { necesidadesDelPlano } from '@/lib/planoRecomendar';
import DialogoMisPlanos from '@/components/plano_frigorifico/DialogoMisPlanos';
import DialogoLeyendaPlano from '@/components/plano_frigorifico/DialogoLeyendaPlano';
import DialogoRecomendarEquipos from '@/components/plano_frigorifico/DialogoRecomendarEquipos';
import { presupuestoAproximado } from '@/lib/instalacionCalculos';
import { cargarIndiceArticulos } from '@/lib/articulosProveedores';
import { proveedoresConTarifa, precioEnTarifa } from '@/lib/precioProveedorPlano';
import { totalesDocumento, MODOS_IVA } from '@/lib/ivaLineas';

const CLAVE_IVA_MO = 'gpt_plano_iva_mano_obra';
const esManoDeObra = (txt) => /mano de obra|instalaci[oó]n|montaje|puesta en marcha/i.test(String(txt || ''));
import { asArray } from '@/lib/asArray';
import { generarVista3DPng } from '@/lib/planoVista3D';
import { familiaDePagina, variablesFamilia } from '@/lib/estudioFamilias';

const PLANO_VACIO = {
  id: null, name: '', contact_id: '', contact_name: '', description: '',
  scale: 50, walls: [], elements: [], connections: [], observations: '', status: 'borrador',
};

export default function PlanoFrigorifico() {
  const navigate = useNavigate();
  const [planos, setPlanos] = useState([]);
  // IVA de la mano de obra: aparte (se suma), incluido en el precio o exenta. Se recuerda la última elección.
  const [ivaMO, setIvaMO] = useState(() => { try { const v = localStorage.getItem(CLAVE_IVA_MO); return MODOS_IVA[v] ? v : 'aparte'; } catch { return 'aparte'; } });
  const elegirIvaMO = (v) => { setIvaMO(v); try { localStorage.setItem(CLAVE_IVA_MO, v); } catch { /* sin almacenamiento */ } };
  const [contacts, setContacts] = useState([]);
  const [plan, setPlan] = useState({ ...PLANO_VACIO });
  const [mode, setMode] = useState('select');
  const [capaCad, setCapaCad] = useState('estructura');
  const [cadOrto, setCadOrto] = useState(false);
  const [connectType, setConnectType] = useState('refrigerante');
  const [activeType, setActiveType] = useState(null);
  const [activeElement, setActiveElement] = useState(null);
  // Tipo de las paredes que se dibujan a continuación (material y cámara de aire).
  const [paredNueva, setParedNueva] = useState({ material: 'ladrillo' });
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [tarifas, setTarifas] = useState([]);
  const [polyline, setPolyline] = useState(false);
  const [orto, setOrto] = useState(true); // codos a 90° en el trazado a mano
  const [gridMeters, setGridMeters] = useState(1);
  // Zoom del lienzo: agranda el dibujo y sus medidas para trabajar en planos
  // grandes sin que las cotas queden diminutas. El lienzo se desplaza.
  const [zoom, setZoom] = useState(1);
  const [vistaKey, setVistaKey] = useState(0);
  const [snapMode, setSnapMode] = useState('libre');
  const [iman, setIman] = useState(true);
  const [vistaPlano, setVistaPlano] = useState('2d');
  // CADCraft viene instalado con la versión de escritorio.
  const [cadcraftOk, setCadcraftOk] = useState(false);
  const [cadcraftAbierto, setCadcraftAbierto] = useState(false);
  useEffect(() => { window.gptCadcraft?.disponible?.().then(setCadcraftOk).catch(() => {}); }, []);
  // Tableta y móvil: CADCraft web incluido en la app, abierto encima del plano.
  const [cadcraftWebOk, setCadcraftWebOk] = useState(false);
  const [cadcraftWeb, setCadcraftWeb] = useState(null);
  useEffect(() => {
    const ruta = `${import.meta.env.BASE_URL || '/'}cadcraft/listo.txt`.replace('//', '/');
    fetch(ruta).then((r) => r.text()).then((t) => setCadcraftWebOk(t.trim() === 'ok')).catch(() => setCadcraftWebOk(false));
  }, []);
  const [cursorM, setCursorM] = useState(null);
  const [capasVisibles, setCapasVisibles] = useState(() => Object.fromEntries(CAPAS.map((c) => [c.id, true])));
  const [gmailDialog, setGmailDialog] = useState(false);
  const [gmailForm, setGmailForm] = useState({ to: '', subject: '', body: '' });
  const [enviando, setEnviando] = useState(false);
  const [empresa, setEmpresa] = useState({});
  const [informeDialog, setInformeDialog] = useState(false);
  // El editor abre a pantalla completa por defecto: en una pestaña normal el
  // lienzo queda demasiado pequeño para dibujar cómodamente.
  const [fullscreen, setFullscreen] = useState(true);
  // En el móvil las herramientas ocupaban toda la pantalla y el plano quedaba
  // fuera de vista: ahora van plegadas y el lienzo ocupa la pantalla.
  const [herramientasAbiertas, setHerramientasAbiertas] = useState(false);
  // «Más espacio para el plano»: pliega las barras de CAD y de vista para que
  // el lienzo ocupe casi toda la pantalla. Solo cambia lo que se ve; las
  // herramientas siguen igual al desplegarlas. Se recuerda en el aparato.
  const [barrasPlegadas, setBarrasPlegadas] = useState(() => {
    // Por defecto el plano sale con la barra única (más lienzo); quien prefiera
    // todas las barras abiertas lo elige una vez y se recuerda.
    try { return localStorage.getItem('gpt_plano_barras_plegadas') !== '0'; } catch { return true; }
  });
  const alternarBarras = () => setBarrasPlegadas((v) => {
    const n = !v;
    try { localStorage.setItem('gpt_plano_barras_plegadas', n ? '1' : '0'); } catch { /* sin sitio */ }
    return n;
  });
  // Móvil y tableta: herramientas en un panel desplegable y lienzo a pantalla completa.
  const compacto = useCompacto();
  const L = (clases) => (compacto ? '' : clases);
  // Visor 3D de la instalación: se abre como un panel sobre el editor.
  const [ver3D, setVer3D] = useState(false);
  // El plano guarda también el archivo PNG de su vista 3D. Guardamos la
  // "firma" del dibujo (paredes + equipos + escala) para saber cuándo ha
  // cambiado y regenerar esa imagen sola.
  const [actualizando3D, setActualizando3D] = useState(false);
  const firmaVista3D = useRef(null);

  // ── Historial (deshacer/rehacer) y portapapeles (copiar/cortar/pegar) ──
  // El historial guarda instantáneas del dibujo (paredes, elementos y
  // conexiones). Se empuja una antes de cada cambio, agrupando los movimientos
  // continuos (arrastrar) en un solo paso para que Deshacer sea útil y no vaya
  // píxel a píxel.
  const historial = useRef([]);
  const futuro = useRef([]);
  const ultimoPush = useRef(Date.now());
  const [histTick, setHistTick] = useState(0);
  const [portapapeles, setPortapapeles] = useState(null);
  // Diálogo que pide el diámetro (tubería) o el tipo de cable (eléctrica) nada
  // más trazar una línea, para que el montador lo tenga anotado.
  const [conexionDialogo, setConexionDialogo] = useState(null);

  // Elementos/maquinaria que el usuario añade al catálogo del plano, para
  // tenerlos siempre disponibles en su apartado. Se guardan en la entidad
  // PlanoCatalogItem y aquí se cargan para mezclarlos con los de fábrica.
  const [catalogoExtra, setCatalogoExtra] = useState([]);
  const [dialogoCatalogo, setDialogoCatalogo] = useState(false);
  // Gestor de iconos del catálogo: elegir qué equipos tienen icono IA, crearlo
  // o regenerarlo y editarlo a mano.
  const [iconosDialog, setIconosDialog] = useState(false);
  // Diálogo para dibujar o editar una sala (habitáculo cuadrado/rectangular):
  // pide ancho y largo en metros y dibuja las cuatro paredes. Al variar las
  // medidas, el rectángulo se redibuja solo.
  const [dialogoSala, setDialogoSala] = useState(null);
  const [dialogoCAD, setDialogoCAD] = useState(false);
  const [dialogoBoceto, setDialogoBoceto] = useState(false);
  // Diálogo para dibujar o editar una cámara frigorífica: pide medidas, tipo
  // (positiva/negativa), suelo sanitario y espesor del panel. La cámara se
  // dibuja distinta a una pared, como un recinto panelado de doble línea.
  const [dialogoCamara, setDialogoCamara] = useState(null);
  const [dialogoCalculo, setDialogoCalculo] = useState(false);

  const cargarCatalogoExtra = useCallback(async () => {
    try {
      const res = await base44.entities.PlanoCatalogItem.filter({ is_active: true }, { limit: 200 });
      setCatalogoExtra(res?.items || []);
    } catch { /* sin catálogo personalizado: la paleta usa solo el de fábrica */ }
  }, []);

  // Crea el icono IA de un equipo del catálogo (o lo regenera si ya existía).
  // A partir de ahí ese equipo ofrece las dos versiones al colocarlo.
  const crearIconoIA = async (el) => {
    try {
      const catLabel = CATEGORIAS.find((c) => c.id === el.cat)?.label || el.cat;
      let url = '';
      try {
        url = await generarIconoPlano(el.label, catLabel);
      } catch (errIA) {
        toast.warning('La IA no ha podido generar el icono', { description: `${errIA.message} Se guarda el icono propio del equipo.` });
        url = await iconoPropio(el);
      }
      if (!url) { toast.error('No se pudo generar el icono'); return; }
      const previo = catalogoExtra.find((r) => r.std_id === el.id);
      await guardarIconoPlano({
        stdId: el.id, nombre: el.label, catLabel, glyph: el.glyph,
        w_m: el.w_m, h_m: el.h_m, precio: el.precio,
        imageUrl: url, existenteId: previo?.id,
      });
      await cargarCatalogoExtra();
      toast.success(`Icono IA de ${el.label} listo`, {
        description: 'Púlsalo en la paleta para elegir símbolo estándar o icono IA.',
      });
    } catch (e) {
      console.error(e);
      toast.error('No se pudo crear el icono', { description: String(e?.message || e) });
    }
  };

  const resetHistorial = () => {
    historial.current = [];
    futuro.current = [];
    ultimoPush.current = Date.now();
    setHistTick((t) => t + 1);
  };

  // Esc: lo primero que hace es soltar lo que se está colocando (elemento del
  // catálogo, pared, cota, conexión…) y quitar la selección. Solo si ya no hay
  // nada en la mano cierra la pantalla completa, igual que en el resto del programa.
  useEffect(() => {
    const h = (e) => {
      if (e.key !== 'Escape') return;
      if (dialogoSala || dialogoCamara || ver3D || informeDialog || gmailDialog || conexionDialogo || iconosDialog || dialogoCatalogo) return;
      if (mode !== 'select' || activeElement || activeType || selectedId) {
        e.preventDefault();
        setMode('select');
        setActiveElement(null);
        setActiveType(null);
        setSelectedId(null);
        return;
      }
      if (fullscreen) setFullscreen(false);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [fullscreen, mode, activeElement, activeType, selectedId, dialogoSala, dialogoCamara, ver3D, informeDialog, gmailDialog, conexionDialogo, iconosDialog, dialogoCatalogo]);

  const cargarDatos = useCallback(async () => {
    setLoading(true);
    try {
      const [ps, cs, ts, emps] = await Promise.all([
        base44.entities.RefrigerationPlan.filter({}, { sort: '-created_date', limit: 100 }).catch(() => ({ items: [] })),
        base44.entities.Contact.list({ limit: 500 }).catch(() => ({ items: [] })),
        base44.entities.PriceItem.list().catch(() => ({ items: [] })),
        base44.entities.CompanySettings.list().catch(() => ({ items: [] })),
      ]);
      setPlanos(asArray(ps));
      setContacts(asArray(cs));
      setTarifas(asArray(ts));
      const empsArr = asArray(emps);
      if (empsArr.length) setEmpresa(empsArr[0]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { cargarDatos(); cargarCatalogoExtra(); }, [cargarDatos, cargarCatalogoExtra]);

  // Permite abrir este módulo desde la ficha del cliente con ?contact=<id>
  // para arrancar un plano ya vinculado a ese cliente.
  useEffect(() => {
    const params = parametrosDeUrl();
    const cid = params.get('contact');
    if (cid) {
      setPlan((p) => {
        if (p.contact_id === cid) return p;
        const c = contacts.find((x) => x.id === cid);
        return { ...p, contact_id: cid, contact_name: c ? (c.full_name || c.name || c.company || '') : p.contact_name };
      });
    }
  }, [contacts]);

  // Cargar un plano concreto por id desde la URL (?plano=<id>), para editar
  // directamente desde la ficha del cliente.
  useEffect(() => {
    const params = parametrosDeUrl();
    const pid = params.get('plano');
    if (!pid) return;
    (async () => {
      try {
        const p = await base44.entities.RefrigerationPlan.get(pid);
        if (p) {
          setPlan({ ...PLANO_VACIO, ...p, connections: p.connections || [] });
          setSelectedId(null); setMode('select'); resetHistorial();
          firmaVista3D.current = null;
          if (params.get('vista') === '3d') setVistaPlano('3d');
          if (params.get('calculo') === '1') setTimeout(() => setDialogoCalculo(true), 600);
        }
      } catch { /* plano no encontrado */ }
    })();
  }, []);

  // Cuando se elige un cliente, rellenamos el destinatario del correo con su email.
  useEffect(() => {
    if (!plan.contact_id) return;
    const c = contacts.find((x) => x.id === plan.contact_id);
    if (c?.email) setGmailForm((f) => ({ ...f, to: c.email }));
  }, [plan.contact_id, contacts]);

  // Borrado con teclado cuando hay selección y el foco no está en un input.
  useEffect(() => {
    const h = (e) => {
      if (!selectedId) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        borrarSeleccion();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const handleChange = (patch) => {
    setPlan((p) => {
      // Antes de aplicar, guarda el estado previo en el historial. Se agrupan
      // los cambios rápidos (arrastrar): si no ha pasado suficiente tiempo y
      // no es un cambio estructural (añadir/borrar), no se empuja otro paso.
      const snap = { walls: p.walls, elements: p.elements, connections: p.connections };
      const ult = historial.current[historial.current.length - 1];
      const estructural = !ult
        || ult.elements.length !== snap.elements.length
        || ult.walls.length !== snap.walls.length
        || ult.connections.length !== snap.connections.length;
      const ahora = Date.now();
      if (estructural || ahora - ultimoPush.current > 800) {
        historial.current.push(snap);
        if (historial.current.length > 80) historial.current.shift();
        futuro.current = [];
        ultimoPush.current = ahora;
        setHistTick((t) => t + 1);
      }
      return {
        ...p,
        walls: patch.walls !== undefined ? patch.walls : p.walls,
        elements: patch.elements !== undefined ? patch.elements : p.elements,
        connections: patch.connections !== undefined ? patch.connections : p.connections,
      };
    });
    if (patch.selectedId !== undefined) setSelectedId(patch.selectedId);
  };

  const undo = () => {
    setPlan((p) => {
      const prev = historial.current.pop();
      if (!prev) return p;
      futuro.current.push({ walls: p.walls, elements: p.elements, connections: p.connections });
      ultimoPush.current = Date.now();
      setHistTick((t) => t + 1);
      return { ...p, walls: prev.walls, elements: prev.elements, connections: prev.connections };
    });
    setSelectedId(null);
  };

  const redo = () => {
    setPlan((p) => {
      const next = futuro.current.pop();
      if (!next) return p;
      historial.current.push({ walls: p.walls, elements: p.elements, connections: p.connections });
      ultimoPush.current = Date.now();
      setHistTick((t) => t + 1);
      return { ...p, walls: next.walls, elements: next.elements, connections: next.connections };
    });
    setSelectedId(null);
  };

  const copiar = () => {
    if (selectedElement) setPortapapeles({ tipo: 'elemento', data: selectedElement });
    else if (selectedWall) setPortapapeles({ tipo: 'pared', data: selectedWall });
    else if (selectedConnection) setPortapapeles({ tipo: 'conexion', data: selectedConnection });
  };
  const cortar = () => { copiar(); borrarSeleccion(); };
  const pegar = () => {
    if (!portapapeles) return;
    historial.current.push({ walls: plan.walls, elements: plan.elements, connections: plan.connections });
    futuro.current = [];
    ultimoPush.current = Date.now();
    setHistTick((t) => t + 1);
    if (portapapeles.tipo === 'elemento') {
      const copia = { ...portapapeles.data, id: crypto.randomUUID(), x: portapapeles.data.x + 50, y: portapapeles.data.y + 50, label: `${portapapeles.data.label || 'Elemento'} (copia)` };
      setPlan((p) => ({ ...p, elements: [...p.elements, copia] }));
      setSelectedId(copia.id);
      setPortapapeles((c) => ({ ...c, data: { ...copia, label: portapapeles.data.label } })); // la siguiente copia se desplaza otra vez
    } else if (portapapeles.tipo === 'pared') {
      const copia = { ...portapapeles.data, id: crypto.randomUUID(), x1: portapapeles.data.x1 + 50, y1: portapapeles.data.y1 + 50, x2: portapapeles.data.x2 + 50, y2: portapapeles.data.y2 + 50 };
      setPlan((p) => ({ ...p, walls: [...p.walls, copia] }));
      setSelectedId(copia.id);
    } else if (portapapeles.tipo === 'conexion') {
      const copia = { ...portapapeles.data, id: crypto.randomUUID() };
      setPlan((p) => ({ ...p, connections: [...p.connections, copia] }));
      setSelectedId(copia.id);
    }
  };

  // Atajos de teclado del plano: Ctrl+C copiar, Ctrl+X cortar, Ctrl+V pegar, Ctrl+Z deshacer, Ctrl+Y rehacer.
  // No actúan si se está escribiendo en un campo o hay un cuadro de diálogo abierto.
  useEffect(() => {
    const h = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (dialogoSala || dialogoCamara || ver3D || informeDialog || gmailDialog || conexionDialogo || iconosDialog || dialogoCatalogo) return;
      const k = e.key.toLowerCase();
      if (k === 'c' && selectedId) { e.preventDefault(); copiar(); }
      else if (k === 'x' && selectedId) { e.preventDefault(); cortar(); }
      else if (k === 'v' && portapapeles) { e.preventDefault(); pegar(); }
      else if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (k === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  // Actualiza una conexión por id (no por selección): lo usa el diálogo que
  // pide el diámetro/cable al trazar una línea.
  const actualizarConexionPorId = (id, patch) => {
    setPlan((p) => ({ ...p, connections: p.connections.map((c) => c.id === id ? { ...c, ...patch } : c) }));
  };

  // Equipos con datos técnicos (gas, potencia, medidas...): se piden al colocarlos.
  const [fichaDialogo, setFichaDialogo] = useState(null);
  const onElementoColocado = (el, def) => { if (pideFichaAlColocar(def)) setFichaDialogo({ id: el.id }); };
  const onConexionCreada = (nueva) => setConexionDialogo({ id: nueva.id, tipo: nueva.type });

  // ── Salas (habitáculos cuadrados/rectangulares) ──────────────────────────
  // Una sala son cuatro paredes que comparten un room_id. Cada pared guarda
  // además el origen (room_x, room_y) y las medidas (room_w_m, room_h_m) de
  // la sala, así al cambiar las medidas se pueden recalcular las cuatro
  // paredes sin perder la posición donde se dibujó.
  const paredesDeSala = (x, y, w_m, h_m, scale, roomId, alto) => {
    const w = w_m * scale, h = h_m * scale;
    const base = { room_id: roomId, room_x: x, room_y: y, room_w_m: w_m, room_h_m: h_m, alto_m: alto };
    return [
      { ...base, id: crypto.randomUUID(), x1: x, y1: y, x2: x + w, y2: y },           // arriba
      { ...base, id: crypto.randomUUID(), x1: x + w, y1: y, x2: x + w, y2: y + h },  // derecha
      { ...base, id: crypto.randomUUID(), x1: x + w, y1: y + h, x2: x, y2: y + h },   // abajo
      { ...base, id: crypto.randomUUID(), x1: x, y1: y + h, x2: x, y2: y },           // izquierda
    ];
  };

  const crearSala = ({ ancho, largo, alto }) => {
    // Se coloca la nueva sala un poco apartada de lo que ya hay, para que no
    // caiga encima de paredes anteriores.
    const xs = plan.walls.map((w) => Math.max(w.x1, w.x2)).concat(plan.walls.map((w) => Math.min(w.x1, w.x2)));
    const baseX = xs.length ? Math.max(...xs) + 60 : 60;
    const roomId = crypto.randomUUID();
    const nuevas = paredesDeSala(baseX, 60, ancho, largo, plan.scale || 50, roomId, alto);
    handleChange({ walls: [...plan.walls, ...nuevas] });
    setSelectedId(nuevas[0].id);
    setDialogoSala(null);
    toast.success(`Sala ${ancho}×${largo} m, alto ${alto} m`, { description: 'Selecciona una pared para cambiar sus medidas o su alto.' });
  };

  const actualizarSala = (roomId, { ancho, largo, alto }) => {
    const ref = plan.walls.find((w) => w.room_id === roomId);
    if (!ref) { setDialogoSala(null); return; }
    const x = ref.room_x, y = ref.room_y, scale = plan.scale || 50;
    const w = ancho * scale, h = largo * scale;
    const coords = [
      [x, y, x + w, y],
      [x + w, y, x + w, y + h],
      [x + w, y + h, x, y + h],
      [x, y + h, x, y],
    ];
    // Se recorren las paredes de la sala en su orden original para asignar a
    // cada una su nuevo tramo. Así al variar las medidas el rectángulo se
    // redibuja sin mover la sala de sitio.
    let i = 0;
    const nuevas = plan.walls.map((pared) => {
      if (pared.room_id !== roomId) return pared;
      const [x1, y1, x2, y2] = coords[i] || coords[0];
      i += 1;
      return { ...pared, x1, y1, x2, y2, room_w_m: ancho, room_h_m: largo, alto_m: alto };
    });
    handleChange({ walls: nuevas });
    setDialogoSala(null);
    toast.success(`Sala actualizada a ${ancho}×${largo} m, alto ${alto} m`);
  };

  const borrarSala = (roomId) => {
    setPlan((p) => ({ ...p, walls: p.walls.filter((w) => w.room_id !== roomId) }));
    setSelectedId(null);
  };

  // ── Cámaras frigoríficas ────────────────────────────────────────────────
  // Una cámara es un recinto panelado (cuatro paredes) con metadatos: tipo
  // (positiva/negativa), suelo sanitario y espesor del panel. Se dibuja
  // distinto a una pared (doble línea coloreada según el tipo) para que se
  // reconozca a primera vista en el plano. Comparte room_id como las salas,
  // pero lleva `camara: true` y sus datos propios.
  const paredesDeCamara = (x, y, w_m, h_m, scale, roomId, datos) => {
    const w = w_m * scale, h = h_m * scale;
    const base = {
      room_id: roomId, room_x: x, room_y: y, room_w_m: w_m, room_h_m: h_m,
      camara: true, ...datos,
    };
    return [
      { ...base, id: crypto.randomUUID(), x1: x, y1: y, x2: x + w, y2: y },
      { ...base, id: crypto.randomUUID(), x1: x + w, y1: y, x2: x + w, y2: y + h },
      { ...base, id: crypto.randomUUID(), x1: x + w, y1: y + h, x2: x, y2: y + h },
      { ...base, id: crypto.randomUUID(), x1: x, y1: y + h, x2: x, y2: y },
    ];
  };

  const crearCamara = ({ ancho, largo, alto, tipo, suelo, espesor, colorPared, colorSuelo }) => {
    const xs = plan.walls.map((w) => Math.max(w.x1, w.x2)).concat(plan.walls.map((w) => Math.min(w.x1, w.x2)));
    const baseX = xs.length ? Math.max(...xs) + 80 : 80;
    const roomId = crypto.randomUUID();
    const nuevas = paredesDeCamara(baseX, 80, ancho, largo, plan.scale || 50, roomId, { tipo, suelo, espesor_mm: espesor, alto_m: alto, color_pared: colorPared, color_suelo: colorSuelo });
    handleChange({ walls: [...plan.walls, ...nuevas] });
    setSelectedId(nuevas[0].id);
    setDialogoCamara(null);
    toast.success(`Cámara ${ancho}×${largo} m, alto ${alto} m · ${tipo}`, { description: `${suelo ? 'Con suelo sanitario' : 'Sin suelo sanitario'} · ${espesor} mm` });
  };

  // Equipos elegidos en el cálculo del plano: se rellenan los ya dibujados (o se añaden)
  // con su referencia, marca, proveedor y precio.
  const aplicarRecomendacion = ({ elements, connections, resumen, nuevos }) => {
    handleChange({ elements, connections });
    // El cálculo queda guardado con el plano (y se ve en la ficha del cliente).
    let necesidades = [];
    try { necesidades = (necesidadesDelPlano({ ...plan, elements, connections }) || []).slice(0, 40).map((n) => ({ titulo: n.titulo || '', detalle: n.detalle || '', kw: n.kw ?? null })); } catch { /* sin detalle */ }
    setPlan((pl) => ({ ...pl, calculos: { fecha: new Date().toISOString(), resumen, nuevos: nuevos || 0, necesidades } }));
    toast.success(nuevos ? `Equipos aplicados (${nuevos} nuevos en el plano)` : 'Equipos aplicados al plano y al presupuesto', { description: resumen.join(' · ') });
  };

  const actualizarCamara = (roomId, datos) => {
    const ref = plan.walls.find((w) => w.room_id === roomId && w.camara);
    if (!ref) { setDialogoCamara(null); return; }
    const x = ref.room_x, y = ref.room_y, scale = plan.scale || 50;
    const { ancho, largo, alto, tipo, suelo, espesor, colorPared, colorSuelo } = datos;
    const w = ancho * scale, h = largo * scale;
    const coords = [
      [x, y, x + w, y],
      [x + w, y, x + w, y + h],
      [x + w, y + h, x, y + h],
      [x, y + h, x, y],
    ];
    let i = 0;
    const nuevas = plan.walls.map((pared) => {
      if (pared.room_id !== roomId) return pared;
      const [x1, y1, x2, y2] = coords[i] || coords[0];
      i += 1;
      return { ...pared, x1, y1, x2, y2, room_w_m: ancho, room_h_m: largo, alto_m: alto, tipo, suelo, espesor_mm: espesor, color_pared: colorPared, color_suelo: colorSuelo };
    });
    handleChange({ walls: nuevas });
    setDialogoCamara(null);
    toast.success(`Cámara actualizada a ${ancho}×${largo} m, alto ${alto} m`);
  };

  const borrarCamara = (roomId) => {
    setPlan((p) => ({ ...p, walls: p.walls.filter((w) => w.room_id !== roomId) }));
    setSelectedId(null);
  };

  // Alto de las paredes de una sala o cámara (las cuatro a la vez) y de una pared suelta.
  const cambiarColorRecinto = (roomId, patch) => {
    handleChange({ walls: plan.walls.map((w) => (w.room_id === roomId ? { ...w, ...patch } : w)) });
  };
  const cambiarAltoRecinto = (roomId, alto) => {
    handleChange({ walls: plan.walls.map((w) => (w.room_id === roomId ? { ...w, alto_m: alto > 0 ? alto : undefined } : w)) });
  };
  const cambiarAltoPared = (wallId, alto) => {
    handleChange({ walls: plan.walls.map((w) => (w.id === wallId ? { ...w, alto_m: alto > 0 ? alto : undefined } : w)) });
  };

  const cambiarPared = (wallId, cambios) => {
    handleChange({ walls: plan.walls.map((w) => (w.id === wallId ? { ...w, ...cambios } : w)) });
  };
  const cambiarLargo = (wallId, largoM) => {
    handleChange({ walls: cambiarLargoPared(plan.walls, wallId, largoM, plan.scale || 50) });
  };

  const onPick = ({ mode: m, element, connectType: ct, manual }) => {
    // El icono de la cámara frigorífica pide sus datos igual que el botón «Cámara».
    if (m === 'place' && element?.id === 'camara_frigorifica') {
      setMode('select'); setActiveType(null); setActiveElement(null);
      setDialogoCamara({ nuevo: true });
      return;
    }
    setMode(m);
    if (m === 'place' && element) {
      setActiveType(element.id);
      setActiveElement({ ...element, color: CAT_COLOR[element.cat] });
    } else if (m === 'connect') {
      setConnectType(ct || 'refrigerante');
      // «A mano»: se traza punto a punto por donde se quiera; sin él, recta entre equipos.
      if (manual !== undefined) setPolyline(!!manual);
      setActiveType(null);
      setActiveElement(null);
    } else {
      setActiveType(null);
      setActiveElement(null);
    }
  };

  // Si el usuario tiene sus propios precios en Tarifas, manda el suyo: los del
  // catálogo son de fábrica y están ahí para que salga una cifra el primer día.
  // Índice de artículos de las tarifas de proveedores (para el precio orientativo del proveedor elegido).
  const [indiceTarifas, setIndiceTarifas] = useState([]);
  useEffect(() => { let vivo = true; cargarIndiceArticulos().then((i) => { if (vivo) setIndiceTarifas(i || []); }).catch(() => {}); return () => { vivo = false; }; }, []);
  const proveedoresTarifa = useMemo(() => proveedoresConTarifa(indiceTarifas), [indiceTarifas]);
  const proveedorPlano = plan.proveedor_tarifa || '';
  const tiposDelPlano = useMemo(() => [...new Set(plan.elements.map((e) => e.type || e.id))].sort().join('|'), [plan.elements]);
  const preciosProveedor = useMemo(() => {
    const m = new Map();
    if (!proveedorPlano || !indiceTarifas.length) return m;
    tiposDelPlano.split('|').filter(Boolean).forEach((t) => { const r = precioEnTarifa(indiceTarifas, proveedorPlano, elementoDe(t)); if (r) m.set(t, r); });
    return m;
  }, [proveedorPlano, indiceTarifas, tiposDelPlano]);

  const precioDe = useMemo(() => {
    const f = (tipo) => {
      const def = elementoDe(tipo);
      if (!def) return null;
      const pv = preciosProveedor.get(tipo);
      if (pv) return pv.precio;
      const t = tarifas.find((x) => `${x.description || ''} ${x.name || ''}`.toLowerCase().includes(def.label.toLowerCase()));
      return t?.unit_price ?? null;
    };
    f.detalle = (tipo) => { const pv = preciosProveedor.get(tipo); return pv ? `tarifa ${pv.proveedor}${pv.ref ? ` ref. ${pv.ref}` : ''}` : ''; };
    return f;
  }, [tarifas, preciosProveedor]);

  const presupuesto = useMemo(() => presupuestoAproximado(plan, precioDe), [plan, precioDe]);

  // Los elementos personalizados se normalizan a la misma forma que los del
  // catálogo de fábrica, y se agrupan por su apartado para la paleta y los
  // menús a pantalla completa.
  // Los iconos IA de los símbolos de fábrica (std_id) no son equipos aparte:
  // son la segunda versión de ese mismo equipo. Se indexan por tipo para que
  // en la paleta se pueda elegir entre el símbolo técnico y el icono IA.
  const iaIcons = useMemo(() => {
    const m = {};
    catalogoExtra.forEach((r) => { if (r.std_id && r.image_url) m[r.std_id] = r.image_url; });
    return m;
  }, [catalogoExtra]);
  const extraItems = useMemo(() => catalogoExtra.filter((r) => !r.std_id).map((r) => ({
    id: 'custom_' + r.id, cat: r.cat, label: r.name,
    w_m: r.w_m || 0.6, h_m: r.h_m || 0.6,
    glyph: r.glyph || (r.name || '').slice(0, 3).toUpperCase(),
    precio: r.precio || 0, image_url: r.image_url, _custom: true,
  })), [catalogoExtra]);
  const extraPorCat = useMemo(() => {
    const out = {};
    extraItems.forEach((it) => { (out[it.cat] = out[it.cat] || []).push(it); });
    return out;
  }, [extraItems]);

  const selectedElement = plan.elements.find((e) => e.id === selectedId) || null;
  const selectedConnection = plan.connections.find((c) => c.id === selectedId) || null;
  const selectedWall = !selectedElement && !selectedConnection ? plan.walls.find((w) => w.id === selectedId) || null : null;

  // Estado de los botones de edición (deshacer/rehacer/copiar/pegar). canUndo
  // y canRedo leen los refs; histTick fuerza el repintado cuando cambian.
  void histTick;
  const canUndo = historial.current.length > 0;
  const canRedo = futuro.current.length > 0;
  const canCopy = !!(selectedElement || selectedWall || selectedConnection);
  const canPaste = !!portapapeles;

  const actualizarElemento = (patch) => {
    setPlan((p) => ({ ...p, elements: p.elements.map((e) => e.id === selectedId ? { ...e, ...patch } : e) }));
  };

  // Mover el equipo seleccionado en pasos finos (0,1 m). Lo usa el pad flotante
  // que aparece sobre el lienzo al seleccionar: en el móvil arrastrar con el
  // dedo es difícil de afinar, y así el ajuste siempre está a mano.
  const moverElemento = (dx, dy) => {
    if (!selectedElement) return;
    actualizarElemento({ x: (selectedElement.x || 0) + dx, y: (selectedElement.y || 0) + dy });
  };

  const actualizarConexion = (patch) => {
    setPlan((p) => ({ ...p, connections: p.connections.map((c) => c.id === selectedId ? { ...c, ...patch } : c) }));
  };

  const borrarSeleccion = () => {
    if (!selectedId) return;
    setPlan((p) => ({
      ...p,
      elements: p.elements.filter((e) => e.id !== selectedId),
      walls: p.walls.filter((w) => w.id !== selectedId),
      connections: p.connections.filter((c) => c.id !== selectedId),
    }));
    setSelectedId(null);
  };

  const nuevoPlano = () => {
    setPlan({ ...PLANO_VACIO });
    setSelectedId(null);
    setMode('select');
    resetHistorial();
    firmaVista3D.current = null;
  };

  // Desde el menú de planos: abre el plano y, si se pide, va directo a su vista 3D o a su cálculo.
  const abrirDesdeMenu = (id, destino) => {
    cargarPlano(id);
    setVistaPlano(destino === '3d' ? '3d' : '2d');
    if (destino === 'calculo') setTimeout(() => setDialogoCalculo(true), 300);
  };

  const cargarPlano = (id) => {
    if (!id) { nuevoPlano(); return; }
    const p = planos.find((x) => x.id === id);
    if (p) {
      setPlan({ ...PLANO_VACIO, ...p, connections: p.connections || [] });
      setSelectedId(null); setMode('select'); resetHistorial();
      // Al cargar otro plano no hay que regenerar su vista 3D: ya está guardada.
      firmaVista3D.current = null;
    }
  };

  // Firma del dibujo (paredes + equipos + escala): solo cambia cuando cambia
  // de verdad lo que se ve en 3D.
  const firmaDelDibujo = (p) => JSON.stringify({ w: p.walls || [], e: p.elements || [], s: p.scale || 50 });
  const firmaActual = firmaDelDibujo(plan);

  // Genera el archivo PNG de la vista 3D y lo sube. Devuelve su URL, o ''
  // si el plano está vacío (no tiene sentido guardar una imagen en blanco).
  const subirVista3D = async (p) => {
    const file = await generarVista3DPng({
      walls: p.walls || [], elements: p.elements || [], connections: p.connections || [], scale: p.scale || 50, nombre: p.name,
    });
    if (!file) return '';
    const up = await base44.integrations.Core.UploadPublicFile({ file });
    return up?.file_url || up?.url || '';
  };

  const guardar = async () => {
    if (!plan.name.trim()) { toast.error('Dale un nombre al plano'); return; }
    setSaving(true);
    try {
      // La vista 3D se guarda como archivo junto al plano. Si el plano está
      // vacío se quita la referencia; si falla la subida, el plano se guarda
      // igualmente con la imagen que ya tuviera.
      let vista3d_url = plan.vista3d_url || '';
      try { vista3d_url = await subirVista3D(plan); } catch { /* sin conexión: se reintenta al guardar */ }
      // Un plano sin cliente no sale en ninguna ficha: si trae un nombre se busca al cliente; si no, se avisa.
      let cId = plan.contact_id, cNombre = plan.contact_name;
      if (!cId && cNombre) { const c = clientePorNombre(cNombre, contacts); if (c) { cId = c.id; cNombre = c.full_name || c.name || c.company || cNombre; } }
      if (!cId) toast.warning('Plano sin cliente vinculado', { description: 'No saldrá en la ficha de ningún cliente. Elígelo arriba, en «Cliente», y vuelve a guardar.' });
      else if (cId !== plan.contact_id) setPlan((p) => ({ ...p, contact_id: cId, contact_name: cNombre }));
      const payload = {
        name: plan.name, contact_id: cId || '', contact_name: cNombre || '',
        description: plan.description, scale: plan.scale, walls: plan.walls,
        elements: plan.elements, connections: plan.connections, observations: plan.observations, status: plan.status,
        vista3d_url,
        ...(plan.proveedor_tarifa ? { proveedor_tarifa: plan.proveedor_tarifa } : {}),
        ...(plan.ocultar_nombres ? { ocultar_nombres: true } : {}),
        ...(plan.calculos ? { calculos: plan.calculos } : {}),
        ...(plan.cad_file_url ? { cad_file_url: plan.cad_file_url, cad_file_name: plan.cad_file_name, cad_units: plan.cad_units } : {}),
      };
      if (plan.id) {
        await base44.entities.RefrigerationPlan.update(plan.id, payload);
        setPlan((p) => ({ ...p, vista3d_url }));
        toast.success('Plano actualizado', { description: vista3d_url ? 'Vista 3D guardada con el plano' : undefined });
      } else {
        const created = await base44.entities.RefrigerationPlan.create(payload);
        setPlan((p) => ({ ...p, id: created.id, vista3d_url }));
        toast.success('Plano guardado', { description: vista3d_url ? 'Vista 3D guardada con el plano' : undefined });
      }
      firmaVista3D.current = firmaActual;
      cargarDatos();
    } catch (e) {
      console.error(e); toast.error('No se pudo guardar', { description: String(e?.message || e) });
    } finally { setSaving(false); }
  };

  // Si el plano ya está guardado y se cambia el dibujo, la imagen 3D se
  // regenera sola (unos segundos después de dejar de dibujar) para que el
  // archivo guardado nunca se quede atrás.
  useEffect(() => {
    if (!plan.id) return;
    if (firmaVista3D.current === null) { firmaVista3D.current = firmaActual; return; }
    if (firmaActual === firmaVista3D.current) return;
    const t = setTimeout(async () => {
      setActualizando3D(true);
      try {
        const url = await subirVista3D(plan);
        await base44.entities.RefrigerationPlan.update(plan.id, { vista3d_url: url });
        firmaVista3D.current = firmaActual;
        setPlan((p) => ({ ...p, vista3d_url: url }));
      } catch { /* sin conexión: la vista queda como estaba */ }
      finally { setActualizando3D(false); }
    }, 2500);
    return () => clearTimeout(t);
     
  }, [firmaActual, plan.id]);

  const borrarPlano = async () => {
    if (!plan.id) return;
    if (!confirm('¿Borrar este plano? No se puede deshacer.')) return;
    try {
      await base44.entities.RefrigerationPlan.delete(plan.id);
      toast.success('Plano borrado');
      nuevoPlano();
      cargarDatos();
    } catch (e) { toast.error('No se pudo borrar'); }
  };

  const autoConectarPlano = () => {
    const nuevas = autoConectar(plan.elements, plan.connections);
    if (nuevas.length === 0) {
      toast.info('No hay conexiones nuevas que añadir', { description: 'Coloca evaporadores, condensadores, grupos de frío o un cuadro eléctrico para auto-conectar.' });
      return;
    }
    setPlan((p) => ({ ...p, connections: [...p.connections, ...nuevas] }));
    toast.success(`${nuevas.length} conexiones añadidas`, { description: 'Revisa los diámetros y tipos en el panel de detalles.' });
  };

  const [exportarDialog, setExportarDialog] = useState(false);
  const [materialesDialog, setMaterialesDialog] = useState(false);
  const [dialogoLeyenda, setDialogoLeyenda] = useState(false);
  const [menuPlanos, setMenuPlanos] = useState(false);
  // Guarda o imprime el plano POR APARTADOS (cada uno en su hoja, vertical u horizontal).
  // Cambiar la escala (px por metro) NO cambia lo que mide el dibujo: las coordenadas se reescalan para que
  // una pared de 4 m siga midiendo 4 m, y la vista se recentra para que quepa.
  const cambiarEscala = (nueva) => {
    if (!(nueva > 0) || nueva === plan.scale) return;
    historial.current.push({ walls: plan.walls, elements: plan.elements, connections: plan.connections });
    futuro.current = []; setHistTick((t) => t + 1);
    const r = reescalarPlano({ walls: plan.walls, elements: plan.elements, connections: plan.connections }, plan.scale || 50, nueva);
    setPlan((p) => ({ ...p, scale: nueva, ...r }));
    setZoom(1); setVistaKey((k) => k + 1);
    toast.success(`Escala ${nueva} px/m`, { description: 'El dibujo se ha ajustado: las medidas reales no han cambiado.' });
  };

  const onExportar = ({ formato, opciones }) => {
    setExportarDialog(false);
    try {
      if (formato === 'cad') {
        const r = exportarCAD(plan, plan.elements, plan.walls, plan.connections, presupuesto, empresa, opciones);
        toast.success('CAD generado', { description: `${r.hojas} hoja${r.hojas === 1 ? '' : 's'}, una al lado de otra.` });
      } else if (formato === 'imprimir') {
        imprimirPlano(plan, plan.elements, plan.walls, plan.connections, presupuesto, empresa, opciones);
      } else {
        exportarPDF(plan, plan.elements, plan.walls, plan.connections, presupuesto, empresa, opciones);
        toast.success('PDF generado');
      }
    } catch (e) { console.error(e); toast.error('No se pudo generar el plano', { description: String(e?.message || e) }); }
  };

  // ── Importar un plano de AutoCAD (DXF): paredes + archivo original vinculado ──
  // ── Herramientas CAD: edición de la selección, cotas automáticas y DXF a escala ──
  const editarCad = (cmd, params) => {
    const r = editarSeleccion({ walls: plan.walls, elements: plan.elements }, selectedId, cmd, params, plan.scale || 50);
    if (r.error) { toast.error(r.error); return; }
    handleChange({ walls: r.walls, elements: r.elements });
    if (r.nuevosIds?.length) setSelectedId(r.nuevosIds[0]);
    toast.success(r.nuevosIds?.length ? `${r.nuevosIds.length} copias creadas` : 'Hecho');
  };
  const acotarTodo = () => {
    const nuevas = cotasAutomaticas({ walls: plan.walls, elements: plan.elements, scale: plan.scale || 50, nuevoId: () => crypto.randomUUID() });
    if (!nuevas.length) { toast.message('No hay nada que acotar (o ya está todo acotado).'); return; }
    handleChange({ elements: [...plan.elements, ...nuevas] });
    toast.success(`${nuevas.length} cotas añadidas`, { description: 'Se pueden mover o borrar una a una, o quitarlas todas con «Quitar cotas auto».' });
  };
  const quitarCotasAuto = () => {
    const ids = new Set(cotasAuto(plan.elements));
    handleChange({ elements: plan.elements.filter((e) => !ids.has(e.id)) });
  };
  const exportarDxfEscala = () => {
    const r = exportarDXFModelo({ walls: plan.walls, elements: plan.elements, connections: plan.connections, scale: plan.scale || 50 }, (plan.name || 'plano').replace(/[^\w.-]+/g, '_'));
    toast.success(`DXF a escala real exportado (${r.entidades} entidades, ${r.capas.length} capas)`, { description: 'Ábrelo en AutoCAD, BricsCAD, LibreCAD o QCAD: 1 unidad = 1 mm.' });
  };
  const BarraCad = (
    <PlanoBarraCad mode={mode} onPick={onPick} capaCad={capaCad} setCapaCad={setCapaCad} orto={cadOrto} setOrto={setCadOrto}
      haySeleccion={!!seleccionDe({ walls: plan.walls, elements: plan.elements }, selectedId)}
      onEditar={editarCad} onAcotar={acotarTodo} onQuitarCotas={quitarCotasAuto} onExportar={exportarDxfEscala}
      hayCotasAuto={cotasAuto(plan.elements).length > 0} />
  );

  const importarCAD = async ({ paredes, elementos = [], formas = [], archivo, unidad }) => {
    setDialogoCAD(false);
    setPlan((p) => ({ ...p, walls: [...p.walls, ...paredes], elements: [...p.elements, ...elementos, ...formas] }));
    toast.success(`Plano importado: ${paredes.length} paredes${elementos.length ? ` y ${elementos.length} equipos` : ''}${formas.length ? ` y ${formas.length} arcos/círculos` : ''}`, { description: 'Mira la vista 3D y pulsa Guardar para vincularlo al plano y al cliente.' });
    try {
      const url = await uploadFile(archivo);
      setPlan((p) => ({ ...p, cad_file_url: url, cad_file_name: archivo.name, cad_units: unidad }));
    } catch { toast.warning('No se pudo guardar el archivo original; las paredes sí se han importado.'); }
    setVer3D(true);
  };

  // Trae al plano lo que se ha guardado en CADCraft (DXF en texto): paredes y equipos.
  const traerDeCadcraft = (texto) => {
    const parsed = parsearDXF(texto);
    if (!parsed.valido) { toast.error('No se pudo leer el plano guardado por CADCraft', { description: parsed.error }); return false; }
    const capas = capasSugeridas(parsed.capas).filter((c) => /^PARED-/i.test(c));
    const res = dxfAParedes(parsed, { capas: capas.length ? capas : capasSugeridas(parsed.capas), unidad: 'm', escala: plan.scale || 50, tal_cual: true });
    const f = fusionarDesdeCadcraft(plan, res, { escala: plan.scale || 50 });
    const aviso = `CADCraft ha guardado cambios: ${f.walls.length} paredes y ${f.elements.length} elementos.`
      + `${f.nuevos ? ` ${f.nuevos} equipos nuevos.` : ''}${f.quitados ? ` ${f.quitados} equipos quitados.` : ''}`
      + `${f.conexionesPerdidas ? ` Se perderán ${f.conexionesPerdidas} conexiones de equipos quitados.` : ''}\n\n¿Sustituir las paredes y equipos del plano por estos?`;
    if (!window.confirm(aviso)) return false;
    setPlan((p) => ({ ...p, walls: f.walls, elements: f.elements, connections: f.connections }));
    toast.success('Plano actualizado desde CADCraft', { description: 'Mira la vista 3D y pulsa Guardar.' });
    return true;
  };
  const abrirCadcraftWeb = () => {
    const exp = construirDXFCadcraft({ walls: plan.walls, elements: plan.elements, connections: plan.connections, scale: plan.scale || 50 });
    setCadcraftWeb({ nombre: plan.name || 'plano', dxf: exp.texto });
  };
  // Cualquier otro programa CAD (instalado en la tableta): se guarda el DXF y se comparte para elegir la aplicación.
  const enviarAOtroCad = async () => {
    try {
      const exp = construirDXFCadcraft({ walls: plan.walls, elements: plan.elements, connections: plan.connections, scale: plan.scale || 50 });
      const bytes = new TextEncoder().encode(exp.texto).buffer;
      const r = await guardarPlano(`${plan.name || 'plano'}.dxf`, bytes);
      if (r.uri) { await compartirPlano(r.nombre, r.uri); toast.success('Elige la aplicación CAD para abrir el plano', { description: `Guardado en ${r.donde}` }); }
      else toast.success('Plano DXF descargado', { description: `Ábrelo con tu programa CAD (${r.donde}).` });
    } catch (e) { toast.error('No se pudo enviar el plano', { description: String(e?.message || e) }); }
  };

  // Abre el plano en CADCraft; al cerrarlo, si se ha guardado, se traen las paredes y los equipos.
  const abrirEnCadcraft = async () => {
    if (!window.gptCadcraft || cadcraftAbierto) return;
    setCadcraftAbierto(true);
    toast.info('CADCraft abierto', { description: 'Dibuja, pulsa Ctrl+S para guardar y cierra CADCraft: los cambios vuelven aquí.' });
    try {
      const exp = construirDXFCadcraft({ walls: plan.walls, elements: plan.elements, connections: plan.connections, scale: plan.scale || 50 });
      const r = await window.gptCadcraft.abrir({ nombre: plan.name || 'plano', dxf: exp.texto });
      if (!r?.ok) { toast.error(r?.error || 'No se pudo abrir CADCraft'); return; }
      if (!r.cambiado) { toast.message('CADCraft cerrado sin guardar: el plano no ha cambiado.'); return; }
      traerDeCadcraft(r.dxf);
    } catch (e) { toast.error('Fallo al abrir CADCraft', { description: String(e?.message || e) }); }
    finally { setCadcraftAbierto(false); }
  };

  const limpiarPlano = () => {
    if (!plan.elements.length && !plan.walls.length && !plan.connections.length) return;
    if (!confirm('¿Borrar todo lo dibujado en este plano? No se puede deshacer.')) return;
    setPlan((p) => ({ ...p, walls: [], elements: [], connections: [] }));
    setSelectedId(null);
    toast.success('Plano limpiado');
  };

  // ── Enviar el PDF por Gmail al cliente ───────────────────────────────────
  const enviarPorGmail = async () => {
    if (!gmailForm.to.trim()) { toast.error('Indica el correo del cliente'); return; }
    setEnviando(true);
    try {
      const doc = construirPDF(plan, plan.elements, plan.walls, plan.connections, { presupuesto, empresa });
      const dataUri = doc.output('datauristring');
      const pdfBase64 = dataUri.split(',')[1];
      const filename = (plan.name || 'plano_frigorifico').replace(/[^\w\-]+/g, '_');
      const res = await base44.functions.invoke('enviarPlanoPorGmail', {
        to: gmailForm.to.trim(),
        subject: gmailForm.subject.trim() || `Plano frigorífico — ${plan.name || 'instalación'}`,
        body: gmailForm.body.trim() || `Hola,\n\nAdjunto el plano frigorífico de la instalación${plan.contact_name ? ' de ' + plan.contact_name : ''}.\n\nUn saludo.`,
        pdf_base64: pdfBase64,
        filename,
        contact_id: plan.contact_id,
      });
      if (res?.data?.ok) {
        toast.success('Plano enviado por Gmail', { description: `Enviado a ${gmailForm.to}` });
        setGmailDialog(false);
        if (plan.id) {
          base44.entities.RefrigerationPlan.update(plan.id, { status: 'enviado' })
            .then(() => setPlan((p) => ({ ...p, status: 'enviado' }))).catch(() => {});
        }
      } else {
        toast.error('No se pudo enviar', { description: res?.data?.error || 'Gmail rechazó el envío' });
      }
    } catch (e) {
      console.error(e); toast.error('No se pudo enviar el correo', { description: String(e?.message || e) });
    } finally { setEnviando(false); }
  };

  // ── Generar presupuesto con IA ──────────────────────────────────────────
  const generarPresupuestoIA = async () => {
    if (!plan.contact_id) { toast.error('Vincula un cliente antes de generar el presupuesto'); return; }
    if (plan.elements.length === 0 && plan.walls.length === 0) { toast.error('Añade equipos o paredes al plano'); return; }
    setGenerating(true);
    try {
      const conteo = {};
      plan.elements.forEach((el) => {
        const k = el.label || el.type;
        conteo[k] = (conteo[k] || 0) + (parseInt(el.qty) || 1);
      });
      const lista = Object.entries(conteo).map(([k, v]) => `- ${k}: ${v} ud(s)`).join('\n');
      const metrosPared = plan.walls.reduce((s, w) => s + Math.hypot(w.x2 - w.x1, w.y2 - w.y1), 0) / (plan.scale || 50);
      const { tub } = resumenTuberias(plan.connections, plan.elements, plan.scale);
      const tubStr = tub.length
        ? '\nTuberías refrigerantes:\n' + tub.map((c, i) => {
            const a = plan.elements.find((e) => e.id === c.from_id), b = plan.elements.find((e) => e.id === c.to_id);
            const L = Math.hypot(a.x - b.x, a.y - b.y) / (plan.scale || 50);
            return `- ${i + 1}. ${(a?.label) || '?'} → ${(b?.label) || '?'}: ${L.toFixed(1)} m · gas ${c.gas_diameter || '—'} · líquido ${c.liquid_diameter || '—'}`;
          }).join('\n')
        : '';

      const prompt = `Eres un instalador frigorífico senior en España (año 2026). Genera un presupuesto aproximado para una instalación frigorífica a partir del plano técnico.

Cliente: ${plan.contact_name}
Descripción: ${plan.description || 'Instalación frigorífica'}
Equipos / elementos del plano (cantidades):
${lista}
Metros lineales de pared/obra: ${metrosPared.toFixed(1)} m${tubStr}
Tubería frigorífica dibujada: ${presupuesto.metrosTuberia} m · línea eléctrica: ${presupuesto.metrosCable} m
Cálculo aproximado del programa (material + 35 % de mano de obra): ${presupuesto.materiales} € + ${presupuesto.manoObra} € = ${presupuesto.total} €

Parte de ese cálculo y corrígelo donde haga falta. Incluye conceptos de mano de obra, materiales, aparamenta eléctrica y de seguridad necesaria, desplazamiento y puesta en marcha. Precios en euros SIN IVA (21% aparte), realistas para España. La mano de obra se trata aparte: ${ivaMO === 'incluido' ? 'su precio llevará el IVA incluido' : ivaMO === 'exento' ? 'va exenta de IVA' : 'también sin IVA'}. Devuelve un JSON con "items" (cada uno con description, quantity y unit_price) y "observations" (resumen técnico breve de 1-3 líneas).`;

      const res = await base44.integrations.Core.InvokeLLM({
        prompt,
        response_json_schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  description: { type: 'string' },
                  quantity: { type: 'number' },
                  unit_price: { type: 'number' },
                },
                required: ['description', 'quantity', 'unit_price'],
              },
            },
            observations: { type: 'string' },
          },
          required: ['items'],
        },
      });

      const items = (res.items || []).map((it) => ({
        description: it.description, quantity: Number(it.quantity) || 1,
        unit_price: Number(it.unit_price) || 0, discount: 0,
        total: (Number(it.quantity) || 1) * (Number(it.unit_price) || 0),
        ...(esManoDeObra(it.description) && ivaMO !== 'aparte' ? { iva_modo: ivaMO } : {}),
      }));
      const iva_rate = 21;
      const { subtotal, iva_amount, total } = totalesDocumento(items, iva_rate);

      const existentes = await base44.entities.Invoice.filter({ doc_type: 'presupuesto' }, { limit: 1000 }).catch(() => ({ items: [] }));
      const doc_number = getNextAvailableNumber((existentes?.items || []).map((d) => d.doc_number || ''));

      await base44.entities.Invoice.create({
        doc_type: 'presupuesto', doc_number, contact_id: plan.contact_id, contact_name: plan.contact_name,
        plan_id: plan.id || '', plan_name: plan.name || '',
        date: format(new Date(), 'yyyy-MM-dd'), status: 'borrador', work_type: 'refrigeracion_industrial',
        items, subtotal, iva_rate, iva_amount, total,
        observations: (res.observations || '') + `\nGenerado automáticamente desde el plano «${plan.name}». Revista precios antes de enviar.`,
      });

      toast.success(`Presupuesto creado`, {
        description: `${total.toFixed(2)} € · revísalo en Documentos`,
        action: { label: 'Abrir', onClick: () => navigate('/Documents?type=presupuesto') },
      });
    } catch (e) {
      console.error(e); toast.error('No se pudo generar el presupuesto', { description: String(e?.message || e) });
    } finally { setGenerating(false); }
  };


  // Escala del plano, siempre visible bajo el dibujo.
  const escalaInfo = useMemo(() => textoEscala({ walls: plan.walls, elements: plan.elements, connections: plan.connections, scale: plan.scale || 50, zoom, gridMeters }), [plan.walls, plan.elements, plan.connections, plan.scale, zoom, gridMeters]);
  const FranjaEscala = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 rounded-md border border-border bg-card px-3 py-1 text-[11px] text-muted-foreground" data-prueba="escala-plano">
      <span className="font-semibold text-foreground">Escala</span>
      <span>{escalaInfo.dibujo}</span>
      <span>{escalaInfo.papel}</span>
    </div>
  );

  // Controles de cuadrícula, movimiento y capas: se reutilizan tal cual en
  // modo normal y en pantalla completa.
  const Controles = (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2">
      {cadcraftOk && (
        <button type="button" onClick={abrirEnCadcraft} disabled={cadcraftAbierto} data-testid="abrir-cadcraft" className="flex items-center gap-1.5 rounded-md border border-primary px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 disabled:opacity-50">
          <Ruler className="w-3.5 h-3.5" /> {cadcraftAbierto ? 'CADCraft abierto…' : 'Abrir en CADCraft'}
        </button>
      )}
      {!cadcraftOk && cadcraftWebOk && (
        <button type="button" onClick={abrirCadcraftWeb} data-prueba="abrir-cadcraft-web" className="flex items-center gap-1.5 rounded-md border border-primary px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10">
          <Ruler className="w-3.5 h-3.5" /> Abrir en CADCraft
        </button>
      )}
      <button type="button" onClick={enviarAOtroCad} data-prueba="enviar-otro-cad" className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"><Ruler className="w-3.5 h-3.5" /> Abrir en otro programa CAD</button>
      <label className="flex items-center gap-1.5 text-xs" data-prueba="proveedor-plano">
        <span className="text-muted-foreground">Precios de</span>
        <select value={proveedorPlano} onChange={(e) => setPlan((p) => ({ ...p, proveedor_tarifa: e.target.value || undefined }))} data-prueba="proveedor-plano-select"
          className="max-w-[190px] rounded-md border border-border bg-input px-2 py-1 text-xs">
          <option value="">Precios de fábrica</option>
          {proveedoresTarifa.map((pv) => <option key={pv.nombre} value={pv.nombre}>{pv.nombre} ({pv.n})</option>)}
        </select>
      </label>
      <button type="button" onClick={() => setPlan((p) => ({ ...p, ocultar_nombres: !p.ocultar_nombres || undefined }))} data-prueba="ocultar-nombres" aria-pressed={!!plan.ocultar_nombres}
        className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${plan.ocultar_nombres ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'}`}>
        {plan.ocultar_nombres ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}{plan.ocultar_nombres ? 'Mostrar nombres' : 'Ocultar nombres'}
      </button>
      <button type="button" onClick={() => setDialogoLeyenda(true)} data-prueba="abrir-leyenda" className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"><Table2 className="w-3.5 h-3.5" /> Leyenda completa</button>
      <button type="button" onClick={() => setMaterialesDialog(true)} data-prueba="abrir-materiales" className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"><Table2 className="w-3.5 h-3.5" /> Hoja de materiales</button>
      <button type="button" onClick={() => setDialogoBoceto(true)} data-testid="boceto-ia" className="flex items-center gap-1.5 rounded-md border border-violet-500 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-500/10"><Wand2 className="w-3.5 h-3.5" /> Dibujar desde boceto (IA)</button>
      <button type="button" onClick={() => setDialogoCAD(true)} data-testid="importar-cad" className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"><FileUp className="w-3.5 h-3.5" /> Importar AutoCAD (DWG o DXF)</button>
      <div className="flex items-center gap-1.5 text-xs">
        <Grid3x3 className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-muted-foreground">Cuadrícula</span>
        {[1, 0.5].map((g) => (
          <button key={g} onClick={() => setGridMeters(g)}
            className="rounded-md border px-2 py-1 text-xs transition-all"
            style={gridMeters === g ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
            {g} m
          </button>
        ))}
        <input type="text" inputMode="decimal" data-prueba="cuadricula-libre" title="Cualquier medida en metros (0,001 = 1 mm)"
          placeholder="otra (m)" className="w-20 rounded-md border border-border bg-background px-1.5 py-1 text-xs"
          defaultValue={[1, 0.5].includes(gridMeters) ? '' : String(gridMeters).replace('.', ',')} key={[1, 0.5].includes(gridMeters) ? 'p' : gridMeters}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          onBlur={(e) => { const v = Number(String(e.target.value).replace(',', '.')); if (Number.isFinite(v) && v >= 0.001 && v <= 50) setGridMeters(v); }} />
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        <Ruler className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-muted-foreground">Movimiento</span>
        <button onClick={() => setSnapMode('libre')}
          className="rounded-md border px-2 py-1 text-xs transition-all"
          style={snapMode === 'libre' ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
          Libre (1 mm)
        </button>
        <button onClick={() => setSnapMode('cuadricula')}
          className="rounded-md border px-2 py-1 text-xs transition-all"
          style={snapMode === 'cuadricula' ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
          A cuadrícula
        </button>
        <button onClick={() => setIman((v) => !v)} data-prueba="plano-iman" title="Engancha al extremo o al centro de las paredes y a los equipos al dibujar; escribe la medida y pulsa Intro."
          className="rounded-md border px-2 py-1 text-xs transition-all"
          style={iman ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
          Imán a puntos
        </button>
      </div>
      <div className="w-px h-6 bg-border" />
      <div className="flex items-center gap-1.5 text-xs">
        <ZoomIn className="w-3.5 h-3.5 text-muted-foreground" />
        <span className="text-muted-foreground">Zoom</span>
        {[0.75, 1, 1.5, 2, 3].map((z) => (
          <button key={z} onClick={() => setZoom(z)}
            className="rounded-md border px-2 py-1 text-xs transition-all"
            style={zoom === z ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
            {z}×
          </button>
        ))}
        <button onClick={() => { setZoom(1); setVistaKey((k) => k + 1); }} data-prueba="plano-centrar"
          className="rounded-md border border-border px-2 py-1 text-xs hover:bg-muted" title="Volver a la vista inicial">
          Centrar
        </button>
        <button onClick={() => setMode(mode === 'pan' ? 'select' : 'pan')} data-prueba="plano-mover"
          className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-all"
          title="Arrastra para desplazar el plano. También: botón central o derecho, barra espaciadora o arrastrar en un hueco."
          style={mode === 'pan' ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
          <Move className="w-3 h-3" /> Mover plano
        </button>
      </div>
      <div className="w-px h-6 bg-border" />
      <div className="flex items-center gap-1.5 text-xs">
        <span className="text-muted-foreground">Capas</span>
        {CAPAS.map((capa) => {
          const on = capasVisibles[capa.id] !== false;
          return (
            <button key={capa.id} onClick={() => setCapasVisibles((v) => ({ ...v, [capa.id]: !on }))}
              className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-all"
              style={{ borderColor: on ? capa.color : 'hsl(var(--border))', color: on ? capa.color : 'hsl(var(--muted-foreground))', background: on ? capa.color + '15' : 'transparent' }}>
              {on ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              {capa.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  // Panel lateral: detalles del elemento, descripción, presupuesto y leyenda.
  const PanelLateral = (
    <div className="rounded-lg border border-border bg-card p-3 overflow-y-auto min-h-0 lg:h-full">
      <PlanoListaElementos walls={plan.walls} elements={plan.elements} connections={plan.connections} scale={plan.scale || 50}
        selectedId={selectedId} onSelect={(id) => { setMode('select'); setSelectedId(id); }} />
      {selectedElement && !['cota', 'trazo', 'texto', 'cad'].includes(selectedElement.type) && (
        <div className="mb-2"><DistanciasEquipo elemento={selectedElement} walls={plan.walls} scale={plan.scale || 50}
          onMover={(id, pos) => setPlan((p) => ({ ...p, elements: p.elements.map((e) => (e.id === id ? { ...e, x: pos.x, y: pos.y } : e)) }))} /></div>
      )}
      <PlanoEquipoDetalles
        element={selectedElement} connection={selectedConnection} wall={selectedWall}
        elements={plan.elements} walls={plan.walls} scale={plan.scale} indiceArticulos={indiceTarifas}
        onColorRecinto={cambiarColorRecinto} onAltoRecinto={cambiarAltoRecinto} onAltoPared={cambiarAltoPared} onCambiarPared={cambiarPared} onLargoPared={cambiarLargo}
        onUpdate={selectedConnection ? actualizarConexion : actualizarElemento}
        onDelete={borrarSeleccion}
        onEditarSala={(roomId) => {
          const ref = plan.walls.find((w) => w.room_id === roomId);
          if (ref) setDialogoSala({ roomId, ancho: ref.room_w_m, largo: ref.room_h_m, alto: ref.alto_m });
        }}
        onBorrarSala={borrarSala}
        onEditarCamara={(roomId) => {
          const ref = plan.walls.find((w) => w.room_id === roomId && w.camara);
          if (ref) setDialogoCamara({ roomId, ancho: ref.room_w_m, largo: ref.room_h_m, alto: ref.alto_m, tipo: ref.tipo, suelo: ref.suelo, espesor: ref.espesor_mm, colorPared: ref.color_pared, colorSuelo: ref.color_suelo });
        }}
        onBorrarCamara={borrarCamara} />
      <div className="mt-3 pt-3 border-t border-border flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[10px] text-muted-foreground">Descripción del proyecto</span>
          <textarea value={plan.description || ''} onChange={(e) => setPlan((p) => ({ ...p, description: e.target.value }))}
            rows={2} className="rounded-md border border-border bg-input px-2 py-1 text-xs resize-none" />
        </label>
        <div className="text-[10px] text-muted-foreground">
          {plan.elements.length} elementos · {plan.walls.length} paredes · {plan.connections.length} conexiones
        </div>
        <div className="rounded-lg border border-border p-2" data-prueba="presupuesto-plano">
          <div className="tech-label mb-1.5">💶 Presupuesto aproximado</div>
          {presupuesto.lineas.length === 0 ? (
            <p className="text-[10px] text-muted-foreground">
              Coloca equipos y tira tuberías: la cifra va saliendo aquí sola.
            </p>
          ) : (
            <>
              <div className="flex max-h-32 flex-col gap-0.5 overflow-y-auto">
                {presupuesto.lineas.map((l, i) => (
                  <div key={i} className="flex justify-between gap-2 text-[10px]">
                    <span className="truncate text-muted-foreground">
                      {l.unidades}{l.unidad ? ` ${l.unidad}` : '×'} {l.concepto}
                    </span>
                    <span className="font-mono">{l.total.toFixed(2)} €</span>
                  </div>
                ))}
              </div>
              <div className="mt-1.5 flex flex-col gap-0.5 border-t border-border pt-1.5 text-[10px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Material</span><span className="font-mono">{presupuesto.materiales.toFixed(2)} €</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Mano de obra (35 %)</span><span className="font-mono">{presupuesto.manoObra.toFixed(2)} €</span></div>
                <label className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground">IVA de la mano de obra
                  <select value={ivaMO} onChange={(e) => elegirIvaMO(e.target.value)} data-prueba="iva-mano-obra" className="h-6 max-w-[140px] rounded border border-input bg-background px-1 text-[10px]">
                    {Object.entries(MODOS_IVA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <div className="flex justify-between text-xs font-bold"><span>Total</span><span className="font-mono">{presupuesto.total.toFixed(2)} €</span></div>
              </div>
              <p className="mt-1.5 flex gap-1 text-[9px] leading-snug text-amber-600">
                <AlertTriangle className="mt-0.5 h-2.5 w-2.5 flex-shrink-0" />{presupuesto.aviso}
              </p>
            </>
          )}
        </div>
        <LeyendaPlano />

        {/* Botón para abrir el 3D. La vista ocupa toda la pantalla al abrirse,
            así el panel no le roba espacio al lienzo de dibujo. */}
        <button type="button" onClick={() => setVer3D(true)}
          className="group flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
          <span className="flex items-center gap-1.5"><Box className="w-3.5 h-3.5" /> Ver en 3D</span>
          <span className="text-[10px] opacity-80">↗</span>
        </button>
        {plan.vista3d_url ? (
          <a href={plan.vista3d_url} target="_blank" rel="noopener"
            className="flex items-center gap-1 text-[10px] text-primary hover:underline">
            <FileDown className="w-3 h-3" /> Vista 3D guardada con el plano
          </a>
        ) : (
          <p className="text-[10px] text-muted-foreground">La vista 3D se guarda como imagen al guardar el plano.</p>
        )}
        {actualizando3D && <p className="text-[10px] text-primary">Actualizando la vista 3D…</p>}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
            <span className="text-black font-bold text-sm">PF</span>
          </div>
          <div>
            <h1 className="text-lg font-bold">Planos Frigoríficos</h1>
            <p className="text-xs text-muted-foreground">Diseña la instalación y genera el presupuesto con IA</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={nuevoPlano} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted">
            <Plus className="w-4 h-4" /> Nuevo
          </button>
          <button onClick={guardar} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground hover:opacity-90 disabled:opacity-50">
            <Save className="w-4 h-4" /> {saving ? 'Guardando…' : 'Guardar'}
          </button>
          <button onClick={generarPresupuestoIA} disabled={generating}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-black hover:opacity-90 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
            <Sparkles className="w-4 h-4" /> {generating ? 'Generando…' : 'Presupuesto IA'}
          </button>
        </div>
      </div>

      {/* Segunda fila de acciones: auto-conectar, polilínea, PDF, CAD, imprimir, Gmail */}
      <div className="flex items-center gap-2 flex-wrap">
        <button onClick={autoConectarPlano} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted">
          <Link2 className="w-3.5 h-3.5" /> Auto-conectar
        </button>
        <button onClick={() => setDialogoCatalogo(true)}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}
          title="Añadir un elemento o maquinaria propia al catálogo">
          <Plus className="w-3.5 h-3.5" /> Añadir elemento
          </button>
        <button onClick={() => setIconosDialog(true)}
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted"
          title="Editar los iconos existentes: regenerar con IA, cambiar la imagen o quitar el icono">
          <Wand2 className="w-3.5 h-3.5" style={{ color: '#7C3AED' }} /> Editar iconos
        </button>        <button onClick={() => setPolyline((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs"
          style={polyline
            ? { borderColor: '#00A0E9', background: '#00A0E922', color: '#00A0E9', fontWeight: 600 }
            : { borderColor: 'hsl(var(--border))' }}>
          <Spline className="w-3.5 h-3.5" /> {polyline ? 'Trazado a mano ON' : 'Trazado a mano'}
        </button>
        <button onClick={() => setOrto((v) => !v)} data-prueba="orto"
          title="Con los 90° activados cada tramo sale recto en horizontal o vertical; desactívalos para trazar en cualquier ángulo"
          className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs"
          style={orto
            ? { borderColor: '#10b981', background: '#10b98122', color: '#10b981', fontWeight: 600 }
            : { borderColor: 'hsl(var(--border))' }}>
          {orto ? 'Codos a 90° ON' : 'Ángulo libre'}
        </button>
        <div className="w-px h-5 bg-border mx-0.5" />
        <button onClick={() => setFullscreen((v) => !v)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: '#0f172a' }}>
          {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          {fullscreen ? 'Salir pantalla' : 'Pantalla completa'}
        </button>
        <button onClick={() => setExportarDialog(true)} data-prueba="boton-exportar" className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted"
          title="Guardar o imprimir el plano por apartados: PDF, impresión o CAD">
          <FileDown className="w-3.5 h-3.5" /> Guardar / imprimir…
        </button>
        <button onClick={() => setVer3D(true)}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
          <Box className="w-3.5 h-3.5" /> Visor 3D
        </button>
        <button onClick={() => setInformeDialog(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: '#2563eb' }}>
          <ShieldCheck className="w-3.5 h-3.5" /> Informe aseguradora
        </button>
        <button onClick={borrarSeleccion} disabled={!selectedId}
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-40">
          <Eraser className="w-3.5 h-3.5" /> Borrar selección
        </button>
        <button onClick={limpiarPlano}
          className="flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10">
          <Trash2 className="w-3.5 h-3.5" /> Limpiar plano
        </button>
        <button onClick={() => setGmailDialog(true)} className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: '#D44638' }}>
          <Mail className="w-3.5 h-3.5" /> Enviar por Gmail
        </button>
        {plan.id && (
          <button onClick={borrarPlano} className="flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10 ml-auto">
            <Trash2 className="w-3.5 h-3.5" /> Borrar plano
          </button>
        )}
      </div>

      {/* Barra superior: plano, cliente, escala */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="flex flex-col gap-1">
          <label className="flex items-center justify-between text-[10px] text-muted-foreground">Plano
            <button type="button" onClick={() => setMenuPlanos(true)} data-prueba="abrir-menu-planos" className="rounded border border-sky-300 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 hover:bg-sky-100">Menú de planos</button>
          </label>
          <select
            value={plan.id || ''}
            onChange={(e) => cargarPlano(e.target.value)}
            className="rounded-lg border border-border bg-input px-2 py-2 text-xs">
            <option value="">— Nuevo plano —</option>
            {planos.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.contact_name ? ` · ${p.contact_name}` : ''}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-muted-foreground">Cliente</label>
          <BuscadorCliente contacts={contacts} value={plan.contact_id}
            onValueChange={(id) => {
              const c = contacts.find((x) => x.id === id);
              setPlan((p) => ({ ...p, contact_id: id, contact_name: c ? (c.full_name || c.name || c.company || '') : '' }));
            }}
            placeholder="Vincula un cliente…" />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-[10px] text-muted-foreground">Nombre del plano · escala del dibujo (px por metro)</label>
          <div className="flex gap-1.5">
            <input value={plan.name} onChange={(e) => setPlan((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ej. Cámara frigorífica nave 3"
              className="flex-1 rounded-lg border border-border bg-input px-2 py-2 text-xs" />
            <select value={plan.scale} onChange={(e) => cambiarEscala(parseInt(e.target.value))}
              className="rounded-lg border border-border bg-input px-2 py-2 text-xs">
              {[30, 50, 80, 100].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>

      <PantallaCompleta open={fullscreen} compacto={compacto} onClose={() => setFullscreen(false)}
        cabecera={!compacto ? (
          <button type="button" data-prueba="plano-plegar-barras" onClick={alternarBarras}
            aria-pressed={barrasPlegadas}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
            title={barrasPlegadas ? 'Ver las barras de CAD y de vista' : 'Plegar las barras de CAD y de vista para ver más plano'}>
            {barrasPlegadas ? <PanelTopOpen className="w-3.5 h-3.5" /> : <PanelTopClose className="w-3.5 h-3.5" />}
            {barrasPlegadas ? 'Ver todas las barras' : 'Más espacio para el plano'}
          </button>
        ) : (
          <>
            <button type="button" data-prueba="plano-herramientas" onClick={() => setHerramientasAbiertas((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs border border-border bg-card">
              {herramientasAbiertas ? 'Cerrar herramientas' : 'Herramientas y equipos'}
            </button>
            <button type="button" data-prueba="plano-mover-cabecera" onClick={() => setMode(mode === 'pan' ? 'select' : 'pan')}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs border"
              style={mode === 'pan' ? { borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary)/0.15)', color: 'hsl(var(--primary))', fontWeight: 600 } : { borderColor: 'hsl(var(--border))' }}>
              <Move className="w-3.5 h-3.5" /> Mover plano
            </button>
            <button type="button" data-prueba="plano-datos" onClick={() => document.getElementById('plano-panel-datos')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs border border-border bg-card">
              Datos
            </button>
          </>
        )}>
        {fullscreen ? (
          // ── Pantalla completa real: barra superior con menús y el lienzo a
          //    toda la superficie. Sin scroll para alcanzar las herramientas.
          <div className={`flex flex-col gap-2 ${L('lg:min-h-0 lg:flex-1')}`}>
            <div data-prueba="plano-panel-herramientas"
              className={compacto
                ? (herramientasAbiertas
                  ? 'fixed inset-x-2 z-[10010] flex flex-col gap-2 overflow-y-auto rounded-xl border border-border bg-background p-2 shadow-2xl'
                  : 'hidden')
                : 'lg:block flex flex-col gap-2'}
              style={compacto && herramientasAbiertas ? {
                top: 'calc(env(safe-area-inset-top, 0px) + 3.25rem)', maxHeight: 'calc(100dvh - 4.5rem)',
                overscrollBehavior: 'contain', touchAction: 'pan-y', WebkitOverflowScrolling: 'touch',
              } : undefined}>
            <PlanoBarraSuperior
              mode={mode} activeType={activeType} connectType={connectType} manual={polyline}
              onPick={(accion) => { onPick(accion); if (compacto) setHerramientasAbiertas(false); }}
              onSala={() => setDialogoSala({ nuevo: true })}
              onCamara={() => setDialogoCamara({ nuevo: true })}
              onCalculo={() => setDialogoCalculo(true)}
              onUndo={undo} onRedo={redo} onCopy={copiar} onCut={cortar} onPaste={pegar}
              canUndo={canUndo} canRedo={canRedo} canCopy={canCopy} canPaste={canPaste}
              saving={saving} onSave={guardar} onPDF={() => setExportarDialog(true)}
              on3D={() => setVer3D(true)} onCAD={() => setDialogoCAD(true)} onExit={() => setFullscreen(false)}
              extraPorCat={extraPorCat} iaIcons={iaIcons} onAddElement={() => setDialogoCatalogo(true)}
              onEditarIconos={() => setIconosDialog(true)} compacta={!compacto && barrasPlegadas} />
            {(compacto || !barrasPlegadas) && BarraCad}

            {(compacto || !barrasPlegadas) && Controles}
            </div>
            {/* En móvil/tablet el contenido fluye en su altura natural y el
              contenedor exterior hace scroll: así se ven los datos, el visor
              3D y el presupuesto que van debajo del lienzo. En escritorio el
              lienzo se reparte el espacio con el panel lateral sin scroll. */}
            <div className={`flex flex-col gap-3 ${L('lg:flex-row lg:flex-1 lg:min-h-0')}`}>
              <div className={compacto ? 'hidden' : `hidden lg:block ${barrasPlegadas ? 'lg:w-[284px]' : 'lg:w-[230px]'} lg:flex-shrink-0 lg:min-h-0`}>
                <PlanoPanelCatalogo activeType={activeType} onPick={onPick} extraPorCat={extraPorCat} iaIcons={iaIcons} />
              </div>
              <div className={`flex flex-col gap-1 ${L('lg:flex-1 lg:min-h-0')}`}>
                <div className="flex items-center gap-1 self-start rounded-lg bg-slate-100 p-0.5 text-xs" role="tablist">
                  {[['2d', 'Plano 2D'], ['3d', 'Vista 3D']].map(([id, et]) => (
                    <button key={id} role="tab" aria-selected={vistaPlano === id} data-prueba={`pestana-${id}`} onClick={() => setVistaPlano(id)}
                      className="rounded-md px-3 py-1.5 font-semibold transition-colors"
                      style={vistaPlano === id
                        ? { background: '#FFFFFF', color: '#0F172A', boxShadow: '0 1px 2px rgba(15,23,42,0.08), inset 0 -2px 0 var(--estudio-familia, #06B6D4)' }
                        : { color: '#475569' }}>
                      {et}
                    </button>
                  ))}
                </div>
                <div data-prueba="plano-lienzo" className={`${compacto ? 'h-[calc(100dvh-8.5rem)] min-h-[320px]' : 'h-[calc(100dvh-8rem)] lg:h-auto lg:flex-1 lg:min-h-0'} ${vistaPlano === '2d' ? '' : 'hidden'}`}>
                  <PlanoCanvas
                    walls={plan.walls} elements={plan.elements} connections={plan.connections}
                    selectedId={selectedId} mode={mode} activeElement={activeElement} connectType={connectType}
                    polyline={polyline} orto={orto} scale={plan.scale} gridMeters={gridMeters} snapMode={snapMode} iman={iman} onCursor={setCursorM} zoom={zoom} onZoom={setZoom} vistaKey={vistaKey}
                    paredNueva={paredNueva} onParedNueva={setParedNueva} capasVisibles={capasVisibles} onChange={handleChange} onConexionCreada={onConexionCreada} onElementoColocado={onElementoColocado} cadCat={catDeCapa(capaCad)} cadOrto={cadOrto} ocultarNombres={!!plan.ocultar_nombres} fullscreen />
                </div>
                {vistaPlano === '3d' && (
                  <div className="overflow-y-auto rounded-lg border border-border bg-card p-2 lg:flex-1 lg:min-h-0" data-testid="vista-3d-integrada">
                    <Vista3DPlanoFrigorifico walls={plan.walls} elements={plan.elements} connections={plan.connections} scale={plan.scale} />
                  </div>
                )}
                {FranjaEscala}
                <div className="hidden lg:flex items-center gap-3 rounded-md border border-border bg-card px-3 py-1 text-[11px] text-muted-foreground" data-testid="barra-estado">
                  <span className="tabular-nums w-40">{cursorM ? `X ${cursorM.x.toFixed(3)}  Y ${cursorM.y.toFixed(3)} m` : 'X —  Y —'}</span>
                  <button onClick={() => setIman((v) => !v)} className={iman ? 'font-bold text-primary' : ''}>IMÁN {iman ? 'ON' : 'OFF'}</button>
                  <button onClick={() => setSnapMode(snapMode === 'libre' ? 'cuadricula' : 'libre')}>{snapMode === 'libre' ? 'LIBRE 1 mm' : `CUADRÍCULA ${String(gridMeters).replace('.', ',')} m`}</button>
                  <span className="ml-auto">Zoom {Math.round(zoom * 100)}%</span>
                </div>
              </div>
              <div id="plano-panel-datos" className={L('lg:w-[300px] lg:flex-shrink-0 lg:max-h-none')}>
                {PanelLateral}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg border border-border bg-card p-3">
              <PlanoPaleta mode={mode} activeType={activeType} connectType={connectType} manual={polyline} onPick={onPick}
                onSala={() => setDialogoSala({ nuevo: true })}
                onCamara={() => setDialogoCamara({ nuevo: true })}
              onCalculo={() => setDialogoCalculo(true)}
                onUndo={undo} onRedo={redo} onCopy={copiar} onCut={cortar} onPaste={pegar}
                canUndo={canUndo} canRedo={canRedo} canCopy={canCopy} canPaste={canPaste}
                extraElementos={extraItems} iaIcons={iaIcons} onCrearIconoIA={crearIconoIA}
                onAddElement={() => setDialogoCatalogo(true)}
                onEditarIconos={() => setIconosDialog(true)} />
            </div>
            {BarraCad}
            {Controles}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3">
              <PlanoCanvas
                walls={plan.walls} elements={plan.elements} connections={plan.connections}
                selectedId={selectedId} mode={mode} activeElement={activeElement} connectType={connectType}
                polyline={polyline} orto={orto} scale={plan.scale} gridMeters={gridMeters} snapMode={snapMode} iman={iman} zoom={zoom} onZoom={setZoom} vistaKey={vistaKey}
                paredNueva={paredNueva} onParedNueva={setParedNueva} capasVisibles={capasVisibles} onChange={handleChange} onConexionCreada={onConexionCreada} onElementoColocado={onElementoColocado} cadCat={catDeCapa(capaCad)} cadOrto={cadOrto} ocultarNombres={!!plan.ocultar_nombres} fullscreen={false} />
              {PanelLateral}
            </div>
            {FranjaEscala}
          </div>
        )}
      </PantallaCompleta>

      {/* Pad de movimiento flotante: aparece al seleccionar un equipo para
          ajustar su posición en el móvil sin arrastrar. */}
      {selectedElement && (
        <ControlMoverFlotante
          step={Math.max(2, 0.1 * (plan.scale || 50))}
          onMover={moverElemento}
        />
      )}

      {/* Botón flotante para entrar/salir de pantalla completa: siempre
          accesible aunque el botón de la barra quede fuera de vista. */}
      <button
        onClick={() => setFullscreen((v) => !v)}
        title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        className="fixed bottom-20 lg:bottom-6 right-4 z-[9998] flex items-center gap-1.5 rounded-full px-3.5 py-3 text-xs font-bold text-white shadow-2xl hover:scale-105 transition-transform"
        style={{ background: 'linear-gradient(135deg,#00D4FF,#7C3AED)' }}>
        {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        {fullscreen ? 'Salir' : 'Pantalla completa'}
      </button>

      {/* Visor 3D de la instalación */}
      {ver3D && createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-3 sm:p-4" onClick={() => setVer3D(false)}>
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl bg-card border border-border shadow-2xl p-3 sm:p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Box className="w-4 h-4" style={{ color: '#7C3AED' }} /> Visor 3D de la instalación
                </h3>
                <p className="text-[11px] text-muted-foreground">Así vería el cliente cómo queda la instalación</p>
              </div>
              <button onClick={() => setVer3D(false)} className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">Cerrar</button>
            </div>
            <Vista3DPlanoFrigorifico walls={plan.walls} elements={plan.elements} connections={plan.connections} scale={plan.scale} />
          </div>
        </div>,
        document.body
      )}

      {/* Diálogo: enviar el plano por Gmail */}
      {gmailDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => !enviando && setGmailDialog(false)}>
          <div className="w-full max-w-md rounded-xl bg-card border border-border p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: '#D44638' }}>
                <Mail className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold">Enviar plano por Gmail</h3>
                <p className="text-[11px] text-muted-foreground">Se envía desde tu cuenta de Gmail conectada</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-muted-foreground">Para (correo del cliente)</span>
                <input value={gmailForm.to} onChange={(e) => setGmailForm((f) => ({ ...f, to: e.target.value }))}
                  placeholder="cliente@email.com" type="email"
                  className="rounded-md border border-border bg-input px-2 py-1.5 text-xs" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-muted-foreground">Asunto</span>
                <input value={gmailForm.subject} onChange={(e) => setGmailForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder={`Plano frigorífico — ${plan.name || 'instalación'}`}
                  className="rounded-md border border-border bg-input px-2 py-1.5 text-xs" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] text-muted-foreground">Mensaje</span>
                <textarea value={gmailForm.body} onChange={(e) => setGmailForm((f) => ({ ...f, body: e.target.value }))}
                  rows={4} className="rounded-md border border-border bg-input px-2 py-1.5 text-xs resize-none" />
              </label>
              <p className="text-[10px] text-muted-foreground">Se adjuntará el PDF del plano automáticamente.</p>
            </div>
            <div className="flex justify-end gap-2 mt-3">
              <button onClick={() => setGmailDialog(false)} disabled={enviando}
                className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted">Cancelar</button>
              <button onClick={enviarPorGmail} disabled={enviando}
                className="rounded-md px-3 py-1.5 text-xs text-white hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5"
                style={{ background: '#D44638' }}>
                <Mail className="w-3.5 h-3.5" /> {enviando ? 'Enviando…' : 'Enviar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Informe técnico para aseguradora: genera PDF estructurado con fotos,
          lista de materiales y doble firma a partir del plano actual. */}
      <InformeAseguradoraDialog
        open={informeDialog}
        onClose={() => setInformeDialog(false)}
        plan={plan}
        elements={plan.elements}
        walls={plan.walls}
        connections={plan.connections}
        empresa={empresa}
        contacts={contacts}
      />

      {/* Diálogo para añadir un elemento/maquinaria propia al catálogo del
          plano: se elige el apartado y la IA busca el icono. */}
      <GestorCatalogoPlano
        open={dialogoCatalogo}
        onClose={() => setDialogoCatalogo(false)}
        onSaved={cargarCatalogoExtra}
      />

      {/* Gestor de iconos: crear la versión IA de cualquier símbolo, elegirla
          o editarla a mano. */}
      <GestorIconosPlano
        open={iconosDialog}
        onClose={() => setIconosDialog(false)}
        onSaved={cargarCatalogoExtra}
      />

      {/* Diálogo para dibujar o editar una sala (habitáculo cuadrado o
          rectangular). Pide ancho y largo en metros; al confirmar dibuja las
          cuatro paredes, y al editar, las redibuja con las medidas nuevas. */}
      <DialogoBocetoIA abierto={dialogoBoceto} plan={plan} onCerrar={() => setDialogoBoceto(false)}
        onAplicar={(out) => handleChange({ walls: out.walls, elements: out.elements, connections: out.connections })} />
      <CadcraftWebPlano abierto={!!cadcraftWeb} nombre={cadcraftWeb?.nombre} dxf={cadcraftWeb?.dxf || ''} onGuardado={traerDeCadcraft} onCerrar={() => setCadcraftWeb(null)} />
      <DialogoImportarCAD open={dialogoCAD} escala={plan.scale || 50} onImportar={importarCAD} onClose={() => setDialogoCAD(false)} />

      <DialogoSala
        open={!!dialogoSala}
        valorInicial={dialogoSala && !dialogoSala.nuevo ? { ancho: dialogoSala.ancho, largo: dialogoSala.largo, alto: dialogoSala.alto } : null}
        onConfirm={(dims) => dialogoSala?.nuevo ? crearSala(dims) : actualizarSala(dialogoSala.roomId, dims)}
        onClose={() => setDialogoSala(null)} />

      {/* Diálogo para dibujar o editar una cámara frigorífica. Pide medidas,
          tipo (positiva/negativa), suelo sanitario y espesor del panel, y la
          dibuja como un recinto panelado distinto a una pared. */}
      <DialogoMisPlanos open={menuPlanos} onClose={() => setMenuPlanos(false)} planos={planos} planoActualId={plan.id} onAbrir={abrirDesdeMenu} onNuevo={nuevoPlano} />
      <DialogoLeyendaPlano open={dialogoLeyenda} onClose={() => setDialogoLeyenda(false)} plan={plan} />
      <DialogoMaterialesPlano open={materialesDialog} onClose={() => setMaterialesDialog(false)} plan={plan} empresa={empresa} />
      <DialogoExportarPlano open={exportarDialog} onClose={() => setExportarDialog(false)} onConfirm={onExportar} />
      <DialogoRecomendarEquipos open={dialogoCalculo} plan={plan} indice={indiceTarifas} onClose={() => setDialogoCalculo(false)} onAplicar={aplicarRecomendacion} />
      <DialogoCamara
        open={!!dialogoCamara}
        valorInicial={dialogoCamara && !dialogoCamara.nuevo
          ? { ancho: dialogoCamara.ancho, largo: dialogoCamara.largo, alto: dialogoCamara.alto, tipo: dialogoCamara.tipo, suelo: dialogoCamara.suelo, espesor: dialogoCamara.espesor, colorPared: dialogoCamara.colorPared, colorSuelo: dialogoCamara.colorSuelo }
          : null}
        onConfirm={(datos) => dialogoCamara?.nuevo ? crearCamara(datos) : actualizarCamara(dialogoCamara.roomId, datos)}
        onClose={() => setDialogoCamara(null)} />

      {/* Diálogo que pide el diámetro (tubería) o el cable (eléctrica) al
          trazar una línea nueva. */}
      {fichaDialogo && (() => {
        const el = plan.elements.find((e) => e.id === fichaDialogo.id);
        if (!el) return null;
        return (
          <DialogoFichaTecnica elemento={el} def={elementoDe(el.type)}
            onSave={(cambio) => { setPlan((p) => ({ ...p, elements: p.elements.map((e) => e.id === el.id ? { ...e, ...cambio } : e) })); setFichaDialogo(null); }}
            onClose={() => setFichaDialogo(null)} />
        );
      })()}
      {conexionDialogo && (() => {
        const conn = plan.connections.find((c) => c.id === conexionDialogo.id);
        if (!conn) return null;
        return (
          <DialogoNuevaConexion
            connection={conn} elements={plan.elements} scale={plan.scale}
            onSave={(patch) => actualizarConexionPorId(conn.id, patch)}
            onClose={() => setConexionDialogo(null)} />
        );
      })()}
    </div>
  );
}

// Pantalla completa del editor: cuando está activa, portaliza la paleta, los
// controles y el lienzo sobre el body para que ocupen todo el dispositivo;
// cuando no, los deja en su sitio sin tocar el layout.
function PantallaCompleta({ open, onClose, children, cabecera = null, compacto = false }) {
  if (!open) return <>{children}</>;
  return createPortal(
    <div className="gpt-estudio fixed inset-0 z-[9999] flex flex-col gap-2 overflow-hidden"
      data-familia="refrigeracion"
      style={{
        // Light Studio: fondo gris muy claro y variables de la familia
        // Refrigeración (celeste), como el resto de pantallas técnicas.
        ...variablesFamilia(familiaDePagina('PlanoFrigorifico')),
        background: '#F8FAFC',
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 8px)',
        paddingRight: 'calc(env(safe-area-inset-right, 0px) + 8px)',
      }}>
      <div className="flex items-center justify-end flex-wrap gap-2">
        <span className="mr-auto hidden sm:flex items-center gap-2 pl-1 text-sm font-semibold text-slate-900">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--estudio-familia)' }} />
          Plano frigorífico
        </span>
        {cabecera}
        <button onClick={onClose}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-white hover:opacity-90"
          style={{ background: '#0f172a' }}>
          <Minimize2 className="w-3.5 h-3.5" /> Salir pantalla completa
        </button>
      </div>
      <div className={`flex-1 min-h-0 flex flex-col gap-2 overflow-y-auto ${compacto ? '' : 'lg:overflow-hidden'}`} style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>{children}</div>
    </div>,
    document.body
  );
}