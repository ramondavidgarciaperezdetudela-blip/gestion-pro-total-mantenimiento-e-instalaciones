// Descuentos de compra y plan de cambios al importar una tarifa.
// Coste = PVP de la tarifa − descuento. Venta = coste × (1 + margen/100).
// Todo es puro (sin pantalla) para poder probarlo con `npm run test:plan-tarifa`.

// El toFixed quita el error de coma flotante: 18,15 × 0,5 son 9,075 y tiene que dar 9,08.
const redondear = (n) => Math.round(Number((n * 100).toFixed(6))) / 100;
const clave = (s) => String(s ?? '').trim().toLowerCase();
const claveNombre = (s) => clave(String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

/** «35», «35,5 %» → número entre 0 y 100 (sin llegar a 100). Vacío → 0. No válido → null. */
export function leerDescuento(v) {
  const t = String(v ?? '').replace(/[%\s]/g, '').replace(',', '.');
  if (t === '') return 0;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n < 100 ? n : null;
}

/** Coste con descuento. Un artículo con precio nunca baja de 0,01 €. */
export const costeConDescuento = (pvp, descuento) => (descuento ? Math.max(0.01, redondear(pvp * (1 - descuento / 100))) : pvp);

/** Descuento de una referencia: gana la familia con el comienzo más largo; si no hay, el general. */
export function descuentoDe(codigo, general = 0, familias = []) {
  const c = clave(codigo);
  let mejor = null;
  for (const f of familias) {
    const p = clave(f.prefijo);
    if (p && c.startsWith(p) && (!mejor || p.length > mejor.largo)) mejor = { largo: p.length, d: f.descuento };
  }
  return mejor ? mejor.d : general;
}

/**
 * Compara la tarifa leída con la guardada.
 * @param {object[]} items      artículos del archivo (cost_price = precio de la tarifa)
 * @param {object[]} existentes SupplierPrice de ese proveedor
 * @param {{general?:number, familias?:{prefijo:string,descuento:number}[], margen?:number, conservar?:boolean}} opc
 *   conservar: los artículos que ya tienen descuento o margen propios los mantienen.
 */
export function planificarTarifa(items, existentes, { general = 0, familias = [], margen = 0, conservar = true } = {}) {
  const porCodigo = new Map(); const porNombre = new Map();
  for (const e of existentes) {
    if (clave(e.product_code)) porCodigo.set(clave(e.product_code), e);
    else if (e.product_name) porNombre.set(claveNombre(e.product_name), e);
  }
  const nuevos = []; const cambios = []; const vistos = new Set();
  let suben = 0; let bajan = 0; let iguales = 0;
  items.forEach((item, idx) => {
    const pvp = item.cost_price || 0;
    const ex = clave(item.product_code) ? porCodigo.get(clave(item.product_code)) : porNombre.get(claveNombre(item.product_name));
    const descuento = conservar && ex?.discount != null ? ex.discount : descuentoDe(item.product_code, general, familias);
    const m = conservar && ex?.margin != null ? ex.margin : margen;
    const coste = costeConDescuento(pvp, descuento);
    const precios = { pvp_price: pvp, discount: descuento, cost_price: coste, sale_price: redondear(coste * (1 + m / 100)), margin: m };
    if (!ex) { nuevos.push({ idx, item, datos: precios }); return; }
    vistos.add(ex.id);
    const datos = { ...precios };
    if (item.product_name) datos.product_name = item.product_name;
    // La versión nueva también actualiza foto, descripción, marca y unidad, sin borrar lo que ya hay si no lo trae.
    for (const k of ['image_url', 'notes', 'brand']) if (item[k]) datos[k] = item[k];
    if (item.unit && item.unit !== 'ud') datos.unit = item.unit;
    if (Object.keys(datos).every((k) => datos[k] === ex[k])) { iguales++; return; }
    const antes = Number(ex.cost_price) || 0;
    if (coste > antes) suben++; else if (coste < antes) bajan++;
    cambios.push({ idx, id: ex.id, item, antes, datos });
  });
  return { nuevos, cambios, suben, bajan, iguales, noVienen: existentes.filter((e) => !vistos.has(e.id)).length };
}

/** Los cambios de coste más grandes en porcentaje, para revisarlos antes de guardar. */
export function mayoresCambios(cambios, n = 8) {
  return cambios.filter((c) => c.antes > 0 && c.datos.cost_price !== c.antes)
    .map((c) => ({ codigo: c.item.product_code, nombre: c.item.product_name, antes: c.antes, ahora: c.datos.cost_price, pct: (c.datos.cost_price / c.antes - 1) * 100 }))
    .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, n);
}
