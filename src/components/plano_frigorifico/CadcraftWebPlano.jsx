import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PenTool, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// CADCraft web (el mismo que lleva la app en móvil y tableta) abierto encima del plano, con el plano ya cargado.
// Al guardar en CADCraft (Ctrl+S o su botón de guardar) el DXF vuelve al plano por onGuardado(texto).
const RUTA = `${import.meta.env.BASE_URL || '/'}cadcraft/index.html`.replace('//', '/');

export default function CadcraftWebPlano({ abierto, nombre, dxf, onGuardado, onCerrar }) {
  const marco = useRef(null);
  const [sinGuardar, setSinGuardar] = useState(false);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!abierto) return undefined;
    setListo(false); setSinGuardar(false);
    const alRecibir = (e) => {
      if (e.origin !== window.location.origin || e.source !== marco.current?.contentWindow) return;
      const d = e.data || {};
      if (d.type === 'cadcraft:ready') {
        const bytes = new TextEncoder().encode(dxf).buffer;
        marco.current.contentWindow.postMessage({ type: 'cadcraft:open', name: `${nombre || 'plano'}.dxf`, bytes }, window.location.origin);
        setListo(true);
      } else if (d.type === 'cadcraft:dirty') setSinGuardar(!!d.dirty);
      else if (d.type === 'cadcraft:failed') toast.error('CADCraft no pudo arrancar en este dispositivo', { description: String(d.error || '') });
      else if (d.type === 'cadcraft:save') {
        try { onGuardado?.(new TextDecoder().decode(d.bytes instanceof ArrayBuffer ? new Uint8Array(d.bytes) : d.bytes)); setSinGuardar(false); }
        catch (err) { toast.error('No se pudo leer el plano de CADCraft', { description: String(err?.message || err) }); }
      }
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
  }, [abierto, dxf, nombre, onGuardado]);

  if (!abierto) return null;
  const cerrar = () => {
    if (sinGuardar && !window.confirm('Hay cambios sin guardar en CADCraft. ¿Cerrar igualmente?')) return;
    onCerrar?.();
  };
  return createPortal(
    <div className="fixed inset-0 z-[10100] bg-[#22282f] flex flex-col" data-prueba="cadcraft-web-plano">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900 text-white text-sm">
        <span className="flex items-center gap-2"><PenTool className="w-4 h-4" /> CADCraft - {nombre || 'plano'} {!listo && <Loader2 className="w-4 h-4 animate-spin" />}</span>
        <button type="button" onClick={cerrar} className="flex items-center gap-1 rounded-md bg-slate-700 px-3 py-1.5 hover:bg-slate-600"><X className="w-4 h-4" />Volver al plano</button>
      </div>
      <iframe ref={marco} title="CADCraft" src={`${RUTA}?host=parent`} className="flex-1 w-full border-0 touch-none" allow="fullscreen; clipboard-read; clipboard-write" />
    </div>,
    document.body,
  );
}
