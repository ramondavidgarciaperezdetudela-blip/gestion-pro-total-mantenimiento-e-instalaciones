import { limpiarDocumento } from '@/lib/sanitizeHtml';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, FileDown, Printer, X } from 'lucide-react';
import { descargarInformePdf } from '@/lib/pdfInforme';
import { printDocument, impresoraElegida } from '@/lib/printHelper';
import { Capacitor } from '@capacitor/core';
import { tabularizar } from '@/lib/tablasDatos';
import { FUENTES, TAMANOS, pxAZoom, zoomAPx, ZOOM_MIN, ZOOM_MAX, leerFormato, guardarFormato, cssFormato, ponerEstilo, marcarLargos } from '@/lib/formatoInforme';

const EVENTO = 'gpt-ver-informe';

/**
 * Abre el informe a pantalla completa, con «Volver», «Cancelar», «Descargar PDF» e «Imprimir»
 * y con el tipo y el tamaño de letra a elegir.
 * @param {{html:string, nombre?:string, horizontal?:boolean, descargar?:boolean}} p
 *   descargar: true → además baja el PDF al abrirlo.
 */
export function verInforme(p) {
  window.dispatchEvent(new CustomEvent(EVENTO, { detail: p }));
}

/** Baja el PDF y avisa de dónde ha quedado. */
export async function bajarPdfConAviso(html, nombre, opciones) {
  const id = toast.loading('Creando el PDF…');
  const r = await descargarInformePdf(html, nombre, opciones);
  toast.dismiss(id);
  if (r.cancelado) return r;
  if (r.ok) toast.success(r.ruta ? `PDF guardado: ${r.ruta}` : 'PDF guardado');
  else toast.error(`No se pudo crear el PDF: ${r.error || 'error desconocido'}`);
  return r;
}

