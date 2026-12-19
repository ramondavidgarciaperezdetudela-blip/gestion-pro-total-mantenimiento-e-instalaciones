import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { APARTADOS, ELEMENTOS, apartadoDe } from '@/lib/planoFrigorificoCatalogo';
import EquipmentIconCard from './EquipmentIconCard';
import { cq } from './clases';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ETIQUETA_APARTADO = Object.fromEntries(APARTADOS.map((a) => [a.id, a.label]));

// Apartados abiertos al entrar: los que más se usan para cargas térmicas.
const ABIERTOS = ['clima', 'calefaccion', 'ventilacion'];

/**
 * Biblioteca de equipos en dock flotante translúcido. Busca en las 14 familias
 * (Refrigeración, Climatización, Ventilación, Conductos, Electricidad,
 * Aparamenta, Solar, Hidráulica, Calefacción, ACS, Seguridad, Sanitarios,
 * Estructura e Iconos IA) por código, nombre o familia.
 */
export default function BibliotecaDock({ iaIcons = {}, extraElementos = [], seleccionado, onSeleccion, amplio = true }) {
  const [texto, setTexto] = useState('');
  const [familia, setFamilia] = useState('todas');

  const porApartado = useMemo(() => {
    const out = {};
    const meter = (a, item) => { (out[a] = out[a] || []).push(item); };
    ELEMENTOS.forEach((e) => meter(apartadoDe(e), { el: e, iconSrc: null }));
    extraElementos.forEach((e) => meter(apartadoDe(e), { el: e, iconSrc: e.image_url || null }));
    // Iconos IA: los símbolos de fábrica que ya tienen su versión IA, más los iconos IA sueltos.
    out.ia = [
      ...ELEMENTOS.filter((e) => iaIcons[e.id]).map((e) => ({ el: e, iconSrc: iaIcons[e.id], ia: true })),
      ...extraElementos.filter((e) => e.cat === 'ia').map((e) => ({ el: e, iconSrc: e.image_url || null, ia: true })),
    ];
    return out;
  }, [iaIcons, extraElementos]);

  const q = norm(texto.trim());
  const coincide = (it, apartado) => !q || [it.el.glyph, it.el.label, ETIQUETA_APARTADO[apartado], it.el.cat].some((c) => norm(c).includes(q));
  const grupos = APARTADOS
    .filter((a) => familia === 'todas' || a.id === familia)
    .map((a) => ({ ...a, items: (porApartado[a.id] || []).filter((it) => coincide(it, a.id)) }))
    .filter((g) => g.items.length || (familia === g.id));
  const total = grupos.reduce((s, g) => s + g.items.length, 0);

  return (
    <aside aria-label="Biblioteca de equipos"
      className={cq(amplio, 'z-20 flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white/90 p-3 shadow-lg backdrop-blur-md max-lg:max-h-[70vh] lg:absolute lg:bottom-14 lg:left-3 lg:top-16 lg:w-[220px]')}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-xs font-semibold text-slate-500">Biblioteca</h2>
        <span className="font-mono text-[11px] tabular-nums text-slate-400">{total} equipos</span>
      </div>
      <label className="relative block">
        <span className="sr-only">Buscar por código, nombre o familia</span>
        <Search aria-hidden className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input id="ct-buscar-equipo" type="text" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)}
          placeholder="Código, nombre o familia"
          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-8 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/30 " />
        {texto && (
          <button type="button" onClick={() => setTexto('')} aria-label="Borrar búsqueda"
            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-slate-400 hover:text-slate-700">
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </label>
      <label className="block">
        <span className="sr-only">Familia</span>
        <select id="ct-familia" value={familia} onChange={(e) => setFamilia(e.target.value)}
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2 text-sm">
          <option value="todas">Todas las familias</option>
          {APARTADOS.map((a) => <option key={a.id} value={a.id}>{a.label} ({(porApartado[a.id] || []).length})</option>)}
        </select>
      </label>
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1">
        {grupos.map((g) => (
          <details key={g.id} open={!!q || familia !== 'todas' || ABIERTOS.includes(g.id)} className="mb-2">
            <summary className="mb-1.5 flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <span className="h-2 w-2 rounded-sm" style={{ background: g.color }} aria-hidden />
              {g.label}
              <span className="ml-auto font-mono tabular-nums text-slate-400">{g.items.length}</span>
            </summary>
            <div className={cq(amplio, 'grid grid-cols-3 gap-1.5 lg:grid-cols-2')}>
              {g.items.map((it) => (
                <EquipmentIconCard key={`${g.id}-${it.el.id}`} code={it.el.glyph} name={it.el.label} iconSrc={it.iconSrc} el={it.el} ia={!!it.ia}
                  valor={it.ia ? `${it.el.id}#ia` : it.el.id} selected={seleccionado === (it.ia ? `${it.el.id}#ia` : it.el.id)} onSelect={(id) => onSeleccion(seleccionado === id ? null : id)} />
              ))}
            </div>
            {!g.items.length && g.id === 'ia' && <p className="py-2 text-[11px] text-slate-500">Aún no hay iconos IA. Se crean desde el plano frigorífico.</p>}
          </details>
        ))}
        {!total && <p className="py-6 text-center text-xs text-slate-500">Ningún equipo coincide con "{texto}"</p>}
      </div>
      <p className="text-[11px] leading-snug text-slate-500">
        {seleccionado ? <span className="text-sky-700">Pulse un local para colocar el equipo</span> : 'Arrastre un equipo a un local del plano'}
      </p>
    </aside>
  );
}
