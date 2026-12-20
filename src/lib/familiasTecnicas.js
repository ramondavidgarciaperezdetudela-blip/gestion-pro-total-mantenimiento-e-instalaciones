/**
 * familiasTecnicas.js - Las 14 familias (apartados) del catálogo técnico y su
 * color identificativo.
 *
 * Vive en un módulo pequeño y sin dependencias para que cualquier pantalla
 * (también el marco general del programa) pueda conocer el color de una
 * familia sin cargar el catálogo completo de símbolos.
 * planoFrigorificoCatalogo.js lo reexporta tal cual, así que su uso no cambia.
 */
export const APARTADOS = [
  { id: 'refrigeracion', label: 'Refrigeración', color: '#06B6D4', cat: 'refrigeracion' },
  { id: 'clima', label: 'Climatización', color: '#F59E0B', cat: 'clima' },
  { id: 'ventilacion', label: 'Ventilación', color: '#10b981', cat: 'ventilacion' },
  { id: 'conductos', label: 'Conductos y difusores', color: '#14B8A6', cat: 'ventilacion' },
  { id: 'electricidad', label: 'Electricidad', color: '#EAB308', cat: 'electrico' },
  { id: 'aparamenta', label: 'Aparamenta', color: '#F97316', cat: 'electrico' },
  { id: 'solar', label: 'Placas solares', color: '#2563EB', cat: 'solar' },
  { id: 'hidraulica', label: 'Hidráulica', color: '#0EA5E9', cat: 'hidraulica' },
  { id: 'calefaccion', label: 'Calefacción', color: '#EF4444', cat: 'hidraulica' },
  { id: 'acs', label: 'ACS (agua caliente)', color: '#EC4899', cat: 'hidraulica' },
  { id: 'seguridad', label: 'Seguridad', color: '#DC2626', cat: 'seguridad' },
  { id: 'sanitaria', label: 'Sanitarios y desagües', color: '#0D9488', cat: 'hidraulica' },
  { id: 'estructura', label: 'Estructura', color: '#A855F7', cat: 'estructura' },
  { id: 'ia', label: 'Iconos IA', color: '#6366f1', cat: 'ia' },
];
