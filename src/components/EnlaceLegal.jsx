import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { leerDatosLegales, publicarDatosLegales } from '@/lib/datosLegales';
import { base44 } from '@/api/base44Client';
import { imprimirLegal, pdfLegal } from '@/lib/documentosLegales';

// Enlace a una página legal que la abre DENTRO del programa (vale igual en web, Windows y Android),
// ya rellena con la ficha de la empresa, con botones para imprimir (o PDF) y descargar.
export default function EnlaceLegal({ pagina, className = 'hover:underline', children, ...resto }) {
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState('');
  const marco = useRef(null);
  const enviar = (mensaje) => marco.current?.contentWindow?.postMessage(mensaje, '*');

  // Al abrir se vuelve a leer la ficha, por si se cambió desde otro aparato.
  useEffect(() => {
    if (!abierto) return;
    Promise.resolve(base44.entities.CompanySettings.list())
      .then((r) => { const e = (Array.isArray(r) ? r : r?.items)?.[0]; if (e) enviar({ gpt: 'datos-legales', datos: publicarDatosLegales(e) }); })
      .catch(() => { /* sin permiso o sin conexión: valen los últimos datos guardados */ });
  }, [abierto]);

  const boton = 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 hover:bg-slate-100';
  return (
    <>
      <button type="button" className={className} onClick={() => setAbierto(true)} {...resto}>{children}</button>
      {abierto && createPortal(
        <div role="dialog" aria-label="Texto legal" data-prueba="visor-legal" className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-3" style={{ pointerEvents: 'auto' }}>
          <div className="flex h-full max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
            <div className="flex flex-wrap justify-end gap-2 border-b border-slate-200 p-2">
              <button type="button" className={boton} onClick={() => imprimirLegal(pagina)}>Imprimir</button>
              <button type="button" className={boton} onClick={async () => setAviso(await pdfLegal(pagina))} data-prueba="descargar-legal">Descargar PDF</button>
              <button type="button" className={boton} onClick={() => setAbierto(false)} data-prueba="cerrar-legal">Cerrar</button>
            </div>
            {aviso && <p className="border-b border-slate-200 px-3 py-1 text-xs text-slate-700">{aviso}</p>}
            <iframe ref={marco} title="Texto legal" src={`legal/${pagina}.html`} className="min-h-0 w-full flex-1 bg-white"
              onLoad={() => enviar({ gpt: 'datos-legales', datos: leerDatosLegales() })} />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
