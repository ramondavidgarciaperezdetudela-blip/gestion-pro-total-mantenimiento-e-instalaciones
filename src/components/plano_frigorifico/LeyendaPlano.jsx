import React from 'react';
import { CAT_COLOR } from '@/lib/planoFrigorificoCatalogo';

// Colores de las conexiones, igual que en el lienzo (PlanoCanvas).
import { LINEAS } from '@/lib/planoLineas';
const CONN_COLORS = Object.fromEntries(Object.entries(LINEAS).map(([k, v]) => [k, v.color]));

// Leyenda compacta del plano: colores de cada familia de equipos y tipos de
// conexión. Va en el panel lateral del editor a pantalla completa para que
// se entienda el dibujo sin abrir el PDF.
export default function LeyendaPlano() {
  const familias = [
    { id: 'refrigeracion', label: 'Refrigeración' },
    { id: 'clima', label: 'Climatización' },
    { id: 'ventilacion', label: 'Ventilación' },
    { id: 'electrico', label: 'Eléctrico' },
    { id: 'seguridad', label: 'Seguridad' },
    { id: 'estructura', label: 'Estructura' },
  ];
  const conexiones = [
    { id: 'refrigerante', label: 'Tubería refrigerante (alta y baja)', estilo: '8 5' },
    { id: 'baja', label: 'Línea de baja (aspiración)', estilo: 'sólido', color: '#2563eb' },
    { id: 'alta', label: 'Línea de alta (líquido)', estilo: 'sólido', color: '#ef4444' },
    { id: 'electrica', label: 'Eléctrica', estilo: '2 4' },
    { id: 'conducto', label: 'Conducto', estilo: 'sólido' },
    { id: 'desague', label: 'Desagüe', estilo: '12 4 2 4' },
    { id: 'agua_fria', label: 'Agua fría', estilo: 'sólido' },
    { id: 'acs', label: 'ACS', estilo: 'sólido' },
    { id: 'calefaccion', label: 'Calefacción', estilo: 'sólido' },
    { id: 'gas', label: 'Gas', estilo: 'sólido' },
    { id: 'solar_ida', label: 'Circuito solar - ida', estilo: 'sólido' },
    { id: 'solar_retorno', label: 'Circuito solar - retorno', estilo: 'sólido' },
    { id: 'retorno_acs', label: 'Retorno de ACS', estilo: '6 3' },
  ];
  return (
    <div className="rounded-lg border border-border p-2">
      <div className="tech-label mb-1.5">Leyenda</div>
      <div className="flex flex-col gap-0.5">
        {familias.map((f) => (
          <div key={f.id} className="flex items-center gap-1.5 text-[10px]">
            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: CAT_COLOR[f.id] }} />
            <span className="text-muted-foreground">{f.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 pt-1.5 border-t border-border flex flex-col gap-0.5">
        {conexiones.map((c) => (
          <div key={c.id} className="flex items-center gap-1.5 text-[10px]">
            <svg width="20" height="6" className="flex-shrink-0">
              <line x1="0" y1="3" x2="20" y2="3" stroke={c.color || CONN_COLORS[c.id]} strokeWidth="2.5"
                strokeDasharray={c.estilo === 'sólido' ? undefined : c.estilo} />
            </svg>
            <span className="text-muted-foreground">{c.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 pt-1.5 border-t border-border flex flex-col gap-0.5" data-prueba="leyenda-sondas">
        {[['S', '#22c55e', 'Sonda de ambiente'], ['D', '#16a34a', 'Sonda de desescarche'], ['P', '#15803d', 'Sonda de producto'], ['H', '#dc2626', 'Hacha de seguridad'], ['Q', '#fde047', 'Cuadro eléctrico de la puerta'], ['EC', '#fb923c', 'Extractor de calor']].map(([l, c, t]) => (
          <div key={l} className="flex items-center gap-1.5 text-[10px]">
            <span className="flex h-3.5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[8px] font-bold" style={{ background: c, color: l === 'Q' ? '#713f12' : '#fff' }}>{l}</span>
            <span className="text-muted-foreground">{t}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-[10px]"><span className="rounded-full bg-sky-500 px-1.5 text-[8px] font-bold text-white">R-449A</span><span className="text-muted-foreground">Gas del equipo</span></div>
      </div>
    </div>
  );
}