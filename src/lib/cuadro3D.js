// Escenas 3D (three.js) del cuadro eléctrico y de la instalación solar. Unidades: metros.
// Aspecto realista: plásticos con bordes redondeados, tornillos con ranura, terminales, rótulos y
// pantallas con textura, placas con celdas y cristal brillante, casa con ventanas, sombras y reflejos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { U, ALTO, ZONA, SW, CARD_H, PASO_N, SALIDA_TOP, gruposDeDiferenciales, resumenCuadro, infoSalida, disposicion, terminales, unidadesDe, COLOR_FASE } from './cuadroElectrico.js';

const K = 0.09 / ALTO; // píxel de dibujo → metros (un módulo real mide unos 9 cm de alto)
const FONDO = 0.065;   // fondo de un módulo
const hayDocumento = () => typeof document !== 'undefined';

const plastico = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c), roughness: 0.42, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.45, ...o });
const metal = (c, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.32, metalness: 0.85, ...o });
const mate = (c, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.8, metalness: 0.0, ...o });

function sombras(o, emitir = true, recibir = true) { o.traverse?.((m) => { if (m.isMesh) { m.castShadow = emitir; m.receiveShadow = recibir; } }); return o; }

function caja(w, h, d, material, radio = 0) {
  const g = radio > 0 ? new RoundedBoxGeometry(w, h, d, 3, Math.min(radio, w / 2.2, h / 2.2, d / 2.2)) : new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(g, material);
}

/** Textura dibujada con canvas (null si no hay DOM, p. ej. en las pruebas de Node). */
function textura(ancho, alto, dibujar) {
  if (!hayDocumento()) return null;
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const g = c.getContext('2d'); dibujar(g, ancho, alto);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function plano(w, h, tex, extra = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), tex ? new THREE.MeshBasicMaterial({ map: tex, transparent: true, ...extra }) : new THREE.MeshBasicMaterial({ color: 0x000000, visible: false }));
  return m;
}

/** Cable con curva suave pasando por los puntos. */
function cable(puntos, color, r = 0.0014) {
  const curva = puntos.length > 2 ? new THREE.CatmullRomCurve3(puntos, false, 'catmullrom', 0.15) : new THREE.LineCurve3(puntos[0], puntos[1]);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curva, Math.max(4, puntos.length * 8), r, 10, false), plastico(color, { roughness: 0.35, clearcoat: 0.6 }));
  m.castShadow = true; return m;
}

/** Cable de tramos rectos con codos redondeados (para conexiones que no deben verse cortadas). */
function polilinea(grupo, pts, color, r = 0.0019) {
  for (let i = 0; i < pts.length - 1; i++) grupo.add(cable([pts[i], pts[i + 1]], color, r));
  for (let i = 0; i < pts.length; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), plastico(color, { roughness: 0.35 })); b.position.copy(pts[i]); grupo.add(b); }
}
function nudo3D(grupo, x, y, z) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 14, 10), metal('#e0a800', { metalness: 0.6 })); n.position.set(x, y, z); grupo.add(n); }

function tornillo3D(x, y, z) {
  const g = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0066, 0.006, 24), mate('#2b2f33')); aro.rotation.x = Math.PI / 2; g.add(aro);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.0075, 24), metal('#c9ced3')); cab.rotation.x = Math.PI / 2; cab.position.z = 0.0012; g.add(cab);
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const r = caja(0.0078, 0.0011, 0.0006, mate('#1f2327')); r.position.z = 0.0053; r.rotation.z = a; g.add(r); }
  g.position.set(x, y, z); return g;
}

function rotuloModulo(m, w, h) {
  const rotulo = m.tipo === 'fusible_dc' ? `${m.amp || ''}A gPV` : m.tipo === 'diferencial' ? `${m.amp || ''}A ${m.sens || 30}mA`
    : ['contactor', 'general', 'seccionador_dc'].includes(m.tipo) ? `${m.amp || ''}A` : `${m.curva || ''}${m.amp || ''}`;
  return textura(256, Math.max(128, Math.round(256 * h / w)), (g, W, H) => {
    g.clearRect(0, 0, W, H); g.fillStyle = '#111'; g.font = `bold ${Math.round(W * 0.2)}px Arial`; g.textAlign = 'left';
    g.fillText(rotulo, W * 0.08, H * 0.3);
    g.fillStyle = '#555'; g.font = `${Math.round(W * 0.07)}px Arial`; g.fillText(/_dc$/.test(m.tipo) ? `DC ${m.tension || 1000}V` : '230/400V~ 50Hz', W * 0.08, H * 0.4);
    g.fillStyle = '#1f5fc7'; g.font = `bold ${Math.round(W * 0.07)}px Arial`; g.fillText('O-OFF', W * 0.08, H * 0.5);
  });
}

