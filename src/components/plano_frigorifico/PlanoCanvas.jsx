import { puntosImantables, imanCercano, parsearMedida, extremoConLargo, distanciasAParedes, ladoMasCercano, colocarADistancia, LADOS, NOMBRE_LADO, textoMetros } from '@/lib/planoImanes';
import PlanoRutaRealista from './PlanoRutaRealista';
import { numerarElementos, codigosConexiones } from '@/lib/planoNumeracion';
import { LINEAS, esLineaAgua, LINEAS_FRIGO, lineaSugerida } from '@/lib/planoLineas';
import { materialDe, espesorPared, MATERIALES_PARED, tieneCamaraAire, grosorCamaraAire } from '@/lib/planoParedes';
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { crearConexion } from '@/lib/planoCalculo';
import { CAT_CAPA, CAT_COLOR } from '@/lib/planoFrigorificoCatalogo';
import { contarCodos } from '@/lib/planoRecorrido';
import { esHueco, encajarEnPared, TIPOS_HUECO } from '@/lib/planoHuecos';
import PlanoSimbolo from './PlanoSimbolo';
import { medirEntre, esCad, trazadoCad, segmentosCad, crearFormaCad, puntosImanCad, segmentosImanes, imanCad, ortogonal, trasladarElemento, longitudCad, areaCad, arcoPorTresPuntos, NOMBRE_FORMA } from '@/lib/planoCad';

// Herramientas de dibujo CAD: cada una es un modo del lienzo y su forma.
export const MODOS_CAD = { linea: 'linea', polilinea: 'polilinea', rect: 'rect', arco: 'arco', circulo: 'circulo' };
const PUNTOS_FORMA = { linea: 2, rect: 2, circulo: 2, arco: 3 };

// Lienzo SVG del diseñador de planos frigoríficos con distribución de aire.
//
// Modos:
//  - select: mover/seleccionar equipos, paredes y conexiones.
//  - wall:   dibujar paredes encadenando segmentos.
//  - place:  soltar un elemento del catálogo.
//  - connect: unir dos equipos con una conexión (tubería, eléctrica o
//             conducto según `connectType`).
//
// La cuadrícula se configura en metros (1 m por defecto, 0,5 m si se quiere
// más fino), y el movimiento puede ser libre a pasos de 0,1 m o engancharse
// a la cuadrícula. Las capas (frigorífico, ventilación, eléctrico, seguridad,
// estructura) se muestran u ocultan sin borrar lo que ya está dibujado.

// Superficie de dibujo. Se ha ampliado para que quepan instalaciones grandes
// (varias cámaras y salas) sin quedarse sin sitio. Las coordenadas guardadas de
// los planos antiguos no cambian: siguen en su sitio, solo hay más lienzo.
export const CANVAS_W = 1600;
export const CANVAS_H = 1100;

// Giro (grados) y espejo de un icono: se guardan en el elemento como rot, flip_x, flip_y.
export function transformacionIcono(el) {
  const r = Number(el.rot) || 0;
  const fx = el.flip_x ? -1 : 1, fy = el.flip_y ? -1 : 1;
  return `translate(${el.x},${el.y})${r ? ` rotate(${r})` : ''}${fx === -1 || fy === -1 ? ` scale(${fx},${fy})` : ''}`;
}

function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

const CONN_COLOR = Object.fromEntries(Object.entries(LINEAS).map(([k, v]) => [k, v.color]));

// Convierte una secuencia de puntos en una polilínea ortogonal con codos a 90°.
function ortogonalizar(pts) {
  if (pts.length < 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = out[out.length - 1], b = pts[i];
    if (a.x === b.x || a.y === b.y) { out.push(b); continue; }
    out.push({ x: b.x, y: a.y });
    out.push(b);
  }
  return out;
}

// Devuelve los puntos de una polilínea desplazados `off` píxeles a un lado
// (perpendicular a cada tramo). Sirve para dibujar líneas paralelas: los
// conductos (doble pared) y las tuberías (línea de gas y de líquido juntas).
function offsetPts(pts, off) {
  return pts.map((p, i) => {
    const prev = pts[i - 1], next = pts[i + 1];
    let dx = 0, dy = 0;
    if (next) { dx = next.x - p.x; dy = next.y - p.y; }
    else if (prev) { dx = p.x - prev.x; dy = p.y - prev.y; }
    const L = Math.hypot(dx, dy) || 1;
    return { x: p.x + (-dy / L) * off, y: p.y + (dx / L) * off };
  });
}

// Capa a la que pertenece una conexión según su tipo.
function capaConexion(c) {
  if (c.type === 'conducto') return 'ventilacion';
  if (c.type === 'electrica') return 'electrico';
  return 'frio';
}