export default function VisorInformeGlobal() {
  const [inf, setInf] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [fmt, setFmt] = useState(leerFormato);
  const marcoRef = useRef(null);
  const limpioRef = useRef('');       // HTML ya con tablas, sin el formato de pantalla
  const bajadoRef = useRef(false);
  const fmtRef = useRef(fmt);
  fmtRef.current = fmt;

  const cerrar = useCallback(() => setInf(null), []);

  useEffect(() => {
    const alAbrir = (e) => {
      const d = e.detail;
      if (!d?.html) return;
      limpioRef.current = '';
      bajadoRef.current = false;
      setInf(d);
    };
    window.addEventListener(EVENTO, alAbrir);
    return () => window.removeEventListener(EVENTO, alAbrir);
  }, []);

  useEffect(() => {
    if (!inf) return undefined;
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [inf, cerrar]);

  /** HTML listo para imprimir o convertir: con tablas y con el formato elegido. */
  const htmlExportar = useCallback(() => {
    const base = limpioRef.current || inf?.html || '';
    const css = `<style id="gpt-fmt-papel">${cssFormato(fmtRef.current, 'papel')}</style>`;
    return /<\/head>/i.test(base) ? base.replace(/<\/head>/i, `${css}</head>`) : `${css}${base}`;
  }, [inf]);

  const aplicarFormato = useCallback(() => {
    const doc = marcoRef.current?.contentDocument;
    if (!doc?.body) return;
    ponerEstilo(doc, 'gpt-fmt', cssFormato(fmtRef.current, 'pantalla'));
    requestAnimationFrame(() => marcarLargos(doc, fmtRef.current.zoom));
  }, []);

  // Al cargar el documento: los datos pasan a tabla y se aplica el formato.
  const alCargar = useCallback(() => {
    const doc = marcoRef.current?.contentDocument;
    if (!doc?.body || !inf) return;
    // Ningún enlace del documento puede sacar al visor de la pantalla (antes un
    // enlace relativo cargaba la propia aplicación dentro del visor y salía un 404).
    if (!doc.__gptSinEnlaces) {
      doc.__gptSinEnlaces = true;
      doc.addEventListener('click', (e) => {
        const a = e.target?.closest?.('a[href]');
        if (a && !/^(#|tel:|mailto:)/i.test(a.getAttribute('href') || '')) e.preventDefault();
      }, true);
    }
    try { tabularizar(doc.body); } catch (e) { console.warn('tablas de datos:', e); }
    const copia = doc.documentElement.cloneNode(true);
    copia.querySelector('#gpt-fmt')?.remove();
    limpioRef.current = `<!DOCTYPE html>${copia.outerHTML}`;
    aplicarFormato();
    if (inf.descargar && !bajadoRef.current) {
      bajadoRef.current = true;
      bajarPdfConAviso(htmlExportar(), inf.nombre || 'informe', { horizontal: inf.horizontal, zoom: fmtRef.current.zoom });
    }
  }, [inf, aplicarFormato, htmlExportar]);

  useEffect(() => { aplicarFormato(); }, [fmt, aplicarFormato]);

  const cambiar = (parte) => {
    const n = { ...fmt, ...parte };
    setFmt(n);
    guardarFormato(n);
  };

  // Se imprime lo que se ve en pantalla (así sale siempre el diálogo con impresoras y «Guardar como PDF»),
  // salvo en el móvil (sistema de Android) o con impresora fija elegida.
  const imprimir = () => {
    let nativo = false;
    try { nativo = Capacitor?.isNativePlatform?.() === true; } catch { nativo = false; }
    const fija = !!window.gptImpresion?.disponible && !!impresoraElegida();
    const v = marcoRef.current?.contentWindow;
    if (!nativo && !fija && v) {
      try { v.focus(); v.print(); return; } catch (e) { console.warn('print del visor:', e); }
    }
    printDocument(htmlExportar(), inf.nombre || 'informe');
  };

  if (!inf) return null;
  const nombre = inf.nombre || 'informe';
  const boton = 'inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50';
  const sel = 'rounded-md border border-slate-300 bg-white px-2 py-2 text-sm text-slate-800';
  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-slate-100" role="dialog" aria-modal="true" aria-label="Informe" data-prueba="visor-informe">
      <div className="flex flex-wrap items-center gap-2 border-b bg-white px-3 py-2 shadow-sm">
        <button type="button" onClick={cerrar} data-prueba="visor-volver" className={boton}>
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <span className="mx-1 hidden max-w-[22ch] truncate text-sm font-medium text-slate-600 md:inline">{nombre}</span>
        <label className="flex items-center gap-1 text-sm text-slate-600">Letra
          <select value={fmt.fuente} onChange={(e) => cambiar({ fuente: e.target.value })} className={sel} data-prueba="visor-letra">
            {FUENTES.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1 text-sm text-slate-600">Tamaño
          <button type="button" className={sel} onClick={() => cambiar({ zoom: pxAZoom(zoomAPx(fmt.zoom) - 1) })} data-prueba="visor-menos" title="Letra más pequeña">A-</button>
          <input type="number" min={zoomAPx(ZOOM_MIN)} max={zoomAPx(ZOOM_MAX)} step="0.5" key={fmt.zoom} defaultValue={zoomAPx(fmt.zoom)}
            onBlur={(e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v) && v > 0) cambiar({ zoom: pxAZoom(v) }); }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
            className={sel + ' w-16'} data-prueba="visor-tamano" title="Tamaño de letra en px (escribe el que necesites)" />
          <span className="text-xs">px</span>
          <button type="button" className={sel} onClick={() => cambiar({ zoom: pxAZoom(zoomAPx(fmt.zoom) + 1) })} data-prueba="visor-mas" title="Letra más grande">A+</button>
          <select value="" onChange={(e) => e.target.value && cambiar({ zoom: Number(e.target.value) })} className={sel} data-prueba="visor-preset">
            <option value="">Rápido</option>
            {TAMANOS.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" disabled={ocupado} data-prueba="visor-descargar"
            onClick={async () => { setOcupado(true); await bajarPdfConAviso(htmlExportar(), nombre, { horizontal: inf.horizontal, zoom: fmt.zoom }); setOcupado(false); }}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            <FileDown className="h-4 w-4" /> {ocupado ? 'Creando…' : 'Descargar PDF'}
          </button>
          <button type="button" onClick={imprimir} data-prueba="visor-imprimir" className={boton}>
            <Printer className="h-4 w-4" /> Imprimir
          </button>
          <button type="button" onClick={cerrar} data-prueba="visor-cancelar"
            className="inline-flex items-center gap-2 rounded-md border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
            <X className="h-4 w-4" /> Cancelar
          </button>
        </div>
      </div>
      <iframe ref={marcoRef} key={inf.html.length + nombre} title="Informe" srcDoc={limpiarDocumento(inf.html)} onLoad={alCargar}
        className="m-0 w-full flex-1 border-0 bg-slate-200" data-prueba="visor-marco" />
    </div>
  );
}
