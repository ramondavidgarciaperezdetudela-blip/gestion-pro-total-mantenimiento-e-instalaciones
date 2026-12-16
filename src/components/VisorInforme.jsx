import React, { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, FileDown, Printer } from 'lucide-react';
import { descargarInformePdf } from '@/lib/pdfInforme';
import { printDocument, impresoraElegida } from '@/lib/printHelper';
import { Capacitor } from '@capacitor/core';

const EVENTO = 'gpt-ver-informe';

/**
 * Abre el informe a pantalla completa, con «Volver», «Descargar PDF» e «Imprimir».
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
  const marcoRef = React.useRef(null);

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
    printDocument(inf.html, inf.nombre || 'informe');
  };

  const cerrar = useCallback(() => setInf(null), []);

  useEffect(() => {
    const alAbrir = (e) => {
      const d = e.detail;
      if (!d?.html) return;
      setInf(d);
      if (d.descargar) bajarPdfConAviso(d.html, d.nombre || 'informe', { horizontal: d.horizontal });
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

  if (!inf) return null;
  const nombre = inf.nombre || 'informe';
  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-slate-100" role="dialog" aria-modal="true" aria-label="Informe" data-prueba="visor-informe">
      <div className="flex flex-wrap items-center gap-2 border-b bg-white px-3 py-2 shadow-sm">
        <button type="button" onClick={cerrar} data-prueba="visor-volver"
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <span className="mx-1 truncate text-sm font-medium text-slate-600">{nombre}</span>
        <div className="ml-auto flex gap-2">
          <button type="button" disabled={ocupado} data-prueba="visor-descargar"
            onClick={async () => { setOcupado(true); await bajarPdfConAviso(inf.html, nombre, { horizontal: inf.horizontal }); setOcupado(false); }}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            <FileDown className="h-4 w-4" /> {ocupado ? 'Creando…' : 'Descargar PDF'}
          </button>
          <button type="button" onClick={imprimir} data-prueba="visor-imprimir"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
            <Printer className="h-4 w-4" /> Imprimir
          </button>
        </div>
      </div>
      <iframe ref={marcoRef} title="Informe" srcDoc={inf.html} className="m-0 w-full flex-1 border-0 bg-white" data-prueba="visor-marco" />
    </div>
  );
}
