import React from 'react';
import { APARTADOS } from '@/lib/familiasTecnicas';
import { variablesFamilia } from '@/lib/estudioFamilias';

/**
 * CabeceraEstudio - cabecera común de las pantallas técnicas (Light Studio).
 *
 * Tarjeta blanca con una franja superior del color de la familia, el icono
 * de la pantalla dentro de un pozo luminoso, título, subtítulo y la etiqueta
 * de la familia (Refrigeración, Climatización...).
 *
 * El icono se pasa tal cual (`icono`): este componente no lo cambia, solo lo
 * coloca en su contenedor claro. Los estilos están en gpt-estudio.css.
 *
 * Props:
 *  - familia:   id de apartado de familiasTecnicas.js ('refrigeracion', 'clima'...)
 *  - icono:     el icono de la pantalla (elemento React)
 *  - titulo:    texto del título (h1)
 *  - subtitulo: línea de ayuda opcional
 *  - acciones:  botones opcionales a la derecha
 */
export default function CabeceraEstudio({ familia, icono, titulo, subtitulo, acciones = null, className = '' }) {
  const fam = APARTADOS.find((a) => a.id === familia) || null;
  return (
    <header className={`gpt-estudio-cabecera ${className}`} style={fam ? variablesFamilia(fam) : undefined}
      data-familia={fam?.id}>
      {icono && <span className="gpt-estudio-cabecera__pozo" aria-hidden="true">{icono}</span>}
      <div className="min-w-0">
        <h1 className="gpt-estudio-cabecera__titulo">{titulo}</h1>
        {subtitulo && <p className="gpt-estudio-cabecera__sub">{subtitulo}</p>}
      </div>
      {fam && (
        <span className="gpt-estudio-cabecera__familia">
          <span className="gpt-estudio-cabecera__punto" />
          {fam.label}
        </span>
      )}
      {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
    </header>
  );
}
