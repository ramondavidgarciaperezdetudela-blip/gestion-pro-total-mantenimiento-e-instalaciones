/**
 * evaporadorCamara.js — Evaporador que corresponde a cada equipo frigorífico.
 *
 * Una cámara con unidad condensadora (split) necesita un evaporador que dé,
 * como mínimo, lo que da la unidad: no se elige por separado. Un MONOBLOC lleva
 * todo junto (evaporador, compresor y condensador en el mismo equipo), así que
 * ahí no hay evaporador aparte.
 *
 * Los valores son orientativos de proyecto (TD 8 K, 18 h de funcionamiento
 * al día): para pedir el modelo concreto hay que mirar el catálogo del
 * fabricante con la capacidad y el paso de aleta que salen aquí.
 */

/** ¿Este equipo lleva el evaporador incluido? */
export function esMonobloc(equipo) {
  return /monobloc|monoblock/i.test(String(equipo?.type || ''));
}

const redondea = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * @param {object} p
 * @param {object} p.equipo   equipo del catálogo (power_kw, type, gas…)
 * @param {number} p.cargaW   carga frigorífica calculada (W)
 * @param {number} p.tCamara  temperatura de la cámara (°C)
 * @param {number} [p.largo]  largo de la cámara (m), para el tiro de aire
 * @param {number} [p.alto]   alto de la cámara (m)
 */
export function elegirEvaporador({ equipo, cargaW = 0, tCamara = 0, largo = 0, alto = 0 }) {
  if (esMonobloc(equipo)) {
    return {
      integrado: true,
      resumen: 'Monobloc: el evaporador va incluido en el equipo (todo junto). No hay que elegir evaporador aparte.',
    };
  }
  const t = Number.isFinite(tCamara) ? tCamara : 0;
  const negativa = t <= -5;
  const TD = 8;
  // Capacidad mínima del evaporador: la de la unidad y, como suelo, la carga
  // calculada repartida en 18 h de marcha al día.
  const cargaMarcha = (cargaW / 1000) * (24 / 18);
  const capacidadKw = redondea(Math.max(equipo?.power_kw || 0, cargaMarcha), 1);

  const pasoAleta = t >= 2 ? '4 mm' : t >= -5 ? '6 mm' : t >= -25 ? '7–9 mm' : '10–12 mm';
  const caudalM3h = Math.round((capacidadKw * 500) / 50) * 50;
  const diametro = capacidadKw <= 2 ? 250 : capacidadKw <= 5 ? 300 : capacidadKw <= 12 ? 350 : 450;
  const porVent = { 250: 1.5, 300: 2.5, 350: 3.5, 450: 5 }[diametro];
  const nVent = Math.max(1, Math.ceil(capacidadKw / porVent));
  const tipo = alto && alto < 2.6 && capacidadKw <= 8
    ? 'Evaporador cúbico de techo (aire a un lado)'
    : 'Evaporador de doble flujo de techo';
  const liquido = capacidadKw <= 5 ? '3/8"' : capacidadKw <= 15 ? '1/2"' : '5/8"';
  const aspiracion = capacidadKw <= 3 ? '1/2"' : capacidadKw <= 8 ? '5/8"' : capacidadKw <= 15 ? '7/8"' : '1-1/8"';
  const tiro = largo ? `≥ ${redondea(largo, 1)} m (el largo de la cámara)` : '≥ el largo de la cámara';
  const desescarche = negativa
    ? 'Resistencias eléctricas (cámara negativa)'
    : 'Por aire / parada de compresor (cámara positiva)';

  return {
    integrado: false,
    tipo,
    capacidadKw,
    td: TD,
    pasoAleta,
    ventiladores: { n: nVent, diametro },
    caudalM3h,
    tiro,
    desescarche,
    conexionLiquido: liquido,
    conexionAspiracion: aspiracion,
    resumen: `${tipo} de ≥ ${capacidadKw} kW a TD ${TD} K, paso de aleta ${pasoAleta}, ${nVent} ventilador${nVent > 1 ? 'es' : ''} Ø${diametro}, ${caudalM3h} m³/h aprox., desescarche: ${desescarche.toLowerCase()}. Conexiones: líquido ${liquido} / aspiración ${aspiracion}.`,
  };
}
