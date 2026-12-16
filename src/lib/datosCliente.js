/**
 * datosCliente.js — Los datos COMPLETOS del cliente para pantalla y documentos.
 * Antes los cálculos y los PDF enseñaban solo el nombre.
 */
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Nombre a mostrar: persona y empresa. */
export function nombreCliente(c) {
  if (!c) return '';
  const persona = `${c.name || ''} ${c.surname || ''}`.trim();
  if (persona && c.company_name && persona.toLowerCase() !== String(c.company_name).toLowerCase()) return `${persona} (${c.company_name})`;
  return persona || c.company_name || c.contact_name || '';
}

/**
 * Filas «Etiqueta: valor» con todo lo que haya en la ficha (lo vacío no sale).
 * `c` puede ser el cliente de la ficha o, si solo se tiene el nombre, un objeto { contact_name }.
 */
export function filasCliente(c) {
  if (!c) return [];
  const dir = [c.address, c.postal_code, c.city, c.province].filter(Boolean).join(', ');
  const filas = [
    ['Cliente', nombreCliente(c)],
    ['NIF / CIF', c.nif || c.cif || c.tax_id],
    ['Dirección', dir],
    ['Teléfono', c.phone],
    ['Móvil', c.mobile],
    ['Correo', c.email],
    ['Persona de contacto', c.contact_person],
    ['Dirección de la instalación', c.installation_address || c.service_address],
  ];
  return filas.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
}

/** Bloque HTML para informes (PDF / impresión). */
export function htmlDatosCliente(c, titulo = 'Datos del cliente') {
  const f = filasCliente(c);
  if (!f.length) return '';
  return `<div class="section bloque" data-cliente style="margin-top:12px;padding:10px;background:#f8fafc;border-left:4px solid #0ea5e9;border-radius:4px">
    <div class="section-title" style="font-weight:700;font-size:12px;color:#0369a1;margin-bottom:6px">${esc(titulo)}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:11px">
      ${f.map(([k, v]) => `<div><span style="color:#64748b">${esc(k)}:</span> <b>${esc(v)}</b></div>`).join('')}
    </div></div>`;
}
