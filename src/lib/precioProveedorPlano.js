// Precio orientativo de cada equipo del plano buscado en la TARIFA del proveedor elegido al dibujar.
// Usa el índice de artículos que ya carga el buscador (tarifas de proveedores). Es una cifra aproximada:
// se coge la mediana de los mejores resultados de la búsqueda, para que un artículo raro no mande.
import { buscarIndexado, proveedoresDelIndice } from './buscarArticulos.js';

const SINONIMOS = {
  condensadora_aire: ['condensadora', 'unidad condensadora', 'condensador'], condensadora_centrifugo: ['condensadora', 'condensador'],
  condensadora_agua: ['condensadora agua', 'condensador agua'], condensadora_seca: ['dry cooler', 'condensador'], condensadora_evaporativa: ['condensador evaporativo'],
  exterior_clima: ['unidad exterior', 'exterior'], cassette: ['cassette', 'cassete'], split_pared: ['split', 'unidad interior pared'], conductos: ['unidad conductos', 'conductos'],
  fancoil: ['fancoil', 'fan coil', 'ventiloconvector'], evaporador: ['evaporador', 'unidad evaporadora'], compresor: ['compresor'],
  camara_frigorifica: ['panel sandwich', 'panel frigorifico', 'camara'], valvula_expansion: ['valvula expansion', 'valvula termostatica'], valvula_solenoide: ['valvula solenoide', 'electrovalvula'],
  filtro_deshidratador: ['filtro deshidratador'], visor_liquido: ['visor'], presostato: ['presostato'], control_temperatura: ['controlador', 'termostato'],
  magnetotermico: ['magnetotermico', 'automatico'], diferencial: ['diferencial', 'interruptor diferencial'], contactor: ['contactor'], guardamotor: ['guardamotor'], variador: ['variador'],
  panel_solar: ['panel solar', 'modulo fotovoltaico', 'placa solar'], inversor_solar: ['inversor'], bateria_solar: ['bateria litio', 'bateria'],
  caldera: ['caldera'], aerotermia: ['aerotermia', 'bomba de calor'], radiador: ['radiador'], acumulador_acs: ['acumulador', 'interacumulador'],
  bomba_circuladora: ['circulador', 'bomba circuladora'], vaso_expansion: ['vaso de expansion'], valvula_esfera: ['valvula esfera', 'llave de bola'],
  lavabo: ['lavabo'], inodoro: ['inodoro'], ducha: ['plato de ducha', 'ducha'], fregadero: ['fregadero'], banera: ['banera'],
  extintor: ['extintor'], detector_humo: ['detector de humo', 'detector humo'], rejilla_impulsion: ['rejilla'], difusor_circular: ['difusor'], difusor_lineal: ['difusor lineal', 'difusor'],
  ventilador: ['ventilador', 'extractor'], recuperador: ['recuperador'], uvt: ['climatizador', 'unidad tratamiento aire'],
};

/** Textos a buscar para un equipo, del más concreto al más general. */
export function consultasDe(def) {
  if (!def) return [];
  const limpio = String(def.label || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const pal = limpio.split(' ').filter((w) => w.length > 3);
  const q = [...(SINONIMOS[def.id] || []), limpio, pal.slice(0, 2).join(' '), pal[0]].filter((x) => x && x.length >= 3);
  return [...new Set(q)];
}

const mediana = (v) => { const a = [...v].sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

/** Proveedores con tarifa cargada: [{ nombre, n }]. */
export const proveedoresConTarifa = (indice = []) => proveedoresDelIndice(indice.filter((e) => e.a.origen === 'Tarifa de proveedor'));

/** { precio, ref, nombre, proveedor, n } del equipo en la tarifa de ese proveedor, o null si no hay nada parecido. */
export function precioEnTarifa(indice, proveedor, def) {
  if (!indice?.length || !proveedor || !def) return null;
  for (const texto of consultasDe(def)) {
    const r = buscarIndexado(indice, texto, { proveedor, campo: 'nombre', max: 5 });
    const con = r.items.filter((a) => a.origen === 'Tarifa de proveedor' && a.precio > 0);
    if (!con.length || r.parcial) continue;
    return { precio: Math.round(mediana(con.map((a) => a.precio)) * 100) / 100, ref: con[0].ref, nombre: con[0].nombre, proveedor: con[0].proveedor, n: con.length };
  }
  return null;
}

/** Mapa tipo → resultado para todos los tipos distintos de un plano. */
export function preciosDelPlano(indice, proveedor, tipos, buscarDef) {
  const out = new Map();
  for (const t of new Set(tipos)) { const r = precioEnTarifa(indice, proveedor, buscarDef(t)); if (r) out.set(t, r); }
  return out;
}
