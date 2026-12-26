/**
 * Clave secreta de los enlaces de presupuesto y parte de SAT.
 *
 * El enlace lleva el identificador del documento y además esta clave: sin las
 * dos cosas el servidor no enseña ni deja firmar nada. Se guarda como
 * «id.clave», así una copia del documento no hereda la clave del original.
 * Puede haber varias (dos aparatos compartiendo a la vez) y todas valen.
 */
let guardar = null;

/** El programa indica aquí cómo se guarda la clave en la base de datos. */
export function registrarGuardado(fn) { guardar = fn; }

export function nuevaClave() {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function claveDe(doc) {
  const marca = `${doc?.id}.`;
  const hallada = String(doc?.public_token || '').split(',').find((e) => e.startsWith(marca));
  return hallada ? hallada.slice(marca.length) : '';
}

export function anadirEntrada(lista, entrada) {
  return [...String(lista || '').split(',').filter((e) => e && e !== entrada), entrada].slice(-5).join(',');
}

/**
 * Devuelve «&k=…» para pegar al enlace, creando la clave si el documento no la
 * tiene. Responde al momento (para que el móvil no bloquee la ventana de
 * WhatsApp o del correo) y la guarda por detrás.
 */
export function parametroClave(doc, entidad) {
  if (!doc?.id) return '';
  let clave = claveDe(doc);
  if (!clave) {
    clave = nuevaClave();
    const entrada = `${doc.id}.${clave}`;
    doc.public_token = anadirEntrada(doc.public_token, entrada);
    guardar?.(entidad, doc.id, entrada);
  }
  return `&k=${clave}`;
}
