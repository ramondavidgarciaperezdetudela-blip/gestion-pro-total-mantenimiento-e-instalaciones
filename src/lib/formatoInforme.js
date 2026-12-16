/**
 * formatoInforme.js — Letra, tamaño y reglas de hoja de los informes.
 *
 *   · Tipo de letra y tamaño elegibles (se recuerdan).
 *   · Nunca se corta un apartado: si no cabe en lo que queda de hoja, pasa
 *     ENTERO a la siguiente (solo se parte lo que es más alto que una hoja).
 */

export const FUENTES = [
  { id: 'doc', nombre: 'La del documento', css: '' },
  { id: 'arial', nombre: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  { id: 'calibri', nombre: 'Calibri', css: 'Calibri, Carlito, Arial, sans-serif' },
  { id: 'segoe', nombre: 'Segoe UI', css: "'Segoe UI', Roboto, Arial, sans-serif" },
  { id: 'verdana', nombre: 'Verdana (muy legible)', css: 'Verdana, DejaVu Sans, sans-serif' },
  { id: 'tahoma', nombre: 'Tahoma', css: 'Tahoma, Geneva, sans-serif' },
  { id: 'times', nombre: 'Times New Roman', css: "'Times New Roman', Times, serif" },
  { id: 'georgia', nombre: 'Georgia', css: 'Georgia, serif' },
  { id: 'courier', nombre: 'Courier New', css: "'Courier New', monospace" },
];

export const TAMANOS = [
  { id: 100, nombre: 'Pequeño (100 %)' },
  { id: 115, nombre: 'Mediano (115 %)' },
  { id: 130, nombre: 'Grande (130 %)' },
  { id: 150, nombre: 'Muy grande (150 %)' },
  { id: 180, nombre: 'Enorme (180 %)' },
];

// Tamaño libre: la letra base del informe mide 11 px al 100 %.
export const PX_BASE = 11;
export const ZOOM_MIN = 55;
export const ZOOM_MAX = 400;
export const pxAZoom = (px) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round((Number(px) || PX_BASE) * 10000 / PX_BASE) / 100));
export const zoomAPx = (z) => Math.round(z * PX_BASE / 10) / 10;

export const FORMATO_DEF = { fuente: 'doc', zoom: 130 };
const CLAVE = 'gpt_formato_informe';

export function leerFormato() {
  try {
    const f = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (f && FUENTES.some((x) => x.id === f.fuente) && Number.isFinite(f.zoom) && f.zoom >= ZOOM_MIN && f.zoom <= ZOOM_MAX) return f;
  } catch { /* sin almacenamiento */ }
  return { ...FORMATO_DEF };
}
export function guardarFormato(f) {
  try { localStorage.setItem(CLAVE, JSON.stringify(f)); } catch { /* sin almacenamiento */ }
}

/** Lo que se considera «un apartado»: no se parte entre dos hojas. */
export const UNIDADES = 'table, .section, .section-card, .bloque, [data-bloque], section, figure, .kpi-grid, .kpis, .info-box, .note-box, .datos-tabla, .company-header, [class*="rounded"][class*="border"]';

/** CSS de tabla de datos + reglas de hoja (común a pantalla, impresión y PDF). */
export function cssBase() {
  return `
  .datos-tabla{width:100%;border-collapse:collapse;margin:6px 0;table-layout:fixed;font-size:inherit}
  .datos-tabla th,.datos-tabla td{border:1px solid #cbd5e1;padding:5px 8px;vertical-align:top;line-height:1.35}.datos-tabla td{overflow-wrap:anywhere}.datos-tabla th{overflow-wrap:normal;word-break:normal;hyphens:auto}
  .datos-tabla th{background:#f1f5f9;color:#334155;font-weight:600;text-align:left;width:22%}
  .datos-tabla td{font-weight:700;color:#0f172a;width:28%}
  tr,thead{break-inside:avoid;page-break-inside:avoid}
  thead{display:table-header-group}
  ${UNIDADES}{break-inside:avoid;page-break-inside:avoid}
  .permitir-corte{break-inside:auto !important;page-break-inside:auto !important}
  h1,h2,h3,h4,.section-title{break-after:avoid;page-break-after:avoid}
  *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  svg,img{max-width:100%;height:auto}`;
}

/**
 * CSS del formato elegido.
 * @param {{fuente:string, zoom:number}} f
 * @param {'pantalla'|'papel'} modo  pantalla = hoja centrada tipo A4; papel = para imprimir
 */
export function cssFormato(f, modo = 'papel') {
  const fu = FUENTES.find((x) => x.id === f.fuente)?.css || '';
  const z = (f.zoom || 100) / 100;
  const fuente = fu ? `body,body *:not(svg):not(svg *){font-family:${fu} !important}` : '';
  const hoja = modo === 'pantalla'
    ? `html{background:#e5e7eb}body{background:#fff;max-width:calc(210mm / ${z});margin:12px auto;padding:10mm !important;box-shadow:0 1px 6px rgba(0,0,0,.25)}`
    : '';
  return `${cssBase()}${fuente}html{zoom:${z}}${hoja}@media print{html{background:#fff}body{max-width:none !important;margin:0 !important;box-shadow:none !important;padding:0 !important}@page{size:A4;margin:10mm}}`;
}

/** Mete un <style> con id en el documento (o lo sustituye). */
export function ponerEstilo(doc, id, css) {
  let s = doc.getElementById(id);
  if (!s) { s = doc.createElement('style'); s.id = id; (doc.head || doc.documentElement).appendChild(s); }
  s.textContent = css;
}

/**
 * Marca como «se puede partir» lo que es más alto que una hoja (si no, nunca
 * cabría entero). `offsetHeight` va en unidades sin zoom; la hoja A4 útil son
 * ~1040 px de CSS, que con el zoom elegido caben 1040/zoom unidades.
 */
export function marcarLargos(doc, zoom, altoHojaPx = 1040) {
  const limite = altoHojaPx / (zoom / 100);
  doc.querySelectorAll('.permitir-corte').forEach((e) => e.classList.remove('permitir-corte'));
  doc.querySelectorAll(UNIDADES).forEach((e) => {
    if (e.offsetHeight > limite) e.classList.add('permitir-corte');
  });
}
