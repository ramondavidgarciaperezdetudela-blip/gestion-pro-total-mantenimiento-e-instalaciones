// Numeración de los elementos y códigos de las conexiones de un plano.
// El mismo número sale en el dibujo (cuando se ocultan los nombres), en el PDF
// y en la leyenda, así cada símbolo y cada línea se encuentra en la lista.

const SIN_NUMERO = new Set(['texto', 'cota', 'trazo']);

export const LETRA_CONEXION = {
  refrigerante: 'T', electrica: 'E', conducto: 'C', desague: 'D', agua_fria: 'A', acs: 'S', calefaccion: 'K', gas: 'G', solar_ida: 'Q', solar_retorno: 'R', retorno_acs: 'V',
};

/** Número de cada elemento dibujado (1, 2, 3…) por orden de colocación; los textos y cotas no llevan. */
export function numerarElementos(elements = []) {
  const m = new Map();
  let n = 0;
  for (const e of elements) {
    if (SIN_NUMERO.has(e.type)) continue;
    m.set(e.id, ++n);
  }
  return m;
}

/** Código de cada conexión: letra del tipo + orden dentro de su tipo (T1, T2, E1, C1…). Las de datos llevan B. */
export function codigosConexiones(connections = []) {
  const cuenta = {};
  const m = new Map();
  for (const c of connections) {
    const letra = c.conn_kind === 'comunicacion' ? 'B' : (LETRA_CONEXION[c.type] || 'X');
    cuenta[letra] = (cuenta[letra] || 0) + 1;
    m.set(c.id, `${letra}${cuenta[letra]}`);
  }
  return m;
}
