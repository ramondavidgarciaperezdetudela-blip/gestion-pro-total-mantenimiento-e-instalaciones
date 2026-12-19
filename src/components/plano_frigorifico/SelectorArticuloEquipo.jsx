import React, { useMemo, useState } from 'react';
import { PackageSearch, X } from 'lucide-react';
import { buscarIndexado, proveedoresDelIndice } from '@/lib/buscarArticulos';
import { candidatosPara, datosDeArticulo } from '@/lib/planoRecomendar';

const eur = (n) => `${(Number(n) || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

/**
 * Proveedor y artículo de UN equipo del plano. Se elige el proveedor de este equipo
 * (no el del plano entero) y el artículo de su tarifa: referencia, marca y precio
 * pasan al equipo, a la hoja de materiales y al presupuesto.
 */
export default function SelectorArticuloEquipo({ element, indice = [], onUpdate }) {
  const datos = element.datos || {};
  const [proveedor, setProveedor] = useState(datos.proveedor || '');
  const [texto, setTexto] = useState('');
  const proveedores = useMemo(() => proveedoresDelIndice(indice).map((p) => p.nombre), [indice]);
  const tipo = element.type || element.id;
  const lista = useMemo(() => {
    if (!indice.length) return [];
    if (texto.trim().length >= 2) return buscarIndexado(indice, texto, { proveedor, max: 8 }).items.filter((a) => a.precio > 0);
    return candidatosPara(indice, { tipo, kw: Number(datos.potencia_necesaria_kw) || 0 }, { proveedor, max: 6 });
  }, [indice, texto, proveedor, tipo, datos.potencia_necesaria_kw]);

  const elegir = (a) => onUpdate({
    datos: { ...datos, ...datosDeArticulo(a) },
    ...(a.marca ? { brand: a.marca } : {}), model: a.ref || a.nombre,
  });
  const quitar = () => {
    const { referencia: _r, codigo: _c, marca: _m, proveedor: _p, precio_proveedor: _pp, ...resto } = datos;
    onUpdate({ datos: resto });
  };

  return (
    <div className="rounded-md border border-border p-2 text-xs" data-prueba="selector-articulo-equipo">
      <div className="mb-1 flex items-center gap-1.5 font-semibold"><PackageSearch className="h-3.5 w-3.5 text-cyan-600" />Proveedor y precio de este equipo</div>
      {datos.referencia ? (
        <div className="mb-1.5 flex items-start gap-1.5 rounded bg-cyan-500/10 p-1.5" data-prueba="articulo-elegido">
          <div className="flex-1"><b>{datos.referencia}</b><div className="text-muted-foreground">{[datos.marca, datos.proveedor, datos.codigo && `cód. ${datos.codigo}`].filter(Boolean).join(' · ')}</div></div>
          <b className="tabular-nums">{eur(datos.precio_proveedor)}</b>
          <button type="button" onClick={quitar} className="rounded p-0.5 hover:bg-muted" aria-label="Quitar artículo" title="Quitar y usar el proveedor general del plano"><X className="h-3.5 w-3.5" /></button>
        </div>
      ) : <p className="mb-1.5 text-muted-foreground">Sin artículo: se usa el proveedor general del plano o el precio de fábrica.</p>}
      {indice.length ? (
        <>
          <select value={proveedor} onChange={(e) => setProveedor(e.target.value)} data-prueba="proveedor-equipo" className="mb-1 w-full rounded-md border border-border bg-input px-2 py-1 text-xs">
            <option value="">Cualquier proveedor</option>
            {proveedores.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar otra referencia o nombre…" data-prueba="buscar-articulo-equipo" className="mb-1 w-full rounded-md border border-border bg-input px-2 py-1 text-xs" />
          <div className="flex max-h-48 flex-col gap-1 overflow-y-auto">
            {lista.map((a) => (
              <button key={`${a.proveedor}|${a.ref}|${a.nombre}`} type="button" onClick={() => elegir(a)} data-prueba="articulo-candidato" className="rounded border border-border px-1.5 py-1 text-left hover:bg-muted">
                <span className="font-medium">{a.nombre}</span> <span className="float-right font-semibold tabular-nums">{eur(a.precio)}</span>
                <span className="block text-[10px] text-muted-foreground">{[a.marca, a.proveedor, a.ref].filter(Boolean).join(' · ')}</span>
              </button>))}
            {!lista.length && <p className="text-muted-foreground">Nada parecido en las tarifas{proveedor ? ` de ${proveedor}` : ''}. Escribe parte del nombre para buscar.</p>}
          </div>
        </>
      ) : <p className="text-muted-foreground">No hay tarifas cargadas. Sube la de tu proveedor desde Proveedores.</p>}
    </div>
  );
}
