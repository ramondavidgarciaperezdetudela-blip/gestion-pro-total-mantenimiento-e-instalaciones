// Diagnóstico del simulador: de los datos MEDIDOS (presiones, temperaturas, intensidad...) deduce qué avería los explica
// y devuelve los datos del simulador que los reproducen. Es el camino inverso del simulador: allí se cambia una avería y se ven
// las lecturas; aquí se escriben las lecturas y se ve la avería.

const lim = (v, a, b) => Math.min(b, Math.max(a, v));

/** Lo que se puede medir en cada sistema. `estado` = valor que se pone en el estado del simulador; `entrada` = dato del equipo. */
export const MEDIDAS = {
  frio: [
    { k: 'pBaja', label: 'Presión de baja', unit: 'bar', tol: 0.25, dec: 2, leer: (m) => m.pBaja },
    { k: 'pAlta', label: 'Presión de alta', unit: 'bar', tol: 0.8, dec: 1, leer: (m) => m.pAlta },
    { k: 'SH', label: 'Recalentamiento', unit: 'K', tol: 1.2, dec: 1, leer: (m) => m.SH },
    { k: 'SC', label: 'Subenfriamiento', unit: 'K', tol: 1.2, dec: 1, leer: (m) => m.SC },
    { k: 'Td', label: 'Temperatura de descarga', unit: '°C', tol: 4, dec: 0, leer: (m) => m.Td },
    { k: 'I', label: 'Intensidad del compresor', unit: 'A', tol: 0.35, dec: 2, leer: (m) => m.I },
    { k: 'tCam', label: 'Temperatura de la cámara', unit: '°C', dec: 1, estado: 'tCam', leer: (m) => m.tCam },
    { k: 'tAmb', label: 'Temperatura ambiente', unit: '°C', dec: 1, entrada: 'tAmb', leer: (m, ent) => ent.tAmb },
  ],
  clima: [
    { k: 'pBaja', label: 'Presión de baja', unit: 'bar', tol: 0.3, dec: 2, leer: (m) => m.pBaja },
    { k: 'pAlta', label: 'Presión de alta', unit: 'bar', tol: 1, dec: 1, leer: (m) => m.pAlta },
    { k: 'SH', label: 'Recalentamiento', unit: 'K', tol: 1.2, dec: 1, leer: (m) => m.SH },
    { k: 'SC', label: 'Subenfriamiento', unit: 'K', tol: 1.2, dec: 1, leer: (m) => m.SC },
    { k: 'Td', label: 'Temperatura de descarga', unit: '°C', tol: 4, dec: 0, leer: (m) => m.Td },
    { k: 'I', label: 'Intensidad del compresor', unit: 'A', tol: 0.4, dec: 2, leer: (m) => m.I },
    { k: 'tImpulsion', label: 'Temperatura de impulsión', unit: '°C', tol: 1.2, dec: 1, leer: (m) => m.tImpulsion },
    { k: 'tInt', label: 'Temperatura del local', unit: '°C', dec: 1, estado: 'tInt', leer: (m) => m.tInt },
    { k: 'tExt', label: 'Temperatura exterior', unit: '°C', dec: 1, entrada: 'tExt', leer: (m, ent) => ent.tExt },
  ],
  vent: [
    { k: 'caudal', label: 'Caudal', unit: 'm³/h', tol: 80, dec: 0, leer: (m) => m.caudal },
    { k: 'presion', label: 'Presión del ventilador', unit: 'Pa', tol: 25, dec: 0, leer: (m) => m.presion },
    { k: 'I', label: 'Intensidad', unit: 'A', tol: 0.25, dec: 2, leer: (m) => m.I },
    { k: 'co2', label: 'CO₂ del local', unit: 'ppm', dec: 0, estado: 'co2', leer: (m) => m.co2 },
  ],
};

/** Datos con los que se puede explicar una lectura rara: numéricos (con su rango) y de estado (elegir uno). */
const AJUSTES = {
  frio: {
    num: ['carga', 'suciedad', 'obstruccionTXV', 'filtroSec', 'incond', 'rendimiento'],
    disc: [['condFan', ['ok', 'lento', 'parado']], ['evapFan', ['ok', 'lento', 'parado']]],
  },
  clima: {
    num: ['carga', 'suciedadExt', 'filtroSucio', 'obstruccion', 'rendimiento'],
    disc: [['ventExt', ['ok', 'lento', 'parado']], ['ventInt', ['ok', 'lento', 'parado']]],
  },
  vent: { num: ['filtroSucio', 'compuerta'], disc: [['ventEstado', ['ok', 'correa_rota', 'bloqueado']]] },
};

