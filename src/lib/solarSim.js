// Simulador solar sin internet: posición del Sol, sombras (placas, árboles, edificios, la propia casa),
// producción por hora y por mes y pérdidas. Coordenadas en metros: x = este, y = norte, z = arriba.
// Es un cálculo orientativo (cielo despejado × nubosidad media). Para un proyecto firmado contrasta con PVGIS.

const RAD = Math.PI / 180;
const DIAS_MES = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const DIA_MEDIO = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349];
export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
// Fracción de la radiación de cielo despejado que llega de media (nubes). Ajustada a España peninsular.
const CLARIDAD = [0.74, 0.76, 0.79, 0.77, 0.79, 0.86, 0.92, 0.9, 0.84, 0.77, 0.7, 0.67];
export const CLIMAS = { muy_soleado: { nombre: 'Muy soleado', k: 1.08 }, normal: { nombre: 'Normal', k: 1 }, nuboso: { nombre: 'Nuboso (norte)', k: 0.82 } };

export const SIM_DEF = () => ({
  lat: 40.4, lon: -3.7, dia: 172, hora: 12,
  azimut: 180, inclinacion: 30, montaje: 'tejado', sepFilas: 0,
  casa: { ancho: 12, fondo: 10, alto: 3 },
  panel: { w: 1.13, h: 1.76, wp: 450, voc: 41.5, vmp: 34.5, isc: 13.9, imp: 13.05, gamma: -0.35, tcv: -0.27 },
  inversor: { vmax: 600, mpptMin: 125, mpptMax: 550, imax: 16, nmppt: 2, eta: 0.97 },
  optimizadores: false, clima: 'normal', tmedia: 15, tmin: -5,
  obstaculos: [],
  longitudes: { dc: 25, ac: 12 },
  mapa: { img: '', ref: '', coord: '', nota: '' },
});

/** Une lo guardado con los valores por defecto (por si faltan campos de versiones anteriores). */
export function normalizarSim(s) {
  const d = SIM_DEF(); const o = s && typeof s === 'object' ? s : {};
  return { ...d, ...o, casa: { ...d.casa, ...o.casa }, panel: { ...d.panel, ...o.panel }, inversor: { ...d.inversor, ...o.inversor }, longitudes: { ...d.longitudes, ...o.longitudes }, mapa: { ...d.mapa, ...o.mapa }, obstaculos: Array.isArray(o.obstaculos) ? o.obstaculos : [] };
}

