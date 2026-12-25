import { limpiarDocumento } from '@/lib/sanitizeHtml';
/**
 * pdfInforme.js — Del HTML de un informe a un FICHERO PDF de verdad.
 *
 * Antes, «PDF» abría una ventana con el resumen y lanzaba imprimir: no se
 * creaba ningún fichero, no había forma de volver y los esquemas no salían.
 *
 *   · Programa de escritorio: PDF vectorial (Electron) y diálogo «Guardar como».
 *   · Resto (navegador, Android): se pinta el informe, se parte en hojas A4
 *     sin cortar tablas ni dibujos por la mitad y se descarga el fichero
 *     (en Android, se guarda en Documentos y se abre «Compartir»).
 *
 * Marcas que entiende el HTML:
 *   [data-pagina]  empieza hoja nueva (cada bloque marcado va en la suya).
 */
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { UNIDADES, cssBase } from '@/lib/formatoInforme';

const MM_PX = 96 / 25.4;

function blobABase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onloadend = () => { const s = String(r.result || ''); const i = s.indexOf(','); resolve(i >= 0 ? s.slice(i + 1) : s); };
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

const esNativo = () => { try { return Capacitor?.isNativePlatform?.() === true; } catch { return false; } };

export const nombreSeguro = (n) => String(n || 'informe').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').replace(/\.pdf$/i, '');

/** Copia de un trozo de pantalla con los lienzos (<canvas>) cambiados por su dibujo. */
export function clonarConLienzos(nodo) {
  const copia = nodo.cloneNode(true);
  const vivos = nodo.querySelectorAll('canvas');
  copia.querySelectorAll('canvas').forEach((c, i) => {
    let url = '';
    try { url = vivos[i]?.toDataURL('image/png') || ''; } catch { url = ''; }
    if (!url) return;
    const img = document.createElement('img');
    img.src = url; img.style.width = '100%'; img.style.maxWidth = `${vivos[i].width}px`;
    c.replaceWith(img);
  });
  return copia;
}

/**
 * Pinta el HTML en un marco oculto, lo captura y lo reparte en hojas A4.
 * @returns {Promise<Blob>} el PDF
 */