const TEXTO = {
  carga: (v) => (v < 100 ? `Falta de refrigerante (carga al ${Math.round(v)} %)` : `Exceso de refrigerante (carga al ${Math.round(v)} %)`),
  suciedad: (v) => `Batería del condensador sucia (${Math.round(v)} %)`,
  suciedadExt: (v) => `Batería exterior sucia (${Math.round(v)} %)`,
  obstruccionTXV: (v) => `Válvula de expansión obstruida (${Math.round(v)} %)`,
  obstruccion: (v) => `Obstrucción en la expansión o el filtro (${Math.round(v)} %)`,
  filtroSec: (v) => `Filtro secador obstruido (${Math.round(v)} %)`,
  incond: (v) => `Aire o incondensables en el circuito (${v.toFixed(1)})`,
  rendimiento: (v) => `Compresor con las válvulas desgastadas (rendimiento ${Math.round(v)} %)`,
  filtroSucio: (v) => `Filtro sucio o colmatado (${Math.round(v)} %)`,
  compuerta: (v) => `Compuerta casi cerrada (${Math.round(v)} % abierta)`,
  condFan: (v) => (v === 'parado' ? 'Ventilador del condensador parado' : 'Ventilador del condensador lento'),
  evapFan: (v) => (v === 'parado' ? 'Ventiladores del evaporador parados' : 'Ventiladores del evaporador lentos'),
  ventExt: (v) => (v === 'parado' ? 'Ventilador exterior parado' : 'Ventilador exterior lento'),
  ventInt: (v) => (v === 'parado' ? 'Ventilador interior parado' : 'Ventilador interior lento'),
  ventEstado: (v) => (v === 'correa_rota' ? 'Correa del ventilador rota' : 'Turbina bloqueada'),
};
const REVISAR = {
  carga: 'Buscar fugas, recuperar y pesar la carga correcta.',
  suciedad: 'Limpiar la batería del condensador y revisar el ventilador.',
  suciedadExt: 'Limpiar la batería exterior.',
  obstruccionTXV: 'Revisar la válvula de expansión, el bulbo y el filtro de la línea de líquido.',
  obstruccion: 'Revisar el filtro y la válvula de expansión.',
  filtroSec: 'Medir la diferencia de temperatura entre entrada y salida del filtro y cambiarlo.',
  incond: 'Recuperar el gas, hacer vacío y recargar.',
  rendimiento: 'Medir el rendimiento volumétrico; puede ser una válvula del compresor.',
  filtroSucio: 'Cambiar o limpiar el filtro.',
  compuerta: 'Abrir la compuerta y revisar su servomotor.',
  condFan: 'Comprobar el motor, el condensador y el contactor del ventilador.',
  evapFan: 'Comprobar los motores del evaporador.',
  ventExt: 'Comprobar el motor y el condensador de arranque.',
  ventInt: 'Comprobar el motor y el condensador de arranque.',
  ventEstado: 'Revisar la correa y la turbina.',
};

function campoNum(cfg, k) {
  for (const g of cfg.grupos) for (const c of g.campos) if (c.k === k && c.tipo === 'num') return c;
  return null;
}

/** Valor del modelo para las medidas pedidas, con el estado/entradas que se le den. */
function evaluar(cfg, ent, medidas, valores) {
  const e = { ...ent };
  const est = cfg.nuevo(e);
  for (const md of medidas) {
    if (valores[md.k] == null) continue;
    if (md.entrada) e[md.entrada] = valores[md.k];
    if (md.estado) est[md.estado] = valores[md.k];
  }
  // Se obliga a que el equipo esté funcionando para que haya presiones que comparar.
  if ((cfg.familia || cfg.id) === 'frio') e.tConsigna = est.tCam - 30;
  if ((cfg.familia || cfg.id) === 'clima') e.consigna = e.modo === 'calor' ? est.tInt + 30 : est.tInt - 30;
  est.pedido = true; est.marcha = true; est.sinMarcha = 999;
  return { m: cfg.paso(est, e, 0, { solo: true }), e };
}

function error(cfg, ent, medidas, valores, parche) {
  const { m, e } = evaluar(cfg, { ...ent, ...parche }, medidas, valores);
  let s = 0;
  for (const md of medidas) {
    if (valores[md.k] == null || !md.tol) continue;
    const v = md.leer(m, e);
    if (!Number.isFinite(v)) { s += 1e4; continue; }
    s += ((v - valores[md.k]) / md.tol) ** 2;
  }
  return s;
}

/**
 * Busca los datos del equipo que mejor reproducen las medidas.
 * @param {object} cfg    configuración del sistema (SISTEMAS[id])
 * @param {object} ent    datos actuales del simulador
 * @param {object} valores medidas escritas, p. ej. { pBaja: 1.1, pAlta: 21 }  (las vacías no se usan)
 * @returns {{ok:boolean, motivo?:string, parche?:object, estado?:object, causas?:Array, error?:number, bien?:boolean}}
 */
