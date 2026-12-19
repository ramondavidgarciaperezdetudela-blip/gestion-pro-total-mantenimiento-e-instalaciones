/** Vivienda de ejemplo para la pantalla de cargas térmicas. Coordenadas en metros. */
// Vivienda de ejemplo. Coordenadas en metros sobre el plano (x, y = esquina superior izquierda).
export const CONDICIONES_EJEMPLO = {
  verano: { ext: 36.2, int: 24, wExt: 11.2, wInt: 9.3 },
  invierno: { ext: -3.4, int: 21, suplemento: 0.1 },
};

const muro = (area, U = 0.49) => ({ area, U });

export const LOCALES_EJEMPLO = [
  { id: 'salon', nombre: 'Salón-comedor', x: 0, y: 0, ancho: 5, fondo: 4, altura: 2.6, ocupantes: 4, ventilacion: 54, iluminacion: 10, equiposW: 40, climatizado: true,
    muro: muro(18), cubierta: { area: 20, U: 0.35 }, ventanas: [{ area: 3.6, orientacion: 'O', g: 0.5 }], equipos: ['split_pared'] },
  { id: 'cocina', nombre: 'Cocina', x: 5, y: 0, ancho: 2.25, fondo: 4, altura: 2.6, ocupantes: 2, ventilacion: 72, iluminacion: 12, equiposW: 250, climatizado: true,
    muro: muro(7), cubierta: { area: 9, U: 0.35 }, ventanas: [{ area: 1.2, orientacion: 'S', g: 0.5 }], equipos: ['ventilador_extraccion'] },
  { id: 'dorm1', nombre: 'Dormitorio principal', x: 7.25, y: 0, ancho: 3.2, fondo: 4, altura: 2.6, ocupantes: 2, ventilacion: 29, iluminacion: 8, equiposW: 60, climatizado: true,
    muro: muro(14), cubierta: { area: 12.8, U: 0.35 }, ventanas: [{ area: 2.4, orientacion: 'E', g: 0.5 }], equipos: ['split_pared'] },
  { id: 'pasillo', nombre: 'Pasillo', x: 0, y: 4, ancho: 10.45, fondo: 0.8, altura: 2.6, ocupantes: 0, ventilacion: 0, iluminacion: 6, equiposW: 0, climatizado: true,
    muro: muro(2), cubierta: { area: 8.4, U: 0.35 }, ventanas: [], equipos: ['caldera'] },
  { id: 'dorm2', nombre: 'Dormitorio 2', x: 0, y: 4.8, ancho: 3.2, fondo: 3, altura: 2.6, ocupantes: 1, ventilacion: 18, iluminacion: 8, equiposW: 40, climatizado: true,
    muro: muro(12), cubierta: { area: 9.6, U: 0.35 }, ventanas: [{ area: 1.6, orientacion: 'O', g: 0.5 }], equipos: [] },
  { id: 'dorm3', nombre: 'Dormitorio 3', x: 3.2, y: 4.8, ancho: 2.6, fondo: 3, altura: 2.6, ocupantes: 1, ventilacion: 18, iluminacion: 8, equiposW: 40, climatizado: true,
    muro: muro(7), cubierta: { area: 7.8, U: 0.35 }, ventanas: [{ area: 1.2, orientacion: 'S', g: 0.5 }], equipos: [] },
  { id: 'bano', nombre: 'Baño', x: 5.8, y: 4.8, ancho: 2.65, fondo: 3, altura: 2.6, ocupantes: 0, ventilacion: 54, iluminacion: 6, equiposW: 0, climatizado: true,
    muro: muro(8), cubierta: { area: 8, U: 0.35 }, ventanas: [{ area: 0.4, orientacion: 'S', g: 0.5 }], equipos: ['ventilador_extraccion'] },
  { id: 'lavadero', nombre: 'Lavadero', x: 8.45, y: 4.8, ancho: 2, fondo: 3, altura: 2.6, ocupantes: 0, ventilacion: 0, iluminacion: 4, equiposW: 0, climatizado: false,
    muro: muro(6), cubierta: { area: 6, U: 0.35 }, ventanas: [], equipos: [] },
];