function modulo3D(m, x0, y0) {
  const g = new THREE.Group(); const u = unidadesDe(m); const w = u * U * K; const h = ALTO * K;
  const esBorna = m.tipo === 'borna';
  const cuerpo = caja(w - 0.0006, h, FONDO, esBorna ? plastico('#2f9e44') : plastico('#f4f5f6'), 0.0025); g.add(cuerpo);
  // Frente retranqueado y ranuras entre módulos
  if (!esBorna) {
    const marco = caja(w - 0.004, h * 0.52, 0.004, plastico('#e9ebed'), 0.0015); marco.position.set(0, -h * 0.02, FONDO / 2); g.add(marco);
    const ts = terminales(m); const n = m.tipo === 'inversor' ? 4 : ts.length; const cw = w / n;
    for (let i = 0; i < n; i++) for (const sy of [1, -1]) {
      const bx = -w / 2 + cw * i + cw / 2; const by = sy * (h / 2 - 24 * K);
      const hueco = caja(0.0125, 0.0125, 0.003, mate('#15181b')); hueco.position.set(bx, by, FONDO / 2 + 0.0004); g.add(hueco);
      g.add(tornillo3D(bx, by, FONDO / 2 + 0.002));
    }
    if (m.tipo === 'rele_tension' || m.tipo === 'contador' || m.tipo === 'contador_bidi') {
      const tex = textura(256, 128, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a3138'); gr.addColorStop(1, '#0b0d0f'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = m.tipo === 'rele_tension' ? '#ff3030' : '#9be7ff'; c.font = 'bold 70px monospace'; c.textAlign = 'center'; c.fillText(m.tipo === 'rele_tension' ? '230' : '0123.4', W / 2, H * 0.68); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, W, H * 0.35); });
      const p = caja(w * 0.8, h * 0.28, 0.003, tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.2 }) : mate('#1b2430'), 0.002); p.position.set(0, h * 0.08, FONDO / 2 + 0.003); g.add(p);
    } else if (m.tipo === 'inversor') {
      const tex = textura(256, 160, (c, W, H) => { c.fillStyle = '#e9f2fc'; c.fillRect(0, 0, W, H); c.fillStyle = '#0b4a99'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillText('INVERSOR', W / 2, H * 0.45); c.font = '32px Arial'; c.fillText(`${m.kw || ''} kW`, W / 2, H * 0.75); });
      const p = caja(w * 0.84, h * 0.46, 0.006, tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 }) : plastico('#d7e6f7'), 0.003); p.position.set(0, -h * 0.1, FONDO / 2 + 0.004); g.add(p);
    } else if (m.tipo === 'spd' || m.tipo === 'spd_dc') {
      const p = caja(w * 0.8, h * 0.3, 0.004, plastico('#f5d76e'), 0.002); p.position.set(0, -h * 0.05, FONDO / 2 + 0.003); g.add(p);
    } else if (m.tipo === 'reloj') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.32, w * 0.32, 0.004, 32), plastico('#f4f4f4')); p.rotation.x = Math.PI / 2; p.position.set(0, -h * 0.02, FONDO / 2 + 0.004); g.add(p);
    } else {
      const comun = ['diferencial', 'magneto_dif', 'contactor'].includes(m.tipo);
      const asas = comun ? 1 : u; const aw = comun ? Math.min(u, 2) * U * K - 0.009 : U * K - 0.007;
      for (let i = 0; i < asas; i++) {
        const cx = comun ? -w / 2 + aw / 2 + 0.0045 : -w / 2 + (i + 0.5) * U * K;
        const base = caja(aw, h * 0.12, 0.011, plastico('#14449f'), 0.0015); base.position.set(cx, -h * 0.1, FONDO / 2 + 0.006); g.add(base);
        const palanca = caja(aw - 0.0025, h * 0.15, 0.016, plastico('#2f6fe0', { clearcoat: 0.8 }), 0.0025); palanca.position.set(cx, -h * 0.215, FONDO / 2 + 0.009); g.add(palanca);
      }
      if (m.tipo === 'diferencial' || m.tipo === 'magneto_dif') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 16), plastico('#f08a24')); t.rotation.x = Math.PI / 2; t.position.set(w / 2 - 0.0075, h * 0.12, FONDO / 2 + 0.004); g.add(t); }
      const tex = rotuloModulo(m, w, h);
      if (tex) { const pl = plano(w * 0.9, h * 0.42, tex); pl.position.set(0, h * 0.1, FONDO / 2 + 0.0046); g.add(pl); }
    }
    if (m.etiqueta) {
      const tex = textura(256, 40, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffb04f'); gr.addColorStop(1, '#d9731a'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(String(m.etiqueta).toUpperCase().slice(0, 14), W / 2, H * 0.74); });
      const e = plano(w - 0.003, 0.0065, tex); e.position.set(0, h / 2 - 56 * K, FONDO / 2 + 0.0046); g.add(e);
    }
  }
  g.position.set(x0 + w / 2, -(y0 + ALTO / 2) * K, 0);
  return sombras(g);
}

