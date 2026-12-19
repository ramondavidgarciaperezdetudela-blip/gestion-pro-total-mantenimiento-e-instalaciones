import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Trash2, ArrowUp, ArrowDown, Printer, Download, Wand2, Zap } from 'lucide-react';
import { svgCuadro } from '@/lib/cuadroElectrico';
import { printDocument } from '@/lib/printHelper';
import {
  TIPOS_DE_CUADRO, GRUPOS, tamanoNecesario, camposDe, nuevoElemento, caracteristicas, lista, repartirFilas, tablaElementos, resumenMontaje, montajeTipico, svgUnifilarPlano,
} from '@/lib/planoCuadro';

const bajar = (nombre, contenido, tipo) => {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));

/** HTML imprimible: dibujo del cuadro, tabla de elementos a instalar y esquema unifilar. */
export function htmlCuadro(cuadro, nombre) {
  const filas = tablaElementos(cuadro).map((f) => `<tr><td>${f.n}</td><td>${esc(f.nombre)}</td><td>${esc(f.carac)}</td><td>${esc(f.marca)}</td><td>${esc(f.circuito)}</td><td style="text-align:right">${f.cantidad}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(nombre)}</title><style>@page{size:A3 landscape;margin:8mm}body{font-family:Arial,sans-serif;margin:0}h1{font-size:18px}h2{font-size:14px;margin:14px 0 6px}table{border-collapse:collapse;width:100%;font-size:11px}td,th{border:1px solid #888;padding:3px 6px;text-align:left}th{background:#e8edf3}svg{width:100%;height:auto}.s{page-break-before:always}</style></head><body><h1>${esc(nombre)} - elementos a instalar</h1><table><tr><th>Nº</th><th>Elemento</th><th>Características técnicas</th><th>Marca y modelo</th><th>Circuito o función</th><th>Uds.</th></tr>${filas}</table><h2>Dibujo del cuadro</h2>${svgCuadro(cuadro)}<div class="s"><h2>Esquema unifilar</h2>${svgUnifilarPlano(cuadro, { nombre })}</div></body></html>`;
}

/**
 * Cuadro eléctrico o de control del plano: elementos a instalar con sus características técnicas, dibujo del
 * cuadro y esquema unifilar. Va en un portal sobre <body> para que salga también en pantalla completa.
 */
export default function DialogoCuadroPlano({ elemento, onSave, onClose }) {
  const nombre = elemento?.label || 'Cuadro eléctrico';
  const [mods, setMods] = useState(() => lista(elemento?.cuadro));
  const [vista, setVista] = useState('elementos');
  const [nuevo, setNuevo] = useState('magneto');
  const [abierto, setAbierto] = useState(null);
  const tri = mods.some((m) => /^(3P|4P)/i.test(m.polos || ''));
  const cuadro = useMemo(() => repartirFilas(mods, nombre, tri ? '230/400V' : '230V'), [mods, nombre, tri]);
  const previstos = Number(elemento?.datos?.modulos) || 0;
  const resumen = useMemo(() => resumenMontaje(cuadro, previstos), [cuadro, previstos]);
  const dibujo = useMemo(() => (vista === 'dibujo' && mods.length ? svgCuadro(cuadro) : ''), [vista, cuadro, mods.length]);
  const unifilar = useMemo(() => (vista === 'unifilar' && mods.length ? svgUnifilarPlano(cuadro, { nombre }) : ''), [vista, cuadro, mods.length, nombre]);
  const cambia = (id, patch) => setMods((p) => p.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const mover = (i, d) => setMods((p) => { const q = [...p]; const j = i + d; if (j < 0 || j >= q.length) return p; [q[i], q[j]] = [q[j], q[i]]; return q; });
  const anadir = () => { const m = nuevoElemento(nuevo, tri && /^(1P|2P)/.test(nuevoElemento(nuevo).polos || '') ? {} : {}); setMods((p) => [...p, m]); setAbierto(m.id); };
  const cls = 'w-full rounded-md border border-border bg-input px-2 py-1 text-xs';
  const guardar = () => {
    const datos = { ...(elemento.datos || {}), n_elementos: String(mods.length) };
    if (resumen.ocupados > previstos) datos.modulos = tamanoNecesario(resumen.ocupados);
    onSave({ cuadro, datos });
  };
  const filas = tablaElementos(cuadro);
  const grupos = {}; filas.forEach((f) => { (grupos[f.grupo] = grupos[f.grupo] || []).push(f); });
  return createPortal(
    <div className="fixed inset-0 z-[10003] flex items-center justify-center bg-black/50 p-2" onClick={onClose} data-prueba="dialogo-cuadro">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col rounded-xl border border-border bg-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <Zap className="h-5 w-5 text-yellow-500" />
          <div className="mr-auto"><h3 className="text-sm font-bold">{nombre}: elementos a instalar</h3>
            <p className="text-[11px] text-muted-foreground">Protecciones, maniobra y control con sus características. Con ellos se dibuja el cuadro y el esquema unifilar.</p></div>
          <div className="flex overflow-hidden rounded-md border border-border text-xs">
            {[['elementos', 'Elementos'], ['dibujo', 'Dibujo del cuadro'], ['unifilar', 'Esquema unifilar']].map(([id, t]) => (
              <button key={id} type="button" data-prueba={`cuadro-vista-${id}`} onClick={() => setVista(id)} className={`px-3 py-1.5 ${vista === id ? 'bg-primary text-primary-foreground' : 'bg-card'}`}>{t}</button>))}
          </div>
        </div>
        <div className="flex-1 overflow-auto p-3">
          {vista === 'elementos' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select value={nuevo} onChange={(e) => setNuevo(e.target.value)} className="rounded-md border border-border bg-input px-2 py-1.5 text-xs" data-prueba="cuadro-tipo-nuevo">
                  {Object.entries(GRUPOS).filter(([g]) => TIPOS_DE_CUADRO.some((t) => t.grupo === g)).map(([g, nombreG]) => (
                    <optgroup key={g} label={nombreG}>{TIPOS_DE_CUADRO.filter((t) => t.grupo === g).map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</optgroup>))}
                </select>
                <button type="button" onClick={anadir} data-prueba="cuadro-anadir" className="flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"><Plus className="h-3.5 w-3.5" />Añadir</button>
                <button type="button" onClick={() => setMods(montajeTipico('camara', true))} data-prueba="cuadro-tipico" className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs"><Wand2 className="h-3.5 w-3.5" />Cuadro típico de frío (trifásico)</button>
                <span className="ml-auto text-[11px] text-muted-foreground" data-prueba="cuadro-resumen">{mods.length} elementos · {resumen.ocupados} módulos{previstos ? ` de ${previstos}` : ''}</span>
              </div>
              {resumen.avisos.map((a) => <div key={a} className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-[11px] text-amber-700">{a}</div>)}
              {!mods.length && <p className="rounded border border-dashed border-border p-4 text-center text-xs text-muted-foreground">Todavía no hay elementos. Añade magnetotérmicos, diferenciales, protectores, contactores, sondas... o pulsa «Cuadro típico de frío».</p>}
              <div className="flex flex-col gap-1.5">
                {mods.map((m, i) => {
                  const abre = abierto === m.id; const tipo = TIPOS_DE_CUADRO.find((t) => t.id === m.tipo);
                  return (
                    <div key={m.id} className="rounded-md border border-border" data-prueba="cuadro-elemento">
                      <div className="flex items-center gap-2 p-2 text-xs">
                        <span className="w-5 text-muted-foreground">{i + 1}</span>
                        <button type="button" className="flex-1 text-left" onClick={() => setAbierto(abre ? null : m.id)}>
                          <b>{m.etiqueta ? `${m.etiqueta} · ` : ''}{tipo?.nombre || m.tipo}</b>
                          <span className="text-muted-foreground"> · {caracteristicas(m) || 'sin datos'}{m.circuito ? ` · ${m.circuito}` : ''}</span>
                        </button>
                        <button type="button" aria-label="Subir" onClick={() => mover(i, -1)} className="rounded border border-border p-1"><ArrowUp className="h-3 w-3" /></button>
                        <button type="button" aria-label="Bajar" onClick={() => mover(i, 1)} className="rounded border border-border p-1"><ArrowDown className="h-3 w-3" /></button>
                        <button type="button" aria-label="Quitar" data-prueba="cuadro-quitar" onClick={() => setMods((p) => p.filter((x) => x.id !== m.id))} className="rounded border border-destructive/40 p-1 text-destructive"><Trash2 className="h-3 w-3" /></button>
                      </div>
                      {abre && (
                        <div className="grid grid-cols-2 gap-2 border-t border-border p-2 sm:grid-cols-3" data-prueba="cuadro-ficha">
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Referencia (Q1, KM1...)</span><input className={cls} value={m.etiqueta || ''} onChange={(e) => cambia(m.id, { etiqueta: e.target.value })} /></label>
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Circuito o función</span><input className={cls} value={m.circuito || ''} onChange={(e) => cambia(m.id, { circuito: e.target.value })} data-prueba="cuadro-circuito" /></label>
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Cantidad</span><input className={cls} inputMode="numeric" value={m.cantidad ?? 1} onChange={(e) => cambia(m.id, { cantidad: e.target.value })} /></label>
                          {camposDe(m.tipo).map((c) => (
                            <label key={c.id} className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">{c.etiqueta}</span>
                              <select className={cls} value={m[c.id] ?? ''} onChange={(e) => cambia(m.id, { [c.id]: e.target.value })} data-prueba={`cuadro-${c.id}`}>
                                <option value="">-</option>{c.opciones.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>))}
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Marca</span><input className={cls} value={m.marca || ''} onChange={(e) => cambia(m.id, { marca: e.target.value })} /></label>
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Modelo</span><input className={cls} value={m.modelo || ''} onChange={(e) => cambia(m.id, { modelo: e.target.value })} /></label>
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Potencia que alimenta (W)</span><input className={cls} inputMode="decimal" value={m.potencia ?? ''} onChange={(e) => cambia(m.id, { potencia: e.target.value })} /></label>
                          <label className="flex flex-col gap-0.5 text-[11px]"><span className="text-muted-foreground">Sección del cable (mm²)</span><input className={cls} inputMode="decimal" value={m.seccion ?? ''} onChange={(e) => cambia(m.id, { seccion: e.target.value })} /></label>
                        </div>)}
                    </div>);
                })}
              </div>
              {!!mods.length && (
                <div data-prueba="cuadro-tabla">
                  <h4 className="mb-1 text-xs font-bold">Lista de elementos a instalar</h4>
                  <table className="w-full border-collapse text-[11px]">
                    <thead><tr className="bg-muted"><th className="border border-border p-1 text-left">Nº</th><th className="border border-border p-1 text-left">Elemento</th><th className="border border-border p-1 text-left">Características técnicas</th><th className="border border-border p-1 text-left">Marca y modelo</th><th className="border border-border p-1 text-left">Circuito</th><th className="border border-border p-1">Uds.</th></tr></thead>
                    <tbody>{filas.map((f) => <tr key={f.n}><td className="border border-border p-1">{f.n}</td><td className="border border-border p-1">{f.nombre}</td><td className="border border-border p-1">{f.carac}</td><td className="border border-border p-1">{f.marca}</td><td className="border border-border p-1">{f.circuito}</td><td className="border border-border p-1 text-center">{f.cantidad}</td></tr>)}</tbody>
                  </table>
                </div>)}
            </div>)}
          {vista === 'dibujo' && (mods.length ? <div className="overflow-auto rounded-xl border bg-white p-2 [&_svg]:h-auto [&_svg]:max-w-none" data-prueba="cuadro-dibujo" dangerouslySetInnerHTML={{ __html: dibujo }} />
            : <p className="p-6 text-center text-xs text-muted-foreground">Añade elementos para ver el dibujo del cuadro.</p>)}
          {vista === 'unifilar' && (mods.length ? <div className="overflow-auto rounded-xl border bg-white p-2 [&_svg]:h-auto [&_svg]:w-full" data-prueba="cuadro-unifilar" dangerouslySetInnerHTML={{ __html: unifilar }} />
            : <p className="p-6 text-center text-xs text-muted-foreground">Añade elementos para ver el esquema unifilar.</p>)}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-3">
          <button type="button" disabled={!mods.length} onClick={() => printDocument(htmlCuadro(cuadro, nombre), nombre)} data-prueba="cuadro-imprimir" className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-40"><Printer className="h-3.5 w-3.5" />Imprimir / PDF</button>
          <button type="button" disabled={!mods.length} onClick={() => bajar(`${nombre.replace(/[^\w-]+/g, '_')}-unifilar.svg`, svgUnifilarPlano(cuadro, { nombre }), 'image/svg+xml')} className="flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs disabled:opacity-40"><Download className="h-3.5 w-3.5" />Unifilar SVG</button>
          <button type="button" onClick={onClose} className="rounded-md border border-border px-3 py-1.5 text-xs" data-prueba="cuadro-cerrar">Cerrar sin guardar</button>
          <button type="button" onClick={guardar} data-prueba="cuadro-guardar" className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">Guardar en el plano</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