// ── Sol ─────────────────────────────────────────────────────────────────────
/** Posición del Sol: azimut (0 = norte, 90 = este, 180 = sur) y elevación, en grados, para una hora SOLAR. */
export function posicionSol(lat, dia, horaSolar) {
  const dec = 23.45 * Math.sin(RAD * (360 / 365) * (284 + dia));
  const w = 15 * (horaSolar - 12) * RAD; const f = lat * RAD; const d = dec * RAD;
  const sinEl = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(w);
  const el = Math.asin(Math.max(-1, Math.min(1, sinEl)));
  const az = (Math.atan2(Math.sin(w), Math.cos(w) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / RAD + 180 + 360) % 360;
  return { az, el: el / RAD, dec };
}
export const vectorSol = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD)];
export const ecuacionTiempo = (dia) => { const B = (360 / 364) * (dia - 81) * RAD; return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B); };
/** Hora solar → hora del reloj (huso +1 en España; +1 más en horario de verano). */
export function solarAReloj(horaSolar, lon, dia, huso = 1) {
  const verano = dia >= 90 && dia < 300 ? 1 : 0;
  return ((horaSolar - lon / 15 + huso + verano - ecuacionTiempo(dia) / 60) % 24 + 24) % 24;
}
export const fmtHora = (h) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export function fechaDeDia(dia) { const d = new Date(Date.UTC(2023, 0, 1) + (Math.round(dia) - 1) * 864e5); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].toLowerCase()}`; }

/** Irradiancia de cielo despejado (modelo Meinel) por el factor de nubosidad medio del mes. */
export function irradiancia(lat, dia, el, mes, clima = 'normal') {
  if (el <= 0.5) return { ghi: 0, dhi: 0, dni: 0 };
  const sinEl = Math.sin(el * RAD);
  const i0 = 1353 * (1 + 0.033 * Math.cos((2 * Math.PI * dia) / 365));
  const am = 1 / (sinEl + 0.50572 * Math.pow(el + 6.07995, -1.6364));
  const dniC = i0 * Math.pow(0.7, Math.pow(am, 0.678));
  const ghiC = dniC * sinEl + 0.1 * dniC;
  const c = Math.min(1, CLARIDAD[mes] * (CLIMAS[clima]?.k || 1));
  const ghi = ghiC * c; const fd = 0.1 + 0.9 * (1 - c);
  const dhi = ghi * fd; const dni = Math.min(1000, (ghi - dhi) / sinEl);
  return { ghi, dhi, dni };
}
const mesDeDia = (dia) => { let a = 0; for (let m = 0; m < 12; m++) { a += DIAS_MES[m]; if (dia <= a) return m; } return 11; };

// ── Geometría ───────────────────────────────────────────────────────────────
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vecs = (azimutDeg) => { const A = azimutDeg * RAD; return { t: [-Math.cos(A), Math.sin(A), 0], n: [Math.sin(A), Math.cos(A), 0] }; };

/** Sólido convexo como lista de semiespacios n·x ≤ d. */
function convexo(id, tipo, planos, verts, extra = {}) { return { id, tipo, planos, verts, esfera: null, opac: 1, ...extra }; }
function cajaOrientada(id, tipo, cx, cy, w, d, h, rotDeg = 0, z0 = 0) {
  const r = rotDeg * RAD; const u = [Math.cos(r), Math.sin(r), 0]; const v = [-Math.sin(r), Math.cos(r), 0]; const c = [cx, cy, 0];
  const planos = [[u, w / 2 + dot(c, u)], [u.map((x) => -x), w / 2 - dot(c, u)], [v, d / 2 + dot(c, v)], [v.map((x) => -x), d / 2 - dot(c, v)], [[0, 0, 1], z0 + h], [[0, 0, -1], -z0]];
  const verts = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const z of [z0, z0 + h]) verts.push([cx + (a * w / 2) * u[0] + (b * d / 2) * v[0], cy + (a * w / 2) * u[1] + (b * d / 2) * v[1], z]);
  return convexo(id, tipo, planos, verts);
}
function arbol(o) {
  const r = Math.max(0.3, Number(o.r) || 2); const h = Math.max(r * 1.2, Number(o.h) || 6);
  return { id: o.id, tipo: 'arbol', planos: null, esfera: { c: [o.x, o.y, h - r], r }, opac: Math.min(1, Math.max(0, o.opac ?? 0.75)), verts: puntosEsfera([o.x, o.y, h - r], r) };
}
function puntosEsfera(c, r) { const p = []; for (let i = 0; i < 48; i++) { const z = 1 - (2 * (i + 0.5)) / 48; const a = i * 2.399963; const q = Math.sqrt(1 - z * z); p.push([c[0] + r * q * Math.cos(a), c[1] + r * q * Math.sin(a), c[2] + r * z]); } p.push([c[0], c[1], 0]); return p; }

/** Casa con tejado a dos aguas (prisma convexo); la vertiente que mira al azimut de las placas va a +v. */
function casaPrisma(sim) {
  const { ancho: W, fondo: D, alto: H } = sim.casa; const { t, n } = vecs(sim.azimut);
  const tb = Math.tan((sim.montaje === 'tejado' ? sim.inclinacion : 25) * RAD); const HR = H + (D / 2) * tb;
  const P = (u, v, z) => [u * t[0] + v * n[0], u * t[1] + v * n[1], z];
  const nm = (a, b, c) => [a * t[0] + b * n[0], a * t[1] + b * n[1], c];
  const planos = [[nm(1, 0, 0), W / 2], [nm(-1, 0, 0), W / 2], [nm(0, 1, 0), D / 2], [nm(0, -1, 0), D / 2], [[0, 0, -1], 0], [nm(0, tb, 1), H + (D / 2) * tb], [nm(0, -tb, 1), H + (D / 2) * tb]];
  const verts = [];
  for (const u of [-W / 2, W / 2]) { for (const v of [-D / 2, D / 2]) { verts.push(P(u, v, 0), P(u, v, H)); } verts.push(P(u, 0, HR)); }
  return convexo('casa', 'casa', planos, verts, { alturaCumbrera: HR });
}

/** Todos los elementos que dan sombra: casa y obstáculos del usuario (y, en suelo, las otras filas se miran aparte). */
export function oclusores(sim) {
  const lista = [casaPrisma(sim)];
  for (const o of sim.obstaculos) {
    if (o.tipo === 'arbol') lista.push(arbol(o));
    else lista.push(cajaOrientada(o.id, o.tipo, o.x, o.y, Number(o.w) || 5, Number(o.d) || 5, Number(o.h) || 3, Number(o.rot) || 0));
  }
  return lista;
}

/** Placas: en tejado (sobre la vertiente) o en suelo (filas inclinadas). Cada placa lleva sus 4 esquinas en 3D. */
export function generarPaneles(sim, nCadenas, porCadena) {
  const N = Math.max(0, nCadenas * porCadena); const { w, h } = sim.panel; const b = sim.inclinacion * RAD; const { t, n } = vecs(sim.azimut);
  const { ancho: W, fondo: D, alto: H } = sim.casa; const normal = [n[0] * Math.sin(b), n[1] * Math.sin(b), Math.cos(b)];
  const pos = (u, v, z) => [u * t[0] + v * n[0], u * t[1] + v * n[1], z];
  const paneles = []; let desborda = false; let aviso = '';
  if (sim.montaje === 'suelo') {
    const hv = h * Math.sin(b); const k = 1 / Math.tan(Math.max(5, 61 - Math.abs(sim.lat)) * RAD);
    const sep = sim.sepFilas > 0 ? sim.sepFilas : hv * k; const paso = h * Math.cos(b) + sep; const filas = nCadenas;
    for (let r = 0; r < filas; r++) {
      const v0 = D / 2 + 3 + (filas - 1 - r) * paso;
      for (let c = 0; c < porCadena; c++) {
        const u0 = (c - (porCadena - 1) / 2) * (w + 0.02);
        paneles.push({ id: paneles.length, cadena: r, esq: [pos(u0 - w / 2, v0, 0.5), pos(u0 + w / 2, v0, 0.5), pos(u0 + w / 2, v0 - h * Math.cos(b), 0.5 + hv), pos(u0 - w / 2, v0 - h * Math.cos(b), 0.5 + hv)], normal });
      }
    }
    return { paneles, desborda, aviso, separacionFilas: sep, pasoFilas: paso };
  }
  const L = D / 2 / Math.cos(b); const cols = Math.max(1, Math.floor((W - 0.6 + 0.02) / (w + 0.02))); const filas = Math.ceil(N / cols);
  for (let k = 0; k < N; k++) {
    const r = Math.floor(k / cols); const c = k % cols; const enFila = r === filas - 1 ? N - r * cols : cols;
    const u0 = (c - (enFila - 1) / 2) * (w + 0.02); const s0 = 0.3 + r * (h + 0.02);
    const q = (u, s) => pos(u, D / 2 - s * Math.cos(b), H + s * Math.sin(b));
    paneles.push({ id: k, cadena: Math.floor(k / porCadena), esq: [q(u0 - w / 2, s0), q(u0 + w / 2, s0), q(u0 + w / 2, s0 + h), q(u0 - w / 2, s0 + h)], normal });
  }
  if (0.3 + filas * (h + 0.02) > L - 0.05) { desborda = true; aviso = `Las ${N} placas no caben en la vertiente (${filas} filas de ${h} m en ${L.toFixed(1)} m de pendiente): reduce placas, usa suelo o agranda la casa.`; }
  if (N > cols * 20) { desborda = true; }
  return { paneles, desborda, aviso, separacionFilas: 0, pasoFilas: 0 };
}

// ── Sombras ─────────────────────────────────────────────────────────────────
function rayoConvexo(o, d, c) {
  let t0 = 1e-4; let t1 = 1e9;
  for (const [nn, dd] of c.planos) {
    const den = dot(nn, d); const num = dd - dot(nn, o);
    if (Math.abs(den) < 1e-9) { if (num < 0) return false; continue; }
    const t = num / den; if (den > 0) t1 = Math.min(t1, t); else t0 = Math.max(t0, t);
    if (t0 > t1) return false;
  }
  return t1 > 1e-4 && t0 <= t1;
}
function rayoEsfera(o, d, e) {
  const oc = sub(o, e.c); const b = dot(oc, d); const c = dot(oc, oc) - e.r * e.r; const disc = b * b - c;
  if (disc < 0) return false; const t = -b + Math.sqrt(disc); return t > 1e-4;
}
function rayoCuadrilatero(o, d, p, self) {
  if (p === self) return false;
  const den = dot(p.normal, d); if (Math.abs(den) < 1e-9) return false;
  const t = dot(p.normal, sub(p.esq[0], o)) / den; if (t < 1e-3) return false;
  const x = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t]; const a = sub(p.esq[1], p.esq[0]); const b = sub(p.esq[3], p.esq[0]); const r = sub(x, p.esq[0]);
  const u = dot(r, a) / dot(a, a); const v = dot(r, b) / dot(b, b); return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
const NM = 4; // muestras por lado en cada placa
function muestras(p) {
  const a = sub(p.esq[1], p.esq[0]); const b = sub(p.esq[3], p.esq[0]); const r = [];
  for (let i = 0; i < NM; i++) for (let j = 0; j < NM; j++) {
    const u = (i + 0.5) / NM; const v = (j + 0.5) / NM;
    r.push([p.esq[0][0] + a[0] * u + b[0] * v + p.normal[0] * 0.02, p.esq[0][1] + a[1] * u + b[1] * v + p.normal[1] * 0.02, p.esq[0][2] + a[2] * u + b[2] * v + p.normal[2] * 0.02]);
  }
  return r;
}
/** Fracción iluminada (0 a 1) de cada placa con el Sol en (az, el); también el detalle por muestra para dibujarlo. */
export function iluminacion(paneles, ocl, az, el, { sombras = true } = {}) {
  const s = vectorSol(az, el);
  return paneles.map((p) => {
    const cos = dot(p.normal, s);
    if (cos <= 0 || el <= 0) return { lit: 0, cos, celdas: new Array(NM * NM).fill(0) };
    if (!sombras) return { lit: 1, cos, celdas: new Array(NM * NM).fill(1) };
    if (!p.pts) p.pts = muestras(p);
    const celdas = p.pts.map((o) => {
      let f = 1;
      for (const c of ocl) {
        if (c.planos ? rayoConvexo(o, s, c) : rayoEsfera(o, s, c.esfera)) { if (c.esfera) f *= 1 - c.opac; else { f = 0; break; } }
      }
      if (f > 0) for (const q of paneles) if (rayoCuadrilatero(o, s, q, p)) { f = 0; break; }
      return f;
    });
    return { lit: celdas.reduce((a, b) => a + b, 0) / celdas.length, cos, celdas };
  });
}

// ── Producción ──────────────────────────────────────────────────────────────
const PERD = { suciedad: 0.02, desajuste: 0.015, cableado: 0.015 };
function potenciaPlaca(pp, g, tc, gamma) { return Math.max(0, pp * (g / 1000) * (1 + (gamma / 100) * (tc - 25))); }
function potenciaCadena(gs, tamb, sim) {
  const pp = sim.panel.wp; const gam = sim.panel.gamma; const tcOf = (g) => tamb + 0.031 * g;
  if (sim.optimizadores) return gs.reduce((a, g) => a + potenciaPlaca(pp, g, tcOf(g), gam), 0);
  let mejor = 0; // diodos de paso: las placas con menos luz se puentean si compensa
  for (const t of gs) { const n = gs.filter((g) => g >= t - 1e-9).length; mejor = Math.max(mejor, n * potenciaPlaca(pp, t, tcOf(t), gam)); }
  return mejor;
}
function puntoSolar(sim, paneles, ocl, dia, hora, conSombras) {
  const { az, el } = posicionSol(sim.lat, dia, hora); const mes = mesDeDia(dia);
  const irr = irradiancia(sim.lat, dia, el, mes, sim.clima);
  const tamb = sim.tmedia + 9 * Math.cos((2 * Math.PI * (dia - 201)) / 365) + 5 * Math.cos((2 * Math.PI * (hora - 15)) / 24);
  const il = el > 0.5 ? iluminacion(paneles, ocl, az, el, { sombras: conSombras }) : paneles.map(() => ({ lit: 0, cos: 0, celdas: [] }));
  const b = sim.inclinacion * RAD; const g = paneles.map((p, i) => {
    const cos = il[i].cos; let beam = 0;
    if (cos > 0 && irr.dni > 0) { const iam = Math.max(0, 1 - 0.05 * (1 / Math.max(cos, 0.05) - 1)); beam = irr.dni * cos * il[i].lit * iam; }
    return beam + irr.dhi * (1 + Math.cos(b)) / 2 + 0.2 * irr.ghi * (1 - Math.cos(b)) / 2;
  });
  const cad = new Map(); paneles.forEach((p, i) => { if (!cad.has(p.cadena)) cad.set(p.cadena, []); cad.get(p.cadena).push(g[i]); });
  const wCad = [...cad.entries()].map(([id, gs]) => ({ id, n: gs.length, w: irr.ghi > 0 ? potenciaCadena(gs, tamb, sim) : 0 }));
  const dc = wCad.reduce((a, c) => a + c.w, 0);
  return { az, el, irr, tamb, il, g, wCad, dc };
}
const aCA = (dc, sim, kw) => Math.min(kw * 1000, dc * sim.inversor.eta * (1 - PERD.cableado) * (1 - PERD.suciedad) * (1 - PERD.desajuste));

/** Potencia en un instante (fecha y hora solar elegidas): lo que muestra el simulador al mover el Sol. */
export function evaluarInstante(sim, nCadenas, porCadena, inversorKw, dia = sim.dia, hora = sim.hora) {
  const gen = generarPaneles(sim, nCadenas, porCadena); const ocl = oclusores(sim);
  const con = puntoSolar(sim, gen.paneles, ocl, dia, hora, true); const sin = puntoSolar(sim, gen.paneles, ocl, dia, hora, false);
  return {
    ...gen, ...con, acW: aCA(con.dc, sim, inversorKw), acSinSombrasW: aCA(sin.dc, sim, inversorKw), dcSinSombrasW: sin.dc, ocl,
    paneles: gen.paneles.map((p, i) => ({ ...p, lit: con.il[i].lit, celdas: con.il[i].celdas, g: con.g[i], w: potenciaPlaca(sim.panel.wp, con.g[i], con.tamb + 0.031 * con.g[i], sim.panel.gamma) })),
  };
}

/** Producción anual: un día medio por mes, hora a hora, con y sin sombras. */
export function simularAnual(sim, nCadenas, porCadena, inversorKw) {
  const gen = generarPaneles(sim, nCadenas, porCadena); const ocl = oclusores(sim); const N = gen.paneles.length || 1;
  const pp = sim.panel.wp; const meses = []; const T = { poa: 0, poaSin: 0, ideal: 0, termico: 0, sombras: 0, sombrasSin: 0, ghi: 0, dcSin: 0, dcCon: 0 };
  let acCon = 0; let acSin = 0; let recorte = 0;
  for (let m = 0; m < 12; m++) {
    const dia = DIA_MEDIO[m]; let eC = 0; let eS = 0; let poa = 0; let ghi = 0; let ideal = 0; let term = 0; let dcC = 0; let dcS = 0; let rec = 0;
    for (let h = 4.5; h < 20; h += 1) {
      const con = puntoSolar(sim, gen.paneles, ocl, dia, h, true); if (con.irr.ghi <= 0) continue;
      const sin = ocl.length || gen.paneles.length > 1 ? puntoSolar(sim, gen.paneles, ocl, dia, h, false) : con;
      const aC = aCA(con.dc, sim, inversorKw); const aS = aCA(sin.dc, sim, inversorKw);
      eC += aC; eS += aS; dcC += con.dc; dcS += sin.dc; ghi += con.irr.ghi;
      if (con.dc * sim.inversor.eta * 0.95 > inversorKw * 1000) rec += con.dc * sim.inversor.eta * 0.95 - inversorKw * 1000;
      poa += con.g.reduce((a, b) => a + b, 0) / N; ideal += sin.g.reduce((a, g) => a + pp * g / 1000, 0);
      term += sin.g.reduce((a, g) => a + potenciaPlaca(pp, g, sin.tamb + 0.031 * g, sim.panel.gamma), 0);
    }
    const d = DIAS_MES[m];
    meses.push({ mes: MESES[m], kwh: (eC * d) / 1000, kwhSinSombras: (eS * d) / 1000, ghi: (ghi * d) / 1000, poa: (poa * d) / 1000 });
    T.ghi += (ghi * d) / 1000; T.poa += (poa * d) / 1000; T.ideal += (ideal * d) / 1000; T.termico += (term * d) / 1000; T.dcCon += (dcC * d) / 1000; T.dcSin += (dcS * d) / 1000;
    acCon += (eC * d) / 1000; acSin += (eS * d) / 1000; recorte += (rec * d) / 1000;
  }
  const kwp = (N * pp) / 1000; const perdSombras = acSin > 0 ? (1 - acCon / acSin) * 100 : 0;
  return {
    meses, kwh: acCon, kwhSinSombras: acSin, kwhPorKwp: kwp ? acCon / kwp : 0, kwp, perdidaSombrasPct: perdSombras, desborda: gen.desborda, avisoLayout: gen.aviso, separacionFilas: gen.separacionFilas,
    desglose: [
      { k: 'ideal', t: 'Energía ideal a 25 °C (STC)', kwh: T.ideal },
      { k: 'termico', t: 'Pérdidas por temperatura', kwh: T.termico - T.ideal },
      { k: 'sombras', t: 'Pérdidas por sombras', kwh: T.dcCon - T.dcSin },
      { k: 'suciedad', t: 'Suciedad y desajuste', kwh: -(T.dcCon * (1 - (1 - PERD.suciedad) * (1 - PERD.desajuste))) },
      { k: 'cables', t: 'Cableado', kwh: -(T.dcCon * (1 - PERD.cableado) * (1 - PERD.suciedad) * (1 - PERD.desajuste) * 0 + T.dcCon * PERD.cableado) },
      { k: 'inversor', t: 'Rendimiento del inversor', kwh: -(T.dcCon * (1 - sim.inversor.eta)) },
      { k: 'recorte', t: 'Recorte por potencia del inversor', kwh: -recorte },
      { k: 'final', t: 'Energía entregada (CA)', kwh: acCon },
    ],
  };
}

/** Pérdidas por orientación e inclinación (fórmula del Pliego de Condiciones Técnicas del IDAE), en %. */
export function perdidasOrientacion(lat, inclinacion, azimut) {
  const bopt = 3.7 + 0.69 * Math.abs(lat); const alfa = Math.abs(((azimut - 180 + 540) % 360) - 180);
  const db = inclinacion - bopt; const p = inclinacion > 15 ? 100 * (1.2e-4 * db * db + 3.5e-5 * alfa * alfa) : 100 * (1.2e-4 * db * db);
  return { pct: Math.max(0, Math.min(100, p)), inclinacionOptima: bopt };
}

// ── Sombra de cada obstáculo en el suelo (para dibujar el plano) ────────────
function casco(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up = []; for (const q of [...p].reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
export function sombrasSuelo(sim, nCadenas, porCadena, az, el) {
  if (el <= 0.5) return [];
  const s = vectorSol(az, el); const ocl = oclusores(sim); const gen = generarPaneles(sim, nCadenas, porCadena);
  const proy = (v) => [v[0] - (v[2] * s[0]) / s[2], v[1] - (v[2] * s[1]) / s[2]];
  const res = ocl.map((o) => ({ id: o.id, tipo: o.tipo, opac: o.opac, puntos: casco(o.verts.map(proy)) }));
  if (sim.montaje === 'suelo') gen.paneles.forEach((p) => res.push({ id: `p${p.id}`, tipo: 'panel', opac: 1, puntos: casco(p.esq.map(proy)) }));
  return res;
}
export const huellaPaneles = (sim, nCadenas, porCadena) => generarPaneles(sim, nCadenas, porCadena);
export { cross };
