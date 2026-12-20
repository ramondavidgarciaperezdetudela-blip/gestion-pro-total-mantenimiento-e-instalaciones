import React from 'react';

/**
 * PozoIcono - contenedor luminoso para los iconos técnicos del programa.
 *
 * El icono (símbolo SVG de PlanoSimbolo, imagen de «Iconos IA», icono de
 * menú...) se pasa tal cual como hijo: este componente no lo cambia ni lo
 * redibuja, solo le pone debajo un fondo blanco o gris muy claro para que se
 * vea nítido sobre cualquier pantalla, y lo encaja con object-contain para
 * que nunca se deforme ni se recorte.
 *
 * Props:
 *  - color:  color de la familia (borde suave al estar activo)
 *  - activo: resalta el pozo con el color de la familia
 *  - claro:  'blanco' (bg-white) o 'pizarra' (bg-slate-50, por defecto)
 *  - ancho / alto: tamaño del pozo en px
 */
export default function PozoIcono({
  children, color = '#64748B', activo = false, claro = 'pizarra',
  ancho = 84, alto = 62, className = '', style = {},
}) {
  return (
    <span
      className={`gpt-pozo-icono relative flex items-center justify-center overflow-hidden rounded-lg border ${
        claro === 'blanco' ? 'bg-white' : 'bg-slate-50'
      } ${className}`}
      style={{
        width: ancho,
        height: alto,
        borderColor: activo ? color : '#EEF2F6',
        boxShadow: activo ? `inset 0 0 0 1px ${color}` : 'none',
        ...style,
      }}
    >
      <span className="flex h-full w-full items-center justify-center [&>img]:max-h-full [&>img]:max-w-full [&>img]:object-contain [&>svg]:max-h-full [&>svg]:max-w-full">
        {children}
      </span>
    </span>
  );
}
