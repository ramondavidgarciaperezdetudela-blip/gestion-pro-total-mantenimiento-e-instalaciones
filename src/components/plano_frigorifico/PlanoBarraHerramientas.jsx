import React, { createContext, useContext } from 'react';
import IcoHerramienta from './IconosHerramientas';

const CompactaCtx = createContext(false);

/**
 * PlanoBarraHerramientas — barra de dibujo y edición al estilo Paint.
 *
 * Tres bloques, como pide el instalador:
 *  - DIBUJO:   Seleccionar, Pared, Texto, Cota, Mano alzada y Borrador.
 *  - EDICIÓN:  Deshacer, Rehacer, Copiar, Cortar y Pegar.
 *  - CONEXIONES: Tubería, Conducto y Eléctrica.
 *
 * El estado activo de cada botón lo marca el `mode` y el `connectType` que
 * vienen de la página, así la barra es tonta: solo avisa de lo que se pulsa.
 * Las acciones de edición (deshacer/rehacer/copiar/cortar/pegar) se resuelven
 * en la página, que es quien tiene el historial y el portapapeles.
 */
export default function PlanoBarraHerramientas({
  mode, connectType, manual = false, onPick, onSala, onCamara, onCalculo,
  onUndo, onRedo, onCopy, onCut, onPaste,
  canUndo = true, canRedo = true, canCopy = false, canPaste = false, compacta = false, lineaFrigo = 'ambas',
}) {
  return (
    <CompactaCtx.Provider value={compacta}>
    <div className={`flex flex-wrap items-center ${compacta ? 'gap-1 p-1' : 'gap-1.5 p-1.5'} rounded-lg border border-border bg-card`} data-prueba="plano-herramientas">
      {/* ── DIBUJO ── */}
      <Rotulo>Dibujo</Rotulo>
      <BotonHerr activo={mode === 'select'} onClick={() => onPick({ mode: 'select' })} ico="seleccionar" label="Seleccionar" />
      <BotonHerr activo={mode === 'wall'} onClick={() => onPick({ mode: 'wall' })} ico="pared" label="Pared" />
      {onSala && (
        <BotonHerr activo={false} onClick={onSala} ico="sala" label="Sala" color="#0ea5e9" />
      )}
      {onCamara && (
        <BotonHerr activo={false} onClick={onCamara} ico="camara" label="Cámara" color="#3b82f6" />
      )}
      {onCalculo && (
        <BotonHerr activo={false} onClick={onCalculo} ico="calculo" label="Cálculo frío" color="#0891b2" dato="calculo-frio" />
      )}
      <BotonHerr activo={mode === 'text'} onClick={() => onPick({ mode: 'text' })} ico="texto" label="Texto" color="#64748b" />
      <BotonHerr activo={mode === 'cota'} onClick={() => onPick({ mode: 'cota' })} ico="cota" label="Cota" color="#64748b" />
      <BotonHerr activo={mode === 'trazo'} onClick={() => onPick({ mode: 'trazo' })} ico="mano" label="Mano alzada" color="#64748b" />
      <BotonHerr activo={mode === 'eraser'} onClick={() => onPick({ mode: 'eraser' })} ico="borrar" label="Borrar" color="#ef4444" />

      <Sep />

      {/* ── EDICIÓN ── */}
      <Rotulo>Edición</Rotulo>
      <BotonAccion onClick={onUndo} disabled={!canUndo} ico="deshacer" label="Deshacer" />
      <BotonAccion onClick={onRedo} disabled={!canRedo} ico="rehacer" label="Rehacer" />
      <BotonAccion onClick={onCopy} disabled={!canCopy} ico="copiar" label="Copiar" />
      <BotonAccion onClick={onCut} disabled={!canCopy} ico="cortar" label="Cortar" />
      <BotonAccion onClick={onPaste} disabled={!canPaste} ico="pegar" label="Pegar" />

      <Sep />

      {/* ── CONEXIONES ── */}
      <Rotulo>Conexiones</Rotulo>
      <BotonHerr activo={mode === 'connect' && connectType === 'refrigerante' && !manual && lineaFrigo === 'ambas'} dato="tuberia"
        onClick={() => onPick({ mode: 'connect', connectType: 'refrigerante', manual: false, linea: 'ambas' })} ico="tuberia" label="Tubería (alta y baja)" color="#00A0E9" />
      <BotonHerr activo={mode === 'connect' && connectType === 'refrigerante' && !manual && lineaFrigo === 'gas'} dato="linea-baja"
        onClick={() => onPick({ mode: 'connect', connectType: 'refrigerante', manual: false, linea: 'gas' })} ico="baja" label="Línea de baja (aspiración, azul)" color="#2563eb" />
      <BotonHerr activo={mode === 'connect' && connectType === 'refrigerante' && !manual && lineaFrigo === 'liquido'} dato="linea-alta"
        onClick={() => onPick({ mode: 'connect', connectType: 'refrigerante', manual: false, linea: 'liquido' })} ico="alta" label="Línea de alta (líquido, roja)" color="#dc2626" />
      <BotonHerr activo={mode === 'connect' && connectType === 'refrigerante' && manual} dato="tuberia-mano"
        onClick={() => onPick({ mode: 'connect', connectType: 'refrigerante', manual: true, linea: lineaFrigo })} ico="tuberia" manual label="Tubería a mano" color="#00A0E9" />
      <BotonHerr activo={mode === 'connect' && connectType === 'conducto' && !manual}
        onClick={() => onPick({ mode: 'connect', connectType: 'conducto', manual: false })} ico="conducto" label="Conducto" color="#10b981" />
      <BotonHerr activo={mode === 'connect' && connectType === 'conducto' && manual} dato="conducto-mano"
        onClick={() => onPick({ mode: 'connect', connectType: 'conducto', manual: true })} ico="conducto" manual label="Conducto a mano" color="#10b981" />
      <BotonHerr activo={mode === 'connect' && connectType === 'desague' && !manual} dato="desague"
        onClick={() => onPick({ mode: 'connect', connectType: 'desague', manual: false })} ico="desague" label="Desagüe" color="#0d9488" />
      <BotonHerr activo={mode === 'connect' && connectType === 'desague' && manual} dato="desague-mano"
        onClick={() => onPick({ mode: 'connect', connectType: 'desague', manual: true })} ico="desague" manual label="Desagüe a mano" color="#0d9488" />
      <BotonHerr activo={mode === 'connect' && connectType === 'electrica' && !manual}
        onClick={() => onPick({ mode: 'connect', connectType: 'electrica', manual: false })} ico="electrica" label="Eléctrica" color="#F5821F" />
      <BotonHerr activo={mode === 'connect' && connectType === 'electrica' && manual} dato="cable-mano"
        onClick={() => onPick({ mode: 'connect', connectType: 'electrica', manual: true })} ico="electrica" manual label="Cable a mano" color="#F5821F" />
      {[['agua_fria', 'Agua fría', '#2563eb'], ['acs', 'ACS', '#dc2626'], ['calefaccion', 'Calefacción', '#ea580c'], ['gas', 'Gas', '#ca8a04'], ['solar_ida', 'Solar ida', '#dc2626'], ['solar_retorno', 'Solar retorno', '#2563eb'], ['retorno_acs', 'Retorno ACS', '#f97316']].map(([t, et, c]) => (
        <BotonHerr key={t} activo={mode === 'connect' && connectType === t} dato={`linea-${t}`}
          onClick={() => onPick({ mode: 'connect', connectType: t, manual: mode === 'connect' && connectType === t ? !manual : false })} ico={t} manual={mode === 'connect' && connectType === t && manual} label={mode === 'connect' && connectType === t && manual ? `${et} a mano` : et} color={c} />
      ))}
    </div>
    </CompactaCtx.Provider>
  );
}

