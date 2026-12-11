// «Boceto → plano con IA»: la IA mira un boceto (foto, papel, captura) o una descripción y devuelve
// el plano como datos; aquí se valida todo, se convierte a paredes, equipos, conexiones y formas del
// editor y se puede mandar al editor, al 3D, a un DXF o a CADCraft.
//
// Los «plugins» son especialidades: cada uno aporta a la IA su catálogo de equipos y sus reglas.
// Se pueden usar varios a la vez (por ejemplo planos + solar + electricidad).
//
// Nada de lo que devuelve la IA se da por bueno: se comprueban tipos contra el catálogo, se limitan
// medidas y coordenadas y se descartan los datos raros avisando de qué se ha quitado.
import { ELEMENTOS, ELEMENTO_POR_ID, CAT_COLOR, valoresPorDefecto, buscar } from './planoFrigorificoCatalogo.js';
import { crearConexion } from './planoCalculo.js';
import { encajarEnPared, TIPOS_HUECO } from './planoHuecos.js';
import { crearFormaCad, cotasAutomaticas } from './planoCad.js';
import { MATERIALES_PARED } from './planoParedes.js';

export const MAX_M = 500;            // ningún punto más allá de 500 m del origen
export const MAX_EQUIPOS = 600;      // tope de elementos que se aceptan de una sola respuesta
const CAPAS_CAD = ['frio', 'ventilacion', 'electrico', 'seguridad', 'estructura'];
const TIPOS_CONEXION = ['refrigerante', 'electrica', 'conducto'];

// ── Plugins ───────────────────────────────────────────────────────────────────

export const PLUGINS_BOCETO = [
  {
    id: 'planos', nombre: 'Planos y obra', icono: 'regla',
    resumen: 'Estancias, muros, puertas, ventanas, pilares y cotas.',
    cats: ['estructura', 'seguridad'], extra: [],
    reglas: [
      'Dibuja cada estancia o habitáculo como un «recinto» rectangular (x, y = esquina superior izquierda; ancho = eje X; largo = eje Y).',
      'Si hay muros sueltos o formas que no son rectángulos, usa «paredes» (segmentos) en lugar de recintos.',
      'Las puertas y ventanas van en «huecos», con su punto sobre el muro; se pegan solas al muro más cercano.',
      'Respeta las medidas escritas en el boceto. Si no hay ninguna, estima con proporciones lógicas y dilo en «avisos».',
    ],
  },
  {
    id: 'solar', nombre: 'Placas solares', icono: 'sol',
    resumen: 'Campos de paneles fotovoltaicos, inversor, baterías y protecciones.',
    cats: ['solar'], extra: ['cuadro_electrico', 'puesta_tierra'],
    reglas: [
      'Los paneles se piden como «campos_solares»: una cuadrícula (filas × columnas) con su esquina superior izquierda; el programa coloca cada panel.',
      'Panel estándar de 1,13 × 1,72 m (vertical). Con «apaisado» true se coloca de lado (1,72 × 1,13). Deja 0,02–0,05 m entre paneles.',
      'Inclinación habitual en cubierta plana: 30°; en cubierta inclinada, la del tejado. Orientación sur salvo que se vea otra.',
      'Coloca inversor, batería y cuadro de protecciones CC/CA cerca del cuadro general, y únelos con conexiones eléctricas.',
      'Deja pasillos de mantenimiento de 0,6 m entre filas y 1 m al borde de la cubierta.',
    ],
  },
  {
    id: 'electricidad', nombre: 'Electricidad', icono: 'rayo',
    resumen: 'Cuadros, protecciones, tomas, luminarias y líneas eléctricas.',
    cats: ['electrico'], extra: ['puerta', 'ventana'],
    reglas: [
      'Parte del cuadro eléctrico general y reparte protecciones, tomas, interruptores y luminarias por estancia.',
      'Cada línea eléctrica es una «conexion» tipo «electrica» entre dos equipos (usa «camino» para los puntos intermedios).',
      'Toda instalación lleva puesta a tierra; si el boceto no la muestra, añádela y avísalo.',
    ],
  },
  {
    id: 'clima', nombre: 'Climatización y ventilación', icono: 'copo',
    resumen: 'Splits, cassettes, conductos, rejillas, difusores y ventiladores.',
    cats: ['clima', 'ventilacion'], extra: ['cuadro_electrico'],
    reglas: [
      'Reparte las unidades interiores por estancia (uno por estancia salvo que el boceto diga otra cosa) y las exteriores en fachada o cubierta.',
      'Une cada unidad interior con su exterior con una «conexion» tipo «refrigerante». Los conductos de aire van con tipo «conducto».',
      'Las rejillas y difusores se colocan sobre el conducto que los alimenta, repartidos con simetría.',
    ],
  },
  {
    id: 'refrigeracion', nombre: 'Refrigeración', icono: 'frio',
    resumen: 'Cámaras frigoríficas, evaporadores, condensadoras, centrales y tuberías.',
    cats: ['refrigeracion'], extra: ['cuadro_electrico', 'detector_fugas', 'alarma_camara', 'puerta'],
    reglas: [
      'Las cámaras son «recintos» con «camara» true y «tipo_camara» positiva (0–4 °C) o negativa (−18 °C o menos); alto habitual 2,6 m.',
      'Cada cámara lleva su evaporador dentro, pegado a la pared opuesta a la puerta, y su puerta en un muro (tipo «camara_puerta»).',
      'Condensadoras y centrales fuera de la cámara; une cada evaporador con su condensadora con una «conexion» «refrigerante».',
      'Alimenta cada equipo desde el cuadro eléctrico con conexiones «electrica».',
    ],
  },
];

