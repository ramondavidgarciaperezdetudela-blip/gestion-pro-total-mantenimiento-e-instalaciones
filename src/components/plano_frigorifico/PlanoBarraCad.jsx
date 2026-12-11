import React, { useState } from 'react';
import {
  Slash, Spline, RectangleHorizontal, Circle, Waypoints, Ruler, Move, CopyPlus, RotateCw, FlipHorizontal2,
  Grid3x3, Scaling, ArrowLeftRight, Trash2, FileDown, Magnet,
} from 'lucide-react';
import { CAPAS } from '@/lib/planoFrigorificoCatalogo';

/**
 * PlanoBarraCad — herramientas de dibujo y edición tipo AutoCAD para el plano:
 *  - DIBUJAR: línea, polilínea, rectángulo, arco y círculo (con imán a extremo, medio, centro,
 *    intersección y perpendicular), en la capa elegida.
 *  - EDITAR la selección: medir, mover, copiar, girar, simetría, escalar y matriz.
 *  - ACOTAR: cotas automáticas de todo el plano (o quitarlas) y exportar a DXF a escala real.
 */
const CAPA_A_CAT = { frio: 'refrigeracion', ventilacion: 'ventilacion', electrico: 'electrico', seguridad: 'seguridad', estructura: 'estructura' };
export const catDeCapa = (capa) => CAPA_A_CAT[capa] || 'estructura';

const FORM = {
  mover: { titulo: 'Mover', campos: [['dx_m', 'Desplazar X (m)', '1'], ['dy_m', 'Desplazar Y (m)', '0']] },
  copiar: { titulo: 'Copiar', campos: [['dx_m', 'Separación X (m)', '1'], ['dy_m', 'Separación Y (m)', '0']] },
  girar: { titulo: 'Girar', campos: [['grados', 'Grados (horario)', '90']], copiar: true },
  simetria: { titulo: 'Simetría', eje: true, campos: [['distancia_m', 'Distancia al eje (m)', '1']], copiar: true },
  escalar: { titulo: 'Escalar', campos: [['factor', 'Factor (2 = doble)', '2']] },
  matriz: { titulo: 'Matriz', campos: [['filas', 'Filas', '2'], ['columnas', 'Columnas', '3'], ['dx_m', 'Separación X (m)', '1'], ['dy_m', 'Separación Y (m)', '1']] },
  matriz_polar: { titulo: 'Matriz polar', campos: [['n', 'Copias en total', '6'], ['total', 'Ángulo total (°)', '360'], ['radio_m', 'Radio al centro (m)', '1']] },
};

