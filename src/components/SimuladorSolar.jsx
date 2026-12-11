import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Play, Pause, TreeDeciduous, Building2, BrickWall, Trash2, MapPin, ImagePlus, Sun, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { evaluarInstante, simularAnual, sombrasSuelo, solarAReloj, fmtHora, fechaDeDia, perdidasOrientacion, CLIMAS, MESES } from '@/lib/solarSim';
import { svgPlano } from '@/lib/solarPlano';
import { rumbo } from '@/lib/cuadroElectrico';

const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const f0 = (x) => Math.round(x).toLocaleString('es-ES');
const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-ES');

/** Reduce el mapa de situación a una imagen ligera (para guardarla con el cuadro y mostrarla en la memoria). */
export function reducirMapa(archivo, max = 1100) {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(archivo); const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.78));
    };
    im.onerror = () => { URL.revokeObjectURL(url); mal(new Error('No se pudo leer la imagen del mapa.')); };
    im.src = url;
  });
}

export default function SimuladorSolar({ sim, setSim, solar }) {
  const cadenas = solar.cadenas || []; const nC = cadenas.length; const porC = Number(cadenas[0]?.paneles) || 1; const kw = Number(solar.inversorKw) || 5;
  const [sel, setSel] = useState(null); const [reproduciendo, setRep] = useState(false); const [ver, setVer] = useState('ahora');
  const arrastre = useRef(null); const entradaMapa = useRef(null); const caja = useRef(null);
  const cambiar = (fn) => setSim((s) => { const c = JSON.parse(JSON.stringify(s)); fn(c); return c; });
  const campo = (ruta, valor) => cambiar((c) => { const p = ruta.split('.'); let o = c; while (p.length > 1) o = o[p.shift()]; o[p[0]] = valor; });

  // Animación del Sol (de la hora elegida en adelante)
  useEffect(() => {
    if (!reproduciendo) return undefined;
    const t = setInterval(() => setSim((s) => ({ ...s, hora: s.hora >= 19.5 ? 4.5 : Math.round((s.hora + 0.25) * 100) / 100 })), 250);
    return () => clearInterval(t);
  }, [reproduciendo, setSim]);

  const ev = useMemo(() => evaluarInstante(sim, nC, porC, kw), [sim, nC, porC, kw]);
  const sombras = useMemo(() => sombrasSuelo(sim, nC, porC, ev.az, ev.el), [sim, nC, porC, ev.az, ev.el]);
  const svg = useMemo(() => svgPlano(sim, ev, sombras, { seleccionado: sel }), [sim, ev, sombras, sel]);
  const simAnual = useDeferredValue(useMemo(() => ({ ...sim, dia: 0, hora: 0 }), [sim]));
  const anual = useMemo(() => simularAnual(simAnual, nC, porC, kw), [simAnual, nC, porC, kw]);
  const orient = perdidasOrientacion(sim.lat, sim.inclinacion, sim.azimut);
  const obst = sim.obstaculos.find((o) => o.id === sel) || null;
  const sombreadas = ev.paneles.filter((p) => p.lit < 0.99 && ev.el > 0.5 && p.celdas.some((c) => c > 0) || p.lit === 0 && ev.el > 0.5).length;
  const perdAhora = ev.acSinSombrasW - ev.acW;
  const maxMes = Math.max(...anual.meses.map((m) => Math.max(m.kwh, m.kwhSinSombras)), 1);

  const aMetros = (e) => { const svgEl = caja.current?.querySelector('svg'); if (!svgEl) return null; const m = svgEl.getScreenCTM(); if (!m) return null; const pt = svgEl.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(m.inverse()); return { x: q.x, y: -q.y }; };
  const alBajar = (e) => { const g = e.target.closest?.('[data-obs]'); if (!g) return; const id = g.getAttribute('data-obs'); setSel(id); arrastre.current = id; try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* sin captura */ } };
  const alMover = (e) => { const id = arrastre.current; if (!id) return; const q = aMetros(e); if (!q) return; cambiar((c) => { const o = c.obstaculos.find((x) => x.id === id); if (o) { o.x = Math.round(q.x * 10) / 10; o.y = Math.round(q.y * 10) / 10; } }); };
  const alSoltar = () => { arrastre.current = null; };

  const anadir = (tipo) => {
    const id = `o${Date.now().toString(36)}`; const lejos = Math.max(sim.casa.ancho, sim.casa.fondo) / 2 + 6;
    const nuevo = tipo === 'arbol' ? { id, tipo, x: 0, y: -lejos - 2, h: 7, r: 2.4, opac: 0.75 } : tipo === 'muro' ? { id, tipo, x: lejos + 2, y: -lejos, w: 10, d: 0.4, h: 2.5, rot: 0 } : { id, tipo: 'edificio', x: 0, y: -lejos - 10, w: 12, d: 8, h: 9, rot: 0 };
    cambiar((c) => { c.obstaculos.push(nuevo); }); setSel(id);
  };
  const ubicar = () => {
    if (!navigator.geolocation) { toast.error('Este dispositivo no da la ubicación. Escribe la latitud y la longitud.'); return; }
    navigator.geolocation.getCurrentPosition((p) => { campo('lat', Math.round(p.coords.latitude * 1000) / 1000); campo('lon', Math.round(p.coords.longitude * 1000) / 1000); toast.success('Ubicación puesta'); }, () => toast.error('No se pudo obtener la ubicación (permiso denegado). Escribe la latitud y la longitud.'), { timeout: 8000 });
  };
  const subirMapa = async (e) => { const a = e.target.files?.[0]; e.target.value = ''; if (!a) return; try { campo('mapa.img', await reducirMapa(a)); toast.success('Plano de situación añadido'); } catch (er) { toast.error(String(er?.message || er)); } };
  const reloj = solarAReloj(sim.hora, sim.lon, sim.dia);
  const nCampo = (rotulo, ruta, v, extra = {}) => (
    <label className="text-xs">{rotulo}<input type="number" className="w-full rounded border px-2 py-1 text-sm" value={v} {...extra} onChange={(e) => campo(ruta, e.target.value === '' ? '' : Number(e.target.value))} /></label>
  );

  return (
    <div className="space-y-3" data-prueba="simulador-solar">
      <div className="grid gap-3 xl:grid-cols-[300px_1fr]">
        <div className="space-y-3">
          <section className="rounded-xl border bg-white p-3 text-xs">
            <h3 className="mb-2 flex items-center gap-1 font-semibold"><Sun className="h-4 w-4" />Sol y vivienda</h3>
            <label className="block">Fecha: <b>{fechaDeDia(sim.dia)}</b>
              <input type="range" min="1" max="365" value={sim.dia} className="w-full" onChange={(e) => campo('dia', Number(e.target.value))} data-prueba="sim-dia" /></label>
            <div className="mb-2 flex flex-wrap gap-1">
              {[['Verano', 172], ['Equinoccio', 80], ['Invierno', 355]].map(([t, d]) => <button key={t} className="rounded border px-2 py-0.5" onClick={() => campo('dia', d)}>{t}</button>)}
            </div>
            <label className="block">Hora solar: <b>{fmtHora(sim.hora)}</b> <span className="text-slate-500">(reloj ≈ {fmtHora(reloj)})</span>
              <input type="range" min="4" max="20" step="0.25" value={sim.hora} className="w-full" onChange={(e) => campo('hora', Number(e.target.value))} data-prueba="sim-hora" /></label>
            <Button size="sm" variant="outline" className="mb-2 w-full" onClick={() => setRep(!reproduciendo)} data-prueba="sim-play">{reproduciendo ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}{reproduciendo ? 'Parar el Sol' : 'Mover el Sol'}</Button>
            <label className="block">Orientación de las placas: <b>{rumbo(sim.azimut)} ({Math.round(sim.azimut)}°)</b>
              <input type="range" min="0" max="359" value={sim.azimut} className="w-full" onChange={(e) => campo('azimut', Number(e.target.value))} data-prueba="sim-azimut" /></label>
            <label className="block">Inclinación: <b>{sim.inclinacion}°</b> <span className="text-slate-500">(óptima ≈ {Math.round(orient.inclinacionOptima)}°)</span>
              <input type="range" min="0" max="60" value={sim.inclinacion} className="w-full" onChange={(e) => campo('inclinacion', Number(e.target.value))} /></label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <label>Montaje<select className="w-full rounded border px-2 py-1 text-sm" value={sim.montaje} onChange={(e) => campo('montaje', e.target.value)}><option value="tejado">En tejado inclinado</option><option value="suelo">En suelo (filas)</option></select></label>
              <label>Clima<select className="w-full rounded border px-2 py-1 text-sm" value={sim.clima} onChange={(e) => campo('clima', e.target.value)}>{Object.entries(CLIMAS).map(([k, c]) => <option key={k} value={k}>{c.nombre}</option>)}</select></label>
              {nCampo('Latitud °', 'lat', sim.lat, { step: 0.1 })}{nCampo('Longitud °', 'lon', sim.lon, { step: 0.1 })}
              {nCampo('Casa: ancho m', 'casa.ancho', sim.casa.ancho)}{nCampo('Casa: fondo m', 'casa.fondo', sim.casa.fondo)}{nCampo('Alero m', 'casa.alto', sim.casa.alto)}
              {nCampo('Temp. media °C', 'tmedia', sim.tmedia)}
            </div>
            <Button size="sm" variant="outline" className="mt-2 w-full" onClick={ubicar}><LocateFixed className="mr-1 h-4 w-4" />Usar mi ubicación</Button>
            <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={sim.optimizadores} onChange={(e) => campo('optimizadores', e.target.checked)} />Con optimizadores o microinversores (la sombra de una placa no afecta a las demás)</label>
          </section>
          <section className="rounded-xl border bg-white p-3 text-xs">
            <h3 className="mb-2 font-semibold">Obstáculos que dan sombra</h3>
            <div className="mb-2 flex flex-wrap gap-1">
              <Button size="sm" variant="outline" onClick={() => anadir('arbol')} data-prueba="add-arbol"><TreeDeciduous className="mr-1 h-4 w-4" />Árbol</Button>
              <Button size="sm" variant="outline" onClick={() => anadir('edificio')} data-prueba="add-edificio"><Building2 className="mr-1 h-4 w-4" />Edificio</Button>
              <Button size="sm" variant="outline" onClick={() => anadir('muro')}><BrickWall className="mr-1 h-4 w-4" />Muro</Button>
            </div>
            <p className="mb-1 text-slate-500">Arrastra el obstáculo en el plano. Toca uno para cambiar sus medidas.</p>
            {sim.obstaculos.map((o) => <button key={o.id} onClick={() => setSel(o.id)} className={`mr-1 mb-1 rounded border px-2 py-0.5 ${o.id === sel ? 'bg-slate-800 text-white' : ''}`}>{o.tipo === 'arbol' ? 'Árbol' : o.tipo === 'muro' ? 'Muro' : 'Edificio'} {o.h} m</button>)}
            {obst && (
              <div className="mt-2 grid grid-cols-2 gap-2 border-t pt-2" data-prueba="obstaculo-editar">
                {nCampo('X (este) m', `obstaculos.${sim.obstaculos.indexOf(obst)}.x`, obst.x, { step: 0.5 })}
                {nCampo('Y (norte) m', `obstaculos.${sim.obstaculos.indexOf(obst)}.y`, obst.y, { step: 0.5 })}
                {nCampo('Altura m', `obstaculos.${sim.obstaculos.indexOf(obst)}.h`, obst.h, { step: 0.5 })}
                {obst.tipo === 'arbol' ? <>{nCampo('Radio copa m', `obstaculos.${sim.obstaculos.indexOf(obst)}.r`, obst.r, { step: 0.2 })}{nCampo('Opacidad 0-1', `obstaculos.${sim.obstaculos.indexOf(obst)}.opac`, obst.opac ?? 0.75, { step: 0.05, min: 0, max: 1 })}</>
                  : <>{nCampo('Ancho m', `obstaculos.${sim.obstaculos.indexOf(obst)}.w`, obst.w)}{nCampo('Fondo m', `obstaculos.${sim.obstaculos.indexOf(obst)}.d`, obst.d)}{nCampo('Giro °', `obstaculos.${sim.obstaculos.indexOf(obst)}.rot`, obst.rot || 0)}</>}
                <Button size="sm" variant="outline" className="col-span-2 text-red-600" onClick={() => { cambiar((c) => { c.obstaculos = c.obstaculos.filter((x) => x.id !== sel); }); setSel(null); }}><Trash2 className="mr-1 h-4 w-4" />Quitar</Button>
              </div>
            )}
          </section>
          <section className="rounded-xl border bg-white p-3 text-xs" data-prueba="mapa-situacion">
            <h3 className="mb-2 flex items-center gap-1 font-semibold"><MapPin className="h-4 w-4" />Plano de situación</h3>
            <p className="mb-2 text-slate-500">Sube una captura del mapa (Catastro, SIGPAC o Google Maps) con la parcela marcada. Se incluye en la memoria impresa, como pide la normativa.</p>
            <input ref={entradaMapa} type="file" accept="image/*" className="hidden" onChange={subirMapa} />
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => entradaMapa.current?.click()}><ImagePlus className="mr-1 h-4 w-4" />{sim.mapa.img ? 'Cambiar imagen' : 'Subir mapa'}</Button>
              {sim.mapa.img && <Button size="sm" variant="outline" className="text-red-600" onClick={() => campo('mapa.img', '')}><Trash2 className="h-4 w-4" /></Button>}
            </div>
            {sim.mapa.img && <img src={sim.mapa.img} alt="Plano de situación" className="mt-2 max-h-48 w-full rounded border object-contain" />}
            <label className="mt-2 block">Referencia catastral<input className="w-full rounded border px-2 py-1 text-sm" value={sim.mapa.ref} onChange={(e) => campo('mapa.ref', e.target.value)} /></label>
            <label className="mt-1 block">Coordenadas UTM o dirección<input className="w-full rounded border px-2 py-1 text-sm" value={sim.mapa.coord} onChange={(e) => campo('mapa.coord', e.target.value)} /></label>
            <label className="mt-1 block">Notas<input className="w-full rounded border px-2 py-1 text-sm" value={sim.mapa.nota} onChange={(e) => campo('mapa.nota', e.target.value)} /></label>
          </section>
          <section className="rounded-xl border bg-white p-3 text-xs">
            <h3 className="mb-2 font-semibold">Datos de placas e inversor</h3>
            <div className="grid grid-cols-2 gap-2">
              {nCampo('Voc placa V', 'panel.voc', sim.panel.voc, { step: 0.1 })}{nCampo('Vmp placa V', 'panel.vmp', sim.panel.vmp, { step: 0.1 })}
              {nCampo('Isc A', 'panel.isc', sim.panel.isc, { step: 0.1 })}{nCampo('Imp A', 'panel.imp', sim.panel.imp, { step: 0.1 })}
              {nCampo('Ancho placa m', 'panel.w', sim.panel.w, { step: 0.01 })}{nCampo('Alto placa m', 'panel.h', sim.panel.h, { step: 0.01 })}
              {nCampo('Inv. Vmáx V', 'inversor.vmax', sim.inversor.vmax)}{nCampo('MPPT mín V', 'inversor.mpptMin', sim.inversor.mpptMin)}
              {nCampo('MPPT máx V', 'inversor.mpptMax', sim.inversor.mpptMax)}{nCampo('Imáx MPPT A', 'inversor.imax', sim.inversor.imax)}
              {nCampo('Nº MPPT', 'inversor.nmppt', sim.inversor.nmppt, { min: 1 })}{nCampo('T. mínima °C', 'tmin', sim.tmin)}
              {nCampo('Cable DC m', 'longitudes.dc', sim.longitudes.dc)}{nCampo('Cable AC m', 'longitudes.ac', sim.longitudes.ac)}
            </div>
          </section>
        </div>

        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border bg-white p-2">
            <div ref={caja} onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} data-prueba="plano-solar" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="px-1 pt-1 text-xs text-slate-500">Plano en planta (norte arriba). Azul claro = celda con sol, gris oscuro = celda en sombra. Las líneas naranja, amarilla y azul son la trayectoria del Sol en verano, equinoccio e invierno.</p>
          </div>
          <div className="flex gap-1 text-sm">
            {[['ahora', 'Potencia ahora'], ['anual', 'Producción anual']].map(([k, t]) => <button key={k} className={`rounded border px-3 py-1 ${ver === k ? 'bg-slate-800 text-white' : 'bg-white'}`} onClick={() => setVer(k)} data-prueba={`ver-${k}`}>{t}</button>)}
          </div>
          {ver === 'ahora' ? (
            <section className="rounded-xl border bg-white p-3 text-sm" data-prueba="potencia-ahora">
              <div className="mb-2 flex flex-wrap gap-x-6 gap-y-1">
                <span>Sol: <b>{f0(ev.az)}°</b> ({rumbo(ev.az)}) · elevación <b>{f1(ev.el)}°</b>{ev.el <= 0.5 ? ' (es de noche)' : ''}</span>
                <span>Irradiancia: <b>{f0(ev.irr.ghi)}</b> W/m²</span><span>Temp. ambiente: <b>{f0(ev.tamb)}</b> °C</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-emerald-50 p-3"><div className="text-xs text-emerald-800">Potencia entregada (CA)</div><div className="text-2xl font-bold text-emerald-900" data-prueba="pot-ca">{f0(ev.acW)} W</div></div>
                <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-600">Sin sombras sería</div><div className="text-2xl font-bold">{f0(ev.acSinSombrasW)} W</div></div>
                <div className={`rounded-lg p-3 ${perdAhora > 1 ? 'bg-red-50' : 'bg-slate-50'}`}><div className="text-xs text-slate-600">Pérdida por sombras ahora</div><div className="text-2xl font-bold" data-prueba="pot-perdida">{f0(perdAhora)} W <span className="text-base">({ev.acSinSombrasW > 0 ? f0((perdAhora / ev.acSinSombrasW) * 100) : 0} %)</span></div></div>
              </div>
              <p className="mt-2 text-xs text-slate-500">Potencia de corriente continua {f0(ev.dc)} W · placas con alguna sombra: {sombreadas} de {ev.paneles.length}{sim.optimizadores ? '' : ' · sin optimizadores, la placa más sombreada limita su cadena (los diodos de paso salvan el resto)'}.</p>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-xs"><thead><tr className="border-b text-left"><th className="py-1">Cadena</th><th>Placas</th><th>Con sombra</th><th className="text-right">Potencia DC</th></tr></thead>
                  <tbody>{ev.wCad.map((c) => { const ps = ev.paneles.filter((p) => p.cadena === c.id); const sh = ps.filter((p) => p.lit < 0.99).length; return <tr key={c.id} className="border-b"><td className="py-1">Cadena {c.id + 1}</td><td>{c.n}</td><td>{ev.el > 0.5 ? sh : 0}</td><td className="text-right font-semibold">{f0(c.w)} W</td></tr>; })}</tbody></table>
              </div>
              <div className="mt-2 flex flex-wrap gap-1" title="Potencia de cada placa">
                {ev.paneles.map((p) => <div key={p.id} className="rounded px-1.5 py-1 text-center text-[10px]" style={{ background: `hsl(${Math.round(p.lit * 120)} 55% ${p.lit < 0.99 ? 82 : 88}%)` }}>#{p.id + 1}<br /><b>{f0(p.w)} W</b></div>)}
              </div>
            </section>
          ) : (
            <section className="rounded-xl border bg-white p-3 text-sm" data-prueba="produccion-anual">
              <div className="mb-3 grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-emerald-50 p-3"><div className="text-xs text-emerald-800">Producción al año</div><div className="text-xl font-bold" data-prueba="kwh-anual">{f0(anual.kwh)} kWh</div></div>
                <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-600">Por kWp instalado</div><div className="text-xl font-bold">{f0(anual.kwhPorKwp)} kWh</div></div>
                <div className={`rounded-lg p-3 ${anual.perdidaSombrasPct > 10 ? 'bg-red-50' : 'bg-slate-50'}`}><div className="text-xs text-slate-600">Pérdida por sombras</div><div className="text-xl font-bold" data-prueba="perdida-sombras">{f1(anual.perdidaSombrasPct)} %</div></div>
                <div className={`rounded-lg p-3 ${orient.pct > 10 ? 'bg-amber-50' : 'bg-slate-50'}`}><div className="text-xs text-slate-600">Orientación e inclinación</div><div className="text-xl font-bold">{f1(orient.pct)} %</div></div>
              </div>
              {anual.avisoLayout && <p className="mb-2 rounded bg-amber-50 p-2 text-xs text-amber-800">{anual.avisoLayout}</p>}
              <svg viewBox="0 0 600 190" className="w-full" role="img" aria-label="Producción mensual">
                {anual.meses.map((m, i) => { const x = 24 + i * 47; const h1 = (m.kwhSinSombras / maxMes) * 130; const h2 = (m.kwh / maxMes) * 130; return (
                  <g key={m.mes}><rect x={x} y={150 - h1} width="18" height={h1} fill="#cbd5e1" /><rect x={x + 19} y={150 - h2} width="18" height={h2} fill="#16a34a" />
                    <text x={x + 19} y="166" textAnchor="middle" fontSize="11" fill="#333">{MESES[i]}</text><text x={x + 19} y={144 - Math.max(h1, h2)} textAnchor="middle" fontSize="9" fill="#333">{f0(m.kwh)}</text></g>); })}
                <rect x="24" y="178" width="10" height="8" fill="#cbd5e1" /><text x="38" y="186" fontSize="10">Sin sombras</text><rect x="120" y="178" width="10" height="8" fill="#16a34a" /><text x="134" y="186" fontSize="10">Con tus sombras (kWh)</text>
              </svg>
              <table className="mt-2 w-full text-xs"><tbody>{anual.desglose.map((d) => <tr key={d.k} className={`border-b ${d.k === 'final' ? 'font-bold' : ''}`}><td className="py-1">{d.t}</td><td className="text-right">{d.kwh > 0 && d.k !== 'ideal' && d.k !== 'final' ? '+' : ''}{f0(d.kwh)} kWh</td></tr>)}</tbody></table>
              <p className="mt-2 text-xs text-slate-500">Cálculo orientativo con cielo despejado y nubosidad media del clima elegido. Para un proyecto contrasta la cifra con PVGIS o con las horas de sol de tu zona.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
