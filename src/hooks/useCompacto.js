import { useEffect, useState } from 'react';

// «Compacto» = móvil o tableta (pantalla de menos de 1280 px, o táctil de menos
// de 1600 px): ahí las herramientas del plano no caben a la vez con el lienzo,
// así que van en un panel que se abre y se cierra, y el lienzo ocupa la pantalla.
const CONSULTA = '(max-width: 1279px), (pointer: coarse) and (max-width: 1599px)';

export function useCompacto() {
  const leer = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(CONSULTA).matches : false);
  const [compacto, setCompacto] = useState(leer);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mql = window.matchMedia(CONSULTA);
    const alCambiar = () => setCompacto(mql.matches);
    mql.addEventListener?.('change', alCambiar);
    alCambiar();
    return () => mql.removeEventListener?.('change', alCambiar);
  }, []);
  return compacto;
}