const Z_RAIL = { L1: 0.000, L2: 0.004, L3: 0.008, N: 0.012, PE: 0.016, '+': 0.000, '-': 0.004 };
const Y_RAIL = { L1: 150, L2: 136, L3: 122, N: 108, PE: 94, '+': 150, '-': 136 };

/** El cuadro entero: caja metálica, carriles DIN, módulos y cables de colores por fase. */
export function construirEscenaCuadro(cuadro) {
  const grupo = new THREE.Group(); const lay = disposicion(cuadro);
  const anchoMax = Math.max(...lay.filas.map((f) => f.ancho), U * 12) * K;
  const alto = lay.alto * K;
  const W = anchoMax + 0.12; const H = alto + 0.04; const cx = anchoMax / 2 - 0.01; const cy = -alto / 2 + ALTO * 0.2 * K;
  const placa = caja(W, H, 0.012, metal('#c9d1d8', { roughness: 0.5, metalness: 0.5 })); placa.position.set(cx, cy, -FONDO / 2 - 0.007); grupo.add(placa);
  // reborde de la caja
  const e = 0.012;
  for (const [w, h, x, y] of [[W + 2 * e, e, cx, cy + H / 2 + e / 2], [W + 2 * e, e, cx, cy - H / 2 - e / 2], [e, H, cx - W / 2 - e / 2, cy], [e, H, cx + W / 2 + e / 2, cy]]) {
    const b = caja(w, h, 0.05, metal('#aab3bb', { roughness: 0.45, metalness: 0.6 })); b.position.set(x, y, -FONDO / 2 + 0.012); grupo.add(b);
  }
  let modulos = 0; let cables = 0; const gruposC = gruposDeDiferenciales(cuadro); const totalC = resumenCuadro(cuadro).total;
  lay.filas.forEach((fila, idx) => {
    const gen = idx === 0 ? fila.mods.find((q) => q.m.tipo === 'general') : null;
    const ancho = Math.max(fila.ancho, U * 8) * K;
    const yc = -(fila.y + ALTO / 2) * K;
    const carril = caja(ancho + 0.02, 0.035, 0.0045, metal('#b9c0c7'), 0.0008); carril.position.set(ancho / 2 - 0.004, yc, -FONDO / 2 + 0.001); grupo.add(carril);
    for (const dy of [-0.0105, 0.0105]) { const r = caja(ancho + 0.02, 0.0016, 0.0055, metal('#8c949c')); r.position.set(ancho / 2 - 0.004, yc + dy, -FONDO / 2 + 0.002); grupo.add(r); }
    const rieles = {};
    for (const { m, x, u } of fila.mods) {
      grupo.add(modulo3D(m, x * K, fila.y)); modulos++;
      if (m.tipo === 'borna') continue;
      const ts = terminales(m); const n = m.tipo === 'inversor' ? 4 : ts.length; if (u !== ts.length && m.tipo !== 'inversor') continue;
      const cw = (u * U) / n;
      const esGen = gen && m === gen.m;
      ts.forEach((t, c) => {
        const px = (x + cw * c + cw / 2) * K; const yTerm = -(fila.y + 11) * K;
        const yRail = -(fila.y - (Y_RAIL[t] ?? 110)) * K; const z = FONDO / 2 + 0.012 + (Z_RAIL[t] || 0);
        const col = COLOR_FASE[t] || '#444';
        // terminal de cable (casquillo) y manguito con rótulo
        const casq = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 0.011, 14), metal('#2a2d31', { metalness: 0.3 })); casq.position.set(px, yTerm + 0.003, FONDO / 2 + 0.003); grupo.add(casq);
        // rótulo del cable (número de circuito y conductor): delante de todos los cables y raíles, para que ninguno lo tape
        const rotulo = `${m.codigo ? m.codigo + ' ' : ''}${t === '+' ? 'DC+' : t === '-' ? 'DC-' : t}`;
        const tex = textura(64, 256, (c, W, H) => { c.fillStyle = '#fafafa'; c.fillRect(0, 0, W, H); c.strokeStyle = '#222'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.fillStyle = col; c.fillRect(0, 0, W, 14); c.translate(W / 2, H / 2 + 6); c.rotate(-Math.PI / 2); c.fillStyle = '#111'; c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(rotulo, 0, 0); });
        const manguito = new THREE.Mesh(new THREE.PlaneGeometry(0.0078, 0.03), tex ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshBasicMaterial({ color: '#f2c200' }));
        manguito.position.set(px, yTerm + 0.027, FONDO / 2 + 0.034); manguito.userData.rotulo = rotulo; grupo.add(manguito);
        const r = 0.012;
        if (esGen) {
          // entrada: los bornes de arriba del general suben hasta el contador (derivación individual)
          const yEnt = -(fila.y - ZONA + 40) * K;
          grupo.add(cable([new THREE.Vector3(px, yTerm + 0.009, FONDO / 2 + 0.006), new THREE.Vector3(px, yEnt, FONDO / 2 + 0.006)], col, 0.0022)); cables++;
          // salida: bornes de abajo → por debajo de la fila → por la izquierda → principio de las barras
          const yb = -(fila.y + ALTO - 11) * K; const yf = -(fila.y + ALTO + 30 + c * 8) * K; const xv = -0.035 - c * 0.007; const zf = FONDO / 2 + 0.012 + (Z_RAIL[t] || 0);
          polilinea(grupo, [new THREE.Vector3(px, yb, FONDO / 2 + 0.006), new THREE.Vector3(px, yf, zf), new THREE.Vector3(xv, yf, zf), new THREE.Vector3(xv, yRail, zf), new THREE.Vector3(-0.02, yRail, zf)], col); cables++;
          nudo3D(grupo, -0.02, yRail, zf);
          if (rieles[t] === undefined) rieles[t] = -0.02 + 0.012;
          return;
        }
        grupo.add(cable([new THREE.Vector3(px, yTerm + 0.009, FONDO / 2 + 0.006), new THREE.Vector3(px, yRail - r, z), new THREE.Vector3(px - r * 0.3, yRail - r * 0.3, z), new THREE.Vector3(px - r, yRail, z)], col)); cables++;
        rieles[t] = Math.max(rieles[t] ?? 0, px);
      });
    }
    // línea de salida de cada módulo y cuadro de información (a dónde va y carga total)
    for (const q of fila.mods) {
      if (q.m.tipo === 'borna') continue;
      const info = infoSalida(q.m, gruposC, totalC); const yT = -(fila.y + ALTO + SALIDA_TOP + q.nivel * PASO_N) * K; const px = q.cx * K;
      if (q.m.tipo !== 'general') {
        const c0 = COLOR_FASE[terminales(q.m)[0]] || '#444';
        grupo.add(cable([new THREE.Vector3(px, -(fila.y + ALTO - 11) * K, FONDO / 2 + 0.012), new THREE.Vector3(px, yT + 0.004, FONDO / 2 + 0.012)], c0, 0.0016)); cables++;
      }
      const tex = textura(656, 248, (c, W, H) => {
        c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = info.col; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8);
        c.fillStyle = info.col; c.fillRect(4, 4, W - 8, 62); c.fillStyle = '#fff'; c.font = 'bold 42px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(info.tit, W / 2, 36);
        c.fillStyle = '#1b2430'; c.textAlign = 'left'; info.l.forEach((l, i) => { c.font = `${i === 0 ? 'bold ' : ''}36px Arial`; c.fillText(l, 18, 100 + i * 48); });
      });
      const tarj = plano(SW * K, CARD_H * K, tex); tarj.position.set((q.cardX + SW / 2) * K, yT - (CARD_H / 2) * K, FONDO / 2 + 0.02); tarj.userData.tarjeta = info.tit; grupo.add(tarj);
    }
    if (gen) {
      const gx = (gen.x + (gen.u * U) / 2) * K; const yEnt = -(fila.y - ZONA + 40) * K;
      const kwh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 32), plastico('#f4f5f6')); kwh.rotation.x = Math.PI / 2; kwh.position.set(gx, yEnt + 0.02, FONDO / 2 + 0.01); grupo.add(kwh);
      const tk = textura(512, 96, (c, W, H) => { c.fillStyle = '#0b4a99'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = 'bold 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ENTRADA DESDE CONTADOR (D.I.)', W / 2, H / 2); });
      const et = plano(0.12, 0.0225, tk); et.position.set(gx + 0.085, yEnt + 0.02, FONDO / 2 + 0.04); grupo.add(et);
      const tc = textura(128, 64, (c, W, H) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#111'; c.font = 'bold 36px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('kWh', W / 2, H / 2); });
      const ec = plano(0.024, 0.012, tc); ec.position.set(gx, yEnt + 0.02, FONDO / 2 + 0.02); grupo.add(ec);
    }
    if (idx > 0) {
      const ant = lay.filas[idx - 1]; const previos = new Set(ant.mods.flatMap(({ m }) => (m.tipo === 'borna' ? [] : terminales(m)))); let kk = 0;
      for (const t of ['L1', 'L2', 'L3', 'N']) {
        if (rieles[t] === undefined || !previos.has(t)) continue;
        const z = FONDO / 2 + 0.012 + (Z_RAIL[t] || 0); const xv = -0.035 - kk * 0.007; kk++;
        const y0 = -(ant.y - (Y_RAIL[t] ?? 110)) * K; const y1 = -(fila.y - (Y_RAIL[t] ?? 110)) * K;
        polilinea(grupo, [new THREE.Vector3(-0.02, y0, z), new THREE.Vector3(xv, y0, z), new THREE.Vector3(xv, y1, z), new THREE.Vector3(-0.02, y1, z)], COLOR_FASE[t] || '#444'); cables++;
        nudo3D(grupo, -0.02, y0, z); nudo3D(grupo, -0.02, y1, z);
      }
    }
    for (const [t, xm] of Object.entries(rieles)) {
      const yRail = -(fila.y - (Y_RAIL[t] ?? 110)) * K; const z = FONDO / 2 + 0.012 + (Z_RAIL[t] || 0);
      grupo.add(cable([new THREE.Vector3(-0.02, yRail, z), new THREE.Vector3(xm - 0.012, yRail, z)], COLOR_FASE[t] || '#444', 0.0021)); cables++;
    }
  });
  sombras(grupo);
  const cajaCam = new THREE.Box3().setFromObject(grupo); const centro = cajaCam.getCenter(new THREE.Vector3());
  return { grupo, caja: cajaCam, centro, modulos, cables };
}

