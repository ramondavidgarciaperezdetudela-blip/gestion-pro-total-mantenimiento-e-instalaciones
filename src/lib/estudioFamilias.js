/**
 * estudioFamilias.js - Estilo "Light Studio" de las pantallas técnicas.
 *
 * Las pantallas de planos y de cálculo comparten un aspecto común: fondo gris
 * muy claro, tarjetas blancas con borde fino y el color suave de la familia
 * técnica a la que pertenece cada pantalla (celeste refrigeración, ámbar
 * climatización, verde ventilación, amarillo electricidad...).
 *
 * Los colores NO se inventan aquí: salen de APARTADOS, el mismo catálogo que
 * usan la paleta del plano y los iconos. Así una familia tiene un solo color
 * en todo el programa.
 *
 * Este módulo solo decide colores y familias. No toca iconos, cálculos ni
 * datos.
 */
import { APARTADOS } from '@/lib/familiasTecnicas';

/**
 * Áreas del menú que se pintan con el estilo Light Studio: todas las del
 * programa. Planos y cálculos llevan además el color de su familia técnica;
 * el resto (oficina) usa el celeste neutro del estudio.
 */
export const AREAS_ESTUDIO = new Set([
  'operacion', 'clientes', 'comercial', 'calculo', 'planos', 'memorias', 'almacen',
  'facturacion', 'documentacion', 'ia', 'paneles', 'ajustes', 'modulos',
]);

/**
 * Áreas en «modo campo»: las que usan los técnicos con el móvil en la obra
 * (SAT, reparto, agenda, rutas, mantenimiento...). Misma base clara, con más
 * contraste, texto más oscuro y botones más grandes para usar con guantes.
 */
export const AREAS_CAMPO = new Set(['operacion']);

/**
 * Light Studio convive con los estilos A, B y C de estiloVisual.js: se pinta
 * con el estilo en automático o en Ingeniería (claro). Si el usuario elige a
 * mano Sala de control o Carril DIN, se respeta su elección.
 */
export const ESTILOS_CON_ESTUDIO = new Set(['auto', 'ingenieria']);

/** Área cuyo estilo automático es el claro (A); la usa Layout con Light Studio. */
export const AREA_ESTILO_CLARO = 'clientes';

/**
 * Color propio de cada área del menú, para las pantallas que no son de una
 * familia técnica (oficina, SAT, almacén...). Mismo papel que los colores de
 * las 14 familias: identificar de un vistazo dónde estás.
 */
export const COLOR_POR_AREA = {
  operacion: { label: 'Operación', color: '#EA580C' },
  clientes: { label: 'Clientes y proyectos', color: '#2563EB' },
  comercial: { label: 'Comercial', color: '#7C3AED' },
  calculo: { label: 'Cálculos', color: '#0EA5E9' },
  planos: { label: 'Planos y diseños', color: '#0891B2' },
  memorias: { label: 'Memorias', color: '#0D9488' },
  almacen: { label: 'Almacén y proveedores', color: '#B45309' },
  facturacion: { label: 'Facturación', color: '#059669' },
  documentacion: { label: 'Documentación', color: '#475569' },
  ia: { label: 'IA y asistencia', color: '#6366F1' },
  paneles: { label: 'Paneles del negocio', color: '#0F766E' },
  ajustes: { label: 'Ajustes', color: '#64748B' },
  modulos: { label: 'Módulos', color: '#64748B' },
};

/** Apartado de color de un área del menú (id, label, color), o null. */
export function familiaDeArea(areaId) {
  const a = COLOR_POR_AREA[areaId];
  return a ? { id: `area-${areaId}`, ...a } : null;
}

/** Familia de cada pantalla (por nombre de página y, si hace falta, ?tipo=). */
const FAMILIA_POR_PAGINA = {
  ColdRoomCalc: 'refrigeracion',
  CalculoCamaraGPT: 'refrigeracion',
  Simulador: 'refrigeracion',
  DiagnosticoCarga: 'refrigeracion',
  PresionesGas: 'refrigeracion',
  TablasRefrigerantes: 'refrigeracion',
  RefrigerantEquiv: 'refrigeracion',
  CapillaryCalc: 'refrigeracion',
  FilterCalc: 'refrigeracion',
  DanfossTools: 'refrigeracion',
  CodigosError: 'refrigeracion',
  PlanoFrigorifico: 'refrigeracion',
  Visor3DGPT: 'refrigeracion',
  ThermalCalc: 'clima',
  MultiAreaCalc: 'clima',
  ACPotenciaCalc: 'clima',
  ACPlanAnalysis: 'clima',
  ElectricalCalc: 'electricidad',
  BatteryCalc: 'electricidad',
  SolarCalc: 'solar',
  SolarBatteryCalc: 'solar',
  PlanoIA: 'estructura',
  CADCraft: 'estructura',
};

const FAMILIA_POR_TIPO = {
  calefaccion: 'calefaccion',
  ventilacion: 'ventilacion',
  agua: 'hidraulica',
  desague: 'sanitaria',
  gas: 'calefaccion',
  cuadro: 'aparamenta',
  solar: 'solar',
};

/** Devuelve el apartado (id, label, color) de una pantalla, o null. */
export function familiaDePagina(pagina, search = '') {
  let id = FAMILIA_POR_PAGINA[pagina] || null;
  try {
    const tipo = new URLSearchParams(search || '').get('tipo');
    if (tipo && FAMILIA_POR_TIPO[tipo]) id = FAMILIA_POR_TIPO[tipo];
  } catch { /* búsqueda vacía o rara: se queda la de la página */ }
  return APARTADOS.find((a) => a.id === id) || null;
}

/** Color de una familia por id de apartado (gris pizarra si no existe). */
export function colorFamilia(id) {
  return APARTADOS.find((a) => a.id === id)?.color || '#64748B';
}

/**
 * Mezcla un color #RRGGBB con blanco. `cuanto` es la parte de color (0 a 1).
 * Sirve para los fondos suaves de cada familia sin usar transparencias, que
 * sobre fondos distintos dan tonos distintos.
 */
export function tinte(hex, cuanto = 0.1) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '#F8FAFC';
  const n = parseInt(m[1], 16);
  const mezcla = (c) => Math.round(255 - (255 - c) * cuanto);
  const r = mezcla((n >> 16) & 255);
  const g = mezcla((n >> 8) & 255);
  const b = mezcla(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Oscurece un color #RRGGBB (para texto legible sobre su tinte). */
export function oscuro(hex, cuanto = 0.35) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return '#334155';
  const n = parseInt(m[1], 16);
  const baja = (c) => Math.round(c * (1 - cuanto));
  const r = baja((n >> 16) & 255);
  const g = baja((n >> 8) & 255);
  const b = baja(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/**
 * Variables CSS de la familia para el contenedor de la pantalla. Las usa
 * gpt-estudio.css (--estudio-familia, --estudio-tinte, --estudio-tinta).
 */
export function variablesFamilia(familia) {
  const color = familia?.color || '#0EA5E9';
  return {
    '--estudio-familia': color,
    '--estudio-tinte': tinte(color, 0.1),
    '--estudio-tinte-fuerte': tinte(color, 0.22),
    '--estudio-tinta': oscuro(color, 0.4),
  };
}
