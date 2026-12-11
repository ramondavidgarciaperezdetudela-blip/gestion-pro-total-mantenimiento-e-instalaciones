import React, { Suspense, lazy, Component, useState, useMemo } from 'react';
import { Box } from 'lucide-react';

/**
 * Vista3DSegura — elige y protege el visor 3D del plano.
 *
 * - «3D real» (three.js / WebGL): giro libre, recorrido por dentro, foto y vídeo. Es el predeterminado
 *   si el dispositivo admite WebGL.
 * - «Isométrica»: la vista dibujada sobre un canvas 2D normal. Es la RESERVA: se usa sola si el
 *   dispositivo no tiene WebGL o si el 3D real falla (también se puede elegir a mano).
 *
 * Ambos visores se cargan de forma perezosa (cada uno en su propio chunk) y van dentro de un
 * ErrorBoundary: si fallan, el editor de planos sigue funcionando.
 */
const Vista3DIso = lazy(() => import('./Vista3DPlanoFrigorifico'));
const Vista3DReal = lazy(() => import('./Vista3DReal'));

/** ¿Puede este dispositivo crear un contexto WebGL? */
export function webglDisponible() {
  try {
    if (typeof document === 'undefined') return false;
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    const ok = !!gl;
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
    return ok;
  } catch { return false; }
}

class Boundary3D extends Component {
  constructor(props) { super(props); this.state = { error: false }; }
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(error) { console.error('Visor 3D no disponible:', error); this.props.onError?.(error); }
  render() {
    if (this.state.error) {
      return this.props.compact
        ? <div className="flex items-center justify-center gap-1 py-2 text-center text-[10px] text-slate-400"><Box className="h-3 w-3" /> Visor 3D no disponible</div>
        : <div className="flex items-center justify-center gap-1 py-8 text-center text-xs text-slate-400"><Box className="h-3.5 w-3.5" /> Visor 3D no disponible en este dispositivo</div>;
    }
    return this.props.children;
  }
}

export default function Vista3DSegura(props) {
  const hayWebgl = useMemo(() => webglDisponible(), []);
  const [modo, setModo] = useState(hayWebgl && !props.compact ? 'real' : 'iso');
  const [aviso, setAviso] = useState(hayWebgl ? '' : 'Este dispositivo no admite 3D real: se muestra la vista isométrica.');
  const [clave, setClave] = useState(0);
  const fallback = props.compact
    ? <div className="h-[120px] animate-pulse rounded-lg bg-slate-100" />
    : <div className="h-[220px] animate-pulse rounded-lg bg-slate-100" />;

  const caerAIso = (motivo) => {
    setAviso(`El 3D real no se pudo iniciar${motivo ? ` (${String(motivo).slice(0, 80)})` : ''}: se muestra la vista isométrica.`);
    setModo('iso');
  };

  return (
    <div className="space-y-2" data-prueba="vista3d-segura" data-modo={modo}>
      {!props.compact && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-hidden rounded-md border border-slate-300 text-xs" role="tablist">
            <button type="button" role="tab" aria-selected={modo === 'real'} disabled={!hayWebgl} data-prueba="3d-modo-real"
              onClick={() => { setAviso(''); setClave((k) => k + 1); setModo('real'); }}
              className={`px-3 py-1.5 ${modo === 'real' ? 'bg-sky-600 font-bold text-white' : 'hover:bg-slate-50'} disabled:opacity-40`}>3D real</button>
            <button type="button" role="tab" aria-selected={modo === 'iso'} data-prueba="3d-modo-iso" onClick={() => setModo('iso')}
              className={`px-3 py-1.5 ${modo === 'iso' ? 'bg-sky-600 font-bold text-white' : 'hover:bg-slate-50'}`}>Isométrica</button>
          </div>
          {aviso && <span className="text-[11px] text-amber-700" data-prueba="3d-aviso">{aviso}</span>}
        </div>
      )}
      <Boundary3D key={`${modo}-${clave}`} compact={props.compact} onError={() => { if (modo === 'real') caerAIso('error al dibujar'); }}>
        <Suspense fallback={fallback}>
          {modo === 'real' && !props.compact
            ? <Vista3DReal {...props} onFallo={caerAIso} />
            : <Vista3DIso {...props} />}
        </Suspense>
      </Boundary3D>
    </div>
  );
}
