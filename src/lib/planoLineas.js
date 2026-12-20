import { LINEAS_ENERGIA } from './planoCatalogoEnergia.js';
// Tipos de línea (conexión) del plano: color, nombre, aspecto real y precio orientativo por metro.
export const LINEAS = {
  refrigerante: { label: 'Tubería frigorífica', color: '#00A0E9', precioM: 28 },
  electrica: { label: 'Línea eléctrica', color: '#F5821F', precioM: 14 },
  conducto: { label: 'Conducto de aire', color: '#10b981', precioM: 55 },
  desague: { label: 'Desagüe', color: '#0d9488', precioM: 9 },
  agua_fria: { label: 'Agua fría sanitaria', color: '#2563eb', precioM: 12, tuberia: true, nucleo: '#3b82f6', funda: '#dbeafe', alto: 0.1 },
  acs: { label: 'Agua caliente sanitaria (ACS)', color: '#dc2626', precioM: 16, tuberia: true, nucleo: '#ef4444', funda: '#1f2937', alto: 0.1 },
  calefaccion: { label: 'Calefacción (ida y retorno)', color: '#ea580c', precioM: 18, tuberia: true, nucleo: '#f97316', funda: '#374151', alto: 0.1 },
  gas: { label: 'Gas', color: '#ca8a04', precioM: 15, tuberia: true, nucleo: '#eab308', funda: '#78350f', alto: 0.1 },
  ...LINEAS_ENERGIA,
};
export const TIPOS_TUBERIA_AGUA = Object.keys(LINEAS).filter((k) => LINEAS[k].tuberia);
export const esLineaAgua = (t) => !!LINEAS[t]?.tuberia;
export const colorLinea = (t) => LINEAS[t]?.color || '#888';
export const DIAMETROS_AGUA = ['12', '15', '16', '20', '22', '25', '32', '40', '50', '63'];
export const MATERIALES_AGUA = ['Cobre', 'Multicapa', 'PEX', 'Polipropileno', 'Acero', 'PE-X con aislante'];

// Tubería frigorífica: la línea de líquido (alta) y la de gas/aspiración (baja) no se conectan a los mismos equipos.
export const LINEAS_FRIGO = { ambas: 'Líquido y gas (las dos)', liquido: 'Línea de alta (líquido, roja)', gas: 'Línea de baja (aspiración, azul)' };
const EN_LIQUIDO = /^(valvula_expansion|visor_liquido|valvula_solenoide|filtro_deshidratador|recibidor)/;
const EN_GAS = /^(separador_aceite|acumulador_aspiracion|antivibrador)/;
/** Línea a la que pertenece un accesorio frigorífico: 'liquido', 'gas' o null si va en cualquiera. */
export function lineaDeAccesorio(tipo) {
  const t = String(tipo || '');
  if (EN_LIQUIDO.test(t)) return 'liquido';
  if (EN_GAS.test(t)) return 'gas';
  return null;
}
/** Línea que le toca a una conexión según los dos equipos que une (si no hay accesorios, la que se pidió). */
export function lineaSugerida(tipoA, tipoB, pedida = 'ambas') {
  const la = lineaDeAccesorio(tipoA), lb = lineaDeAccesorio(tipoB);
  return la || lb || pedida;
}
