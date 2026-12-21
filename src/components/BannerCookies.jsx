import EnlaceLegal from '@/components/EnlaceLegal';
import React, { useEffect, useState } from 'react';
import { CATEGORIAS, leerConsentimiento, guardarConsentimiento } from '@/lib/consentimientoCookies';

// Banner de cookies: "Aceptar todas", "Rechazar todas" y "Configurar" con el mismo tamaño y peso visual.
const boton = 'flex-1 min-w-[8rem] rounded-md border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100';

export default function BannerCookies() {
  const [visible, setVisible] = useState(() => !leerConsentimiento());
  const [config, setConfig] = useState(false);
  const [sel, setSel] = useState({ preferencias: false, analitica: false, marketing: false });

  useEffect(() => {
    const abrir = () => { setConfig(true); setVisible(true); };
    window.addEventListener('gpt-abrir-cookies', abrir);
    return () => window.removeEventListener('gpt-abrir-cookies', abrir);
  }, []);
  if (!visible) return null;

  const cerrar = (e) => { guardarConsentimiento(e); setVisible(false); setConfig(false); };
  return (
    <div role="dialog" aria-label="Aviso de cookies" data-prueba="banner-cookies" className="fixed inset-x-0 bottom-0 z-[10001] border-t border-slate-300 bg-white p-4 shadow-2xl">
      <div className="mx-auto max-w-4xl space-y-3 text-sm text-slate-800">
        <p>
          Usamos cookies y almacenamiento técnico imprescindibles para que el programa funcione. Para cualquier otro uso (servicios de terceros, analítica o marketing) necesitamos tu permiso.
          Puedes cambiarlo cuando quieras. Más información en la{' '}
          <EnlaceLegal pagina="cookies" className="underline">Política de Cookies</EnlaceLegal>.
        </p>
        {config && (
          <div className="space-y-2 rounded-md border border-slate-200 p-3">
            {CATEGORIAS.map((c) => (
              <label key={c.id} className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={c.obligatoria || !!sel[c.id]} disabled={c.obligatoria}
                  onChange={(e) => setSel((s) => ({ ...s, [c.id]: e.target.checked }))} data-prueba={`cookies-${c.id}`} />
                <span><strong>{c.nombre}</strong>{c.obligatoria ? ' (siempre activas)' : ''}<br /><span className="text-slate-600">{c.texto}</span></span>
              </label>
            ))}
            <button type="button" className={`${boton} w-full`} onClick={() => cerrar(sel)} data-prueba="cookies-guardar">Guardar mi selección</button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={boton} onClick={() => cerrar({ preferencias: true, analitica: true, marketing: true })} data-prueba="cookies-aceptar">Aceptar todas</button>
          <button type="button" className={boton} onClick={() => cerrar({})} data-prueba="cookies-rechazar">Rechazar todas</button>
          <button type="button" className={boton} onClick={() => setConfig((v) => !v)} data-prueba="cookies-configurar">Configurar</button>
        </div>
      </div>
    </div>
  );
}