export const PLUGIN_POR_ID = PLUGINS_BOCETO.reduce((m, p) => { m[p.id] = p; return m; }, {});

/** Tipos de elemento del catálogo que entran en juego con los plugins elegidos. */
export function tiposPermitidos(plugins) {
  const elegidos = (plugins?.length ? plugins : PLUGINS_BOCETO.map((p) => p.id)).map((id) => PLUGIN_POR_ID[id]).filter(Boolean);
  const cats = new Set(elegidos.flatMap((p) => p.cats));
  const extra = new Set(elegidos.flatMap((p) => p.extra));
  const tipos = new Set(['puerta', 'ventana', 'camara_puerta']);
  ELEMENTOS.forEach((e) => { if (cats.has(e.cat) || extra.has(e.id)) tipos.add(e.id); });
  if (elegidos.some((p) => p.id === 'refrigeracion')) tipos.add('camara_frigorifica');
  return tipos;
}

// ── Lo que se le pide a la IA ─────────────────────────────────────────────────

export const ESQUEMA_BOCETO = {
  type: 'object',
  properties: {
    nombre: { type: 'string' },
    descripcion: { type: 'string' },
    recintos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nombre: { type: 'string' }, x_m: { type: 'number' }, y_m: { type: 'number' },
          ancho_m: { type: 'number' }, largo_m: { type: 'number' }, alto_m: { type: 'number' },
          camara: { type: 'boolean' }, tipo_camara: { type: 'string', enum: ['positiva', 'negativa'] },
        },
        required: ['x_m', 'y_m', 'ancho_m', 'largo_m'],
      },
    },
    paredes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          x1_m: { type: 'number' }, y1_m: { type: 'number' }, x2_m: { type: 'number' }, y2_m: { type: 'number' },
          alto_m: { type: 'number' }, espesor_m: { type: 'number' }, material: { type: 'string' },
        },
        required: ['x1_m', 'y1_m', 'x2_m', 'y2_m'],
      },
    },
    huecos: {
      type: 'array',
      items: {
        type: 'object',
        properties: { tipo: { type: 'string', enum: ['puerta', 'ventana', 'camara_puerta'] }, x_m: { type: 'number' }, y_m: { type: 'number' }, ancho_m: { type: 'number' } },
        required: ['tipo', 'x_m', 'y_m'],
      },
    },
    equipos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ref: { type: 'string' }, tipo: { type: 'string' }, etiqueta: { type: 'string' },
          x_m: { type: 'number' }, y_m: { type: 'number' }, giro_grados: { type: 'number' },
          ancho_m: { type: 'number' }, largo_m: { type: 'number' }, datos: { type: 'object' },
        },
        required: ['tipo', 'x_m', 'y_m'],
      },
    },
    conexiones: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          tipo: { type: 'string', enum: TIPOS_CONEXION }, desde: { type: 'string' }, hasta: { type: 'string' },
          camino: { type: 'array', items: { type: 'object', properties: { x_m: { type: 'number' }, y_m: { type: 'number' } } } },
        },
        required: ['tipo', 'desde', 'hasta'],
      },
    },
    campos_solares: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          etiqueta: { type: 'string' }, x_m: { type: 'number' }, y_m: { type: 'number' },
          filas: { type: 'number' }, columnas: { type: 'number' }, apaisado: { type: 'boolean' },
          separacion_m: { type: 'number' }, giro_grados: { type: 'number' },
          inclinacion_grados: { type: 'number' }, orientacion: { type: 'string' }, potencia_wp: { type: 'number' },
        },
        required: ['x_m', 'y_m', 'filas', 'columnas'],
      },
    },
    formas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          forma: { type: 'string', enum: ['linea', 'polilinea', 'rect', 'arco', 'circulo'] },
          capa: { type: 'string', enum: CAPAS_CAD },
          puntos: { type: 'array', items: { type: 'object', properties: { x_m: { type: 'number' }, y_m: { type: 'number' } } } },
        },
        required: ['forma', 'puntos'],
      },
    },
    avisos: { type: 'array', items: { type: 'string' } },
  },
  required: ['recintos', 'equipos'],
};

