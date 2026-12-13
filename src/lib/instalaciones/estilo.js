// Estilo único de todos los planos de instalaciones. Para cambiar el aspecto de TODOS los planos
// (colores, grosores, marco, cajetín, tipografía) basta con editar este objeto.
export const ESTILO = {
  fuente: 'Arial, Helvetica, sans-serif',
  papel: '#ffffff', rejilla: '#eef1f5', tinta: '#1b2430', tintaSuave: '#6b7686', acento: '#0b4a99',
  muro: '#5d636b', muroGrosor: 2.4, estancia: { salon: '#fcfcfc', dormitorio: '#fcfcfc', cocina: '#fcfcfc', bano: '#f4f9fc', aseo: '#f4f9fc', pasillo: '#f6f6f6', trastero: '#f6f6f6', lavadero: '#fcfcfc', otra: '#fcfcfc' },
  // color y grosor de cada tipo de línea (px a escala del plano)
  linea: {
    // Estilo BIM de instalaciones: conductos como bandas de color con eje de trazos; tuberías en doble línea.
    ida: { c: '#b71c1c', fill: '#f4a9a9', w: 5, nombre: 'Impulsión (ida)' }, retorno: { c: '#1a4fa0', fill: '#a9c4f0', w: 5, nombre: 'Retorno' },
    fria: { c: '#1f8a3b', fill: '#a8e0b4', w: 5, nombre: 'Agua fría' }, acs: { c: '#c62828', fill: '#f4b4a9', w: 5, nombre: 'Agua caliente (ACS)' },
    desague: { c: '#7d7d1f', fill: '#e6e6b0', w: 7, nombre: 'Desagüe', dash: '12 4 3 4' }, gas: { c: '#b58900', fill: '#ffe08a', w: 5, nombre: 'Gas' },
    extraccion: { c: '#5b5630', fill: '#f8f1c6', w: 7, ducto: true, nombre: 'Extracción de aire' }, admision: { c: '#4b3fa8', fill: '#bdb8f4', w: 7, ducto: true, nombre: 'Impulsión / admisión de aire' },
  },
  etiqueta: '#2b9ad6', nombreEstancia: '#c3c8d0',
  marco: true, cajetin: true, norte: true, escala: true,
};
export const NOMBRES = { calefaccion: 'Instalación de calefacción', ventilacion: 'Instalación de ventilación', agua: 'Instalación de fontanería', desague: 'Evacuación de aguas', gas: 'Instalación de gas' };
export const NORMA = { calefaccion: 'RITE · CTE DB-HE', ventilacion: 'CTE DB-HS3 · RITE IT 1.1.4.2', agua: 'CTE DB-HS4 · DB-HE 4', desague: 'CTE DB-HS5', gas: 'RD 919/2006 · ITC-ICG 07' };