export function diagnosticar(cfg, ent, valores) {
  const medidas = MEDIDAS[cfg.familia || cfg.id] || [];
  const dadas = medidas.filter((md) => valores[md.k] != null && Number.isFinite(valores[md.k]));
  const conTol = dadas.filter((md) => md.tol);
  if (conTol.length < 2) return { ok: false, motivo: 'Escribe al menos dos medidas (por ejemplo, presión de baja y de alta) para poder deducir la avería.' };
  const aj = AJUSTES[cfg.familia || cfg.id];
  const base = {};
  for (const k of aj.num) base[k] = cfg.entradas[k];
  for (const [k] of aj.disc) base[k] = cfg.entradas[k];
  const rangos = Object.fromEntries(aj.num.map((k) => { const c = campoNum(cfg, k); return [k, c ? [c.min, c.max] : [0, 100]]; }));
  // En ventilación y otros, parte de los datos actuales; en el resto, de un equipo sano.
  const partida = { ...ent, ...base };
  let mejor = null;

  const E = (q) => error(cfg, partida, medidas, valores, q);
  // Ajusta los datos numéricos que se dejen libres, de lo grueso a lo fino.
  const optimizar = (inicial, libres, vueltas = 5) => {
    let p = { ...inicial }; let err = E(p);
    for (let vuelta = 0; vuelta < vueltas; vuelta++) {
      for (const k of libres) {
        const [lo, hi] = rangos[k];
        const pasos = vuelta === 0 ? 14 : 8; const ancho = vuelta === 0 ? (hi - lo) : (hi - lo) / (2.5 ** vuelta);
        const ini = vuelta === 0 ? lo : lim(p[k] - ancho / 2, lo, hi); const fin = vuelta === 0 ? hi : lim(p[k] + ancho / 2, lo, hi);
        let bestV = p[k]; let bestE = err;
        for (let i = 0; i <= pasos; i++) { const v = ini + ((fin - ini) * i) / pasos; const e2 = E({ ...p, [k]: v }); if (e2 < bestE - 1e-9) { bestE = e2; bestV = v; } }
        p = { ...p, [k]: bestV }; err = bestE;
      }
    }
    return { p, err };
  };

  const combos = aj.disc.reduce((acc, [k, ops]) => acc.flatMap((a) => ops.map((o) => ({ ...a, [k]: o }))), [{}]);
  for (const combo of combos) {
    let { p, err } = optimizar({ ...base, ...combo }, aj.num);
    // Se prefiere la explicación más sencilla: se prueba a devolver cada dato a lo sano y reajustar el resto.
    for (let rondas = 0; rondas < aj.num.length; rondas++) {
      const cambiados = aj.num.filter((k) => p[k] !== base[k]).sort((a, b) => Math.abs(p[a] - base[a]) / (rangos[a][1] - rangos[a][0]) - Math.abs(p[b] - base[b]) / (rangos[b][1] - rangos[b][0]));
      let mejoro = false;
      for (const k of cambiados) {
        const r = optimizar({ ...p, [k]: base[k] }, aj.num.filter((x) => x !== k), 3);
        if (r.err <= err + 3) { p = r.p; err = r.err; mejoro = true; break; }
      }
      if (!mejoro) break;
    }
    const complejidad = aj.num.filter((k) => p[k] !== base[k]).length + aj.disc.filter(([k]) => p[k] !== base[k]).length;
    const puntuacion = err + complejidad * 2;
    if (!mejor || puntuacion < mejor.puntuacion) mejor = { p, err, puntuacion };
  }

  // Desviaciones minúsculas son ruido de la búsqueda, no una avería.
  for (const k of aj.num) { const [lo, hi] = rangos[k]; if (Math.abs(mejor.p[k] - base[k]) < (hi - lo) * 0.05) mejor.p[k] = base[k]; }
  const causas = [];
  for (const k of aj.num) if (mejor.p[k] !== base[k]) causas.push({ k, valor: mejor.p[k], texto: TEXTO[k](mejor.p[k]), revisar: REVISAR[k] });
  for (const [k] of aj.disc) if (mejor.p[k] !== base[k]) causas.push({ k, valor: mejor.p[k], texto: TEXTO[k](mejor.p[k]), revisar: REVISAR[k] });
  const parche = {}; const estado = {};
  for (const k of [...aj.num, ...aj.disc.map((d) => d[0])]) parche[k] = mejor.p[k];
  for (const md of dadas) { if (md.entrada) parche[md.entrada] = valores[md.k]; if (md.estado) estado[md.estado] = valores[md.k]; }
  const buena = mejor.err <= conTol.length * 4; // dentro de unas dos tolerancias por medida
  return { ok: true, parche, estado, causas, error: mejor.err, bien: causas.length === 0, buena };
}

/** Texto con el que se muestra una medida (decimales según su tipo). */
export function formatoMedida(md, v) {
  if (!Number.isFinite(v)) return '';
  return v.toFixed(md.dec ?? 1);
}