const f1 = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

/** Texto de catálogo para el prompt: una línea por tipo permitido. */
export function catalogoParaPrompt(plugins) {
  const ok = tiposPermitidos(plugins);
  return ELEMENTOS.filter((e) => ok.has(e.id)).map((e) => `- ${e.id}: ${e.label} (${f1(e.w_m)} × ${f1(e.h_m)} m)`).join('\n');
}

/**
 * Prompt para la IA. `notas` es lo que escribe la persona (medidas, uso, normativa…).
 * @param {{plugins?:string[], notas?:string, haySketch?:boolean}} o
 */
export function construirPrompt({ plugins, notas = '', hayBoceto = true } = {}) {
  const elegidos = (plugins?.length ? plugins : PLUGINS_BOCETO.map((p) => p.id)).map((id) => PLUGIN_POR_ID[id]).filter(Boolean);
  const reglas = elegidos.map((p) => `### ${p.nombre}\n${p.reglas.map((r) => `- ${r}`).join('\n')}`).join('\n\n');
  return `Eres un delineante e ingeniero de instalaciones en España (año 2026). ${hayBoceto ? 'Te paso una imagen: un boceto, una foto de un plano a mano o una captura.' : 'No hay imagen: la persona describe lo que quiere con sus palabras.'} Tu trabajo es devolver el PLANO como datos para que el programa lo dibuje.

Especialidades activas: ${elegidos.map((p) => p.nombre).join(', ')}.

SISTEMA DE COORDENADAS
- Todo en METROS. El origen (0, 0) es la esquina superior izquierda del dibujo; X crece hacia la derecha e Y hacia ABAJO.
- Un recinto se define por su esquina superior izquierda (x_m, y_m) y su tamaño (ancho_m en X, largo_m en Y).
- Un equipo se define por su CENTRO (x_m, y_m). «giro_grados» gira en sentido horario (0 = sin girar).
- Cada equipo lleva una «ref» corta y única (E1, E2…) para poder unirlos en «conexiones».

REGLAS GENERALES
- Usa las medidas escritas en el boceto. Si falta alguna, estímala con proporciones lógicas y anótalo en «avisos».
- Cada equipo dentro de su estancia, sin salirse ni solaparse con otro equipo ni con un muro.
- Usa SOLO estos identificadores de «tipo» (no inventes otros):
${catalogoParaPrompt(plugins)}
- Solo añade lo que se ve en el boceto o lo imprescindible para que la instalación tenga sentido; avisa de lo que añadas por tu cuenta.
- No inventes datos técnicos (potencias, marcas): déjalos vacíos si el boceto no los dice.

${reglas}
${notas.trim() ? `\nINDICACIONES DE LA PERSONA (tienen prioridad sobre lo que creas ver)\n${notas.trim().slice(0, 4000)}\n` : ''}
Devuelve solo el JSON del esquema indicado.`;
}

// ── Lectura de la respuesta ───────────────────────────────────────────────────

/** Saca el JSON de la respuesta de la IA (objeto, texto o texto con ```json). */
export function leerJsonBoceto(salida) {
  if (salida && typeof salida === 'object') return salida;
  const t = String(salida ?? '').trim();
  if (!t) throw new Error('La IA no ha devuelto nada.');
  const intentos = [t];
  const bloque = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (bloque) intentos.push(bloque[1]);
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) intentos.push(t.slice(a, b + 1));
  for (const x of intentos) { try { const j = JSON.parse(x); if (j && typeof j === 'object') return j; } catch { /* siguiente */ } }
  throw new Error('No se pudo leer la respuesta de la IA como un plano. Repite la petición.');
}

// ── Conversión a elementos del editor ────────────────────────────────────────

