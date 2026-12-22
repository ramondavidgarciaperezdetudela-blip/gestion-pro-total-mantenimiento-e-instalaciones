// Datos de los textos legales sacados de la ficha de la empresa (Configuración > Datos empresa).
// Las páginas de public/legal/ no tienen acceso a la base de datos: el programa deja aquí una copia
// SOLO de los datos que se publican (nunca IBAN, contraseñas de correo ni técnicos) y ellas la leen.
export const CLAVE_DATOS_LEGALES = 'gpt_datos_legales_v1';

const limpio = (v) => String(v ?? '').trim();

export function construirDatosLegales(empresa) {
  const e = empresa || {};
  const x = e.legal_config || {};
  const localidad = [limpio(e.postal_code), limpio(e.city)].filter(Boolean).join(' ');
  const provincia = limpio(e.province) && limpio(e.province).toLowerCase() !== limpio(e.city).toLowerCase() ? `(${limpio(e.province)})` : '';
  const email = limpio(e.email);
  return {
    nombre: limpio(e.company_name),
    nif: limpio(e.nif).toUpperCase(),
    domicilio: [limpio(e.address), [localidad, provincia].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    email,
    email_privacidad: limpio(x.email_privacidad) || email,
    telefono: limpio(e.phone),
    web: limpio(e.website),
    registro: limpio(x.registro_mercantil),
    dpd: limpio(x.dpd),
    tribunales: limpio(x.ciudad_tribunales) || limpio(e.city),
    pasarela: limpio(x.pasarela_pago),
    alojamiento: limpio(x.proveedor_alojamiento),
    encargo: limpio(x.encargo_url),
    // Términos y EULA: el titular es el autor del programa, no la empresa que lo usa; solo salen si se escriben.
    titular_nombre: limpio(x.titular_nombre),
    titular_nif: limpio(x.titular_nif).toUpperCase(),
    titular_domicilio: limpio(x.titular_domicilio),
  };
}

export const huellaLegal = (datos) => JSON.stringify(Object.entries(datos).filter(([k]) => k !== 'fecha'));

export const hoyEs = (d = new Date()) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** La fecha de "última actualización" solo cambia cuando cambia algún dato. */
export function fechaLegal(empresa, anterior, hoy = hoyEs()) {
  const huella = huellaLegal(construirDatosLegales(empresa));
  const x = empresa?.legal_config || {};
  if (x.huella === huella && x.fecha) return { huella, fecha: x.fecha };
  if (anterior?.huella === huella && anterior.fecha) return { huella, fecha: anterior.fecha };
  return { huella, fecha: hoy };
}

export function leerDatosLegales() {
  try { return JSON.parse(localStorage.getItem(CLAVE_DATOS_LEGALES) || 'null'); } catch { return null; }
}

export function publicarDatosLegales(empresa) {
  if (!empresa) return null;
  const datos = { ...construirDatosLegales(empresa), ...fechaLegal(empresa, leerDatosLegales()) };
  try { localStorage.setItem(CLAVE_DATOS_LEGALES, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
  return datos;
}

export const OBLIGATORIOS = [['nombre', 'Nombre de la empresa'], ['nif', 'NIF / CIF'], ['domicilio', 'Dirección'], ['email', 'Email'], ['tribunales', 'Ciudad / Población']];
export const faltanDatos = (empresa) => { const d = construirDatosLegales(empresa); return OBLIGATORIOS.filter(([k]) => !d[k]).map(([, n]) => n); };
