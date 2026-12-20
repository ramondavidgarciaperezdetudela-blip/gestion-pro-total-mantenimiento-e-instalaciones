// Desplazamiento, dietas y alojamiento de un trabajo, calculados desde la base de la empresa.
//
// Regla: los primeros kilómetros desde la base (10 por defecto, Perafort) no se cobran. A partir de
// ahí se cobra el precio por kilómetro sobre el trayecto por carretera hasta el sitio, contando ida y vuelta,
// y se multiplica por los días que haya que ir. El asesor propone los días según las horas de trabajo y
// el tiempo que se pierde viajando, y cuándo corresponden dietas y alojamiento.

export const CONFIG_DESPLAZAMIENTO = {
  origen: 'Perafort, Tarragona, España',
  origen_lat: 41.1517, origen_lng: 1.1431,   // solo si no se puede localizar la dirección de la base
  km_franquicia: 10,         // km desde la base que no se cobran
  restar_franquicia: true,   // true: se cobra desde el km 10 en adelante; false: se cobra todo el trayecto si pasa de 10
  precio_km: 0.5,            // € por kilómetro
  ida_vuelta: true,
  coef_carretera: 1.3,       // si no hay ruta por carretera: línea recta x este coeficiente
  vel_media_kmh: 70,         // para el tiempo de viaje si no hay ruta
  horas_jornada: 8,
  dieta_precio: 25,          // comida, por técnico y día
  dieta_km_min: 30,          // desde cuántos km (solo ida) hay dieta de comida
  alojamiento_precio: 60,    // por técnico y noche
  alojamiento_km_min: 120,   // desde cuántos km (solo ida) se recomienda dormir si son varios días
  tecnicos: 1,
  auto_preguntar: true,      // al elegir cliente en un documento nuevo, abrir el cálculo
};

export const REF_DESPL = 'AUTO-DESPL';
export const REF_DIETA = 'AUTO-DIETA';
export const REF_ALOJ = 'AUTO-ALOJ';
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const r1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
const num = (v, d) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : d; };

export const configDesplazamiento = (guardada) => ({ ...CONFIG_DESPLAZAMIENTO, ...(guardada || {}) });

/** Kilómetros que se cobran por día y su importe. */
export function kmFacturables(kmIda, cfg = CONFIG_DESPLAZAMIENTO) {
  const km = Math.max(0, num(kmIda, 0));
  const tramos = cfg.ida_vuelta === false ? 1 : 2;
  if (km <= cfg.km_franquicia) return { kmDia: 0, kmIdaCobrados: 0, tramos };
  const cobrados = cfg.restar_franquicia === false ? km : km - cfg.km_franquicia;
  return { kmDia: r1(cobrados * tramos), kmIdaCobrados: r1(cobrados), tramos };
}

/** Horas de mano de obra que se leen de las líneas de un documento (descripción con «mano de obra», «horas»...). */
export function estimarHorasTrabajo(items = []) {
  let h = 0;
  for (const it of items) {
    if (String(it.reference || '').startsWith('AUTO-')) continue;
    const d = String(it.description || '');
    if (/mano de obra|\bhoras?\b|\d\s?h\b|t[eé]cnico|oficial|ayudante/i.test(d) && !/desplaz|dieta|aloj/i.test(d)) {
      const q = num(it.quantity, 0);
      if (q > 0 && q <= 400) h += q;
    }
  }
  return r1(h);
}

/**
 * Asesor de días.
 * @param kmIda        km por carretera hasta el sitio (solo ida)
 * @param minutosIda   minutos de viaje de ida (si se sabe)
 * @param horasTrabajo horas de trabajo en total (de todos los técnicos juntos)
 * @param diasMinimos  los días que como mínimo hay que ir (los pone el usuario)
 */
