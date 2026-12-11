import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, Camera, ImagePlus, X, Loader2, Box, Ruler, Download, Copy, FileJson, Trash2, Wand2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { PLUGINS_BOCETO, construirPrompt, ESQUEMA_BOCETO, dibujarDesdeBoceto, normalizarBoceto, aplicarBoceto, EJEMPLOS_BOCETO } from '@/lib/planoBoceto';
import { construirDXFCadcraft } from '@/lib/planoCadcraftExport';
import { CAT_COLOR } from '@/lib/planoFrigorificoCatalogo';
import Vista3DSegura from '@/components/plano_frigorifico/Vista3DSegura';
import { esIAApagada } from '@/lib/modoSinIA';

/**
 * DialogoBocetoIA — «Boceto → plano con IA».
 * La persona enseña un boceto (foto, imagen) o escribe qué quiere; la IA lo convierte en plano con las
 * especialidades elegidas (planos, solar, electricidad, clima, refrigeración). Se ve una vista previa, se
 * puede mirar en 3D y se manda al editor, a CADCraft o a un DXF.
 *
 * Funciona en dos sitios: dentro del editor de planos (recibe `plan` y `onAplicar`) y en la pantalla de
 * CADCraft (sin plan: solo abre el resultado en CADCraft, lo descarga o lo mira en 3D).
 */

/** Reduce la imagen (máx. 1600 px, JPEG) para que la IA la lea bien sin mandar fotos enormes. */
export async function reducirImagen(file, max = 1600, calidad = 0.85) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo abrir la imagen.')); i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', calidad));
    const dataUrl = await new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
    return { nombre: file.name || 'boceto.jpg', blob, dataUrl };
  } finally { URL.revokeObjectURL(url); }
}

