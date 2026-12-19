import { useEffect, useState, useCallback } from 'react';
import {
  ESTILOS, CLAVE_ESTILO, EVENTO_ESTILO,
  leerEstilo, guardarEstilo, estiloEfectivo, aplicarEstilo,
} from '@/lib/estiloVisual';

// Colores de la muestra de cada estilo (fondo, panel, acento).
const MUESTRA = {
  ingenieria: ['#F8FAFC', '#FFFFFF', '#1D4ED8'],
  scada: ['#0F172A', '#1E293B', '#22D3EE'],
  carril: ['#CBD0CC', '#F4F4F4', '#F9A800'],
};

/** Estilo elegido por el usuario; se entera si se cambia en otra parte o en otra ventana. */
export function useEstiloElegido() {
  const [elegido, setElegido] = useState(() => leerEstilo());
  useEffect(() => {
    const alCambiar = (e) => setElegido(e?.detail || leerEstilo());
    const alGuardarOtraVentana = (e) => { if (e.key === CLAVE_ESTILO) setElegido(leerEstilo()); };
    window.addEventListener(EVENTO_ESTILO, alCambiar);
    window.addEventListener('storage', alGuardarOtraVentana);
    return () => {
      window.removeEventListener(EVENTO_ESTILO, alCambiar);
      window.removeEventListener('storage', alGuardarOtraVentana);
    };
  }, []);
  const cambiar = useCallback((v) => setElegido(guardarEstilo(v)), []);
  return [elegido, cambiar];
}

/**
 * Pinta el estilo en la pantalla. Solo se usa una vez, en Layout.
 * areaId: área del menú de la pantalla abierta (null en el cuadro general).
 */
export function useEstiloVisual(areaId) {
  const [elegido, cambiar] = useEstiloElegido();
  const efectivo = estiloEfectivo(elegido, areaId);
  useEffect(() => { aplicarEstilo(efectivo); }, [efectivo]);
  return { elegido, efectivo, cambiar };
}

function Muestra({ id }) {
  if (id === 'auto') {
    return (
      <span aria-hidden="true" style={{ display: 'flex', width: 54, height: 34, flex: 'none', border: '1px solid var(--gpt-linea)' }}>
        {['ingenieria', 'scada', 'carril'].map((k) => <span key={k} style={{ flex: 1, background: MUESTRA[k][0] }} />)}
      </span>
    );
  }
  const [fondo, panel, acento] = MUESTRA[id];
  return (
    <span aria-hidden="true" style={{ position: 'relative', width: 54, height: 34, flex: 'none', background: fondo, border: '1px solid var(--gpt-linea)' }}>
      <span style={{ position: 'absolute', left: 6, top: 6, width: 28, height: 20, background: panel }} />
      <span style={{ position: 'absolute', right: 6, top: 12, width: 8, height: 8, background: acento }} />
    </span>
  );
}

/** Desplegable pequeño para la barra superior. */
export function SelectorEstiloCompacto({ elegido, onCambiar }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center' }}>
      <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>Estilo de pantalla</span>
      <select
        value={elegido}
        onChange={(e) => onCambiar(e.target.value)}
        title="Estilo de pantalla"
        style={{
          minHeight: 40, padding: '0 8px', fontSize: 13, cursor: 'pointer',
          background: 'transparent', color: 'var(--gpt-cromo-texto)', border: '1px solid var(--gpt-cromo-borde)',
        }}
      >
        {ESTILOS.map((e) => <option key={e.id} value={e.id} style={{ color: '#0F172A', background: '#FFFFFF' }}>{e.texto}</option>)}
      </select>
    </label>
  );
}

/** Tarjetas para Ajustes > Empresa y logotipo. */
export function SelectorEstilo({ elegido, onCambiar }) {
  return (
    <fieldset className="gpt-panel gpt-panel--fuerte" style={{ maxWidth: 720, margin: '0 0 16px' }}>
      <legend className="gpt-titulo gpt-titulo--2" style={{ padding: '0 6px' }}>Estilo de pantalla</legend>
      <p className="gpt-etiqueta" style={{ margin: '4px 0 12px' }}>
        Tus iconos se mantienen en los tres estilos; solo cambian fondos, bordes y colores de aviso. Se guarda en este aparato.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 8 }}>
        {ESTILOS.map((e) => (
          <label
            key={e.id}
            style={{
              display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '8px 12px', cursor: 'pointer',
              border: elegido === e.id ? '2px solid var(--gpt-azul)' : '1px solid var(--gpt-linea)',
              background: 'var(--gpt-papel-blanco)',
            }}
          >
            <input type="radio" name="gpt-estilo" value={e.id} checked={elegido === e.id} onChange={() => onCambiar(e.id)} style={{ width: 18, height: 18 }} />
            <Muestra id={e.id} />
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontWeight: 700 }}>{e.texto}</span>
              <span className="gpt-etiqueta">{e.detalle}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default SelectorEstilo;