const num = (v) => {
  if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => globalThis.crypto?.randomUUID?.() ?? `b-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
const sinTildes = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const mat = (m) => { const k = sinTildes(m).replace(/[^a-z]+/g, '_'); return MATERIALES_PARED.find((x) => x.id === k || sinTildes(x.etiqueta).startsWith(k.replace(/_/g, ' ')))?.id; };

/** Punto en metros de un objeto {x_m,y_m} (o {x,y}); null si no es válido. */
function pm(o) {
  const x = num(o?.x_m ?? o?.x), y = num(o?.y_m ?? o?.y);
  if (x === null || y === null || Math.abs(x) > MAX_M || Math.abs(y) > MAX_M) return null;
  return { x, y };
}

/** Busca el tipo del catálogo: exacto, o el más parecido por nombre. */
function tipoCatalogo(tipo, permitidos) {
  const id = String(tipo || '').trim();
  if (ELEMENTO_POR_ID[id]) return permitidos.has(id) ? id : null;
  const c = buscar(id).filter((e) => permitidos.has(e.id));
  return c.length === 1 ? c[0].id : null;
}

/** Paneles de un campo solar: filas × columnas desde la esquina superior izquierda. */
export function expandirCampoSolar(c, avisos = []) {
  const filas = Math.round(num(c?.filas) ?? 0), cols = Math.round(num(c?.columnas) ?? 0);
  const p0 = pm(c);
  if (!p0 || filas < 1 || cols < 1) { avisos.push('Se ha ignorado un campo solar sin posición, filas o columnas válidas.'); return []; }
  let F = filas, C = cols;
  if (F * C > 400) { const k = Math.sqrt(400 / (F * C)); F = Math.max(1, Math.floor(F * k)); C = Math.max(1, Math.floor(C * k)); avisos.push(`Campo solar demasiado grande: se limita a ${F}×${C} paneles.`); }
  const apaisado = !!c.apaisado;
  const w = apaisado ? 1.72 : 1.13, h = apaisado ? 1.13 : 1.72;
  const sep = lim(num(c.separacion_m) ?? 0.03, 0, 3);
  const giro = ((num(c.giro_grados) ?? 0) % 360 + 360) % 360;
  const a = giro * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
  const datos = {
    potencia_wp: lim(num(c.potencia_wp) ?? 450, 50, 1000),
    inclinacion_grados: lim(num(c.inclinacion_grados) ?? 30, 0, 60),
    orientacion: String(c.orientacion || 'Sur').slice(0, 20),
  };
  const out = [];
  for (let i = 0; i < F; i++) {
    for (let j = 0; j < C; j++) {
      // Centro del panel dentro del campo, girado alrededor de la esquina del campo.
      const lx = j * (w + sep) + w / 2, ly = i * (h + sep) + h / 2;
      out.push({ x: p0.x + lx * cos - ly * sin, y: p0.y + lx * sin + ly * cos, giro, w, h, datos });
    }
  }
  return out;
}

/**
 * Convierte la respuesta de la IA en elementos del editor. No toca ningún plano.
 * @param {object|string} bruto
 * @param {{scale?:number, plugins?:string[], origen?:{x:number,y:number}}} o  origen en px del editor
 */
export function normalizarBoceto(bruto, { scale = 50, plugins, origen = { x: 60, y: 60 } } = {}) {
  const j = leerJsonBoceto(bruto);
  const avisos = Array.isArray(j.avisos) ? j.avisos.map((a) => String(a).slice(0, 300)).filter(Boolean).slice(0, 20) : [];
  const permitidos = tiposPermitidos(plugins);
  const lista = (v) => (Array.isArray(v) ? v : []);

  // 1) Todo en metros, validado.
  const recintos = [];
  lista(j.recintos).forEach((r, i) => {
    const p = pm(r), w = num(r?.ancho_m), h = num(r?.largo_m);
    if (!p || !(w > 0.3) || !(h > 0.3) || w > 200 || h > 200) { avisos.push(`Se ha ignorado el recinto ${i + 1} (${r?.nombre || 'sin nombre'}): medidas no válidas.`); return; }
    recintos.push({ nombre: String(r.nombre || '').slice(0, 60), x: p.x, y: p.y, w, h, alto: lim(num(r.alto_m) ?? 2.6, 1.8, 15), camara: !!r.camara, tipo: r.tipo_camara === 'negativa' ? 'negativa' : 'positiva' });
  });
  const paredes = [];
  lista(j.paredes).forEach((w, i) => {
    const a = pm({ x: w?.x1_m, y: w?.y1_m }), b = pm({ x: w?.x2_m, y: w?.y2_m });
    if (!a || !b || Math.hypot(b.x - a.x, b.y - a.y) < 0.1) { avisos.push(`Se ha ignorado el muro ${i + 1}: puntos no válidos.`); return; }
    paredes.push({ a, b, alto: lim(num(w.alto_m) ?? 2.6, 1.8, 15), espesor: num(w.espesor_m) > 0 ? lim(num(w.espesor_m), 0.02, 1) : null, material: mat(w.material) });
  });
  const equipos = [];
  const quitados = {};
  lista(j.equipos).slice(0, MAX_EQUIPOS).forEach((e) => {
    const p = pm(e);
    const tipo = tipoCatalogo(e?.tipo, permitidos);
    if (!p || !tipo) { quitados[e?.tipo || '?'] = (quitados[e?.tipo || '?'] || 0) + 1; return; }
    equipos.push({ ref: String(e.ref || `E${equipos.length + 1}`), tipo, etiqueta: String(e.etiqueta || '').slice(0, 60), p, giro: num(e.giro_grados) ?? 0, w: num(e.ancho_m) > 0 ? lim(num(e.ancho_m), 0.05, 30) : null, h: num(e.largo_m) > 0 ? lim(num(e.largo_m), 0.05, 30) : null, datos: e.datos && typeof e.datos === 'object' && !Array.isArray(e.datos) ? e.datos : {} });
  });
  Object.entries(quitados).forEach(([t, n]) => avisos.push(`Se han ignorado ${n} equipo(s) «${t}»: no existe en el catálogo o no corresponde a las especialidades elegidas.`));
  const huecos = [];
  lista(j.huecos).forEach((h) => {
    const p = pm(h);
    if (p && TIPOS_HUECO[h?.tipo]) huecos.push({ tipo: h.tipo, p, ancho: num(h.ancho_m) > 0 ? lim(num(h.ancho_m), 0.4, 6) : null });
  });
  const paneles = [];
  lista(j.campos_solares).slice(0, 20).forEach((c) => expandirCampoSolar(c, avisos).forEach((q) => paneles.push(q)));
  if (paneles.length && plugins?.length && !plugins.includes('solar')) { avisos.push('Se han ignorado los paneles solares: el plugin «Placas solares» no estaba elegido.'); paneles.length = 0; }
  const formas = [];
  lista(j.formas).slice(0, 200).forEach((f) => {
    const pts = lista(f?.puntos).map(pm).filter(Boolean);
    const necesarios = { linea: 2, polilinea: 2, rect: 2, arco: 3, circulo: 2 }[f?.forma];
    if (!necesarios || pts.length < necesarios) return;
    formas.push({ forma: f.forma, capa: CAPAS_CAD.includes(f.capa) ? f.capa : 'estructura', pts: pts.slice(0, 500) });
  });

  // 2) Desplazar para que lo dibujado empiece en el origen elegido.
  const xs = [], ys = [];
  const mira = (x, y) => { xs.push(x); ys.push(y); };
  recintos.forEach((r) => { mira(r.x, r.y); mira(r.x + r.w, r.y + r.h); });
  paredes.forEach((w) => { mira(w.a.x, w.a.y); mira(w.b.x, w.b.y); });
  equipos.forEach((e) => mira(e.p.x, e.p.y));
  paneles.forEach((q) => mira(q.x - q.w / 2, q.y - q.h / 2));
  formas.forEach((f) => f.pts.forEach((p) => mira(p.x, p.y)));
  huecos.forEach((h) => mira(h.p.x, h.p.y));
  const minX = xs.length ? Math.min(...xs) : 0, minY = ys.length ? Math.min(...ys) : 0;
  const P = (x, y) => ({ x: origen.x + (x - minX) * scale, y: origen.y + (y - minY) * scale });

  // 3) A elementos del editor.
  const walls = [];
  recintos.forEach((r) => {
    const o = P(r.x, r.y), w = r.w * scale, h = r.h * scale, roomId = uid();
    const base = { room_id: roomId, room_x: o.x, room_y: o.y, room_w_m: r.w, room_h_m: r.h, alto_m: r.alto, ...(r.camara ? { camara: true, tipo: r.tipo, suelo: true, espesor_mm: 100 } : {}) };
    walls.push({ ...base, id: uid(), x1: o.x, y1: o.y, x2: o.x + w, y2: o.y }, { ...base, id: uid(), x1: o.x + w, y1: o.y, x2: o.x + w, y2: o.y + h },
      { ...base, id: uid(), x1: o.x + w, y1: o.y + h, x2: o.x, y2: o.y + h }, { ...base, id: uid(), x1: o.x, y1: o.y + h, x2: o.x, y2: o.y });
  });
  paredes.forEach((w) => {
    const a = P(w.a.x, w.a.y), b = P(w.b.x, w.b.y);
    walls.push({ id: uid(), x1: a.x, y1: a.y, x2: b.x, y2: b.y, alto_m: w.alto, ...(w.material ? { material: w.material } : {}), ...(w.espesor ? { espesor_mm: Math.round(w.espesor * 1000) } : {}) });
  });

  const elements = [];
  const porRef = new Map();
  const nuevoEl = (tipo, centro, extra = {}) => {
    const def = ELEMENTO_POR_ID[tipo] || { cat: 'refrigeracion', label: 'Puerta de cámara', glyph: 'PT', w_m: 1, h_m: 0.15 };   // camara_puerta no está en el catálogo
    return {
      id: uid(), type: tipo, cat: def.cat, label: extra.label || def.label, glyph: def.glyph, color: CAT_COLOR[def.cat] || '#888',
      datos: { ...valoresPorDefecto(tipo), ...(extra.datos || {}) }, x: centro.x, y: centro.y,
      w_m: extra.w || def.w_m, h_m: extra.h || def.h_m, rot: extra.giro || 0, brand: '', model: '', notes: '', qty: 1,
    };
  };
  // Los datos libres de la IA solo se aceptan si son campos de la ficha del equipo.
  const datosValidos = (tipo, d) => {
    const ok = new Set((ELEMENTO_POR_ID[tipo]?.campos || []).map((c) => c.id));
    const out = {};
    Object.entries(d || {}).forEach(([k, v]) => { if (ok.has(k) && (typeof v === 'string' || typeof v === 'number')) out[k] = typeof v === 'string' ? v.slice(0, 80) : v; });
    return out;
  };
  equipos.forEach((e) => {
    const el = nuevoEl(e.tipo, P(e.p.x, e.p.y), { label: e.etiqueta, w: e.w, h: e.h, giro: ((e.giro % 360) + 360) % 360, datos: datosValidos(e.tipo, e.datos) });
    elements.push(el);
    porRef.set(e.ref, el);
  });
  paneles.forEach((q) => elements.push(nuevoEl('panel_solar', P(q.x, q.y), { w: q.w, h: q.h, giro: q.giro, datos: q.datos })));
  huecos.forEach((h) => {
    const el = nuevoEl(h.tipo, P(h.p.x, h.p.y), { w: h.ancho || TIPOS_HUECO[h.tipo].ancho });
    el.datos = { ...el.datos, ancho_cm: Math.round((h.ancho || TIPOS_HUECO[h.tipo].ancho) * 100) };
    const ajuste = walls.length ? encajarEnPared(el, walls, scale, { orientar: true, maxPx: 1.5 * scale }) : null;
    if (ajuste) { Object.assign(el, ajuste); elements.push(el); } else avisos.push(`Un hueco (${h.tipo}) no cae sobre ningún muro y se ha descartado.`);
  });
  recintos.filter((r) => r.nombre).forEach((r) => {
    const c = P(r.x + r.w / 2, r.y + 0.35);
    elements.push({ id: uid(), type: 'texto', cat: 'estructura', label: 'Texto', glyph: '', color: '#64748b', datos: { text: r.nombre }, x: c.x, y: c.y, w_m: 0.6, h_m: 0.3, qty: 1 });
  });

  const connections = [];
  lista(j.conexiones).forEach((c) => {
    const a = porRef.get(String(c?.desde)), b = porRef.get(String(c?.hasta));
    if (!TIPOS_CONEXION.includes(c?.tipo) || !a || !b || a === b) { avisos.push(`Se ha ignorado una conexión (${c?.desde} → ${c?.hasta}): equipos o tipo no válidos.`); return; }
    const camino = lista(c.camino).map(pm).filter(Boolean).slice(0, 30).map((p) => P(p.x, p.y));
    connections.push(crearConexion(c.tipo, a.id, b.id, camino));
  });

  const formasCad = formas.map((f) => crearFormaCad(f.forma, f.pts.map((p) => P(p.x, p.y)), { cat: f.capa }));
  elements.push(...formasCad);

  const resumen = {
    recintos: recintos.length, camaras: recintos.filter((r) => r.camara).length, paredes: paredes.length,
    equipos: equipos.length, paneles: paneles.length, huecos: elements.filter((e) => TIPOS_HUECO[e.type]).length,
    conexiones: connections.length, formas: formasCad.length,
    potencia_solar_kwp: Math.round(paneles.reduce((s, q) => s + (q.datos.potencia_wp || 0), 0)) / 1000,
  };
  const vacio = !walls.length && !elements.length;
  if (vacio) avisos.push('La IA no ha dibujado nada utilizable.');
  return {
    nombre: String(j.nombre || '').slice(0, 80), descripcion: String(j.descripcion || '').slice(0, 400),
    walls, elements, connections, avisos, resumen, vacio, plugins: plugins || null,
  };
}

/**
 * Mete el resultado en un plano. modo 'anadir': a la derecha de lo que ya hay; 'sustituir': reemplaza todo.
 * Devuelve las partes nuevas del plano (walls, elements, connections) y las cotas si se piden.
 */
export function aplicarBoceto(plan, res, { modo = 'anadir', cotas = false } = {}) {
  const scale = plan?.scale || 50;
  let { walls, elements, connections } = res;
  if (modo === 'anadir' && (plan.walls?.length || plan.elements?.length)) {
    // Se corre todo a la derecha del contenido actual, con un hueco de 2 m.
    const xs = [];
    (plan.walls || []).forEach((w) => xs.push(w.x1, w.x2));
    (plan.elements || []).forEach((e) => xs.push(e.x + ((e.w_m || 0) * scale) / 2));
    const dx = Math.max(...xs) + 2 * scale - Math.min(...walls.map((w) => Math.min(w.x1, w.x2)), ...elements.map((e) => e.x), Infinity) + 60;
    const mueve = (v) => v + dx;
    walls = walls.map((w) => ({ ...w, x1: mueve(w.x1), x2: mueve(w.x2), ...(w.room_x !== undefined ? { room_x: mueve(w.room_x) } : {}) }));
    elements = elements.map((e) => ({
      ...e, x: mueve(e.x),
      ...(e.datos?.points ? { datos: { ...e.datos, points: e.datos.points.map((p) => ({ x: mueve(p.x), y: p.y })) } } : {}),
    }));
    connections = connections.map((c) => ({ ...c, path: (c.path || []).map((p) => ({ x: mueve(p.x), y: p.y })) }));
  }
  const base = modo === 'sustituir' ? { walls: [], elements: [], connections: [] } : { walls: plan.walls || [], elements: plan.elements || [], connections: plan.connections || [] };
  const out = { walls: [...base.walls, ...walls], elements: [...base.elements, ...elements], connections: [...base.connections, ...connections] };
  if (cotas) {
    const nuevas = cotasAutomaticas({ walls: out.walls, elements: out.elements, scale });
    out.elements = [...out.elements, ...(Array.isArray(nuevas) ? nuevas : nuevas?.nuevas || [])];
  }
  return out;
}

// ── Llamada a la IA ──────────────────────────────────────────────────────────

/**
 * Pide el plano a la IA.
 * @param {{invocar:Function, imagenes?:string[], archivos?:string[], plugins?:string[], notas?:string}} o
 *   `invocar` es base44.integrations.Core.InvokeLLM (o el equivalente del programa sin Base44).
 *   `imagenes`: data-URLs; `archivos`: URLs subidas (file_urls).
 */
export async function dibujarDesdeBoceto({ invocar, imagenes = [], archivos = [], plugins, notas = '', scale = 50 }) {
  if (typeof invocar !== 'function') throw new Error('No hay IA disponible.');
  if (!imagenes.length && !archivos.length && !notas.trim()) throw new Error('Pon un boceto (foto, imagen) o escribe qué quieres dibujar.');
  const prompt = construirPrompt({ plugins, notas, hayBoceto: imagenes.length + archivos.length > 0 });
  const salida = await invocar({
    prompt, response_json_schema: ESQUEMA_BOCETO,
    ...(archivos.length ? { file_urls: archivos } : {}), ...(imagenes.length ? { imagenes } : {}),
    maxTokens: 16000,
  });
  return normalizarBoceto(salida, { scale, plugins });
}

// ── Planos de ejemplo (sin IA) ───────────────────────────────────────────────

/** Un plano completo de ejemplo por especialidad: sirve para ver cómo queda y para probar sin IA. */
export const EJEMPLOS_BOCETO = {
  refrigeracion: {
    nombre: 'Cámara frigorífica 6×4 con grupo exterior',
    recintos: [{ nombre: 'Cámara positiva', x_m: 0, y_m: 0, ancho_m: 6, largo_m: 4, alto_m: 2.6, camara: true, tipo_camara: 'positiva' }, { nombre: 'Muelle', x_m: 6.4, y_m: 0, ancho_m: 3, largo_m: 4, alto_m: 3 }],
    huecos: [{ tipo: 'camara_puerta', x_m: 6, y_m: 2, ancho_m: 1 }],
    equipos: [
      { ref: 'EV', tipo: 'evaporador', x_m: 1.2, y_m: 2, giro_grados: 270 },
      { ref: 'CO', tipo: 'condensadora_aire', x_m: 8, y_m: 1, datos: { refrigerante: 'R-449A' } },
      { ref: 'CE', tipo: 'cuadro_electrico', x_m: 8, y_m: 3.5 },
    ],
    conexiones: [{ tipo: 'refrigerante', desde: 'EV', hasta: 'CO', camino: [{ x_m: 1.2, y_m: 0.5 }, { x_m: 8, y_m: 0.5 }] }, { tipo: 'electrica', desde: 'CE', hasta: 'CO' }, { tipo: 'electrica', desde: 'CE', hasta: 'EV', camino: [{ x_m: 4, y_m: 3.5 }, { x_m: 4, y_m: 2 }] }],
  },
  clima: {
    nombre: 'Local con dos splits y conductos',
    recintos: [{ nombre: 'Sala', x_m: 0, y_m: 0, ancho_m: 8, largo_m: 5 }, { nombre: 'Despacho', x_m: 8, y_m: 0, ancho_m: 4, largo_m: 5 }],
    huecos: [{ tipo: 'puerta', x_m: 8, y_m: 3, ancho_m: 0.9 }, { tipo: 'ventana', x_m: 4, y_m: 5, ancho_m: 1.5 }],
    equipos: [
      { ref: 'S1', tipo: 'split_pared', x_m: 3, y_m: 0.2 }, { ref: 'S2', tipo: 'split_pared', x_m: 10, y_m: 0.2 },
      { ref: 'X1', tipo: 'exterior_clima', x_m: 5, y_m: 6.2 }, { ref: 'R1', tipo: 'rejilla_impulsion', x_m: 6, y_m: 2.5 },
    ],
    conexiones: [{ tipo: 'refrigerante', desde: 'S1', hasta: 'X1', camino: [{ x_m: 3, y_m: 6.2 }] }, { tipo: 'refrigerante', desde: 'S2', hasta: 'X1', camino: [{ x_m: 10, y_m: 6.2 }] }],
  },
  electricidad: {
    nombre: 'Nave con cuadro general y líneas',
    recintos: [{ nombre: 'Nave', x_m: 0, y_m: 0, ancho_m: 12, largo_m: 8, alto_m: 5 }],
    huecos: [{ tipo: 'puerta', x_m: 0, y_m: 4, ancho_m: 1.2 }],
    equipos: [
      { ref: 'CG', tipo: 'cuadro_electrico', x_m: 1, y_m: 1 }, { ref: 'T1', tipo: 'toma_corriente', x_m: 5, y_m: 0.2 }, { ref: 'T2', tipo: 'toma_corriente', x_m: 11.8, y_m: 4 },
      { ref: 'L1', tipo: 'luminaria', x_m: 4, y_m: 4 }, { ref: 'L2', tipo: 'luminaria', x_m: 8, y_m: 4 }, { ref: 'PT', tipo: 'puesta_tierra', x_m: 0.5, y_m: 7.5 },
    ],
    conexiones: [{ tipo: 'electrica', desde: 'CG', hasta: 'T1' }, { tipo: 'electrica', desde: 'CG', hasta: 'L1' }, { tipo: 'electrica', desde: 'L1', hasta: 'L2' }, { tipo: 'electrica', desde: 'L2', hasta: 'T2' }],
  },
  solar: {
    nombre: 'Cubierta con 16 paneles (7,2 kWp)',
    recintos: [{ nombre: 'Cubierta', x_m: 0, y_m: 0, ancho_m: 12, largo_m: 8, alto_m: 0.3 }, { nombre: 'Cuarto técnico', x_m: 12.5, y_m: 0, ancho_m: 3, largo_m: 3 }],
    equipos: [{ ref: 'IN', tipo: 'inversor_solar', x_m: 14, y_m: 0.8, datos: { potencia_kw: 6 } }, { ref: 'BA', tipo: 'bateria_solar', x_m: 14, y_m: 1.6 }, { ref: 'CP', tipo: 'cuadro_solar', x_m: 14, y_m: 2.4 }, { ref: 'CB', tipo: 'contador_bidireccional', x_m: 15.2, y_m: 2.4 }],
    campos_solares: [{ x_m: 1, y_m: 1, filas: 2, columnas: 8, inclinacion_grados: 30, orientacion: 'Sur', potencia_wp: 450, separacion_m: 0.03 }],
    conexiones: [{ tipo: 'electrica', desde: 'IN', hasta: 'BA' }, { tipo: 'electrica', desde: 'IN', hasta: 'CP' }, { tipo: 'electrica', desde: 'CP', hasta: 'CB' }],
  },
  planos: {
    nombre: 'Vivienda sencilla con cotas',
    recintos: [{ nombre: 'Salón', x_m: 0, y_m: 0, ancho_m: 5, largo_m: 4 }, { nombre: 'Dormitorio', x_m: 5, y_m: 0, ancho_m: 3.5, largo_m: 4 }, { nombre: 'Cocina', x_m: 0, y_m: 4, ancho_m: 3, largo_m: 3 }],
    huecos: [{ tipo: 'puerta', x_m: 2.5, y_m: 4, ancho_m: 0.9 }, { tipo: 'puerta', x_m: 5, y_m: 2, ancho_m: 0.8 }, { tipo: 'ventana', x_m: 2.5, y_m: 0, ancho_m: 1.6 }, { tipo: 'ventana', x_m: 7, y_m: 0, ancho_m: 1.2 }],
    equipos: [{ ref: 'P1', tipo: 'pilar', x_m: 5, y_m: 4.2 }, { ref: 'EX', tipo: 'extintor', x_m: 0.3, y_m: 3.7 }],
    formas: [{ forma: 'polilinea', capa: 'estructura', puntos: [{ x_m: 3, y_m: 7.5 }, { x_m: 9, y_m: 7.5 }] }],
  },
};

/** Ejemplo que mezcla las especialidades pedidas: el primero marca la base y los demás se añaden a su lado. */
export function ejemploBoceto(plugins = ['refrigeracion']) {
  const ids = plugins.filter((p) => EJEMPLOS_BOCETO[p]);
  const base = EJEMPLOS_BOCETO[ids[0] || 'refrigeracion'];
  return base;
}
