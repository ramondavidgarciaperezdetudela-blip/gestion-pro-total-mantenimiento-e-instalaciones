import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalculoCamara, Panel } from '@/componentes/tema';
import { base44 } from '@/api/base44Client';
import BuscadorCliente from '@/components/BuscadorCliente';
import { DatosClienteId } from '@/components/DatosCliente';

/**
 * Cálculo de cámaras frigoríficas (método por componentes con entalpía real
 * del aire) con el selector de equipo. Los valores de renovaciones, calor de
 * respiración y el catálogo de equipos son de ejemplo hasta cargar las tablas
 * del fabricante que se use.
 */
export default function CalculoCamaraGPT() {
  const [contactos, setContactos] = useState([]);
  const [clienteId, setClienteId] = useState('');
  useEffect(() => {
    let vivo = true;
    Promise.resolve(base44.entities.Contact.list()).then((r) => { if (vivo) setContactos(Array.isArray(r) ? r : r?.items || []); }).catch(() => {});
    return () => { vivo = false; };
  }, []);
  const cliente = contactos.find((c) => c.id === clienteId);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Panel titulo="Cálculo de cámaras frigoríficas" variante="fuerte" tapa>
        <p className="gpt-secundario" style={{ margin: 0, fontSize: 14 }}>
          Rellena el recinto, las temperaturas y el producto: se calcula la carga por partidas y se propone el equipo.
          Para ver el recinto en tres dimensiones, abre el <Link to="/Visor3DGPT">visor 3D</Link>.
        </p>
      </Panel>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 560 }}>
        <BuscadorCliente contacts={contactos} value={clienteId} onValueChange={setClienteId} placeholder="Vincular a cliente" />
        <DatosClienteId id={clienteId} nombre={cliente ? `${cliente.name || ''} ${cliente.surname || ''}`.trim() : ''} />
      </div>
      <CalculoCamara />
    </div>
  );
}