function Rotulo({ children }) {
  const compacta = useContext(CompactaCtx);
  if (compacta) return null;
  return <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mr-1">{children}</span>;
}

function Sep() {
  return <div className="w-px h-7 bg-border mx-0.5" />;
}

function BotonHerr({ activo, onClick, icon: Icon, ico, manual, label, color, dato }) {
  const compacta = useContext(CompactaCtx);
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      data-prueba={dato}
      className={`flex items-center gap-1.5 rounded-md border text-[11px] transition-all hover:bg-muted ${compacta ? 'px-1 py-0.5' : 'px-2 py-1'}`}
      style={{
        borderColor: activo ? (color || 'hsl(var(--primary))') : 'hsl(var(--border))',
        background: activo ? (color ? color + '22' : 'hsl(var(--primary) / 0.15)') : 'transparent',
        color: activo ? (color || 'hsl(var(--primary))') : 'hsl(var(--foreground))',
        fontWeight: activo ? 700 : 500,
        boxShadow: activo ? `0 0 0 1px ${color || 'hsl(var(--primary))'}` : undefined,
      }}
    >
      {ico ? <IcoHerramienta id={ico} size={compacta ? 30 : 28} manual={manual} /> : Icon && <Icon className="w-4 h-4" />} {(!compacta || activo) && label}
    </button>
  );
}

function BotonAccion({ onClick, disabled, icon: Icon, ico, label }) {
  const compacta = useContext(CompactaCtx);
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={`flex items-center gap-1.5 rounded-md border border-border text-[11px] transition-all hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent ${compacta ? 'px-1 py-0.5' : 'px-2 py-1'}`}
    >
      {ico ? <IcoHerramienta id={ico} size={compacta ? 30 : 28} /> : Icon && <Icon className="w-4 h-4" />} {!compacta && label}
    </button>
  );
}
