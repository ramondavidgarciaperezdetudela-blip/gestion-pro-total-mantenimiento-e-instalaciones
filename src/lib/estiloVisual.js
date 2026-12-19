/**
 * estiloVisual.js - Los tres estilos de pantalla de Gestión Pro Total.
 *
 *   ingenieria  Opción A. Claro y limpio, para la oficina: clientes, presupuestos, facturas.
 *   scada       Opción B. Sala de control oscura, para seguir equipos, avisos y técnicos.
 *   carril      Opción C. Cuadro eléctrico con colores RAL, para planos y cálculos.
 *   auto        Cada área del menú usa el estilo que mejor le va (por defecto).
 *
 * Los iconos propios del programa (RUTAS_ICONOS) no cambian con el estilo:
 * solo cambian los colores de fondo, bordes y acentos que los rodean.
 * El estilo se guarda en el aparato (cada técnico puede tener el suyo) y viaja
 * en la copia de configuración porque la clave empieza por «gpt_».
 */
export const CLAVE_ESTILO = 'gpt_estilo_visual';
export const EVENTO_ESTILO = 'gpt-estilo-cambiado';

export const ESTILOS = [
  { id: 'auto', texto: 'Automático', detalle: 'Cada área con el estilo que mejor le va' },
  { id: 'ingenieria', texto: 'Ingeniería (claro)', detalle: 'Oficina, clientes y facturación' },
  { id: 'scada', texto: 'Sala de control (oscuro)', detalle: 'Equipos, avisos y técnicos en campo' },
  { id: 'carril', texto: 'Carril DIN (RAL)', detalle: 'Planos, esquemas y cálculos' },
];

const IDS = new Set(ESTILOS.map((e) => e.id));

/** Estilo que usa cada área del menú en modo automático. */
export const ESTILO_POR_AREA = {
  operacion: 'scada',
  ia: 'scada',
  paneles: 'scada',
  planos: 'carril',
  calculo: 'carril',
  memorias: 'carril',
  clientes: 'ingenieria',
  comercial: 'ingenieria',
  almacen: 'ingenieria',
  facturacion: 'ingenieria',
  documentacion: 'ingenieria',
  ajustes: 'ingenieria',
  modulos: 'ingenieria',
};

/** El cuadro general (inicio) conserva el aspecto Carril DIN de noviembre. */
export const ESTILO_INICIO = 'carril';

export function normalizar(valor) {
  return IDS.has(valor) ? valor : 'auto';
}

export function leerEstilo(almacen = globalThis.localStorage) {
  try { return normalizar(almacen.getItem(CLAVE_ESTILO)); } catch { return 'auto'; }
}

export function guardarEstilo(valor, almacen = globalThis.localStorage, win = globalThis.window) {
  const v = normalizar(valor);
  try { almacen.setItem(CLAVE_ESTILO, v); } catch { /* sin sitio */ }
  try { win.dispatchEvent(new CustomEvent(EVENTO_ESTILO, { detail: v })); } catch { /* sin ventana */ }
  return v;
}

/** Estilo que hay que pintar ahora: el elegido o, en automático, el del área. */
export function estiloEfectivo(elegido, areaId) {
  const e = normalizar(elegido);
  if (e !== 'auto') return e;
  if (!areaId) return ESTILO_INICIO;
  return ESTILO_POR_AREA[areaId] || 'ingenieria';
}

/**
 * Lo aplica al documento. El estilo oscuro también marca «dark» en el <body>
 * para que las piezas de Tailwind y los diálogos salgan en oscuro, sin tocar
 * el interruptor de claro/oscuro que el usuario tenga puesto en <html>.
 */
export function aplicarEstilo(estilo, doc = globalThis.document) {
  if (!doc || !doc.body) return;
  const anterior = doc.body.getAttribute('data-gpt-estilo');
  doc.body.setAttribute('data-gpt-estilo', estilo);
  if (estilo === 'scada') doc.body.classList.add('dark');
  else if (anterior === 'scada') doc.body.classList.remove('dark');
}
