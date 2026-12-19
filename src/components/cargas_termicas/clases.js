/**
 * La pantalla se maqueta según el ANCHO DE SU CONTENEDOR, no de la ventana:
 * dentro del Layout (con el menú lateral) la ventana puede ser ancha y el
 * hueco no. cq(amplio, '...') resuelve los prefijos lg: (solo con hueco amplio)
 * y max-lg: (solo con hueco estrecho) de una lista de clases de Tailwind.
 * Las clases completas aparecen escritas en los ficheros, así que Tailwind las genera.
 */
export function cq(amplio, clases) {
  return clases.split(/\s+/).filter(Boolean).map((c) => {
    if (c.startsWith('max-lg:')) return amplio ? '' : c.slice(7);
    if (c.startsWith('lg:')) return amplio ? c.slice(3) : '';
    return c;
  }).filter(Boolean).join(' ');
}

/** Ancho mínimo del contenedor para el modo «canvas» con paneles flotantes. */
export const ANCHO_AMPLIO = 1060;

/* Clases sin prefijo que cq() puede devolver, escritas aquí para que Tailwind las genere:
 * -mb-3 -mx-3 -translate-x-1/2 absolute bottom-0 bottom-12 bottom-14 flex flex-col gap-3
 * grid-cols-2 h-11 inset-0 inset-x-0 items-start left-1/2 left-3 left-[244px] max-h-[70vh]
 * order-1 order-2 order-3 order-4 order-5 overflow-hidden overflow-y-auto p-3 right-20
 * right-3 right-[344px] top-16 top-2.5 top-[68px] w-[220px] w-[320px] w-[580px] w-max
 */