export async function htmlAPdfBlob(html, { horizontal = false, zoom = 100 } = {}) {
  // El «zoom» se consigue dibujando el documento en una hoja más estrecha: al ajustarlo al ancho
  // de la hoja A4 todo (letra, tablas, planos) sale ese tanto por ciento más grande.
  const anchoPx = Math.round((horizontal ? 297 : 210) * MM_PX);
  const anchoDoc = Math.round(anchoPx / (zoom / 100));
  const marco = document.createElement('iframe');
  marco.style.cssText = `position:fixed;left:-99999px;top:0;width:${anchoDoc}px;height:1200px;border:0;`;
  document.body.appendChild(marco);
  try {
    const doc = marco.contentDocument;
    doc.open(); doc.write(limpiarDocumento(html)); doc.close();
    await Promise.all(Array.from(doc.images).map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
    const est = doc.createElement('style'); est.textContent = cssBase() + 'html{zoom:1 !important}body{max-width:none !important;margin:0 !important;box-shadow:none !important}'; doc.head.appendChild(est);
    await new Promise((r) => setTimeout(r, 300));

    const pdf = new jsPDF({ orientation: horizontal ? 'l' : 'p', unit: 'mm', format: 'a4' });
    const pw = pdf.internal.pageSize.getWidth();
    const ph = pdf.internal.pageSize.getHeight();
    const margen = 6; // mm que se dejan en blanco arriba y abajo
    const util = ph - margen * 2;

    const captura = (el) => html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: anchoDoc, width: anchoDoc });
    const aHojas = (canvas, cortes, primera) => {
      // cortes: sitios (px del lienzo) donde se puede cambiar de hoja sin partir ningún apartado.
      const pxPorMm = canvas.width / pw;
      const altoPagPx = util * pxPorMm;
      const orden = Array.from(new Set(cortes.map((c) => Math.round(c)))).sort((a, b) => a - b);
      let y = 0; let primeraHoja = primera;
      while (y < canvas.height - 2) {
        let fin = Math.min(canvas.height, y + altoPagPx);
        if (fin < canvas.height) {
          const buenos = orden.filter((c) => c > y + 8 && c <= fin);
          if (buenos.length) fin = buenos[buenos.length - 1]; // el apartado que no cabe pasa entero a la hoja siguiente
        }
        const trozo = document.createElement('canvas');
        trozo.width = canvas.width; trozo.height = Math.max(1, Math.round(fin - y));
        trozo.getContext('2d').drawImage(canvas, 0, y, canvas.width, trozo.height, 0, 0, canvas.width, trozo.height);
        if (!primeraHoja) pdf.addPage();
        primeraHoja = false;
        pdf.addImage(trozo.toDataURL('image/jpeg', 0.92), 'JPEG', 0, margen, pw, trozo.height / pxPorMm);
        y = fin;
      }
    };

    /** Sitios de corte permitidos: arriba y abajo de cada apartado que cabe en una hoja; si uno es más alto, dentro de él. */
    const sitiosDeCorte = (raiz, base, altoHojaDoc) => {
      const cortes = [];
      const esTitulo = (h, sig) => {
        if (/^H[1-6]$/.test(h.tagName) || h.matches('.section-title')) return !!sig;
        if (!sig || !['P', 'DIV', 'SPAN'].includes(h.tagName) || h.children.length > 1) return false;
        const t = (h.textContent || '').trim();
        if (!t || t.length > 90) return false;
        const cs = h.ownerDocument.defaultView.getComputedStyle(h);
        return (parseInt(cs.fontWeight, 10) || 400) >= 600 && !h.matches(UNIDADES);
      };
      const visita = (el) => {
        const hs = Array.from(el.children);
        let tituloPrevio = false; // el título se queda siempre con lo que tiene debajo
        hs.forEach((h, i) => {
          const r = h.getBoundingClientRect();
          const top = (r.top - base) * 2; const bot = (r.bottom - base) * 2;
          const titulo = esTitulo(h, hs[i + 1]);
          if (h.matches(UNIDADES) && r.height <= altoHojaDoc) { if (!tituloPrevio) cortes.push(top); cortes.push(bot); tituloPrevio = false; return; }
          if (h.matches('tr, li') && r.height <= altoHojaDoc) { if (!tituloPrevio) cortes.push(top); cortes.push(bot); tituloPrevio = false; return; }
          if (titulo) { if (!tituloPrevio) cortes.push(top); tituloPrevio = true; return; }
          tituloPrevio = false;
          visita(h);
        });
      };
      visita(raiz);
      return cortes.filter((c) => c > 0);
    };

    const paginas = Array.from(doc.querySelectorAll('[data-pagina]'));
    if (paginas.length) {
      let primera = true;
      for (const p of paginas) {
        const canvas = await captura(p);
        const base = p.getBoundingClientRect().top;
        const cortes = sitiosDeCorte(p, base, (util * anchoDoc) / pw);
        const altoMm = canvas.height / (canvas.width / pw);
        if (altoMm <= ph + 12) {
          // Cabe en una hoja (con un pequeño sobrante): se ajusta entera, sin crear una hoja casi vacía.
          if (!primera) pdf.addPage();
          const f = Math.min(1, ph / altoMm);
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', (pw - pw * f) / 2, 0, pw * f, altoMm * f);
        } else {
          aHojas(canvas, cortes, primera);
        }
        primera = false;
      }
    } else {
      const canvas = await captura(doc.body);
      const cortes = sitiosDeCorte(doc.body, doc.body.getBoundingClientRect().top, (util * anchoDoc) / pw);
      aHojas(canvas, cortes, true);
    }
    return pdf.output('blob');
  } finally {
    marco.remove();
  }
}

/** Guarda un PDF ya hecho. Devuelve { ok, via, ruta? }. */
export async function guardarPdfBlob(blob, nombre) {
  const fichero = `${nombreSeguro(nombre)}.pdf`;
  if (esNativo()) {
    try {
      const data = await blobABase64(blob);
      const r = await Filesystem.writeFile({ path: `Informes/${fichero}`, data, directory: Directory.Documents, recursive: true });
      try { await Share.share({ title: fichero, files: [r.uri] }); } catch (e) { if (!/cancel/i.test(String(e?.message || e))) console.warn(e); }
      return { ok: true, via: 'movil', ruta: `Documentos/Informes/${fichero}` };
    } catch (e) {
      return { ok: false, error: String(e?.message || e) };
    }
  }
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u; a.download = fichero; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
  return { ok: true, via: 'descarga', ruta: fichero };
}

/**
 * Crea y guarda el PDF del informe. Nunca «se abre un resumen»: o hay fichero o hay un error claro.
 * @returns {Promise<{ok:boolean, via?:string, ruta?:string, cancelado?:boolean, error?:string}>}
 */
export async function descargarInformePdf(html, nombre, { horizontal = false, zoom = 100 } = {}) {
  try {
    const puente = typeof window !== 'undefined' ? window.gptImpresion : null;
    if (puente?.disponible && puente.guardarPdf) {
      const r = await puente.guardarPdf({ html: zoom !== 100 ? html.replace('</head>', `<style>html{zoom:${zoom / 100}}</style></head>`) : html, nombre: nombreSeguro(nombre), horizontal });
      if (r && (r.ok || r.cancelado)) return { ...r, via: 'escritorio' };
      console.warn('guardarPdf del escritorio falló, se usa el generador del navegador:', r?.error);
    }
    const blob = await htmlAPdfBlob(html, { horizontal, zoom });
    return await guardarPdfBlob(blob, nombre);
  } catch (e) {
    console.error('descargarInformePdf:', e);
    return { ok: false, error: String(e?.message || e) };
  }
}
