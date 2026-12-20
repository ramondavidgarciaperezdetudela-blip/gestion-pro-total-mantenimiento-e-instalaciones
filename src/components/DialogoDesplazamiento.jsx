import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Car, Loader2, Lightbulb, Settings2 } from 'lucide-react';
import { configDesplazamiento, distanciaPorCarretera, asesorarDias, calcularDesplazamiento, guardarConfigDesplazamiento } from '@/lib/desplazamiento';

const eur = (n) => `${(Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const aNum = (t) => { const n = parseFloat(String(t).replace(',', '.')); return Number.isFinite(n) ? n : 0; };

/**
 * Pide el sitio y los días mínimos, calcula los kilómetros por carretera desde la base,
 * aconseja los días a facturar de desplazamiento, dietas y alojamiento, y devuelve las líneas
 * para el documento.
 */
export default function DialogoDesplazamiento({ open, onClose, config, direccion = '', horasTrabajo = 0, inicial = null, onAplicar, onConfigGuardada }) {
  const cfg = useMemo(() => configDesplazamiento(config), [config]);
  const [destino, setDestino] = useState('');
  const [km, setKm] = useState('');
  const [minutos, setMinutos] = useState(0);
  const [estado, setEstado] = useState({ cargando: false, aviso: '', estimada: false });
  const [diasMin, setDiasMin] = useState('1');
  const [horas, setHoras] = useState('');
  const [tecnicos, setTecnicos] = useState('1');
  const [manual, setManual] = useState({});     // lo que el usuario ha cambiado a mano sobre la recomendación
  const [dias, setDias] = useState('1'), [diasDieta, setDiasDieta] = useState('0'), [noches, setNoches] = useState('0');
  const consulta = useRef(0);
  const [origenDir, setOrigenDir] = useState('cliente'); // 'cliente' = la dirección guardada en la ficha; 'otra' = otro sitio (obra)
  const [ajustes, setAjustes] = useState(null);          // copia editable de los precios mientras el panel está abierto
  const [guardando, setGuardando] = useState(false);

  // Al abrir: se parte de lo guardado en el documento o de la dirección del cliente.
  useEffect(() => {
    if (!open) return;
    setDestino(inicial?.destino || direccion || '');
    setOrigenDir(inicial?.destino && inicial.destino !== direccion ? 'otra' : 'cliente');
    setAjustes(null);
    setKm(inicial?.kmIda != null ? String(inicial.kmIda) : '');
    setMinutos(inicial?.minutosIda || 0);
    setDiasMin(String(inicial?.diasMinimos ?? 1));
    setHoras(String(inicial?.horasTrabajo ?? (horasTrabajo || '')));
    setTecnicos(String(inicial?.tecnicos ?? cfg.tecnicos ?? 1));
    setManual({});
    setEstado({ cargando: false, aviso: '', estimada: false });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const buscar = async (d = destino) => {
    const n = ++consulta.current;
    setEstado({ cargando: true, aviso: '', estimada: false });
    const r = await distanciaPorCarretera(d, cfg);
    if (n !== consulta.current) return;
    if (!r.ok) { setEstado({ cargando: false, aviso: r.motivo, estimada: false }); return; }
    setKm(String(r.km)); setMinutos(r.minutos); setManual({});
    setEstado({ cargando: false, estimada: r.estimada, aviso: r.estimada ? 'No he podido trazar la ruta: es una estimación en línea recta. Revisa los km.' : (r.aproximada ? 'La calle no se ha localizado, se ha medido hasta la población. Revisa los km.' : '') });
  };
  // Se mide solo al abrir si hay dirección y todavía no hay km guardados.
  useEffect(() => { if (open && !inicial?.kmIda && (inicial?.destino || direccion)) buscar(inicial?.destino || direccion); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const consejo = useMemo(() => asesorarDias({ kmIda: aNum(km), minutosIda: minutos, horasTrabajo: aNum(horas), diasMinimos: aNum(diasMin) || 1, tecnicos: aNum(tecnicos) || 1 }, cfg), [km, minutos, horas, diasMin, tecnicos, cfg]);
  useEffect(() => { // lo recomendado se pone solo, salvo lo que hayas tocado
    if (!manual.dias) setDias(String(consejo.dias));
    if (!manual.dieta) setDiasDieta(String(consejo.diasDieta));
    if (!manual.noches) setNoches(String(consejo.noches));
  }, [consejo, manual]);

  const calc = useMemo(() => calcularDesplazamiento({ kmIda: aNum(km), dias: aNum(dias), diasDieta: aNum(diasDieta), noches: aNum(noches), tecnicos: aNum(tecnicos) || 1, destino }, cfg), [km, dias, diasDieta, noches, tecnicos, destino, cfg]);
  if (!open) return null;

  const aplicar = () => {
    onAplicar?.({ ...calc, datos: { destino, kmIda: aNum(km), minutosIda: minutos, diasMinimos: aNum(diasMin) || 1, horasTrabajo: aNum(horas), tecnicos: aNum(tecnicos) || 1, dias: aNum(dias), diasDieta: aNum(diasDieta), noches: aNum(noches) } });
    onClose();
  };
  const campo = (etiqueta, valor, set, props = {}) => (
    <label className="flex flex-col gap-0.5 text-[11px] text-gray-500">{etiqueta}
      <input inputMode="decimal" className="h-8 rounded-md border border-gray-300 px-2 text-sm text-gray-900" value={valor} onChange={(e) => set(e.target.value)} {...props} />
    </label>
  );
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto" data-prueba="dialogo-desplazamiento">
        <DialogHeader><DialogTitle className="flex items-center gap-2 text-sm"><Car className="h-5 w-5 text-teal-600" />Desplazamiento, dietas y alojamiento</DialogTitle></DialogHeader>
        <p className="mb-2 text-[11px] text-gray-500">Desde {cfg.origen.split(',')[0]}: los primeros {cfg.km_franquicia} km no se cobran; después, {String(cfg.precio_km).replace('.', ',')} €/km {cfg.ida_vuelta === false ? 'solo de ida' : 'contando ida y vuelta'}.</p>
        <div className="mb-1 flex flex-wrap gap-3 text-xs text-gray-700" role="radiogroup" aria-label="Dónde se va">
          <label className={`flex items-center gap-1 ${direccion ? '' : 'opacity-50'}`}>
            <input type="radio" name="desp-origen" checked={origenDir === 'cliente'} disabled={!direccion} data-prueba="desp-dir-cliente"
              onChange={() => { setOrigenDir('cliente'); setDestino(direccion); if (direccion) buscar(direccion); }} />
            Dirección del cliente{direccion ? ` (${direccion.length > 38 ? `${direccion.slice(0, 38)}...` : direccion})` : ' (sin dirección guardada)'}
          </label>
          <label className="flex items-center gap-1">
            <input type="radio" name="desp-origen" checked={origenDir === 'otra'} data-prueba="desp-dir-otra"
              onChange={() => { setOrigenDir('otra'); setDestino(''); setKm(''); }} />
            Otra dirección (obra o instalación distinta)
          </label>
        </div>
        <label className="mb-2 flex flex-col gap-0.5 text-[11px] text-gray-500">Dirección del sitio a ir
          <span className="flex gap-1"><input className="h-8 flex-1 rounded-md border border-gray-300 px-2 text-sm text-gray-900" value={destino} onChange={(e) => { setDestino(e.target.value); if (direccion && e.target.value.trim() !== direccion.trim()) setOrigenDir('otra'); }} placeholder="Calle, población, código postal" data-prueba="desp-destino" />
            <button type="button" onClick={() => buscar()} disabled={estado.cargando} className="rounded-md bg-teal-600 px-3 text-xs text-white disabled:opacity-50" data-prueba="desp-medir">{estado.cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Medir'}</button></span>
        </label>
        {estado.aviso && <p className="mb-2 rounded border border-amber-300 bg-amber-50 p-1.5 text-[11px] text-amber-800">{estado.aviso}</p>}
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {campo('Km solo de ida', km, setKm, { 'data-prueba': 'desp-km' })}
          {campo('Días mínimos que hay que ir', diasMin, setDiasMin, { 'data-prueba': 'desp-dias-min' })}
          {campo('Horas de trabajo (total)', horas, setHoras, { 'data-prueba': 'desp-horas', placeholder: 'sin saber: vacío' })}
          {campo('Técnicos', tecnicos, setTecnicos)}
        </div>
        <div className="mb-3 rounded-lg border border-teal-300 bg-teal-50 p-2" data-prueba="desp-asesor">
          <p className="mb-1 flex items-center gap-1 text-xs font-bold text-teal-800"><Lightbulb className="h-4 w-4" />El asesor recomienda: {consejo.dias} día{consejo.dias > 1 ? 's' : ''} de desplazamiento, {consejo.diasDieta} de dietas{consejo.noches ? `, ${consejo.noches} noche${consejo.noches > 1 ? 's' : ''} de alojamiento` : ''}</p>
          <ul className="list-disc pl-4 text-[11px] text-teal-900">{consejo.razones.map((r, i) => <li key={i}>{r}</li>)}</ul>
        </div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {campo('Días a facturar desplazamiento', dias, (v) => { setDias(v); setManual((m) => ({ ...m, dias: true })); }, { 'data-prueba': 'desp-dias' })}
          {campo('Días a facturar dietas', diasDieta, (v) => { setDiasDieta(v); setManual((m) => ({ ...m, dieta: true })); }, { 'data-prueba': 'desp-dias-dieta' })}
          {campo('Noches de alojamiento', noches, (v) => { setNoches(v); setManual((m) => ({ ...m, noches: true })); })}
        </div>
        <table className="mb-3 w-full text-xs" data-prueba="desp-resumen"><tbody>
          <tr><td>Desplazamiento: {calc.kmDia} km al día x {aNum(dias)} día(s) = {calc.kmTotal} km x {String(cfg.precio_km).replace('.', ',')} €</td><td className="text-right font-semibold">{eur(calc.importeDesplazamiento)}</td></tr>
          <tr><td>Dietas</td><td className="text-right font-semibold">{eur(calc.importeDietas)}</td></tr>
          <tr><td>Alojamiento</td><td className="text-right font-semibold">{eur(calc.importeAlojamiento)}</td></tr>
          <tr className="border-t"><td className="pt-1 font-bold">Total</td><td className="pt-1 text-right font-bold" data-prueba="desp-total">{eur(calc.total)}</td></tr>
        </tbody></table>
        <div className="mt-3 rounded-md border border-gray-200">
          <button type="button" onClick={() => setAjustes((a) => (a ? null : { precio_km: cfg.precio_km, km_franquicia: cfg.km_franquicia, dieta_precio: cfg.dieta_precio, alojamiento_precio: cfg.alojamiento_precio, dieta_km_min: cfg.dieta_km_min, alojamiento_km_min: cfg.alojamiento_km_min }))}
            className="flex w-full items-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-gray-700" data-prueba="desp-ajustes"><Settings2 className="h-3.5 w-3.5" />Ajustar precios (km extra, dietas y alojamiento)</button>
          {ajustes && (
            <div className="space-y-2 border-t border-gray-200 p-2" data-prueba="desp-ajustes-panel">
              <div className="grid grid-cols-2 gap-2">
                {[['precio_km', 'Precio por km (EUR)'], ['km_franquicia', 'Km sin cobrar (ida)'], ['dieta_precio', 'Dieta por persona y día (EUR)'], ['alojamiento_precio', 'Alojamiento por noche (EUR)'], ['dieta_km_min', 'Dieta desde (km ida)'], ['alojamiento_km_min', 'Alojamiento desde (km ida)']].map(([k, et]) => (
                  <label key={k} className="flex flex-col gap-0.5 text-[11px] text-gray-500">{et}
                    <input inputMode="decimal" className="h-8 rounded-md border border-gray-300 px-2 text-sm text-gray-900" value={ajustes[k]} data-prueba={`desp-aj-${k}`}
                      onChange={(e) => setAjustes((a) => ({ ...a, [k]: e.target.value }))} />
                  </label>
                ))}
              </div>
              <button type="button" disabled={guardando} data-prueba="desp-ajustes-guardar" className="rounded-md bg-gray-800 px-3 py-1.5 text-xs text-white disabled:opacity-50"
                onClick={async () => {
                  setGuardando(true);
                  const nueva = { ...cfg, ...Object.fromEntries(Object.entries(ajustes).map(([k, v]) => [k, Math.max(0, aNum(v))])) };
                  const r = await guardarConfigDesplazamiento(nueva);
                  setGuardando(false);
                  if (r.ok) { onConfigGuardada?.(nueva); setAjustes(null); } else setEstado((e) => ({ ...e, aviso: `No se pudieron guardar los precios (${r.motivo}).` }));
                }}>{guardando ? 'Guardando...' : 'Guardar precios para todos los documentos'}</button>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2">
          {inicial && <button className="mr-auto rounded-md border border-red-300 px-3 py-1.5 text-xs text-red-600" onClick={() => { onAplicar?.({ lineas: [], quitar: true, datos: null }); onClose(); }}>Quitar del documento</button>}
          <button className="rounded-md border border-gray-300 px-3 py-1.5 text-sm" onClick={onClose}>Ahora no</button>
          <button className="rounded-md bg-teal-600 px-3 py-1.5 text-sm text-white" onClick={aplicar} data-prueba="desp-aplicar">Añadir al documento</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
