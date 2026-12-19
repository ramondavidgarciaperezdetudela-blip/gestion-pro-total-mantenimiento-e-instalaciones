import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calculator, X, Snowflake, Fan, Zap, Wand2 } from 'lucide-react';
import { necesidadesDelPlano, candidatosPara, aplicarElecciones } from '@/lib/planoRecomendar';
import { camarasDePlano, ajustesPorDefecto } from '@/lib/planoCargaFrigorifica';
import { proveedoresDelIndice } from '@/lib/buscarArticulos';

const eur = (n) => `${(Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const aNum = (t) => parseFloat(String(t).replace(',', '.'));
const GRUPOS = [
  { id: 'frio', titulo: 'Frío (cámaras)', Icono: Snowflake },
  { id: 'clima', titulo: 'Climatización', Icono: Fan },
  { id: 'electrico', titulo: 'Eléctrico', Icono: Zap },
];

/**
 * DialogoRecomendarEquipos — calcula lo que hay dibujado en el plano y recomienda
 * equipos de las tarifas de los proveedores. Cada necesidad se elige aparte (y con
 * el proveedor que se quiera), y al aplicar los datos pasan al equipo del plano,
 * a la hoja de materiales y al presupuesto.
 */
export default function DialogoRecomendarEquipos({ open, plan, indice, onClose, onAplicar }) {
  const [ajustes, setAjustes] = useState({});
  const [elegidas, setElegidas] = useState({});   // clave -> artículo
  const [provPor, setProvPor] = useState({});     // clave -> proveedor para filtrar ('' = todos)
  const [grupo, setGrupo] = useState('');

  const ajustesNum = useMemo(() => {
    const o = {};
    for (const [room, a] of Object.entries(ajustes)) { o[room] = {}; for (const [k, t] of Object.entries(a)) { const n = aNum(t); if (Number.isFinite(n)) o[room][k] = n; } }
    return o;
  }, [ajustes]);
  const necesidades = useMemo(() => (open ? necesidadesDelPlano(plan, ajustesNum) : []), [open, plan, ajustesNum]);
  const proveedores = useMemo(() => proveedoresDelIndice(indice || []).map((p) => p.nombre), [indice]);
  const camaras = useMemo(() => (open ? camarasDePlano(plan.walls || []) : []), [open, plan.walls]);
  const candidatos = useMemo(() => {
    const m = {};
    for (const n of necesidades) m[n.clave] = candidatosPara(indice || [], n, { proveedor: provPor[n.clave] || '' });
    return m;
  }, [necesidades, indice, provPor]);

  if (!open) return null;
  const grupos = GRUPOS.filter((g) => necesidades.some((n) => n.grupo === g.id));
  const activo = grupos.find((g) => g.id === grupo)?.id || grupos[0]?.id;
  const visibles = necesidades.filter((n) => n.grupo === activo);
  const nElegidas = Object.keys(elegidas).filter((k) => elegidas[k]).length;
  const total = Object.values(elegidas).reduce((s, a) => s + (a?.precio || 0), 0);

  const barato = () => {
    const e = { ...elegidas };
    for (const n of necesidades) { const c = (candidatos[n.clave] || []).filter((a) => !a.insuficiente).sort((x, y) => x.precio - y.precio)[0]; if (c) e[n.clave] = c; }
    setElegidas(e);
  };
  const aplicar = () => {
    const el = necesidades.filter((n) => elegidas[n.clave]).map((n) => ({ necesidad: n, articulo: elegidas[n.clave] }));
    if (!el.length) return;
    onAplicar?.(aplicarElecciones(plan, el));
    setElegidas({});
    onClose();
  };
  const campo = (room, def, clave, etiqueta, unidad) => (
    <label key={clave} className="flex flex-col gap-0.5 text-[11px] text-muted-foreground">{etiqueta}
      <span className="flex items-center gap-1"><input className="w-full rounded border border-border bg-background px-1.5 py-1 text-xs text-foreground" inputMode="decimal"
        value={ajustes[room]?.[clave] ?? String(def[clave] ?? '')} onChange={(e) => setAjustes({ ...ajustes, [room]: { ...(ajustes[room] || {}), [clave]: e.target.value } })} data-prueba={`calc-${clave}`} /><span>{unidad}</span></span>
    </label>
  );

  return createPortal(
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-3" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-2xl" onClick={(e) => e.stopPropagation()} data-prueba="dialogo-recomendar">
        <div className="mb-3 flex items-center gap-2">
          <Calculator className="h-5 w-5 text-cyan-600" />
          <h3 className="flex-1 text-sm font-bold">Calcular el plano y recomendar equipos</h3>
          <button onClick={onClose} className="rounded p-1 hover:bg-muted" aria-label="Cerrar"><X className="h-4 w-4" /></button>
        </div>
        {!necesidades.length ? (
          <p className="text-sm text-muted-foreground">No hay nada que calcular todavía. Dibuja una cámara con el botón «Cámara», una sala con el botón «Sala», o conecta equipos con una línea eléctrica a la que pongas su potencia.</p>
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {grupos.map(({ id, titulo, Icono }) => (
                <button key={id} type="button" onClick={() => setGrupo(id)} data-prueba={`grupo-${id}`}
                  className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs ${activo === id ? 'border-cyan-500 bg-cyan-500/10 font-semibold' : 'border-border'}`}><Icono className="h-3.5 w-3.5" />{titulo}</button>))}
              <button type="button" onClick={barato} data-prueba="elegir-barato" className="ml-auto flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted"><Wand2 className="h-3.5 w-3.5" />Elegir lo más barato de cada uno</button>
            </div>
            {!(indice || []).length && <p className="mb-2 rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-800">No hay tarifas de proveedores cargadas. Sube la tarifa desde Proveedores («Subir tarifa» en su ficha) y aquí aparecerán los equipos con su precio.</p>}
            {activo === 'frio' && camaras.map((c, i) => { const def = ajustesPorDefecto(c); return (
              <div key={c.room_id} className="mb-3 rounded-lg border border-border p-2">
                <p className="mb-1 text-xs font-semibold">Cámara {i + 1} · {c.ancho}×{c.largo}×{c.alto} m · {c.tipo}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {campo(c.room_id, def, 'temp_int', 'Temp. interior', '°C')}{campo(c.room_id, def, 'producto_kg_dia', 'Producto al día', 'kg')}
                  {campo(c.room_id, def, 'entradas_dia', 'Aperturas puerta/día', '')}{campo(c.room_id, def, 'horas_funcionamiento', 'Horas de marcha', 'h')}
                </div>
              </div>); })}
            <div className="space-y-3">
              {visibles.map((n) => {
                const lista = candidatos[n.clave] || [];
                const sel = elegidas[n.clave];
                return (
                  <div key={n.clave} className="rounded-lg border border-border p-2" data-prueba="necesidad" data-clave={n.clave}>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <p className="flex-1 text-xs font-semibold">{n.titulo}</p>
                      <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-[10px] font-bold text-white">Necesita {n.requisito}</span>
                      {n.objetivo ? <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] text-emerald-700">se rellena el equipo dibujado</span> : <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-700">se añade al plano</span>}
                    </div>
                    <p className="mb-1 text-[11px] text-muted-foreground">{n.detalle}</p>
                    {n.aviso && <p className="mb-1 text-[11px] text-amber-600">Aviso: {n.aviso}</p>}
                    <label className="mb-1 flex items-center gap-2 text-[11px]">Proveedor
                      <select className="rounded border border-border bg-background px-1.5 py-0.5 text-xs" value={provPor[n.clave] || ''} onChange={(e) => setProvPor({ ...provPor, [n.clave]: e.target.value })} data-prueba="proveedor-necesidad">
                        <option value="">Todos (se ven los de cada uno)</option>
                        {proveedores.map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </label>
                    {lista.length ? (
                      <div className="space-y-1">
                        {lista.map((a) => { const on = sel && sel.ref === a.ref && sel.proveedor === a.proveedor && sel.nombre === a.nombre; return (
                          <button key={`${a.proveedor}|${a.ref}|${a.nombre}`} type="button" onClick={() => setElegidas({ ...elegidas, [n.clave]: on ? null : a })} data-prueba="candidato"
                            className={`w-full rounded-md border px-2 py-1.5 text-left text-xs ${on ? 'border-cyan-500 bg-cyan-500/10' : 'border-border hover:bg-muted'} ${a.insuficiente ? 'opacity-70' : ''}`}>
                            <span className="font-medium">{a.nombre}</span>
                            <span className="ml-2 text-muted-foreground">{a.cap ? `${Math.round(a.cap * 100) / 100} kW · ` : ''}{a.marca ? `${a.marca} · ` : ''}{a.proveedor || 'sin proveedor'}{a.ref ? ` · ${a.ref}` : ''}</span>
                            <span className="float-right font-semibold">{eur(a.precio)}</span>
                            {a.insuficiente && <span className="block text-[10px] text-amber-600">No llega a la potencia necesaria: es la mayor que hay.</span>}
                          </button>); })}
                      </div>
                    ) : <p className="text-[11px] text-muted-foreground">No hay artículos en las tarifas que digan esa potencia o calibre en su nombre. Prueba con otro proveedor, sube su tarifa, o pon el equipo a mano.</p>}
                  </div>);
              })}
            </div>
          </>
        )}
        <div className="mt-4 flex items-center justify-end gap-3">
          {nElegidas > 0 && <span className="text-xs text-muted-foreground" data-prueba="total-elegido">{nElegidas} elegidos · {eur(total)}</span>}
          <button className="rounded-md border border-border px-3 py-1.5 text-sm" onClick={onClose}>Cerrar</button>
          <button className="rounded-md bg-cyan-600 px-3 py-1.5 text-sm text-white disabled:opacity-40" disabled={!nElegidas} onClick={aplicar} data-prueba="aplicar-elegidos">Aplicar al plano y al presupuesto</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
