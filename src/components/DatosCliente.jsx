import React from 'react';
import { User } from 'lucide-react';
import { filasCliente } from '@/lib/datosCliente';

/** Ficha del cliente en pantalla con todos sus datos (se imprime con el resto). */
export default function DatosCliente({ cliente, titulo = 'Datos del cliente', className = '' }) {
  const filas = filasCliente(cliente);
  if (!filas.length) return null;
  return (
    <div className={`rounded-lg border border-sky-200 bg-sky-50 p-3 ${className}`} data-prueba="datos-cliente">
      <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-sky-800"><User className="h-4 w-4" />{titulo}</p>
      <div className="grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
        {filas.map(([k, v]) => (
          <p key={k}><span className="text-gray-500">{k}:</span> <strong className="text-gray-900">{v}</strong></p>
        ))}
      </div>
    </div>
  );
}

/**
 * Igual, pero a partir del identificador del cliente: busca su ficha completa.
 * Mientras llega (o si no hay conexión) enseña al menos el nombre.
 */
export function DatosClienteId({ id, nombre = '', titulo, className }) {
  const [ficha, setFicha] = React.useState(null);
  React.useEffect(() => {
    let vivo = true;
    setFicha(null);
    if (!id) return undefined;
    import('@/api/base44Client').then(({ base44 }) => base44.entities.Contact.filter({ id }))
      .then((r) => { if (vivo) setFicha(Array.isArray(r) ? r[0] : r?.items?.[0] || null); })
      .catch(() => { /* sin ficha: se queda el nombre */ });
    return () => { vivo = false; };
  }, [id]);
  const c = ficha || (nombre ? { contact_name: nombre } : null);
  return <DatosCliente cliente={c} titulo={titulo} className={className} />;
}
