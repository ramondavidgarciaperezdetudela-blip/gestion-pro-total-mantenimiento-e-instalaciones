import React from 'react';
import { Calculator } from 'lucide-react';

/**
 * ColumnasCalculo - reparto en dos columnas de las calculadoras (Light Studio).
 *
 * A la izquierda van los datos de entrada; a la derecha, los resultados en
 * cifras grandes. En el móvil se apilan (primero datos, después resultados).
 * Mientras no hay resultado, la columna derecha explica qué saldrá ahí, para
 * que la pantalla no se vea vacía.
 *
 * No calcula nada ni cambia los iconos: solo coloca lo que recibe.
 *
 * Props:
 *  - datos:       formulario de entrada (elemento React)
 *  - resultados:  bloque de resultados, o null/false si aún no se ha calculado
 *  - vacio:       texto opcional para cuando no hay resultado
 *  - unidades:    unidades que aparecerán (ej. ['A', 'mm²', 'kW']), solo de muestra
 */
export default function ColumnasCalculo({ datos, resultados, vacio, unidades = [] }) {
  return (
    <div className="gpt-calculo-columnas">
      <section className="gpt-calculo-columnas__datos" aria-label="Datos del cálculo">
        <p className="gpt-calculo-columnas__rotulo">Datos</p>
        {datos}
      </section>
      <section className="gpt-calculo-columnas__resultados" aria-label="Resultados del cálculo" aria-live="polite">
        <p className="gpt-calculo-columnas__rotulo">Resultados</p>
        {resultados || (
          <div className="gpt-calculo-vacio">
            <span className="gpt-calculo-vacio__pozo" aria-hidden="true"><Calculator className="w-7 h-7" /></span>
            <p className="gpt-calculo-vacio__titulo">Aquí saldrán los resultados</p>
            <p className="gpt-calculo-vacio__texto">{vacio || 'Rellena los datos de la izquierda y pulsa Calcular.'}</p>
            {unidades.length > 0 && (
              <div className="gpt-calculo-vacio__unidades">
                {unidades.map((u) => <span key={u} className="gpt-cifra">-- {u}</span>)}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