export function asesorarDias({ kmIda, minutosIda, horasTrabajo, diasMinimos, tecnicos }, cfg = CONFIG_DESPLAZAMIENTO) {
  const km = Math.max(0, num(kmIda, 0));
  const tec = Math.max(1, Math.round(num(tecnicos, cfg.tecnicos || 1)));
  const minimo = Math.max(1, Math.round(num(diasMinimos, 1)));
  const horasViajeDia = km <= cfg.km_franquicia ? (num(minutosIda, 0) * 2) / 60 : ((minutosIda ? num(minutosIda, 0) / 60 : km / cfg.vel_media_kmh) * 2);
  const jornada = Math.max(1, num(cfg.horas_jornada, 8));
  const efectivas = Math.max(1, jornada - horasViajeDia);
  const trabajo = Math.max(0, num(horasTrabajo, 0));
  const porTrabajo = trabajo > 0 ? Math.ceil(trabajo / (tec * efectivas)) : 1;
  const dias = Math.max(minimo, porTrabajo);
  const razones = [];
  razones.push(`Se pierden unas ${r1(horasViajeDia)} h al día viajando (ida y vuelta), así que quedan ${r1(efectivas)} h útiles de trabajo en cada jornada de ${jornada} h.`);
  if (trabajo > 0) razones.push(`${r1(trabajo)} h de trabajo con ${tec} técnico${tec > 1 ? 's' : ''}: ${r1(trabajo / tec)} h cada uno, son ${porTrabajo} día${porTrabajo > 1 ? 's' : ''}.`);
  else razones.push('No hay horas de trabajo en el documento: se toman los días mínimos que has indicado.');
  if (dias > porTrabajo) razones.push(`Pones un mínimo de ${minimo} día${minimo > 1 ? 's' : ''}, que es más de lo que pide el trabajo.`);
  const comeFuera = km >= cfg.dieta_km_min || horasViajeDia + Math.min(trabajo / tec / dias || 0, efectivas) > 9.5;
  const diasDieta = comeFuera ? dias : 0;
  razones.push(comeFuera
    ? `Dietas ${dias} día${dias > 1 ? 's' : ''}: el sitio está a ${r1(km)} km${km >= cfg.dieta_km_min ? '' : ' y la jornada se alarga'}, se come fuera.`
    : `Sin dietas: está a solo ${r1(km)} km (desde ${cfg.dieta_km_min} km se cobra comida).`);
  const duerme = dias > 1 && km >= cfg.alojamiento_km_min;
  const noches = duerme ? dias - 1 : 0;
  if (duerme) razones.push(`Alojamiento ${noches} noche${noches > 1 ? 's' : ''}: son ${dias} días y está a ${r1(km)} km, compensa dormir allí en lugar de volver cada día.`);
  return { dias, diasDieta, noches, horasViajeDia: r1(horasViajeDia), horasEfectivas: r1(efectivas), razones };
}

/** Importes y líneas para el documento. */
export function calcularDesplazamiento({ kmIda, dias, diasDieta, noches, tecnicos, destino }, cfg = CONFIG_DESPLAZAMIENTO) {
  const d = Math.max(0, Math.round(num(dias, 0)));
  const dd = Math.max(0, Math.round(num(diasDieta, 0)));
  const n = Math.max(0, Math.round(num(noches, 0)));
  const tec = Math.max(1, Math.round(num(tecnicos, cfg.tecnicos || 1)));
  const { kmDia, kmIdaCobrados, tramos } = kmFacturables(kmIda, cfg);
  const kmTotal = r1(kmDia * d);
  const importeDesplazamiento = r2(kmTotal * cfg.precio_km);
  const importeDietas = r2(dd * tec * cfg.dieta_precio);
  const importeAlojamiento = r2(n * tec * cfg.alojamiento_precio);
  const lineas = [];
  const lugar = String(destino || '').split(',').slice(-3).join(',').trim();
  if (kmTotal > 0) {
    lineas.push({
      reference: REF_DESPL, quantity: kmTotal, unit_price: cfg.precio_km, discount: 0,
      description: `Desplazamiento${lugar ? ` a ${lugar}` : ''}: ${r1(kmIda)} km de ${tramos === 2 ? 'ida y vuelta' : 'ida'} desde ${String(cfg.origen).split(',')[0]}, ${cfg.restar_franquicia === false ? 'todo el trayecto' : `descontados los primeros ${cfg.km_franquicia} km`} (${kmDia} km al día x ${d} día${d > 1 ? 's' : ''})`,
    });
  }
  if (dd > 0 && tec > 0) lineas.push({ reference: REF_DIETA, quantity: dd * tec, unit_price: cfg.dieta_precio, discount: 0, description: `Dietas: ${tec} técnico${tec > 1 ? 's' : ''} x ${dd} día${dd > 1 ? 's' : ''}` });
  if (n > 0) lineas.push({ reference: REF_ALOJ, quantity: n * tec, unit_price: cfg.alojamiento_precio, discount: 0, description: `Alojamiento: ${tec} técnico${tec > 1 ? 's' : ''} x ${n} noche${n > 1 ? 's' : ''}` });
  return { kmDia, kmIdaCobrados, kmTotal, importeDesplazamiento, importeDietas, importeAlojamiento, total: r2(importeDesplazamiento + importeDietas + importeAlojamiento), lineas };
}