/** Panel fotovoltaico: cristal con celdas y busbars, marco de aluminio y caja de conexiones. */
function panel3D(pw, ph, tono) {
  const p = new THREE.Group(); p.userData.panel = true;
  const marco = caja(pw, 0.04, ph, metal('#c4ccd4', { roughness: 0.4 }), 0.006); p.add(marco);
  const tex = textura(256, 440, (c, W, H) => {
    c.fillStyle = tono; c.fillRect(0, 0, W, H);
    const cols = 6; const filas = 10; const m = 8; const cw = (W - 2 * m) / cols; const ch = (H - 2 * m) / filas;
    for (let i = 0; i < cols; i++) for (let j = 0; j < filas; j++) {
      const gr = c.createLinearGradient(0, 0, cw, ch); gr.addColorStop(0, '#2a4f86'); gr.addColorStop(1, '#13294d');
      c.fillStyle = gr; c.fillRect(m + i * cw + 1.5, m + j * ch + 1.5, cw - 3, ch - 3);
      c.fillStyle = 'rgba(190,210,235,.55)'; for (const f of [0.33, 0.66]) c.fillRect(m + i * cw + cw * f, m + j * ch + 1.5, 1, ch - 3);
    }
  });
  const cristal = caja(pw - 0.07, 0.012, ph - 0.07, tex ? new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }) : plastico(tono, { roughness: 0.2 }), 0.002);
  cristal.position.y = 0.022; p.add(cristal);
  const cj = caja(0.14, 0.03, 0.08, mate('#15181b'), 0.004); cj.position.set(0, -0.03, -ph * 0.28); p.add(cj);
  return p;
}