export default function PlanoCanvas({
  walls, elements, connections, selectedId, mode, activeElement, connectType, polyline, orto = true,
  scale = 50, gridMeters = 1, snapMode = 'libre', iman = true, onCursor, capasVisibles = {}, onChange,
  onConexionCreada, onElementoColocado, fullscreen = false, zoom = 1, onZoom, vistaKey = 0, cadCat = 'estructura', cadOrto = false,
  paredNueva = null, onParedNueva, ocultarNombres = false, lineaPedida = null,
}) {
  const svgRef = useRef(null);
  const numeros = useMemo(() => (ocultarNombres ? numerarElementos(elements) : null), [ocultarNombres, elements]);
  const codigos = useMemo(() => (ocultarNombres ? codigosConexiones(connections) : null), [ocultarNombres, connections]);
  // Desplazamiento de la vista: esquina superior izquierda de lo que se ve, en
  // unidades del lienzo. El zoom y el desplazamiento se hacen con el viewBox,
  // no con barras de scroll, así se puede arrastrar el plano en cualquier
  // pantalla (ratón, trackpad o dedo).
  const [vista, setVista] = useState({ x: 0, y: 0 });
  const [panDrag, setPanDrag] = useState(null);
  const [espacio, setEspacio] = useState(false);
  const vistaRef = useRef(vista);
  const zoomRef = useRef(zoom);
  const zoomPrevio = useRef(zoom);
  vistaRef.current = vista;
  zoomRef.current = zoom;
  const vw = CANVAS_W / zoom, vh = CANVAS_H / zoom;
  const [mouse, setMouse] = useState(null);
  const [wallStart, setWallStart] = useState(null);
  const [drag, setDrag] = useState(null);
  const [connFrom, setConnFrom] = useState(null);
  const [connPath, setConnPath] = useState([]);
  // Trazado a mano: qué hace el siguiente punto (curva a nivel, sube o baja) y por dónde sale del equipo.
  const [trazo, setTrazo] = useState({ accion: 'curva', dz: 0.5, salida: 'superior', linea: 'ambas' });
  // Los botones de la barra (línea de alta / de baja) eligen qué tubería se dibuja.
  useEffect(() => { if (lineaPedida) setTrazo((t) => (t.linea === lineaPedida ? t : { ...t, linea: lineaPedida })); }, [lineaPedida]);
  // Cota: primer clic guarda el origen, el segundo cierra la línea de medida.
  const [cotaStart, setCotaStart] = useState(null);
  // Mano alzada: puntos recogidos mientras se arrastra.
  const [trazoPts, setTrazoPts] = useState(null);
  // Dibujo CAD: puntos ya marcados de la forma en curso y último clic (para el doble clic).
  const [cadPts, setCadPts] = useState([]);
  const ultimoCad = useRef({ t: 0, x: 0, y: 0 });
  const esModoCad = !!MODOS_CAD[mode];
  // Medir: dos puntos con imán; la medida se queda en pantalla hasta la siguiente.
  const [medida, setMedida] = useState({ a: null, b: null });
  const ultimoToque = useRef({});
  // Medida escrita con el teclado mientras se dibuja una pared (como en CAD).
  const [tecleado, setTecleado] = useState('');
  const [tecleadoDist, setTecleadoDist] = useState(''); // distancia escrita para colocar un equipo
  const [ladoRef, setLadoRef] = useState(null);       // pared de referencia elegida con Tab (null = la más cercana)
  // Dedos sobre la pantalla (móvil/tableta): con dos dedos se desplaza y se
  // acerca/aleja el plano en cualquier herramienta, sin dibujar nada.
  const dedos = useRef(new Map());
  const gesto = useRef(null);

  // Cuadrícula de CUALQUIER medida (1 mm, 2,5 cm, 0,5 m, 1 m…): el ajuste a cuadrícula usa la medida exacta; si las
  // celdas quedan demasiado juntas para verse, solo se DIBUJAN cada varias (el ajuste sigue siendo el exacto).
  const celda = Math.max(0.0005, gridMeters) * scale;
  const salto = Math.max(1, Math.ceil(8 / celda));
  const major = celda * salto;                              // cuadrícula mayor dibujada
  const minor = major / 5;                                  // subdivisión fina
  const snapStep = snapMode === 'cuadricula' ? celda : 0.001 * scale; // libre = 1 mm (sin límite de cuadrícula)

  // Un elemento y sus conexiones son visibles si su capa lo está. La
  // estructura siempre acompaña al frigorífico, así que no se oculta sola.
  const capaDe = (el) => CAT_CAPA[el?.cat] || 'frio';
  const visible = (el) => capasVisibles[capaDe(el)] !== false;
  const connVisible = (c) => capasVisibles[capaConexion(c)] !== false;

  // Punto del lienzo bajo el puntero. Usa la matriz real del SVG, así es exacto
  // con cualquier zoom, desplazamiento o bandas laterales de la pantalla.
  const toSvg = (e) => {
    const svg = svgRef.current;
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const r = pt.matrixTransform(ctm.inverse());
    return { x: r.x, y: r.y };
  };
  const limitarVista = (v, z = zoomRef.current) => {
    const ancho = CANVAS_W / z, alto = CANVAS_H / z;
    const mx = ancho * 0.15, my = alto * 0.15;
    return {
      x: Math.min(Math.max(v.x, Math.min(0, CANVAS_W - ancho) - mx), Math.max(0, CANVAS_W - ancho) + mx),
      y: Math.min(Math.max(v.y, Math.min(0, CANVAS_H - alto) - my), Math.max(0, CANVAS_H - alto) + my),
    };
  };
  const iniciarPan = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPanDrag({ sx: e.clientX, sy: e.clientY, vx: vista.x, vy: vista.y });
  };
  const snap = (v) => Math.round(v / snapStep) * snapStep;
  // Punto del ratón: rejilla (o 1 mm) y, al dibujar paredes o cotas, imán a
  // extremos, centros, equipos y alineaciones, como el «punto cercano» de CAD.
  const puntoFino = (raw) => {
    if (iman && (mode === 'wall' || mode === 'cota' || mode === 'medir' || esModoCad)) {
      const k = svgRef.current?.getScreenCTM()?.a || 1;
      if (esModoCad || mode === 'medir') {
        // CAD: extremo, punto medio, centro, intersección y perpendicular de paredes y formas.
        const hit = imanCad(raw, { puntos: [...puntosImantables(walls, elements), ...puntosImanCad(elements)], segmentos: segmentosImanes(walls, elements), radio: 12 / k });
        if (hit) return { x: hit.x, y: hit.y, iman: hit.tipo };
      } else {
        const hit = imanCercano(raw, puntosImantables(walls, elements), 12 / k);
        if (hit) return { x: hit.x, y: hit.y, iman: hit.tipo };
      }
    }
    return { x: snap(raw.x), y: snap(raw.y) };
  };

  const hitElement = (p) => [...elements].reverse().find((el) => {
    if (!visible(el)) return false;
    // Cota: se selecciona tocando su línea de medida, no el recuadro del origen.
    if (el.type === 'cota') {
      const x2 = el.datos?.x2 ?? el.x, y2 = el.datos?.y2 ?? el.y;
      return distSeg(p.x, p.y, el.x, el.y, x2, y2) < 8;
    }
    // Forma CAD: se selecciona tocando cualquiera de sus segmentos.
    if (esCad(el)) {
      return segmentosCad(el).some(([a, b]) => distSeg(p.x, p.y, a.x, a.y, b.x, b.y) < 8);
    }
    // Mano alzada: se selecciona tocando cualquiera de sus segmentos.
    if (el.type === 'trazo') {
      const pts = el.datos?.points || [];
      for (let i = 1; i < pts.length; i++) {
        if (distSeg(p.x, p.y, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) < 7) return true;
      }
      return false;
    }
    let w = (el.w_m || 0.5) * scale, h = (el.h_m || 0.5) * scale;
    if ((Math.round((Number(el.rot) || 0) / 90) % 2 + 2) % 2 === 1) [w, h] = [h, w];
    // Zona de pulsación mínima (en pantalla): una puerta es fina y pegada a la pared de la cámara,
    // y sin esto se acababa seleccionando la cámara en vez de la puerta.
    const k = svgRef.current?.getScreenCTM()?.a || 1;
    const minimo = 18 / k;
    w = Math.max(w, minimo); h = Math.max(h, minimo);
    const x0 = el.x - w / 2, y0 = el.y - h / 2;
    return p.x >= x0 && p.x <= x0 + w && p.y >= y0 && p.y <= y0 + h;
  });

  const hitConnection = (p) => connections.find((c) => {
    if (!connVisible(c)) return false;
    const a = elements.find((e) => e.id === c.from_id);
    const b = elements.find((e) => e.id === c.to_id);
    if (!a || !b) return false;
    const pts = [{ x: a.x, y: a.y }, ...(c.path || []), { x: b.x, y: b.y }];
    for (let i = 1; i < pts.length; i++) {
      if (distSeg(p.x, p.y, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) < 7) return true;
    }
    return false;
  });

  // Sala o cámara bajo el puntero: se busca por el recinto completo (no pared a
  // pared) para poder seleccionarla y arrastrarla entera de una vez.
  const roomAt = (p) => walls.find((w) => {
    if (!w.room_id || !w.room_w_m || !w.room_h_m) return false;
    const x0 = w.room_x, y0 = w.room_y;
    return p.x >= x0 && p.x <= x0 + w.room_w_m * scale && p.y >= y0 && p.y <= y0 + w.room_h_m * scale;
  });

  const cerrarConexion = (hit) => {
    // En trazado a mano el recorrido es el que se ha ido marcando, desde el
    // primer equipo hasta el último: con «90°» activado se añaden los codos
    // que hagan falta para que cada tramo salga recto, también el primero y el último.
    const a = elements.find((e) => e.id === connFrom);
    let pts = [];
    if (polyline && a) {
      const camino = [{ x: a.x, y: a.y }, ...connPath, { x: hit.x, y: hit.y }];
      pts = (orto ? ortogonalizar(camino) : camino).slice(1, -1);
    }
    const tipoCon = connectType || 'refrigerante';
    // Con accesorios frigoríficos (válvula de expansión, visor, recibidor, separador de aceite...) la tubería
    // es solo la línea de líquido o solo la de gas, según donde se monte cada uno.
    const linea = tipoCon === 'refrigerante' ? lineaSugerida(a?.type, hit.type, trazo.linea) : 'ambas';
    const nueva = { ...crearConexion(tipoCon, connFrom, hit.id, pts), salida: trazo.salida, linea };
    onChange({ connections: [...connections, nueva], selectedId: nueva.id });
    setConnFrom(null);
    setConnPath([]);
    // Avisa a la página de que se acaba de trazar una línea: así puede abrir
    // el diálogo que pide el diámetro (tubería) o el tipo de cable (eléctrica).
    if (onConexionCreada) onConexionCreada(nueva);
  };

  const puntoSvg = (cx, cy, v, z) => {
    const svg = svgRef.current; const ctm = svg?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    // convierte pantalla → lienzo con la vista y zoom del inicio del gesto
    const r = svg.getBoundingClientRect();
    const k = Math.min(r.width / (CANVAS_W / z), r.height / (CANVAS_H / z));
    const offX = (r.width - (CANVAS_W / z) * k) / 2, offY = (r.height - (CANVAS_H / z) * k) / 2;
    return { x: v.x + (cx - r.left - offX) / k, y: v.y + (cy - r.top - offY) / k, k };
  };
  const medidaDedos = () => { const [a, b] = [...dedos.current.values()]; return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const toqueAbajoCaptura = (e) => {
    if (e.pointerType !== 'touch') return;
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.current.size === 2) {
      // Empieza el gesto de dos dedos: se anula lo que se estuviera haciendo con uno.
      setDrag(null); setPanDrag(null); setTrazoPts(null);
      const m = medidaDedos();
      gesto.current = { ...m, v: vistaRef.current, z: zoomRef.current };
      e.stopPropagation();
    } else if (gesto.current) e.stopPropagation();
  };
  const toqueMovCaptura = (e) => {
    if (e.pointerType !== 'touch' || !dedos.current.has(e.pointerId)) return;
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gesto.current || dedos.current.size < 2) return;
    e.stopPropagation();
    const g = gesto.current; const m = medidaDedos();
    const z2 = Math.min(4, Math.max(0.5, g.z * (m.d / g.d)));
    const antes = puntoSvg(g.cx, g.cy, g.v, g.z); // punto del lienzo bajo el centro inicial
    const ahora = puntoSvg(m.cx, m.cy, { x: 0, y: 0 }, z2); // posición relativa del centro actual
    zoomPrevio.current = z2;
    setVista(limitarVista({ x: antes.x - ahora.x, y: antes.y - ahora.y }, z2));
    if (onZoom) onZoom(Math.round(z2 * 100) / 100);
  };
  const toqueFinCaptura = (e) => {
    if (e.pointerType !== 'touch') return;
    const habia = dedos.current.size;
    dedos.current.delete(e.pointerId);
    if (gesto.current) { e.stopPropagation(); if (dedos.current.size < 2) { gesto.current = null; if (habia >= 2) { setDrag(null); setPanDrag(null); } } }
  };

  const handleDown = (e) => {
    // Desplazar el plano: botón central o derecho, barra espaciadora o herramienta «Mover plano».
    if (e.button === 1 || e.button === 2 || espacio || mode === 'pan') { e.preventDefault(); iniciarPan(e); return; }
    const raw = toSvg(e);
    const p = puntoFino(raw);

    if (mode === 'wall') {
      setTecleado('');
      if (!wallStart) { setWallStart(p); }
      else {
        onChange({ walls: [...walls, { id: crypto.randomUUID(), x1: wallStart.x, y1: wallStart.y, x2: p.x, y2: p.y, ...(paredNueva || {}) }] });
        setWallStart(p);
      }
      return;
    }

    // Medir: distancia, ángulo y componentes entre dos puntos.
    if (mode === 'medir') {
      if (!medida.a || medida.b) setMedida({ a: p, b: null });
      else setMedida({ a: medida.a, b: p });
      return;
    }

    // Dibujo CAD: línea, polilínea, rectángulo, arco y círculo con imán.
    if (esModoCad) {
      let q = p;
      if ((cadOrto || e.shiftKey) && cadPts.length && !p.iman) q = ortogonal(cadPts[cadPts.length - 1], p);
      const ahora = Date.now(), u = ultimoCad.current;
      const doble = ahora - u.t < 350 && Math.hypot(raw.x - u.x, raw.y - u.y) < 10;
      ultimoCad.current = { t: ahora, x: raw.x, y: raw.y };
      const crear = (forma, pts, extra) => {
        const el = crearFormaCad(forma, pts, { cat: cadCat, color: CAT_COLOR[cadCat] || '#7C3AED', ...extra });
        onChange({ elements: [...elements, el], selectedId: el.id });
        setCadPts([]);
      };
      if (mode === 'polilinea') {
        // Doble clic termina; clic sobre el primer punto cierra.
        if (doble && cadPts.length >= 2) { crear('polilinea', cadPts.slice(0, -1).length >= 2 ? cadPts.slice(0, -1) : cadPts); return; }
        const k = svgRef.current?.getScreenCTM()?.a || 1;
        if (cadPts.length >= 3 && Math.hypot(q.x - cadPts[0].x, q.y - cadPts[0].y) < 10 / k) { crear('polilinea', cadPts, { cerrada: true }); return; }
        setCadPts((a) => [...a, q]);
        return;
      }
      const necesarios = PUNTOS_FORMA[mode];
      const acumulados = [...cadPts, q];
      if (acumulados.length < necesarios) { setCadPts(acumulados); return; }
      if (mode === 'arco' && !arcoPorTresPuntos(acumulados[0], acumulados[1], acumulados[2])) { setCadPts([acumulados[0], acumulados[1]]); return; }
      if (Math.hypot(acumulados[1].x - acumulados[0].x, acumulados[1].y - acumulados[0].y) < 2) return;
      crear(mode, acumulados);
      return;
    }

    // Texto: se pregunta el texto y se suelta como anotación en el plano.
    if (mode === 'text') {
      const texto = window.prompt('Texto a añadir en el plano:', 'Nota');
      if (!texto) return;
      const el = {
        id: crypto.randomUUID(), type: 'texto', cat: 'estructura', label: 'Texto',
        glyph: '', color: '#64748b', datos: { text: texto },
        x: p.x, y: p.y, w_m: 0.6, h_m: 0.3, qty: 1,
      };
      onChange({ elements: [...elements, el], selectedId: el.id });
      return;
    }

    // Cota: primer clic = origen, segundo = fin → línea de medida con su longitud.
    if (mode === 'cota') {
      if (!cotaStart) { setCotaStart(p); return; }
      const el = {
        id: crypto.randomUUID(), type: 'cota', cat: 'estructura', label: 'Cota',
        glyph: '', color: '#64748b', datos: { x2: p.x, y2: p.y },
        x: cotaStart.x, y: cotaStart.y, w_m: 0.2, h_m: 0.2, qty: 1,
      };
      onChange({ elements: [...elements, el], selectedId: el.id });
      setCotaStart(null);
      return;
    }

    // Mano alzada: al pulsar empieza a recoger puntos; al soltar crea el trazo.
    if (mode === 'trazo') {
      setTrazoPts([{ x: p.x, y: p.y }]);
      return;
    }

    // Borrador: al tocar un elemento, conexión o pared la borra directamente,
    // igual que la goma de Paint. No pide confirmación: para eso está Deshacer.
    if (mode === 'eraser') {
      const hit = hitElement(p);
      if (hit) { onChange({ elements: elements.filter((e) => e.id !== hit.id), selectedId: null }); return; }
      const c = hitConnection(p);
      if (c) { onChange({ connections: connections.filter((x) => x.id !== c.id), selectedId: null }); return; }
      const wall = walls.find((w) => distSeg(p.x, p.y, w.x1, w.y1, w.x2, w.y2) < 8);
      if (wall) { onChange({ walls: walls.filter((w) => w.id !== wall.id), selectedId: null }); return; }
      return;
    }

    if (mode === 'connect') {
      const hit = hitElement(p);
      if (!connFrom) {
        if (hit) { setConnFrom(hit.id); setConnPath([]); onChange({ selectedId: null }); }
        else { const c = hitConnection(p); if (c) onChange({ selectedId: c.id }); }
        return;
      }
      if (hit && hit.id !== connFrom) { cerrarConexion(hit); return; }
      if (polyline && !hit) {
        const dz = trazo.accion === 'sube' ? Math.abs(trazo.dz) : trazo.accion === 'baja' ? -Math.abs(trazo.dz) : 0;
        setConnPath((pp) => [...pp, dz ? { ...p, dz } : p]);
        if (dz) setTrazo((t) => ({ ...t, accion: 'curva' }));
        return;
      }
      setConnFrom(null); setConnPath([]);
      return;
    }

    if (mode === 'select') {
      // Recorrido de una tubería o cable seleccionado: se arrastran sus puntos,
      // un doble clic en un punto lo borra y un clic en el «+» de un tramo
      // añade un punto nuevo para doblar por donde se quiera.
      const selC = connections.find((c) => c.id === selectedId);
      if (selC && connVisible(selC)) {
        const a = elements.find((e2) => e2.id === selC.from_id);
        const b = elements.find((e2) => e2.id === selC.to_id);
        if (a && b) {
          const path = selC.path || [];
          const cambiar = (nuevoPath) => onChange({ connections: connections.map((c) => (c.id === selC.id ? { ...c, path: nuevoPath } : c)) });
          for (let i = 0; i < path.length; i++) {
            if (Math.hypot(p.x - path[i].x, p.y - path[i].y) < 9) {
              const clave = `${selC.id}:${i}`;
              if (ultimoToque.current.clave === clave && Date.now() - ultimoToque.current.t < 400) {
                ultimoToque.current = {};
                cambiar(path.filter((_, k) => k !== i));
                return;
              }
              ultimoToque.current = { clave, t: Date.now() };
              setDrag({ tipo: 'punto', connId: selC.id, idx: i });
              return;
            }
          }
          const pts = [{ x: a.x, y: a.y }, ...path, { x: b.x, y: b.y }];
          for (let j = 0; j < pts.length - 1; j++) {
            const mx = (pts[j].x + pts[j + 1].x) / 2, my = (pts[j].y + pts[j + 1].y) / 2;
            if (Math.hypot(pts[j + 1].x - pts[j].x, pts[j + 1].y - pts[j].y) > 18 && Math.hypot(p.x - mx, p.y - my) < 8) {
              cambiar([...path.slice(0, j), { x: mx, y: my }, ...path.slice(j)]);
              setDrag({ tipo: 'punto', connId: selC.id, idx: j });
              return;
            }
          }
        }
      }
      const hit = hitElement(p);
      if (hit) { onChange({ selectedId: hit.id }); setDrag({ id: hit.id, ox: p.x - hit.x, oy: p.y - hit.y }); return; }
      const c = hitConnection(p);
      if (c) { onChange({ selectedId: c.id }); return; }
      // Sala o cámara frigorífica: se selecciona y se arrastra ENTERA (sus
      // cuatro paredes a la vez), tanto pulsando dentro del recinto como sobre
      // cualquiera de sus paredes. Antes solo se podía tocar una pared suelta y
      // no había forma de cambiarla de sitio.
      const room = roomAt(p) || walls.find((w) => w.room_id && distSeg(p.x, p.y, w.x1, w.y1, w.x2, w.y2) < 12);
      if (room) {
        onChange({ selectedId: room.id });
        setDrag({
          tipo: 'sala', roomId: room.room_id,
          ox: p.x - room.room_x, oy: p.y - room.room_y,
          base: walls.filter((w) => w.room_id === room.room_id),
        });
        return;
      }
      const wall = walls.find((w) => distSeg(p.x, p.y, w.x1, w.y1, w.x2, w.y2) < 8);
      if (wall) { onChange({ selectedId: wall.id }); return; }
      // Pulsar en un hueco: se deselecciona y, si se arrastra, se desplaza el plano.
      onChange({ selectedId: null });
      iniciarPan(e);
      return;
    }

    // colocación de elemento
    const def = activeElement;
    if (!def) return;
    const el = nuevoElemento(def, p);
    onChange({ elements: [...elements, el], selectedId: el.id });
    if (onElementoColocado) onElementoColocado(el, def);
  };

  // Equipo nuevo en el punto p (los huecos se pegan a la pared más cercana).
  const nuevoElemento = (def, p) => {
    const el = {
      id: crypto.randomUUID(), type: def.id, cat: def.cat, label: def.label,
      glyph: def.glyph, color: CAT_COLOR[def.cat] || def.color || '#888',
      // El icono del elemento personalizado va en datos.image_url para que
      // se guarde con el plano (la imagen es una URL pública, no un campo
      // grande) y PlanoSimbolo la sepa dibujar.
      datos: def.image_url ? { image_url: def.image_url } : {},
      x: p.x, y: p.y, w_m: def.w_m, h_m: def.h_m,
      brand: '', model: '', notes: '', qty: 1,
    };
    // Puertas y ventanas se pegan a la pared más cercana: toman su ángulo,
    // su espesor y el ancho de la ficha, y abren hacia el interior.
    if (esHueco(el)) {
      const ancho = TIPOS_HUECO[el.type].ancho;
      el.w_m = ancho;
      el.datos = { ...el.datos, ancho_cm: Math.round(ancho * 100) };
      Object.assign(el, encajarEnPared(el, walls, scale, { orientar: true, maxPx: 44 }) || {});
    }
    return el;
  };

  const handleMove = (e) => {
    if (panDrag) {
      if (e.buttons === 0 && e.pointerType !== 'touch') { setPanDrag(null); return; }
      const ctm = svgRef.current.getScreenCTM();
      const k = ctm ? ctm.a : 1;
      setVista(limitarVista({ x: panDrag.vx - (e.clientX - panDrag.sx) / k, y: panDrag.vy - (e.clientY - panDrag.sy) / k }));
      return;
    }
    if (e.buttons === 0 && e.pointerType !== 'touch' && drag) { setDrag(null); }
    const raw = toSvg(e);
    const p = puntoFino(raw);
    setMouse(p);
    onCursor?.({ x: p.x / scale, y: p.y / scale });
    // Arrastre de una sala o cámara: se desplazan sus cuatro paredes a la vez,
    // tomando como referencia dónde estaba la sala al empezar a arrastrar.
    if (drag?.tipo === 'punto') {
      onChange({
        connections: connections.map((c) => (c.id === drag.connId
          ? { ...c, path: (c.path || []).map((q, i) => (i === drag.idx ? { x: p.x, y: p.y } : q)) } : c)),
      });
      return;
    }
    if (drag?.tipo === 'sala') {
      const dx = (p.x - drag.ox) - drag.base[0].room_x;
      const dy = (p.y - drag.oy) - drag.base[0].room_y;
      if (dx === 0 && dy === 0) return;
      // Las posiciones se calculan siempre desde la foto del inicio del
      // arrastre, no sobre lo ya movido: si no, el desplazamiento se sumaría
      // en cada movimiento del ratón.
      onChange({
        walls: walls.map((w) => {
          if (w.room_id !== drag.roomId) return w;
          const ini = drag.base.find((b) => b.id === w.id) || w;
          return {
            ...w,
            x1: ini.x1 + dx, y1: ini.y1 + dy, x2: ini.x2 + dx, y2: ini.y2 + dy,
            room_x: ini.room_x + dx, room_y: ini.room_y + dy,
          };
        }),
      });
      return;
    }
    if (drag) {
      const els = elements.map((el) => {
        if (el.id !== drag.id) return el;
        const movido = (esCad(el) || el.type === 'cota' || el.type === 'trazo')
          ? trasladarElemento(el, p.x - drag.ox - el.x, p.y - drag.oy - el.y)
          : { ...el, x: p.x - drag.ox, y: p.y - drag.oy };
        // Un hueco sigue la pared: se desliza por ella y salta a otra si se acerca.
        if (esHueco(el)) {
          const pegado = encajarEnPared(movido, walls, scale, { maxPx: 44 });
          if (pegado) return { ...movido, ...pegado };
          return { ...movido, pared_id: undefined };
        }
        return movido;
      });
      onChange({ elements: els });
    }
    // Mano alzada: añadir punto si se ha movido lo suficiente.
    if (mode === 'trazo' && trazoPts && e.buttons === 1) {
      const last = trazoPts[trazoPts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) > 3) setTrazoPts((pp) => [...pp, p]);
    }
  };

  const handleUp = () => {
    if (panDrag) { setPanDrag(null); return; }
    if (drag) setDrag(null);
    // Cerrar el trazo a mano alzada al soltar el puntero.
    if (mode === 'trazo' && trazoPts && trazoPts.length > 1) {
      const el = {
        id: crypto.randomUUID(), type: 'trazo', cat: 'estructura', label: 'Trazo',
        glyph: '', color: '#64748b', datos: { points: trazoPts },
        x: trazoPts[0].x, y: trazoPts[0].y, w_m: 0.2, h_m: 0.2, qty: 1,
      };
      onChange({ elements: [...elements, el], selectedId: el.id });
    }
    setTrazoPts(null);
  };

  // Equipo al que se le miden las distancias a las paredes: el que se está colocando, el que se arrastra o el seleccionado.
  const elGuia = useMemo(() => {
    const sinGuia = (t) => !t || esHueco({ type: t }) || t === 'cota' || t === 'trazo' || t === 'texto' || t === 'cad';
    if (mode === 'place' && activeElement && mouse && !drag) {
      const t = activeElement.id || activeElement.type;
      return sinGuia(t) ? null : { x: mouse.x, y: mouse.y, w_m: activeElement.w_m, h_m: activeElement.h_m, rot: 0, _nuevo: true };
    }
    if (mode !== 'select') return null;
    const e = elements.find((q) => q.id === (drag?.id || selectedId));
    return e && !sinGuia(e.type) ? e : null;
  }, [mode, activeElement, mouse, drag, elements, selectedId]);
  const distGuia = useMemo(() => (elGuia ? distanciasAParedes(elGuia, walls, scale) : null), [elGuia, walls, scale]);
  const ladoActivo = distGuia ? (ladoRef && distGuia[ladoRef] ? ladoRef : ladoMasCercano(distGuia)) : null;

  // Escribir la distancia a la pared de referencia (con milímetros: 0,375) y pulsar Intro coloca el equipo ahí.
  useEffect(() => {
    if (!elGuia) { if (tecleadoDist) setTecleadoDist(''); return undefined; }
    const h = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable || e.ctrlKey || e.metaKey) return;
      if (/^[0-9.,]$/.test(e.key)) { setTecleadoDist((t) => (t + e.key).slice(0, 8)); e.preventDefault(); }
      else if (e.key === 'Backspace' && tecleadoDist) { setTecleadoDist((t) => t.slice(0, -1)); e.preventDefault(); }
      else if (e.key === 'Escape') { setTecleadoDist(''); setLadoRef(null); }
      else if (e.key === 'Tab' && distGuia) {
        const hay = LADOS.filter((l) => distGuia[l]);
        if (!hay.length) return;
        e.preventDefault();
        setLadoRef(hay[(Math.max(0, hay.indexOf(ladoActivo)) + 1) % hay.length]);
      } else if (e.key === 'Enter' && tecleadoDist) {
        const metros = Number(tecleadoDist.replace(',', '.'));
        if (!Number.isFinite(metros) || metros < 0 || !ladoActivo) return;
        const pos = colocarADistancia(elGuia, walls, scale, ladoActivo, metros);
        if (!pos) return;
        e.preventDefault();
        if (elGuia._nuevo) {
          const nuevo = nuevoElemento(activeElement, pos);
          onChange({ elements: [...elements, nuevo], selectedId: nuevo.id });
        } else {
          onChange({ elements: elements.map((q) => (q.id === elGuia.id ? { ...q, x: pos.x, y: pos.y } : q)) });
        }
        setTecleadoDist('');
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  // Teclado del dibujo CAD: escribir una longitud (m) + Intro, Intro termina la polilínea, Retroceso quita el último punto.
  useEffect(() => { setCadPts([]); setMedida({ a: null, b: null }); }, [mode]);
  useEffect(() => {
    if (!esModoCad || !cadPts.length) return undefined;
    const h = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (/^[0-9.,]$/.test(e.key)) { setTecleado((t) => (t + e.key).slice(0, 8)); e.preventDefault(); }
      else if (e.key === 'Backspace') { if (tecleado) setTecleado((t) => t.slice(0, -1)); else setCadPts((a) => a.slice(0, -1)); }
      else if (e.key === 'Enter') {
        const metros = parsearMedida(tecleado);
        const ult = cadPts[cadPts.length - 1];
        if (metros && mouse && (mode === 'linea' || mode === 'polilinea')) {
          const q = extremoConLargo(ult, mouse, metros * scale);
          if (mode === 'linea') {
            const el = crearFormaCad('linea', [cadPts[0], q], { cat: cadCat, color: CAT_COLOR[cadCat] || '#7C3AED' });
            onChange({ elements: [...elements, el], selectedId: el.id }); setCadPts([]);
          } else setCadPts((a) => [...a, q]);
          setTecleado(''); e.preventDefault();
        } else if (mode === 'polilinea' && cadPts.length >= 2) {
          const el = crearFormaCad('polilinea', cadPts, { cat: cadCat, color: CAT_COLOR[cadCat] || '#7C3AED' });
          onChange({ elements: [...elements, el], selectedId: el.id }); setCadPts([]); e.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  useEffect(() => {
    if (mode !== 'wall' || !wallStart) { setTecleado(''); return undefined; }
    const h = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
      if (/^[0-9.,]$/.test(e.key)) { setTecleado((t) => (t + e.key).slice(0, 8)); e.preventDefault(); }
      else if (e.key === 'Backspace') setTecleado((t) => t.slice(0, -1));
      else if (e.key === 'Enter') {
        const metros = parsearMedida(tecleado);
        if (!metros || !mouse) return;
        const fin = extremoConLargo(wallStart, mouse, metros * scale);
        onChange({ walls: [...walls, { id: crypto.randomUUID(), x1: wallStart.x, y1: wallStart.y, x2: fin.x, y2: fin.y, ...(paredNueva || {}) }] });
        setWallStart(fin); setTecleado('');
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') { setTecleado(''); setWallStart(null); setConnFrom(null); setCotaStart(null); setTrazoPts(null); setCadPts([]); setMedida({ a: null, b: null }); } };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  // Retroceso: en el trazado a mano borra el último punto marcado.
  useEffect(() => {
    if (mode !== 'connect' || !connFrom || !connPath.length) return undefined;
    const h = (e) => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'Backspace') { e.preventDefault(); setConnPath((pp) => pp.slice(0, -1)); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [mode, connFrom, connPath.length]);

  // Barra espaciadora: mientras se mantiene, arrastrar desplaza el plano.
  useEffect(() => {
    const enCampo = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    const abajo = (e) => { if (e.code === 'Space' && !enCampo(e.target)) { e.preventDefault(); setEspacio(true); } };
    const arriba = (e) => { if (e.code === 'Space') setEspacio(false); };
    window.addEventListener('keydown', abajo);
    window.addEventListener('keyup', arriba);
    return () => { window.removeEventListener('keydown', abajo); window.removeEventListener('keyup', arriba); };
  }, []);

  // Rueda: desplaza el plano; con Ctrl (o pellizco del trackpad) acerca o aleja
  // manteniendo fijo el punto que hay bajo el puntero.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const rueda = (e) => {
      e.preventDefault();
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const z = zoomRef.current, v = vistaRef.current;
      if (e.ctrlKey || e.metaKey) {
        const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
        const q = pt.matrixTransform(ctm.inverse());
        const z2 = Math.min(4, Math.max(0.5, z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
        const f = z / z2;
        zoomPrevio.current = z2;
        setVista(limitarVista({ x: q.x - (q.x - v.x) * f, y: q.y - (q.y - v.y) * f }, z2));
        if (onZoom) onZoom(Math.round(z2 * 100) / 100);
      } else {
        setVista(limitarVista({ x: v.x + e.deltaX / ctm.a, y: v.y + e.deltaY / ctm.a }));
      }
    };
    svg.addEventListener('wheel', rueda, { passive: false });
    return () => svg.removeEventListener('wheel', rueda);
     
  }, [onZoom]);

  // Si el zoom cambia con los botones, se conserva el centro de lo que se ve.
  useEffect(() => {
    if (zoomPrevio.current === zoom) return;
    const previo = zoomPrevio.current;
    zoomPrevio.current = zoom;
    const v = vistaRef.current;
    const cxv = v.x + CANVAS_W / previo / 2, cyv = v.y + CANVAS_H / previo / 2;
    setVista(limitarVista({ x: cxv - CANVAS_W / zoom / 2, y: cyv - CANVAS_H / zoom / 2 }, zoom));
     
  }, [zoom]);

  // «Centrar»: vuelve a la esquina inicial.
  useEffect(() => { setVista({ x: 0, y: 0 }); }, [vistaKey]);

  const m = (px) => (px / scale).toFixed(2);
  const elementosVisibles = useMemo(() => elements.filter(visible), [elements, capasVisibles]);
  const conexionesVisibles = useMemo(() => connections.filter(connVisible), [connections, capasVisibles]);

  // Cámaras frigoríficas: se agrupan sus 4 paredes por room_id para dibujarlas
  // como un recinto panelado de doble línea, coloreado según el tipo (positiva
  // en azul, negativa en rojo). Las paredes normales y de salas van aparte.
  const camaras = useMemo(() => {
    const map = {};
    walls.forEach((w) => {
      if (!w.camara) return;
      (map[w.room_id] = map[w.room_id] || { ref: w, walls: [] }).walls.push(w);
    });
    return Object.values(map);
  }, [walls]);
  const paredesNormales = useMemo(() => walls.filter((w) => !w.camara), [walls]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-card"
      style={fullscreen ? { height: '100%', minHeight: 0 } : { aspectRatio: `${CANVAS_W} / ${CANVAS_H}`, maxHeight: '75vh', width: '100%' }}>
      {mode === 'wall' && onParedNueva && (
        <div className="absolute right-2 bottom-2 z-10 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card/95 p-2 text-xs shadow" data-prueba="pared-nueva" onPointerDown={(e) => e.stopPropagation()}>
          <span className="font-semibold">Tipo de pared</span>
          <select value={paredNueva?.material || ''} data-prueba="pared-nueva-material"
            onChange={(e) => onParedNueva({ ...(paredNueva || {}), material: e.target.value || undefined, espesor_mm: undefined })}
            className="rounded-md border border-border bg-input px-2 py-1">
            <option value="">Sin indicar</option>
            {MATERIALES_PARED.map((x) => <option key={x.id} value={x.id}>{x.etiqueta}</option>)}
          </select>
          {paredNueva?.material && <span className="inline-block h-4 w-4 rounded border border-border" style={{ background: MATERIALES_PARED.find((x) => x.id === paredNueva.material)?.color }} />}
          <label className="flex items-center gap-1"><input type="checkbox" data-prueba="pared-nueva-aire" checked={!!paredNueva?.camara_aire} onChange={(e) => onParedNueva({ ...(paredNueva || {}), camara_aire: e.target.checked || undefined, camara_aire_mm: e.target.checked ? (paredNueva?.camara_aire_mm || 50) : undefined })} /> Con cámara de aire</label>
          {paredNueva?.camara_aire && (
            <label className="flex items-center gap-1">
              <input type="number" min="10" max="300" value={paredNueva.camara_aire_mm || 50} onChange={(e) => onParedNueva({ ...paredNueva, camara_aire_mm: Number(e.target.value) || 50 })} className="w-14 rounded-md border border-border bg-input px-1 py-0.5" /> mm
            </label>
          )}
        </div>
      )}
      {mode === 'connect' && onParedNueva !== undefined && (
        <div className="absolute right-2 bottom-2 z-10 flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-card/95 p-2 text-xs shadow" data-prueba="trazo-tuberia" onPointerDown={(e) => e.stopPropagation()}>
          <span className="font-semibold">Sale del equipo por</span>
          <select value={trazo.salida} data-prueba="trazo-salida" onChange={(e) => setTrazo((t) => ({ ...t, salida: e.target.value }))} className="rounded-md border border-border bg-input px-2 py-1">
            <option value="superior">Encima (con curva)</option>
            <option value="lateral">Lateral</option>
          </select>
          {connectType === 'refrigerante' && (
            <>
              <span className="ml-1 font-semibold">Tubería</span>
              <select value={trazo.linea} data-prueba="trazo-linea" onChange={(e) => setTrazo((t) => ({ ...t, linea: e.target.value }))} className="rounded-md border border-border bg-input px-2 py-1">
                {Object.entries(LINEAS_FRIGO).map(([k, et]) => <option key={k} value={k}>{et}</option>)}
              </select>
            </>
          )}
          {polyline && (
            <>
              <span className="ml-1 font-semibold">Siguiente punto</span>
              {[['curva', 'Curva a nivel'], ['sube', 'Sube'], ['baja', 'Baja']].map(([k, et]) => (
                <button key={k} type="button" data-prueba={`trazo-${k}`} onClick={() => setTrazo((t) => ({ ...t, accion: k }))}
                  className={`rounded-md border px-2 py-1 ${trazo.accion === k ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-input'}`}>{et}</button>
              ))}
              {trazo.accion !== 'curva' && (
                <label className="flex items-center gap-1">
                  <input type="number" step="0.1" min="0.1" max="6" value={trazo.dz} data-prueba="trazo-dz" onChange={(e) => setTrazo((t) => ({ ...t, dz: Number(e.target.value) || 0.5 }))} className="w-14 rounded-md border border-border bg-input px-1 py-1" /> m
                </label>
              )}
            </>
          )}
        </div>
      )}
      <svg
        ref={svgRef}
        viewBox={`${vista.x} ${vista.y} ${vw} ${vh}`}
        data-prueba="plano-svg"
        data-vista={`${Math.round(vista.x)},${Math.round(vista.y)}`}
        onContextMenu={(e) => e.preventDefault()}
        style={{
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          cursor: panDrag ? 'grabbing' : (espacio || mode === 'pan') ? 'grab' : (mode === 'wall' || mode === 'connect' || mode === 'cota' || mode === 'trazo' || esModoCad || mode === 'medir') ? 'crosshair' : mode === 'eraser' ? 'cell' : mode === 'text' ? 'text' : mode === 'select' ? 'default' : 'copy',
        }}
        onPointerDownCapture={toqueAbajoCaptura}
        onPointerMoveCapture={toqueMovCaptura}
        onPointerUpCapture={toqueFinCaptura}
        onPointerCancelCapture={toqueFinCaptura}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      >
        <defs>
          <pattern id="pf-grid-min" width={minor} height={minor} patternUnits="userSpaceOnUse">
            <path d={`M ${minor} 0 L 0 0 0 ${minor}`} fill="none" stroke="hsl(var(--border))" strokeWidth="0.6" opacity="0.35" />
          </pattern>
          <pattern id="pf-grid-maj" width={major} height={major} patternUnits="userSpaceOnUse">
            <rect width={major} height={major} fill="url(#pf-grid-min)" />
            <path d={`M ${major} 0 L 0 0 0 ${major}`} fill="none" stroke="hsl(var(--border))" strokeWidth="1.2" opacity="0.8" />
          </pattern>
        </defs>
        <rect width={CANVAS_W} height={CANVAS_H} fill="url(#pf-grid-maj)" />

        {/* Etiquetas de metro en la cuadrícula mayor */}
        {capasVisibles.estructura !== false && [...Array(Math.floor(CANVAS_W / major) + 1)].map((_, i) => (
          i % 1 === 0 && i > 0 ? <text key={'gx' + i} x={i * major + 2} y={14} fontSize="13" fontWeight="600" fill="hsl(var(--muted-foreground))" opacity="0.75">{+(i * gridMeters * salto).toFixed(3)}m</text> : null
        ))}

        {/* Cámaras frigoríficas: recinto panelado de doble línea, coloreado
            según el tipo. Se dibuja una sola vez por cámara (no pared a pared)
            para que el panel aislante se vea entero y la etiqueta quede centrada. */}
        {camaras.map((cm) => {
          const ref = cm.ref;
          const w = (ref.room_w_m || 0) * scale, h = (ref.room_h_m || 0) * scale;
          const x = ref.room_x, y = ref.room_y;
          const sel = cm.walls.some((wd) => wd.id === selectedId);
          const color = ref.tipo === 'negativa' ? '#ef4444' : '#3b82f6';
          const off = 5;
          return (
            <g key={ref.room_id} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
              <rect x={x} y={y} width={w} height={h} fill={color + '12'} />
              <rect x={x} y={y} width={w} height={h} fill="none" stroke={sel ? '#00D4FF' : color} strokeWidth={sel ? 4 : 3} />
              <rect x={x + off} y={y + off} width={Math.max(0, w - 2 * off)} height={Math.max(0, h - 2 * off)} fill="none" stroke={sel ? '#00D4FF' : color} strokeWidth={sel ? 2.5 : 1.8} opacity="0.8" />
              <g transform={`translate(${x + w / 2}, ${y + h / 2})`} style={{ pointerEvents: 'none' }}>
                <text textAnchor="middle" y={-8} fontSize="17" fontWeight="700" fill={color}>
                  {ref.tipo === 'negativa' ? '❄ Cámara negativa' : '❄ Cámara positiva'}
                </text>
                <text textAnchor="middle" y={12} fontSize="13" fontWeight="600" fill={color} opacity="0.9">
                  {ref.room_w_m} × {ref.room_h_m} m · {ref.espesor_mm} mm{ref.suelo ? ' · suelo' : ''}
                </text>
              </g>
            </g>
          );
        })}

        {/* Paredes normales y de salas */}
        {paredesNormales.map((w) => {
          const sel = w.id === selectedId;
          const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
          const mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2;
          return (
            <g key={w.id} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
              {(() => {
                const mt = materialDe(w);
                const T = Math.max(sel ? 7 : 5, (w.material || w.espesor_mm) ? Math.min(26, espesorPared(w) * scale) : 0);
                const base = sel ? '#00D4FF' : (w.color_pared || mt?.color || '#cbd5e1');
                const aire = tieneCamaraAire(w);
                const Ta = aire ? Math.max(2, Math.min(T * 0.5, (grosorCamaraAire(w) / 1000) * scale)) : 0;
                return (
                  <g>
                    <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#0f172a" strokeWidth={T + 2.4} strokeLinecap="butt" opacity="0.9" />
                    <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke={base} strokeWidth={T} strokeLinecap="butt" />
                    {mt?.textura && <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#ffffff" strokeOpacity="0.55" strokeWidth={Math.max(1, T - 4)} strokeDasharray={mt.textura === 'ladrillo' ? '5 3' : '9 3'} strokeLinecap="butt" />}
                    {aire && <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#e0f2fe" strokeWidth={Ta} strokeDasharray="2 2" strokeLinecap="butt" />}
                  </g>
                );
              })()}
              <text x={mx} y={my - 8} textAnchor="middle" fontSize="15" fontWeight="700" fill={sel ? '#00A0E9' : 'hsl(var(--foreground))'} style={{ pointerEvents: 'none' }}>{m(len)} m{materialDe(w) ? ` · ${materialDe(w).etiqueta}${tieneCamaraAire(w) ? ' + cámara de aire' : ''}` : ''}</text>
            </g>
          );
        })}

        {/* Conexiones (tuberías / eléctricas / conductos), con o sin codos */}
        {conexionesVisibles.map((c) => {
          const a = elements.find((e) => e.id === c.from_id);
          const b = elements.find((e) => e.id === c.to_id);
          if (!a || !b) return null;
          const sel = c.id === selectedId;
          const esDatos = c.type === 'electrica' && c.conn_kind === 'comunicacion';
          const color = esDatos ? '#8b5cf6' : (CONN_COLOR[c.type] || '#888');
          const esRef = c.type === 'refrigerante';
          const esConducto = c.type === 'conducto';
          const esDesague = c.type === 'desague';
          // La tubería lleva dos circuitos: gas (rojo) y líquido (azul). Van
          // dibujados como dos líneas paralelas para que se vean los dos a la
          // vez, igual que en la realidad.
          const colorGas = '#2563eb'; // baja (aspiración): azul
          const colorLiq = '#ef4444'; // alta (líquido): rojo
          const pts = [{ x: a.x, y: a.y }, ...(c.path || []), { x: b.x, y: b.y }];
          const mid = pts[Math.floor(pts.length / 2)] || { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          let tag;
          if (esDesague) {
            tag = `Desagüe${c.drain_diameter ? ` Ø${c.drain_diameter}` : ''}${c.drain_slope_pct ? ` · ${c.drain_slope_pct} %` : ''}`;
          } else if (esConducto) {
            tag = c.duct_section ? `${c.duct_section} mm${c.duct_shape && c.duct_shape !== 'Rectangular' ? ' ' + c.duct_shape : ''}` : 'Conducto';
          } else if (esRef) {
            tag = (c.gas_diameter || c.liquid_diameter ? `G ${c.gas_diameter || '—'} · L ${c.liquid_diameter || '—'}` : 'Tubería');
          } else if (esLineaAgua(c.type)) {
            tag = `${LINEAS[c.type].label.replace(/ sanitaria.*| \(.*/, '')}${c.pipe_material ? ` ${c.pipe_material}` : ''}${c.pipe_diameter ? ` Ø${c.pipe_diameter}` : ''}`;
          } else {
            tag = esDatos ? (c.comm_type || 'Comunicación')
              : (c.section_mm2 ? `${c.section_mm2} mm²${c.power_type ? ` · ${c.power_type}` : ''}` : (c.power_type || 'Eléctrica'));
          }
          return (
            <g key={c.id}>
              <PlanoRutaRealista tipo={esDatos ? 'datos' : c.type} pts={pts} sel={sel} off={offsetPts} linea={c.linea || 'ambas'} />
              {sel && (c.path || []).map((pp, i) => (
                <rect key={i} x={pp.x - 5} y={pp.y - 5} width="10" height="10" rx="2" fill={esRef ? colorGas : color} stroke="#fff" strokeWidth="1.5" style={{ cursor: 'move' }} data-prueba="punto-ruta" />
              ))}
              {sel && pts.slice(0, -1).map((q, j) => {
                const r = pts[j + 1];
                if (Math.hypot(r.x - q.x, r.y - q.y) <= 18) return null;
                const mx = (q.x + r.x) / 2, my = (q.y + r.y) / 2;
                return (
                  <g key={`m${j}`} style={{ cursor: 'copy' }} data-prueba="punto-medio">
                    <circle cx={mx} cy={my} r="6" fill="#fff" stroke={esRef ? colorGas : color} strokeWidth="1.5" opacity="0.9" />
                    <path d={`M${mx - 3},${my} H${mx + 3} M${mx},${my - 3} V${my + 3}`} stroke={esRef ? colorGas : color} strokeWidth="1.5" />
                  </g>
                );
              })}
              <circle cx={a.x} cy={a.y} r="3" fill={esRef ? colorGas : color} />
              <circle cx={b.x} cy={b.y} r="3" fill={esRef ? colorLiq : color} />
              {sel && (
                <rect x={mid.x - 78} y={mid.y - 12} width={156} height={19} rx="3" fill="hsl(var(--card))" stroke={esRef ? colorGas : color} strokeWidth="1" />
              )}
              {ocultarNombres && !sel ? (
                <g style={{ pointerEvents: 'none' }} data-prueba="chapita-codigo">
                  <rect x={mid.x - 12} y={mid.y - 8} width="24" height="16" rx="8" fill={esRef ? colorGas : color} />
                  <text x={mid.x} y={mid.y + 0.5} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight="800" fill="#fff">{codigos.get(c.id)}</text>
                </g>
              ) : (
                <text x={mid.x} y={mid.y + 3} textAnchor="middle" fontSize="12" fontWeight="600" fill={sel ? (esRef ? colorGas : color) : 'hsl(var(--muted-foreground))'} style={{ pointerEvents: 'none' }}>{tag}</text>
              )}
              {/* Diámetros de gas y líquido junto a cada extremo de la tubería */}
              {(c.path || []).map((q, i) => (
                <g key={`pt${i}`} style={{ pointerEvents: 'none' }}>
                  <circle cx={q.x} cy={q.y} r={q.dz ? 7 : 3.5} fill={q.dz ? (q.dz > 0 ? '#16a34a' : '#dc2626') : '#fff'} stroke="#111827" strokeWidth="1.2" />
                  {q.dz ? <text x={q.x} y={q.y + 3} textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff">{q.dz > 0 ? '▲' : '▼'}</text> : null}
                  {q.dz ? <text x={q.x + 10} y={q.y - 8} fontSize="10" fontWeight="700" fill="#111827">{q.dz > 0 ? '+' : '-'}{String(Math.abs(q.dz)).replace('.', ',')} m</text> : null}
                </g>
              ))}
              {esRef && !(ocultarNombres && !sel) && (() => {
                const i = 1;
                const ma = pts[i - 1] || pts[0], mb = pts[i] || pts[pts.length - 1];
                const mx = (ma.x + mb.x) / 2, my = (ma.y + mb.y) / 2;
                const txt = c.linea === 'liquido' ? `Líquido ${c.liquid_diameter || '?'}` : c.linea === 'gas' ? `Gas ${c.gas_diameter || '?'}` : `G ${c.gas_diameter || '?'} · L ${c.liquid_diameter || '?'}`;
                return (
                  <g style={{ pointerEvents: 'none' }} data-prueba="tamano-tuberia">
                    <rect x={mx - 4 - txt.length * 3.1} y={my - 20} width={txt.length * 6.2 + 8} height="15" rx="3" fill="hsl(var(--card))" stroke={colorGas} strokeWidth="0.8" />
                    <text x={mx} y={my - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="hsl(var(--foreground))">{txt}</text>
                  </g>
                );
              })()}
              {esRef && (c.gas_diameter || c.liquid_diameter) && (
                <g style={{ pointerEvents: 'none' }}>
                  <text x={a.x + 8} y={a.y - 10} fontSize="11" fontWeight="700" fill={colorGas}>G {c.gas_diameter || '—'}</text>
                  <text x={b.x + 8} y={b.y + 16} fontSize="11" fontWeight="700" fill={colorLiq}>L {c.liquid_diameter || '—'}</text>
                </g>
              )}
            </g>
          );
        })}

        {/* Elementos colocados (símbolos realistas) */}
        {elementosVisibles.map((el) => {
          const sel = el.id === selectedId;
          const fromHere = el.id === connFrom;

          // ── Texto: anotación libre sobre el plano ──
          if (el.type === 'texto') {
            return (
              <g key={el.id} transform={transformacionIcono(el)} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
                {sel && <rect x={-4} y={-14} width={Math.max(40, (el.datos?.text || '').length * 6.5)} height={22} rx={3} fill="#64748b22" stroke="#64748b" strokeWidth="1" />}
                <text x={0} y={2} textAnchor="start" fontSize="16" fontWeight="700" fill={el.color || '#e2e8f0'} style={{ pointerEvents: 'none' }}>{el.datos?.text || 'Texto'}</text>
              </g>
            );
          }

          // ── Cota: línea de medida con flechas y longitud ──
          if (el.type === 'cota') {
            const x2 = el.datos?.x2 ?? el.x, y2 = el.datos?.y2 ?? el.y;
            const len = Math.hypot(x2 - el.x, y2 - el.y);
            const metros = (len / scale).toFixed(2);
            const mx = (el.x + x2) / 2, my = (el.y + y2) / 2;
            const ang = Math.atan2(y2 - el.y, x2 - el.x);
            const arr = 7;
            return (
              <g key={el.id} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
                <line x1={el.x} y1={el.y} x2={x2} y2={y2} stroke={el.color || '#64748b'} strokeWidth={sel ? 2 : 1.5} />
                {/* extensión a ambos extremos */}
                <line x1={el.x} y1={el.y} x2={el.x + Math.cos(ang + Math.PI / 2) * 5} y2={el.y + Math.sin(ang + Math.PI / 2) * 5} stroke={el.color || '#64748b'} strokeWidth="1" />
                <line x1={x2} y1={y2} x2={x2 + Math.cos(ang + Math.PI / 2) * 5} y2={y2 + Math.sin(ang + Math.PI / 2) * 5} stroke={el.color || '#64748b'} strokeWidth="1" />
                {/* flechas */}
                <polyline points={`${el.x + Math.cos(ang) * arr},${el.y + Math.sin(ang) * arr} ${el.x},${el.y} ${el.x + Math.cos(ang + 2.2) * arr},${el.y + Math.sin(ang + 2.2) * arr}`} fill="none" stroke={el.color || '#64748b'} strokeWidth="1.4" />
                <polyline points={`${x2 - Math.cos(ang) * arr},${y2 - Math.sin(ang) * arr} ${x2},${y2} ${x2 - Math.cos(ang - 2.2) * arr},${y2 - Math.sin(ang - 2.2) * arr}`} fill="none" stroke={el.color || '#64748b'} strokeWidth="1.4" />
                <g transform={`translate(${mx},${my}) rotate(${((ang > Math.PI / 2 || ang <= -Math.PI / 2 ? ang + Math.PI : ang) * 180) / Math.PI})`}>
                  <rect x={-38} y={-12} width={76} height={22} rx={3} fill="hsl(var(--card))" stroke={el.color || '#64748b'} strokeWidth="0.8" />
                  <text x={0} y={4} textAnchor="middle" fontSize="14" fontWeight="700" fill={el.color || '#64748b'} style={{ pointerEvents: 'none' }}>{metros} m</text>
                </g>
              </g>
            );
          }

          // ── Forma CAD: línea, polilínea, rectángulo, arco o círculo ──
          if (esCad(el)) {
            const { pts, cerrada } = trazadoCad(el);
            if (pts.length < 2) return null;
            const col = el.color || '#7C3AED';
            const d = `M ${pts.map((q) => `${q.x} ${q.y}`).join(' L ')}${cerrada ? ' Z' : ''}`;
            const verts = el.datos.forma === 'circulo' ? el.datos.points : el.datos.points;
            return (
              <g key={el.id} data-prueba={`cad-${el.datos.forma}`} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
                <path d={d} fill={cerrada ? col + '12' : 'none'} stroke={col} strokeWidth={sel ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" />
                {sel && verts.map((q, i) => <rect key={i} x={q.x - 4} y={q.y - 4} width="8" height="8" fill="#fff" stroke={col} strokeWidth="1.5" />)}
                {sel && (() => {
                  const mx = pts.reduce((a, q) => a + q.x, 0) / pts.length, my = pts.reduce((a, q) => a + q.y, 0) / pts.length;
                  const area = areaCad(el, scale);
                  const txt = `${NOMBRE_FORMA[el.datos.forma]} · ${longitudCad(el, scale).toFixed(2)} m${area > 0 ? ` · ${area.toFixed(2)} m²` : ''}`;
                  return (
                    <g style={{ pointerEvents: 'none' }}>
                      <rect x={mx - txt.length * 3.6} y={my - 11} width={txt.length * 7.2} height="20" rx="4" fill="hsl(var(--card))" stroke={col} />
                      <text x={mx} y={my + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={col}>{txt}</text>
                    </g>
                  );
                })()}
              </g>
            );
          }

          // ── Mano alzada: polilínea libre ──
          if (el.type === 'trazo') {
            const pts = el.datos?.points || [];
            if (pts.length < 2) return null;
            return (
              <polyline key={el.id} points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none" stroke={el.color || '#64748b'} strokeWidth={sel ? 3 : 2} strokeLinecap="round" strokeLinejoin="round"
                style={{ cursor: mode === 'select' ? 'move' : 'default' }} />
            );
          }

          let h = (el.h_m || 0.5) * scale;
          if ((Math.round((Number(el.rot) || 0) / 90) % 2 + 2) % 2 === 1) h = (el.w_m || 0.5) * scale;
          h = Math.max(14, h);
          return (
            <g key={el.id} transform={`translate(${el.x},${el.y})`} style={{ cursor: mode === 'select' ? 'move' : 'default' }}>
              <g transform={transformacionIcono({ ...el, x: 0, y: 0 })}>
                <PlanoSimbolo el={el} scale={scale} selected={sel} fromHere={fromHere} />
              </g>
              {ocultarNombres ? (numeros.get(el.id) != null && (
                <g style={{ pointerEvents: 'none' }} data-prueba="chapita-numero">
                  <circle cx={0} cy={h / 2 + 12} r="9" fill="#0f172a" />
                  <text x={0} y={h / 2 + 12.5} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight="800" fill="#fff">{numeros.get(el.id)}</text>
                </g>
              )) : (
                <text x={0} y={h / 2 + 15} textAnchor="middle" fontSize="13" fontWeight="600" fill="hsl(var(--foreground))" style={{ pointerEvents: 'none' }}>{el.label}</text>
              )}
              {el.datos?.refrigerante && /^(compresor|evaporador|condensad|grupo_frio|central_frigorifica|enfriadora|exterior_clima|vitrina|arcon|mural|abatidor)/.test(el.type) && (
                <g style={{ pointerEvents: 'none' }} data-prueba="gas-equipo">
                  <rect x={-(String(el.datos.refrigerante).length * 3.4 + 6)} y={h / 2 + 19} width={String(el.datos.refrigerante).length * 6.8 + 12} height="14" rx="7" fill="#0ea5e9" />
                  <text x={0} y={h / 2 + 29.5} textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">{String(el.datos.refrigerante)}</text>
                </g>
              )}
            </g>
          );
        })}

        {/* Vista previa de pared en curso */}
        {mode === 'wall' && wallStart && mouse && (
          <g data-prueba="pared-en-curso" style={{ pointerEvents: 'none' }}>
            <line x1={wallStart.x} y1={wallStart.y} x2={mouse.x} y2={mouse.y} stroke="#00D4FF" strokeWidth="3" strokeDasharray="6 6" opacity="0.7" />
            <circle cx={wallStart.x} cy={wallStart.y} r="5" fill="#00D4FF" />
            {mouse.iman && (
              <g data-prueba="marca-iman">
                <rect x={mouse.x - 7} y={mouse.y - 7} width="14" height="14" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
                <text x={mouse.x + 11} y={mouse.y - 9} fontSize="12" fontWeight="700" fill="#b45309">{mouse.iman}</text>
              </g>
            )}
            {(() => {
              const largo = Math.hypot(mouse.x - wallStart.x, mouse.y - wallStart.y);
              if (largo < 2) return null;
              const mx = (wallStart.x + mouse.x) / 2, my = (wallStart.y + mouse.y) / 2;
              const txt = tecleado ? `${tecleado} m ⏎` : `${(largo / scale).toFixed(3).replace('.', ',')} m`;
              return (
                <g>
                  <rect x={mx - 44} y={my - 30} width="88" height="22" rx="5" fill="hsl(var(--card))" stroke="#00D4FF" />
                  <text x={mx} y={my - 14} textAnchor="middle" fontSize="14" fontWeight="800" fill="#0891b2" data-prueba="pared-medida-viva">{txt}</text>
                </g>
              );
            })()}
          </g>
        )}

        {/* Vista previa de conexión en curso */}
        {mode === 'connect' && connFrom && mouse && (() => {
          const a = elements.find((e) => e.id === connFrom);
          if (!a) return null;
          const bruto = [{ x: a.x, y: a.y }, ...connPath, mouse];
          const preview = !polyline ? [{ x: a.x, y: a.y }, mouse] : (orto ? ortogonalizar(bruto) : bruto);
          const largoM = preview.reduce((t, q, i) => (i ? t + Math.hypot(q.x - preview[i - 1].x, q.y - preview[i - 1].y) : 0), 0) / scale;
          const codos = contarCodos(preview);
          const etiqueta = (
            <g style={{ pointerEvents: 'none' }}>
              {connPath.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.dz ? 6 : 4} fill={q.dz ? (q.dz > 0 ? '#16a34a' : '#dc2626') : '#fff'} stroke={CONN_COLOR[connectType] || '#00D4FF'} strokeWidth="2" />)}
              <rect x={mouse.x + 12} y={mouse.y - 30} width={polyline ? 120 : 70} height="20" rx="4" fill="hsl(var(--card))" stroke={CONN_COLOR[connectType] || '#00D4FF'} />
              <text x={mouse.x + 18} y={mouse.y - 16} fontSize="12" fontWeight="700" fill="hsl(var(--foreground))" data-prueba="trazo-longitud">
                {String(Math.round(largoM * 100) / 100).replace('.', ',')} m{polyline ? ` · ${codos} codo${codos === 1 ? '' : 's'}` : ''}
              </text>
            </g>
          );
          // En tubería se previsualizan las dos líneas (gas rojo + líquido azul).
          if (connectType === 'refrigerante') {
            return (
              <g>
                <polyline points={offsetPts(preview, 4).map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#ef4444" strokeWidth="2.2" strokeDasharray="6 6" opacity="0.6" strokeLinejoin="round" />
                <polyline points={offsetPts(preview, -4).map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#3b82f6" strokeWidth="2.2" strokeDasharray="6 6" opacity="0.6" strokeLinejoin="round" />
                {etiqueta}
              </g>
            );
          }
          const color = CONN_COLOR[connectType] || '#00D4FF';
          return (
            <g>
              <polyline points={preview.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray="6 6" opacity="0.6" strokeLinejoin="round" />
              {etiqueta}
            </g>
          );
        })()}

        {/* Vista previa fantasma del elemento a colocar */}
        {mode === 'place' && activeElement && mouse && !drag && (
          <g transform={`translate(${mouse.x},${mouse.y})`} opacity="0.6">
            <PlanoSimbolo el={{ ...activeElement, type: activeElement.type || activeElement.id, id: 'ghost', color: activeElement.color, datos: {} }} scale={scale} />
          </g>
        )}

        {/* Distancias del equipo a las paredes: punto de referencia en la pared y medida en mm. */}
        {distGuia && LADOS.map((l) => {
          const g = distGuia[l];
          if (!g) return null;
          const activo = l === ladoActivo;
          const fs = 13 / Math.max(zoom, 0.3);
          const txt = textoMetros(g.m);
          const mx = (g.desde.x + g.hasta.x) / 2, my = (g.desde.y + g.hasta.y) / 2;
          const horiz = l === 'izq' || l === 'der';
          const color = activo ? '#ea580c' : '#64748b';
          const anchoTxt = txt.length * fs * 0.58 + 8;
          return (
            <g key={'guia' + l} data-prueba={`guia-${l}`} style={{ pointerEvents: 'none' }}>
              <line x1={g.desde.x} y1={g.desde.y} x2={g.hasta.x} y2={g.hasta.y} stroke={color} strokeWidth={activo ? 1.8 : 1.1} strokeDasharray={activo ? '' : '5 3'} vectorEffect="non-scaling-stroke" />
              <rect x={g.hasta.x - fs * 0.45} y={g.hasta.y - fs * 0.45} width={fs * 0.9} height={fs * 0.9} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
              <rect x={mx - anchoTxt / 2} y={my - fs * 0.75 - (horiz ? fs * 0.9 : 0)} width={anchoTxt} height={fs * 1.5} rx="3" fill="hsl(var(--card))" stroke={color} strokeWidth="0.8" vectorEffect="non-scaling-stroke" opacity="0.95" />
              <text x={mx} y={my + fs * 0.35 - (horiz ? fs * 0.9 : 0)} textAnchor="middle" fontSize={fs} fontWeight={activo ? 700 : 500} fill={color}>{txt}</text>
            </g>
          );
        })}

        {/* Vista previa de la cota en curso */}
        {mode === 'cota' && cotaStart && mouse && (
          <g>
            <line x1={cotaStart.x} y1={cotaStart.y} x2={mouse.x} y2={mouse.y} stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x={(cotaStart.x + mouse.x) / 2} y={(cotaStart.y + mouse.y) / 2 - 8} textAnchor="middle" fontSize="14" fontWeight="600" fill="#64748b">
              {(Math.hypot(mouse.x - cotaStart.x, mouse.y - cotaStart.y) / scale).toFixed(2)} m
            </text>
          </g>
        )}

        {/* Herramienta Medir */}
        {mode === 'medir' && medida.a && (() => {
          const b = medida.b || mouse;
          if (!b) return null;
          const r = medirEntre(medida.a, b, scale);
          const txt = `${r.distancia.toFixed(3).replace('.', ',')} m · ${r.angulo.toFixed(1).replace('.', ',')}° · ΔX ${r.dx.toFixed(2)} · ΔY ${r.dy.toFixed(2)}`;
          const mx = (medida.a.x + b.x) / 2, my = (medida.a.y + b.y) / 2;
          return (
            <g style={{ pointerEvents: 'none' }} data-prueba="medida-cad">
              <line x1={medida.a.x} y1={medida.a.y} x2={b.x} y2={b.y} stroke="#ea580c" strokeWidth="2" strokeDasharray={medida.b ? '0' : '6 4'} />
              <line x1={medida.a.x} y1={medida.a.y} x2={b.x} y2={medida.a.y} stroke="#ea580c" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <line x1={b.x} y1={medida.a.y} x2={b.x} y2={b.y} stroke="#ea580c" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <circle cx={medida.a.x} cy={medida.a.y} r="4" fill="#ea580c" /><circle cx={b.x} cy={b.y} r="4" fill="#ea580c" />
              <rect x={mx - txt.length * 3.5} y={my - 32} width={txt.length * 7} height="22" rx="5" fill="hsl(var(--card))" stroke="#ea580c" />
              <text x={mx} y={my - 17} textAnchor="middle" fontSize="13" fontWeight="800" fill="#c2410c" data-prueba="medida-cad-texto">{txt}</text>
            </g>
          );
        })()}

        {/* Vista previa del dibujo CAD en curso */}
        {esModoCad && mouse && (
          <g style={{ pointerEvents: 'none' }} data-prueba="cad-en-curso">
            {cadPts.length > 0 && (() => {
              const col = CAT_COLOR[cadCat] || '#7C3AED';
              const fin = (cadOrto && cadPts.length) ? ortogonal(cadPts[cadPts.length - 1], mouse) : mouse;
              let pv = null;
              if (mode === 'rect') {
                const a = cadPts[0];
                pv = <rect x={Math.min(a.x, fin.x)} y={Math.min(a.y, fin.y)} width={Math.abs(fin.x - a.x)} height={Math.abs(fin.y - a.y)} fill={col + '18'} stroke={col} strokeWidth="2" strokeDasharray="6 4" />;
              } else if (mode === 'circulo') {
                pv = <circle cx={cadPts[0].x} cy={cadPts[0].y} r={Math.hypot(fin.x - cadPts[0].x, fin.y - cadPts[0].y)} fill={col + '18'} stroke={col} strokeWidth="2" strokeDasharray="6 4" />;
              } else if (mode === 'arco') {
                if (cadPts.length === 1) pv = <line x1={cadPts[0].x} y1={cadPts[0].y} x2={fin.x} y2={fin.y} stroke={col} strokeWidth="1.5" strokeDasharray="4 4" />;
                else {
                  const t = trazadoCad({ datos: { forma: 'arco', points: [cadPts[0], cadPts[1], fin] } }).pts;
                  pv = <polyline points={t.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={col} strokeWidth="2" strokeDasharray="6 4" />;
                }
              } else {
                pv = <polyline points={[...cadPts, fin].map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={col} strokeWidth="2" strokeDasharray="6 4" />;
              }
              const ref = cadPts[cadPts.length - 1];
              const largo = Math.hypot(fin.x - ref.x, fin.y - ref.y);
              return (
                <g>
                  {pv}
                  {cadPts.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r="4" fill={col} />)}
                  {largo > 2 && (
                    <g>
                      <rect x={(ref.x + fin.x) / 2 - 40} y={(ref.y + fin.y) / 2 - 30} width="80" height="20" rx="4" fill="hsl(var(--card))" stroke={col} />
                      <text x={(ref.x + fin.x) / 2} y={(ref.y + fin.y) / 2 - 16} textAnchor="middle" fontSize="13" fontWeight="800" fill={col} data-prueba="cad-medida-viva">{tecleado ? `${tecleado} m ⏎` : `${(largo / scale).toFixed(2).replace('.', ',')} m`}</text>
                    </g>
                  )}
                </g>
              );
            })()}
            {mouse.iman && (
              <g data-prueba="marca-iman">
                <rect x={mouse.x - 7} y={mouse.y - 7} width="14" height="14" fill="none" stroke="#f59e0b" strokeWidth="2.5" />
                <text x={mouse.x + 11} y={mouse.y - 9} fontSize="12" fontWeight="700" fill="#b45309">{mouse.iman}</text>
              </g>
            )}
          </g>
        )}

        {/* Vista previa del trazo a mano alzada */}
        {mode === 'trazo' && trazoPts && trazoPts.length > 1 && (
          <polyline points={trazoPts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
        )}

        {/* Ayuda de la distancia a la pared de referencia */}
        {distGuia && ladoActivo && (
          <text x={12} y={CANVAS_H - 36} fontSize={14 / Math.max(zoom, 0.3)} fontWeight="700" fill="#ea580c" style={{ pointerEvents: 'none' }} data-prueba="ayuda-distancia">
            {tecleadoDist
              ? `Distancia a la ${NOMBRE_LADO[ladoActivo]}: ${tecleadoDist} m  ⏎ Intro para colocar`
              : `Referencia: ${NOMBRE_LADO[ladoActivo]} a ${textoMetros(distGuia[ladoActivo].m)} · escribe la distancia (ej. 0,375) y pulsa Intro · Tab cambia de pared`}
          </text>
        )}

        {/* Cursor de coordenadas */}
        {mouse && (
          <text x={12} y={CANVAS_H - 14} fontSize="14" fontWeight="600" fill="hsl(var(--muted-foreground))" style={{ pointerEvents: 'none' }}>
            {mode === 'connect' && connFrom
              ? (polyline
                  ? `Trazado a mano: clic para marcar cada punto del recorrido (${connPath.length} marcados) · clic en el equipo destino para terminar · Retroceso borra el último punto · Esc cancela`
                  : `Conectando: clic en el equipo destino · ${connectType === 'refrigerante' ? 'tubería' : connectType === 'conducto' ? 'conducto' : connectType === 'desague' ? 'desagüe' : (LINEAS[connectType]?.label || 'eléctrica').toLowerCase()}`)
              : mode === 'medir'
                ? `Medir: clic en el primer punto y en el segundo (imán a extremos, medios, centros e intersecciones) · Esc borra`
              : esModoCad
                ? (mode === 'polilinea'
                    ? `Polilínea: clic en cada vértice · doble clic o Intro termina · clic en el primero cierra · escribe una longitud + Intro · Esc cancela (${cadPts.length} puntos)`
                    : mode === 'arco' ? `Arco: clic en el inicio, en un punto intermedio y en el final (${cadPts.length}/3) · Esc cancela`
                    : mode === 'circulo' ? `Círculo: clic en el centro y otro en el borde · Esc cancela`
                    : mode === 'rect' ? `Rectángulo: clic en una esquina y en la opuesta · Esc cancela`
                    : `Línea: clic en el inicio y en el final (o escribe la longitud + Intro) · Mayús = ángulos de 45° · Esc cancela`) + ` · ${m(mouse.x)} × ${m(mouse.y)} m`
              : mode === 'cota' && cotaStart
                ? `Cota: clic en el segundo punto (Esc cancela) · ${m(mouse.x)} × ${m(mouse.y)} m`
                : mode === 'trazo'
                  ? `Mano alzada: pulsa y arrastra para dibujar (Esc cancela)`
                  : `${m(mouse.x)} m × ${m(mouse.y)} m`}
          </text>
        )}
      </svg>
    </div>
  );
}