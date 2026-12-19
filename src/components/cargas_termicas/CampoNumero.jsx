import React, { useEffect, useState } from 'react';

const aTexto = (v) => String(v).replace('.', ',');

/** Campo numérico que acepta coma decimal y muestra el valor con coma. */
export default function CampoNumero({ id, etiqueta, unidad, valor, min, onChange }) {
  const [texto, setTexto] = useState(aTexto(valor));
  useEffect(() => { setTexto((t) => (parseFloat(String(t).replace(',', '.')) === valor ? t : aTexto(valor))); }, [valor]);

  return (
    <label htmlFor={id} className="grid grid-cols-[minmax(0,1fr)_136px] items-center gap-2 text-xs text-slate-700">
      <span>{etiqueta}</span>
      <span className="flex items-center rounded-md border border-slate-300 bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/30">
        <input id={id} type="text" inputMode="decimal" value={texto} autoComplete="off"
          onChange={(e) => {
            const t = e.target.value;
            setTexto(t);
            const v = parseFloat(t.replace(',', '.'));
            if (!Number.isNaN(v) && (min === undefined || v >= min)) onChange(v);
          }}
          onBlur={() => setTexto(aTexto(valor))}
          className="w-full min-w-0 bg-transparent px-2 py-1.5 text-right font-mono text-base tabular-nums text-slate-900 outline-none" />
        {unidad && <span className="whitespace-nowrap pr-2 text-[11px] text-slate-500">{unidad}</span>}
      </span>
    </label>
  );
}