/** Instalación solar: casa con tejado inclinado, placas por cadenas, inversor, cuadro y cableado. */
export function construirEscenaSolar({ cadenas = [{ paneles: 10, wp: 450 }], inversorKw = 5, bateria = false, inclinacion = 30 } = {}) {
  const grupo = new THREE.Group();
  const total = cadenas.reduce((a, c) => a + (Number(c.paneles) || 0), 0);
  const pw = 1.05, ph = 1.75, sep = 0.04;
  const cols = Math.max(2, Math.min(10, Math.ceil(Math.sqrt(total * 1.4))));
  const filas = Math.max(1, Math.ceil(total / cols));
  const inclin = inclinacion * Math.PI / 180;
  const largoTejado = cols * (pw + sep) + 1.5;
  const casaW = Math.max(8, largoTejado), casaD = Math.max(6, 2 * Math.cos(inclin) * (filas * (ph + sep) + 1)), casaH = 3;
  // suelo con hierba
  const hierba = textura(256, 256, (c, W, H) => { c.fillStyle = '#7fae63'; c.fillRect(0, 0, W, H); for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(${40 + Math.random() * 40},${100 + Math.random() * 60},${40 + Math.random() * 30},.45)`; c.fillRect(Math.random() * W, Math.random() * H, 2, 5); } });
  if (hierba) { hierba.wrapS = hierba.wrapT = THREE.RepeatWrapping; hierba.repeat.set(10, 8); }
  const suelo = caja(36, 0.1, 28, hierba ? new THREE.MeshStandardMaterial({ map: hierba, roughness: 1 }) : mate('#7fae63')); suelo.position.set(casaW / 2, -0.05, 0); grupo.add(suelo);
  const pared = textura(256, 256, (c, W, H) => { c.fillStyle = '#eee6d8'; c.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(120,110,95,${Math.random() * 0.07})`; c.fillRect(Math.random() * W, Math.random() * H, 3, 3); } });
  const casa = caja(casaW, casaH, casaD, pared ? new THREE.MeshStandardMaterial({ map: pared, roughness: 0.95 }) : mate('#e7e1d6')); casa.position.set(casaW / 2, casaH / 2, 0); grupo.add(casa);
  // ventanas y puerta en la fachada frontal (+z)
  const cristalV = new THREE.MeshPhysicalMaterial({ color: 0x9cc7e8, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 });
  for (const vx of [0.2, 0.62]) {
    const marcoV = caja(1.3, 1.1, 0.08, mate('#ffffff'), 0.01); marcoV.position.set(casaW * vx, 1.7, casaD / 2 + 0.02); grupo.add(marcoV);
    const v = caja(1.15, 0.95, 0.09, cristalV); v.position.set(casaW * vx, 1.7, casaD / 2 + 0.03); grupo.add(v);
  }
  const puerta = caja(1.0, 2.1, 0.09, mate('#6b4a2f'), 0.01); puerta.position.set(casaW * 0.42, 1.05, casaD / 2 + 0.03); grupo.add(puerta);
  // tejado a dos aguas (la vertiente sur lleva las placas)
  const th = Math.tan(inclin) * casaD / 2; const lado = Math.hypot(casaD / 2, th);
  for (const s of [1, -1]) {
    const t = caja(casaW + 0.5, 0.14, lado + 0.3, mate('#9a4f3f', { roughness: 0.9 }), 0.02); t.position.set(casaW / 2, casaH + th / 2 + 0.05, s * casaD / 4); t.rotation.x = s * Math.atan2(th, casaD / 2); grupo.add(t);
  }
  const chim = caja(0.5, 1.4, 0.5, mate('#9c8f80')); chim.position.set(casaW * 0.82, casaH + th + 0.1, -casaD * 0.18); grupo.add(chim);
  // árboles
  for (const [tx, tz, s] of [[-3, 6, 1.2], [casaW + 4, -5, 1.5], [-5, -4, 1.0]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.22 * s, 1.6 * s, 10), mate('#6a4a2b')); tr.position.set(tx, 0.8 * s, tz); grupo.add(tr);
    for (const [dy, r] of [[2.0, 1.2], [2.8, 0.9]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(r * s, 16, 12), mate('#3f8a3f')); f.position.set(tx, dy * s, tz); grupo.add(f); }
  }
  // placas sobre la vertiente sur
  const tonos = ['#16305a', '#1a3a6b', '#142a50', '#1d4278', '#122547', '#234b86'];
  let k = 0; const posiciones = [];
  cadenas.forEach((c, ci) => {
    for (let n = 0; n < (Number(c.paneles) || 0); n++, k++) {
      const col = k % cols, fil = Math.floor(k / cols);
      const p = panel3D(pw, ph, tonos[ci % tonos.length]);
      const sLado = 0.5 + (fil + 0.5) * (ph + sep);
      p.position.set(0.75 + col * (pw + sep) + pw / 2, casaH + th - sLado * Math.sin(inclin) + 0.2, sLado * Math.cos(inclin));
      p.rotation.x = inclin; grupo.add(p); posiciones.push(p.position.clone());
    }
  });
  // inversor, cuadro y batería en la pared lateral
  const xp = casaW + 0.08;
  const texInv = textura(128, 200, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f4f8fc'); gr.addColorStop(1, '#cfd9e4'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = '#0b4a99'; c.font = 'bold 22px Arial'; c.textAlign = 'center'; c.fillText('INVERSOR', W / 2, 40); c.font = '20px Arial'; c.fillText(`${inversorKw} kW`, W / 2, 66); c.fillStyle = '#0c1116'; c.fillRect(24, 90, 80, 46); c.fillStyle = '#42e08a'; c.beginPath(); c.arc(40, 160, 6, 0, 7); c.fill(); });
  const inv = caja(0.2, 0.75, 0.55, texInv ? new THREE.MeshStandardMaterial({ map: texInv, roughness: 0.35 }) : plastico('#e8f1fb'), 0.02); inv.position.set(xp, 1.7, 1.4); grupo.add(inv);
  const cua = caja(0.16, 0.7, 0.5, metal('#cfd6dc', { roughness: 0.5, metalness: 0.4 }), 0.01); cua.position.set(xp, 1.7, 0.45); grupo.add(cua);
  if (bateria) { const b = caja(0.28, 0.85, 0.6, plastico('#2e9c40'), 0.03); b.position.set(xp + 0.04, 0.5, 1.4); grupo.add(b); }
  // cableado DC (rojo/negro) por la cubierta y bajante en tubo hasta el inversor, y AC al cuadro
  const bajada = new THREE.Vector3(xp, 2.1, 1.4);
  if (posiciones.length) {
    const alto = posiciones[0].clone();
    grupo.add(cable([alto, new THREE.Vector3(casaW * 0.5, alto.y + 0.05, alto.z), new THREE.Vector3(casaW + 0.15, casaH + 0.1, alto.z - 0.3), new THREE.Vector3(xp, casaH - 0.3, 1.4), bajada], '#e3262e', 0.012));
    grupo.add(cable([alto.clone().add(new THREE.Vector3(0, -0.04, 0.05)), new THREE.Vector3(casaW * 0.5, alto.y + 0.01, alto.z + 0.05), new THREE.Vector3(casaW + 0.18, casaH + 0.06, alto.z - 0.25), new THREE.Vector3(xp + 0.04, casaH - 0.3, 1.4), bajada.clone().add(new THREE.Vector3(0.04, 0, 0))], '#111111', 0.012));
  }
  grupo.add(cable([new THREE.Vector3(xp, 1.6, 1.15), new THREE.Vector3(xp + 0.06, 1.6, 0.8), new THREE.Vector3(xp, 1.6, 0.7)], COLOR_FASE.L1, 0.012));
  sombras(grupo);
  const cajaCam = new THREE.Box3().setFromObject(grupo); const centro = cajaCam.getCenter(new THREE.Vector3());
  return { grupo, caja: cajaCam, centro, paneles: total, kwp: cadenas.reduce((a, c) => a + (c.paneles * c.wp) / 1000, 0), inversorKw };
}

export function liberar(grupo) {
  grupo.traverse((o) => {
    o.geometry?.dispose?.();
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    ms.forEach((m) => { m?.map?.dispose?.(); m?.dispose?.(); });
  });
}
