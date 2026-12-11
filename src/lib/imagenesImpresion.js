// Las imágenes de los documentos salen PEQUEÑAS en el papel y grandes solo en pantalla.
//
// Una foto de 12 megapíxeles puesta en un parte o en un informe se comía media hoja y gastaba tinta.
// En pantalla (y al ampliarla con un clic) se ve entera; al imprimir o guardar como PDF se limita a un
// recuadro pequeño. Las que no deben encogerse (logotipos, firmas, sellos, códigos QR y planos) se
// quedan como están, y cualquier imagen puede excluirse con `data-imprimir-completo`.
//
// Esto se aplica en todos los caminos de impresión:
//  · los documentos que pasan por printHelper (imprimir, PDF, Android, escritorio): `conImagenesPequenas`;
//  · los que abren una ventana en blanco y escriben su HTML: `instalarImagenesImpresion` lo intercepta;
//  · la propia pantalla del programa cuando se imprime con Ctrl+P: hoja de estilos global.

export const MAX_ANCHO_MM = 70;
export const MAX_ALTO_MM = 50;

const NO_ENCOGER = [
  '[data-imprimir-completo]', '[data-no-ampliar]',
  '[class*="logo" i]', '[alt*="logo" i]', '[class*="firma" i]', '[alt*="firma" i]', '[class*="sello" i]', '[alt*="sello" i]',
  '[class*="qr" i]', '[alt*="qr" i]', '[class*="plano" i]', '[alt*="plano" i]',
].map((s) => `:not(${s})`).join('');

/** Regla de impresión: el recuadro máximo de una imagen en el papel (sin deformarla ni agrandar las pequeñas). */
export const CSS_IMAGENES_IMPRESION = `@media print{img${NO_ENCOGER}{max-width:${MAX_ANCHO_MM}mm !important;max-height:${MAX_ALTO_MM}mm !important;object-fit:contain;}}`;

const MARCA = 'data-imprimir-imagenes';
export const ETIQUETA_ESTILO = `<style ${MARCA}>${CSS_IMAGENES_IMPRESION}</style>`;

/** Mete la regla en un documento HTML (una sola vez). */
export function conImagenesPequenas(html) {
  if (typeof html !== 'string' || html.includes(MARCA)) return html;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${ETIQUETA_ESTILO}</head>`);
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head([^>]*)>/i, `<head$1>${ETIQUETA_ESTILO}`);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html([^>]*)>/i, `<html$1><head>${ETIQUETA_ESTILO}</head>`);
  return ETIQUETA_ESTILO + html;
}

let instalado = false;
/**
 * Se llama una vez al arrancar el programa. Pone la regla en la página (Ctrl+P) y hace que las ventanas
 * en blanco que abre el programa para imprimir lleven la regla en lo que escriben.
 */
export function instalarImagenesImpresion() {
  if (instalado || typeof window === 'undefined' || typeof document === 'undefined') return;
  instalado = true;
  try {
    const st = document.createElement('style');
    st.setAttribute(MARCA, '');
    st.textContent = CSS_IMAGENES_IMPRESION;
    document.head.appendChild(st);
  } catch { /* sin documento */ }
  try {
    const abrir = window.open;
    if (typeof abrir !== 'function') return;
    window.open = function abrirConImagenesPequenas(...args) {
      const w = abrir.apply(window, args);
      const enBlanco = args[0] === '' || args[0] === undefined || args[0] === 'about:blank';
      if (w && enBlanco) {
        try {
          const d = w.document;
          const escribir = d.write.bind(d);
          d.write = (...partes) => escribir(...partes.map((p) => (typeof p === 'string' ? conImagenesPequenas(p) : p)));
        } catch { /* ventana de otro origen: se deja como está */ }
      }
      return w;
    };
  } catch { /* nada */ }
}