export default function PlanoBarraCad({
  mode, onPick, capaCad, setCapaCad, orto, setOrto, haySeleccion, onEditar, onAcotar, onQuitarCotas, onExportar, hayCotasAuto,
}) {
  const [abierto, setAbierto] = useState(null);
  const [vals, setVals] = useState({});
  const [eje, setEje] = useState('vertical');
  const [copiar, setCopiar] = useState(true);

  const abrir = (k) => {
    const f = FORM[k];
    setVals(Object.fromEntries(f.campos.map(([id, , d]) => [id, d])));
    setCopiar(k === 'simetria');
    setAbierto(abierto === k ? null : k);
  };
  const aplicar = () => {
    onEditar(abierto, { ...vals, eje, copiar });
    setAbierto(null);
  };
  const form = abierto ? FORM[abierto] : null;

  return (
    <div className="rounded-lg border border-border bg-card p-1.5 space-y-1.5" data-prueba="barra-cad">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mr-1">CAD</span>
        <B activo={mode === 'linea'} onClick={() => onPick({ mode: 'linea' })} icon={Slash} label="Línea" dato="cad-linea" />
        <B activo={mode === 'polilinea'} onClick={() => onPick({ mode: 'polilinea' })} icon={Waypoints} label="Polilínea" dato="cad-polilinea" />
        <B activo={mode === 'rect'} onClick={() => onPick({ mode: 'rect' })} icon={RectangleHorizontal} label="Rectángulo" dato="cad-rect" />
        <B activo={mode === 'arco'} onClick={() => onPick({ mode: 'arco' })} icon={Spline} label="Arco" dato="cad-arco" />
        <B activo={mode === 'circulo'} onClick={() => onPick({ mode: 'circulo' })} icon={Circle} label="Círculo" dato="cad-circulo" />
        <label className="flex items-center gap-1 text-[11px]" title="Capa en la que se dibuja">
          Capa
          <select value={capaCad} onChange={(e) => setCapaCad(e.target.value)} className="rounded-md border border-border bg-input px-1.5 py-1 text-[11px]" data-prueba="cad-capa">
            {CAPAS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setOrto(!orto)} data-prueba="cad-orto" title="Ángulos de 45° (también con la tecla Mayús)"
          className={`flex items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] ${orto ? 'border-primary bg-primary/15 font-bold text-primary' : 'border-border'}`}>
          <Magnet className="h-4 w-4" /> Orto {orto ? 'ON' : 'OFF'}
        </button>
        <span className="mx-0.5 h-7 w-px bg-border" />
        <B activo={mode === 'medir'} onClick={() => onPick({ mode: 'medir' })} icon={Ruler} label="Medir" dato="cad-medir" />
        <A onClick={() => abrir('mover')} on={abierto === 'mover'} disabled={!haySeleccion} icon={Move} label="Mover" dato="cad-mover" />
        <A onClick={() => abrir('copiar')} on={abierto === 'copiar'} disabled={!haySeleccion} icon={CopyPlus} label="Copiar" dato="cad-copiar" />
        <A onClick={() => abrir('girar')} on={abierto === 'girar'} disabled={!haySeleccion} icon={RotateCw} label="Girar" dato="cad-girar" />
        <A onClick={() => abrir('simetria')} on={abierto === 'simetria'} disabled={!haySeleccion} icon={FlipHorizontal2} label="Simetría" dato="cad-simetria" />
        <A onClick={() => abrir('escalar')} on={abierto === 'escalar'} disabled={!haySeleccion} icon={Scaling} label="Escalar" dato="cad-escalar" />
        <A onClick={() => abrir('matriz')} on={abierto === 'matriz'} disabled={!haySeleccion} icon={Grid3x3} label="Matriz" dato="cad-matriz" />
        <A onClick={() => abrir('matriz_polar')} on={abierto === 'matriz_polar'} disabled={!haySeleccion} icon={Circle} label="Matriz polar" dato="cad-matriz-polar" />
        <span className="mx-0.5 h-7 w-px bg-border" />
        <A onClick={onAcotar} icon={ArrowLeftRight} label="Acotar todo" dato="cad-acotar" />
        {hayCotasAuto && <A onClick={onQuitarCotas} icon={Trash2} label="Quitar cotas auto" dato="cad-quitar-cotas" />}
        <A onClick={onExportar} icon={FileDown} label="Exportar DXF a escala" dato="cad-exportar" />
      </div>
      {form && (
        <div className="flex flex-wrap items-end gap-2 rounded-md border border-dashed border-border p-2" data-prueba="cad-form">
          <span className="text-[11px] font-bold">{form.titulo}</span>
          {form.eje && (
            <label className="text-[10px] text-muted-foreground">Eje
              <select value={eje} onChange={(e) => setEje(e.target.value)} className="ml-1 rounded-md border border-border bg-input px-1.5 py-1 text-[11px]" data-prueba="cad-eje">
                <option value="vertical">Vertical (espejo izq./der.)</option>
                <option value="horizontal">Horizontal (espejo arriba/abajo)</option>
              </select>
            </label>
          )}
          {form.campos.map(([id, etiqueta]) => (
            <label key={id} className="text-[10px] text-muted-foreground">{etiqueta}
              <input value={vals[id] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [id]: e.target.value }))} inputMode="decimal" data-prueba={`cad-campo-${id}`}
                className="ml-1 w-20 rounded-md border border-border bg-input px-1.5 py-1 text-[11px] text-foreground" />
            </label>
          ))}
          {form.copiar && (
            <label className="flex items-center gap-1 text-[11px]"><input type="checkbox" checked={copiar} onChange={(e) => setCopiar(e.target.checked)} /> Conservar el original (copia)</label>
          )}
          <button type="button" onClick={aplicar} data-prueba="cad-aplicar" className="rounded-md bg-primary px-3 py-1.5 text-[11px] font-bold text-primary-foreground">Aplicar</button>
          <button type="button" onClick={() => setAbierto(null)} className="rounded-md border border-border px-2 py-1.5 text-[11px]">Cancelar</button>
        </div>
      )}
    </div>
  );
}

function B({ activo, onClick, icon: Icon, label, dato }) {
  return (
    <button type="button" onClick={onClick} title={label} data-prueba={dato}
      className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] transition-all ${activo ? 'border-primary bg-primary/15 font-bold text-primary' : 'border-border font-medium'}`}>
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}
function A({ onClick, disabled, on, icon: Icon, label, dato }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={disabled ? `${label} (selecciona algo primero)` : label} data-prueba={dato}
      className={`flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] transition-all hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent ${on ? 'border-primary bg-primary/10' : 'border-border'}`}>
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}