/** Quita las líneas automáticas anteriores y pone las nuevas (el resto del documento no se toca). */
export function aplicarLineasAuto(items = [], lineas = [], crearLinea = () => ({})) {
  const resto = items.filter((i) => !String(i.reference || '').startsWith('AUTO-'));
  return [...resto, ...lineas.map((l) => ({ ...crearLinea(), ...l, total: r2(l.quantity * l.unit_price * (1 - (l.discount || 0) / 100)) }))];
}

// ── Distancia por carretera ─────────────────────────────────────────────────────

const CLAVE_CACHE = 'gpt-desplazamiento-cache-v1';
const leerCache = () => { try { return JSON.parse(localStorage.getItem(CLAVE_CACHE) || '{}'); } catch { return {}; } };
const guardarCache = (c) => { try { localStorage.setItem(CLAVE_CACHE, JSON.stringify(c)); } catch { /* sin almacenamiento */ } };

export function distanciaRecta(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function geocodificar(direccion, fetchFn) {
  const cache = leerCache();
  const k = `g|${direccion.toLowerCase()}`;
  if (cache[k]) return cache[k];
  // Se prueba la dirección entera y, si no sale, sin la calle (solo población y código postal).
  const partes = direccion.split(',').map((p) => p.trim()).filter(Boolean);
  const intentos = [direccion, partes.slice(1).join(', '), partes.slice(-2).join(', ')].filter((t, i, a) => t && a.indexOf(t) === i);
  for (const q of intentos) {
    const r = await fetchFn(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=es`, { headers: { 'Accept-Language': 'es' } });
    const j = await r.json();
    if (j?.[0]) { const pos = { lat: Number(j[0].lat), lng: Number(j[0].lon), aprox: q !== direccion }; cache[k] = pos; guardarCache(cache); return pos; }
  }
  return null;
}

/**
 * Km y minutos por carretera desde la base hasta el destino. Sin conexión o sin ruta se estima en línea
 * recta por el coeficiente de carretera y se avisa con `estimada: true`.
 */
export async function distanciaPorCarretera(destino, cfg = CONFIG_DESPLAZAMIENTO, fetchFn = (...a) => fetch(...a)) {
  const texto = String(destino || '').trim();
  if (texto.length < 4) return { ok: false, motivo: 'Falta la dirección del sitio.' };
  try {
    const cache = leerCache();
    const kc = `r|${cfg.origen}|${texto}`.toLowerCase();
    if (cache[kc]) return cache[kc];
    const origen = (await geocodificar(cfg.origen, fetchFn)) || { lat: cfg.origen_lat, lng: cfg.origen_lng, aprox: true };
    const fin = await geocodificar(texto, fetchFn);
    if (!fin) return { ok: false, motivo: 'No he encontrado esa dirección en el mapa. Escribe la población y el código postal, o pon los km a mano.' };
    let res;
    try {
      const r = await fetchFn(`https://router.project-osrm.org/route/v1/driving/${origen.lng},${origen.lat};${fin.lng},${fin.lat}?overview=false`);
      const j = await r.json();
      const ruta = j?.routes?.[0];
      if (!ruta) throw new Error('sin ruta');
      res = { ok: true, km: r1(ruta.distance / 1000), minutos: Math.round(ruta.duration / 60), estimada: false, aproximada: !!fin.aprox };
    } catch {
      const recta = distanciaRecta(origen, fin);
      res = { ok: true, km: r1(recta * cfg.coef_carretera), minutos: Math.round((recta * cfg.coef_carretera / cfg.vel_media_kmh) * 60), estimada: true, aproximada: !!fin.aprox };
    }
    cache[kc] = res; guardarCache(cache);
    return res;
  } catch {
    return { ok: false, motivo: 'No hay conexión para calcular la distancia. Pon los km a mano.' };
  }
}


/**
 * Guarda los precios y reglas de desplazamiento en la configuración de la empresa (CompanySettings.desplazamiento_config).
 * Se importa el cliente de datos al llamar para que las pruebas de este fichero no lo necesiten.
 * @returns {Promise<{ok:boolean, motivo?:string}>}
 */
export async function guardarConfigDesplazamiento(cfg) {
  try {
    const { base44 } = await import('@/api/base44Client');
    const lista = await base44.entities.CompanySettings.list();
    const actual = Array.isArray(lista) ? lista[0] : null;
    if (actual?.id) await base44.entities.CompanySettings.update(actual.id, { desplazamiento_config: cfg });
    else await base44.entities.CompanySettings.create({ desplazamiento_config: cfg });
    return { ok: true };
  } catch (e) { return { ok: false, motivo: e?.message || 'error al guardar' }; }
}