/** Vista previa en 2D del resultado (paredes, equipos y conexiones). */
export function VistaPreviaBoceto({ res, scale = 50 }) {
  const caja = useMemo(() => {
    const xs = [], ys = [];
    res.walls.forEach((w) => { xs.push(w.x1, w.x2); ys.push(w.y1, w.y2); });
    res.elements.forEach((e) => {
      if (e.type === 'cad') (e.datos?.points || []).forEach((p) => { xs.push(p.x); ys.push(p.y); });
      else { const r = Math.max(e.w_m || 0.3, e.h_m || 0.3) * scale / 2; xs.push(e.x - r, e.x + r); ys.push(e.y - r, e.y + r); }
    });
    if (!xs.length) return { x: 0, y: 0, w: 100, h: 100 };
    const m = scale * 0.5;
    const x = Math.min(...xs) - m, y = Math.min(...ys) - m;
    return { x, y, w: Math.max(...xs) + m - x, h: Math.max(...ys) + m - y };
  }, [res, scale]);
  const porId = useMemo(() => new Map(res.elements.map((e) => [e.id, e])), [res]);
  const COL = { refrigerante: '#0891b2', electrica: '#d97706', conducto: '#059669' };
  return (
    <svg viewBox={`${caja.x} ${caja.y} ${caja.w} ${caja.h}`} className="h-full w-full rounded-lg border border-border bg-white" role="img" aria-label="Vista previa del plano" data-prueba="boceto-previa">
      {res.walls.map((w) => <line key={w.id} x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke={w.camara ? (w.tipo === 'negativa' ? '#6366f1' : '#3b82f6') : '#475569'} strokeWidth={w.camara ? scale * 0.1 : scale * 0.07} strokeLinecap="square" />)}
      {res.connections.map((c) => {
        const a = porId.get(c.from_id), b = porId.get(c.to_id);
        if (!a || !b) return null;
        const pts = [a, ...(c.path || []), b].map((p) => `${p.x},${p.y}`).join(' ');
        return <polyline key={c.id} points={pts} fill="none" stroke={COL[c.type] || '#64748b'} strokeWidth={scale * 0.04} strokeDasharray={c.type === 'electrica' ? `${scale * 0.12} ${scale * 0.08}` : undefined} />;
      })}
      {res.elements.map((e) => {
        if (e.type === 'cad') return <polyline key={e.id} points={(e.datos?.points || []).map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={e.color || '#7c3aed'} strokeWidth={scale * 0.03} />;
        if (e.type === 'texto') return <text key={e.id} x={e.x} y={e.y} fontSize={scale * 0.32} textAnchor="middle" fill="#64748b">{e.datos?.text}</text>;
        if (e.type === 'cota') return null;
        const w = (e.w_m || 0.3) * scale, h = (e.h_m || 0.3) * scale;
        const col = e.type === 'panel_solar' ? '#1d4ed8' : (CAT_COLOR[e.cat] || '#64748b');
        return (
          <g key={e.id} transform={`translate(${e.x} ${e.y}) rotate(${e.rot || 0})`}>
            <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={col} fillOpacity={e.type === 'panel_solar' ? 0.75 : 0.35} stroke={col} strokeWidth={scale * 0.02} />
            {e.type !== 'panel_solar' && e.type !== 'puerta' && e.type !== 'ventana' && e.type !== 'camara_puerta' && Math.min(w, h) > scale * 0.28 && (
              <text x={0} y={scale * 0.1} fontSize={Math.min(scale * 0.28, Math.min(w, h) * 0.55)} textAnchor="middle" fill="#0f172a" fontWeight="700">{e.glyph}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function descargarTexto(nombre, texto, tipo = 'application/dxf') {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const LINEA_RESUMEN = (r) => [
  r.recintos && `${r.recintos} recinto${r.recintos > 1 ? 's' : ''}${r.camaras ? ` (${r.camaras} cámara${r.camaras > 1 ? 's' : ''})` : ''}`,
  r.paredes && `${r.paredes} muro${r.paredes > 1 ? 's' : ''}`,
  r.equipos && `${r.equipos} equipo${r.equipos > 1 ? 's' : ''}`,
  r.paneles && `${r.paneles} panel${r.paneles > 1 ? 'es' : ''} solar${r.paneles > 1 ? 'es' : ''} (${String(r.potencia_solar_kwp).replace('.', ',')} kWp)`,
  r.huecos && `${r.huecos} puerta${r.huecos > 1 ? 's' : ''}/ventana${r.huecos > 1 ? 's' : ''}`,
  r.conexiones && `${r.conexiones} conexion${r.conexiones > 1 ? 'es' : ''}`,
  r.formas && `${r.formas} forma${r.formas > 1 ? 's' : ''} CAD`,
].filter(Boolean).join(' · ');

export default function DialogoBocetoIA({ abierto, plan = null, onAplicar, onAbrirCad, onCerrar }) {
  const entrada = useRef(null);
  const camara = useRef(null);
  const [imagenes, setImagenes] = useState([]);
  const [plugins, setPlugins] = useState(() => new Set(PLUGINS_BOCETO.map((p) => p.id)));
  const [notas, setNotas] = useState('');
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState('');
  const [res, setRes] = useState(null);
  const [ver3d, setVer3d] = useState(false);
  const [modo, setModo] = useState('anadir');
  const [cotas, setCotas] = useState(true);
  const [pegar, setPegar] = useState(false);
  const [pegado, setPegado] = useState('');
  const escala = plan?.scale || 50;
  const elegidos = PLUGINS_BOCETO.map((p) => p.id).filter((id) => plugins.has(id));

  if (!abierto) return null;

  const alElegir = async (e) => {
    const lista = Array.from(e.target.files || []);
    e.target.value = '';
    for (const f of lista.slice(0, 4)) {
      if (!/^image\//.test(f.type)) { toast.error(`«${f.name}» no es una imagen`, { description: 'Haz una foto o una captura del boceto. Si es un PDF, ábrelo y haz una captura.' }); continue; }
      try { const r = await reducirImagen(f); setImagenes((v) => [...v, r].slice(0, 4)); } catch (err) { toast.error(String(err?.message || err)); }
    }
  };

  const conPlugins = (id) => setPlugins((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const dibujar = async () => {
    if (!elegidos.length) { setError('Elige al menos una especialidad.'); return; }
    setError(''); setTrabajando(true); setRes(null); setVer3d(false);
    try {
      // Las imágenes se suben y se pasan como file_urls (así las lee la IA de cualquier modo del programa).
      const archivos = [];
      for (const im of imagenes) {
        const f = new File([im.blob], im.nombre.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
        const r = await base44.integrations.Core.UploadFile({ file: f });
        archivos.push(r.file_url || r.url);
      }
      const r = await dibujarDesdeBoceto({
        invocar: (a) => base44.integrations.Core.InvokeLLM(a),
        archivos, plugins: elegidos, notas, scale: escala,
      });
      setRes(r);
      if (r.vacio) setError('La IA no ha podido dibujar nada con esto. Prueba con otra imagen o escribe más datos (medidas, qué hay en cada estancia).');
    } catch (e) {
      console.error(e);
      setError(String(e?.message || e) + (esIAApagada(e) ? ' Mientras tanto puedes usar «Copiar petición» con otra IA y «Pegar respuesta», o mirar los ejemplos.' : ''));
    } finally { setTrabajando(false); }
  };

  const usarEjemplo = (id) => {
    setError(''); setVer3d(false);
    setRes(normalizarBoceto(EJEMPLOS_BOCETO[id], { scale: escala, plugins: [id] }));
  };

  const usarPegado = () => {
    try { setRes(normalizarBoceto(pegado, { scale: escala, plugins: elegidos })); setError(''); setVer3d(false); setPegar(false); } catch (e) { setError(String(e?.message || e)); }
  };

  const copiarPeticion = async () => {
    const texto = `${construirPrompt({ plugins: elegidos, notas, hayBoceto: true })}\n\nESQUEMA JSON:\n${JSON.stringify(ESQUEMA_BOCETO)}`;
    try { await navigator.clipboard.writeText(texto); toast.success('Petición copiada', { description: 'Pégala en cualquier IA con el boceto adjunto y luego pega aquí su respuesta con «Pegar respuesta».' }); } catch { toast.error('No se pudo copiar'); }
  };

  const nombreBase = (res?.nombre || plan?.name || 'boceto-ia').replace(/[^\w\- áéíóúñÁÉÍÓÚÑ]+/g, '').trim().slice(0, 60) || 'boceto-ia';
  const planoResultado = res ? aplicarBoceto({ scale: escala, walls: [], elements: [], connections: [] }, res, { modo: 'sustituir', cotas }) : null;
  const dxfDelResultado = () => construirDXFCadcraft({ walls: planoResultado.walls, elements: planoResultado.elements, connections: planoResultado.connections, scale: escala });

  const aplicar = () => {
    const out = aplicarBoceto(plan, res, { modo, cotas });
    onAplicar?.(out, res);
    toast.success('Plano dibujado desde el boceto', { description: 'Revísalo en el plano y en 3D; puedes deshacer con Ctrl+Z.' });
    onCerrar?.();
  };

  return createPortal(
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 p-3" onClick={onCerrar}>
      <div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-border bg-card p-4 shadow-2xl" onClick={(e) => e.stopPropagation()} data-testid="dialogo-boceto-ia">
        <div className="mb-3 flex items-start gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15"><Sparkles className="h-4 w-4 text-violet-600" /></div>
          <div className="flex-1">
            <h2 className="text-base font-bold">Dibujar plano desde un boceto con IA</h2>
            <p className="text-xs text-muted-foreground">Enseña un boceto o describe lo que quieres. La IA dibuja el plano con las especialidades que elijas.</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-md p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <div>
              <div className="mb-1 text-xs font-semibold">1. Boceto <span className="font-normal text-muted-foreground">(foto, imagen o captura; opcional si lo describes)</span></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => camara.current?.click()} className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted" data-prueba="boceto-foto"><Camera className="h-3.5 w-3.5" /> Hacer foto</button>
                <button type="button" onClick={() => entrada.current?.click()} className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted" data-prueba="boceto-elegir"><ImagePlus className="h-3.5 w-3.5" /> Elegir imagen</button>
                <input ref={camara} type="file" accept="image/*" capture="environment" className="hidden" onChange={alElegir} />
                <input ref={entrada} type="file" accept="image/*" multiple className="hidden" onChange={alElegir} data-prueba="boceto-archivo" />
              </div>
              {imagenes.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {imagenes.map((im, i) => (
                    <div key={i} className="relative h-20 w-20 overflow-hidden rounded-md border border-border">
                      <img src={im.dataUrl} alt={`Boceto ${i + 1}`} className="h-full w-full object-cover" />
                      <button type="button" aria-label="Quitar imagen" onClick={() => setImagenes((v) => v.filter((_, k) => k !== i))} className="absolute right-0.5 top-0.5 rounded bg-black/60 p-0.5 text-white"><Trash2 className="h-3 w-3" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="mb-1 text-xs font-semibold">2. Especialidades (plugins)</div>
              <div className="grid gap-1.5">
                {PLUGINS_BOCETO.map((p) => (
                  <label key={p.id} className={`flex cursor-pointer items-start gap-2 rounded-md border px-2 py-1.5 text-xs ${plugins.has(p.id) ? 'border-violet-500 bg-violet-500/10' : 'border-border'}`}>
                    <input type="checkbox" checked={plugins.has(p.id)} onChange={() => conPlugins(p.id)} className="mt-0.5" data-prueba={`plugin-${p.id}`} />
                    <span><b>{p.nombre}</b><br /><span className="text-muted-foreground">{p.resumen}</span></span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold" htmlFor="boceto-notas">3. Medidas e indicaciones <span className="font-normal text-muted-foreground">(opcional)</span></label>
              <textarea id="boceto-notas" value={notas} onChange={(e) => setNotas(e.target.value)} rows={4} data-prueba="boceto-notas"
                placeholder="Ej.: cámara de 6×4 m para fruta, puerta en el lado derecho. Cubierta de 12×8 m con 16 paneles de 450 W…"
                className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={dibujar} disabled={trabajando} data-prueba="boceto-dibujar"
                className="flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-2 text-xs font-bold text-white hover:bg-violet-700 disabled:opacity-60">
                {trabajando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} {trabajando ? 'Dibujando…' : 'Dibujar con IA'}
              </button>
              <button type="button" onClick={() => setPegar((v) => !v)} className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[11px] hover:bg-muted" data-prueba="boceto-pegar"><FileJson className="h-3.5 w-3.5" /> Pegar respuesta</button>
              <button type="button" onClick={copiarPeticion} className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[11px] hover:bg-muted"><Copy className="h-3.5 w-3.5" /> Copiar petición</button>
            </div>
            {pegar && (
              <div className="space-y-1.5">
                <textarea value={pegado} onChange={(e) => setPegado(e.target.value)} rows={4} placeholder="Pega aquí el JSON que te ha dado otra IA" className="w-full rounded-md border border-border bg-background px-2 py-1.5 font-mono text-[11px]" data-prueba="boceto-pegado" />
                <button type="button" onClick={usarPegado} className="rounded-md border border-border px-2 py-1 text-[11px] hover:bg-muted" data-prueba="boceto-usar-pegado">Usar esta respuesta</button>
              </div>
            )}
            <div className="text-[11px] text-muted-foreground">
              ¿Sin IA a mano? Mira un ejemplo:{' '}
              {PLUGINS_BOCETO.map((p) => <button key={p.id} type="button" onClick={() => usarEjemplo(p.id)} className="mr-1.5 underline hover:text-foreground" data-prueba={`boceto-ejemplo-${p.id}`}>{p.nombre.split(' ')[0]}</button>)}
            </div>
            {error && <div role="alert" className="flex items-start gap-1.5 rounded-md border border-red-300 bg-red-50 px-2 py-1.5 text-xs text-red-700" data-prueba="boceto-error"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}</div>}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">Resultado</div>
            {!res && <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">{trabajando ? 'La IA está dibujando el plano…' : 'Aquí aparecerá el plano dibujado.'}</div>}
            {res && !res.vacio && (
              <>
                {ver3d
                  ? <div className="rounded-lg border border-border p-1" data-prueba="boceto-3d"><Vista3DSegura walls={planoResultado.walls} elements={planoResultado.elements} connections={planoResultado.connections} scale={escala} /></div>
                  : <div className="h-64"><VistaPreviaBoceto res={{ walls: planoResultado.walls, elements: planoResultado.elements, connections: planoResultado.connections }} scale={escala} /></div>}
                <div className="text-xs" data-prueba="boceto-resumen"><b>{res.nombre || 'Plano'}</b>{res.descripcion ? ` — ${res.descripcion}` : ''}<br /><span className="text-muted-foreground">{LINEA_RESUMEN(res.resumen)}</span></div>
                {res.avisos.length > 0 && (
                  <ul className="max-h-24 list-disc space-y-0.5 overflow-y-auto rounded-md border border-amber-300 bg-amber-50 py-1.5 pl-6 pr-2 text-[11px] text-amber-800" data-prueba="boceto-avisos">
                    {res.avisos.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button type="button" onClick={() => setVer3d((v) => !v)} className="flex items-center gap-1 rounded-md border border-border px-2 py-1 hover:bg-muted" data-prueba="boceto-ver3d"><Box className="h-3.5 w-3.5" /> {ver3d ? 'Ver plano' : 'Ver en 3D'}</button>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={cotas} onChange={(e) => setCotas(e.target.checked)} /> Con cotas</label>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border pt-2">
                  {plan && onAplicar && (
                    <>
                      <select value={modo} onChange={(e) => setModo(e.target.value)} className="rounded-md border border-border bg-background px-1.5 py-1 text-xs" data-prueba="boceto-modo">
                        <option value="anadir">Añadir al plano actual</option>
                        <option value="sustituir">Sustituir el plano</option>
                      </select>
                      <button type="button" onClick={aplicar} className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700" data-prueba="boceto-aplicar">Dibujar en el plano</button>
                    </>
                  )}
                  {onAbrirCad && (
                    <button type="button" onClick={() => onAbrirCad(dxfDelResultado().texto, nombreBase)} className="flex items-center gap-1 rounded-md border border-primary px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10" data-prueba="boceto-cadcraft"><Ruler className="h-3.5 w-3.5" /> Abrir en CADCraft</button>
                  )}
                  <button type="button" onClick={() => descargarTexto(`${nombreBase}.dxf`, dxfDelResultado().texto)} className="flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted" data-prueba="boceto-dxf"><Download className="h-3.5 w-3.5" /> Descargar DXF</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
