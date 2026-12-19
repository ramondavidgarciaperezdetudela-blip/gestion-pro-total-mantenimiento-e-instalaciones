import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { APARTADOS, ELEMENTOS, elementosDeApartado } from '@/lib/planoFrigorificoCatalogo';
import { OpcionEquipo } from './PlanoMenuEquipos';
import { tinte } from '@/lib/estudioFamilias';

/**
 * Panel fijo de máquinas y elementos (estilo CAD): categorías plegables con
 * el símbolo de cada equipo y buscador. Un clic y se coloca en el plano.
 */
export default function PlanoPanelCatalogo({ activeType, onPick, extraPorCat = {}, iaIcons = {} }) {
  const [abiertas, setAbiertas] = useState({ refrigeracion: true });
  const [texto, setTexto] = useState('');
  const conIA = (el) => (iaIcons[el.id] ? { ...el, image_url: iaIcons[el.id] } : el);
  const porCat = useMemo(() => {
    return APARTADOS.map((cat) => ({
      cat,
      items: cat.id === 'ia'
        ? [...ELEMENTOS.filter((e) => iaIcons[e.id]).map(conIA), ...(extraPorCat.ia || [])]
        : elementosDeApartado(cat.id, extraPorCat).map(conIA),
    }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraPorCat, iaIcons]);
  const t = texto.trim().toLowerCase();
  return (
    <div className="flex flex-col min-h-0 h-full rounded-xl border border-slate-200 bg-white" data-testid="panel-catalogo">
      <div className="px-3 py-2.5 border-b border-slate-200 text-sm font-semibold text-slate-900">Máquinas y elementos</div>
      <div className="p-2 relative">
        <Search className="w-3.5 h-3.5 absolute left-4 top-4 text-muted-foreground" />
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar equipo…"
          className="w-full rounded-lg border border-slate-200 bg-white pl-7 pr-2 py-1.5 text-xs" />
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
        {porCat.map(({ cat, items }) => {
          const vis = t ? items.filter((e) => String(e.label).toLowerCase().includes(t)) : items;
          if (!vis.length) return null;
          const abierta = t ? true : abiertas[cat.id];
          return (
            <div key={cat.id}>
              <button className="w-full flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-xs font-semibold text-slate-800"
                style={{ background: abierta ? tinte(cat.color, 0.08) : 'transparent' }}
                onClick={() => setAbiertas((a) => ({ ...a, [cat.id]: !a[cat.id] }))}>
                {abierta ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: cat.color }} />
                {cat.label} <span className="gpt-sigla text-slate-500 font-normal">{vis.length}</span>
              </button>
              {abierta && (
                <div className="grid grid-cols-2 gap-1.5 pb-1">
                  {vis.map((el) => (
                    <OpcionEquipo key={el.id} el={el} cat={cat} activo={activeType === el.id}
                      onPick={(variant) => onPick({ mode: 'place', element: variant || el })} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
