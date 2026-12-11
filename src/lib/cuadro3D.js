// Escenas 3D (three.js) del cuadro eléctrico y de la instalación solar. Unidades: metros.
import * as THREE from 'three';
import { U, ALTO, disposicion, terminales, unidadesDe, COLOR_FASE } from './cuadroElectrico.js';

const K = 0.09 / ALTO; // píxel de dibujo → metros (un módulo real mide unos 9 cm de alto)
const FONDO = 0.065;   // fondo de un módulo
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: 0.55, metalness: 0.05, ...o });
const caja = (w, h, d, c, o) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, o));

/** Cilindro (cable) entre dos puntos. */
function cable(a, b, color, r = 0.0014) {
  const v = new THREE.Vector3().subVectors(b, a); const l = v.length() || 1e-6;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8), mat(color, { roughness: 0.4 }));
  m.position.copy(a).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  return m;
}

function modulo3D(m, x0, y0) {
  const g = new THREE.Group(); const u = unidadesDe(m); const w = u * U * K; const h = ALTO * K;
  const esBorna = m.tipo === 'borna';
  const cuerpo = caja(w, h, FONDO, esBorna ? '#2f9e44' : '#f3f4f6'); g.add(cuerpo);
  if (!esBorna) {
    const ts = terminales(m); const n = m.tipo === 'inversor' ? 4 : ts.length; const cw = w / n;
    for (let i = 0; i < n; i++) for (const sy of [1, -1]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.01, 16), mat('#c7ccd1', { metalness: 0.6 }));
      t.rotation.x = Math.PI / 2; t.position.set(-w / 2 + cw * i + cw / 2, sy * (h / 2 - 24 * K), FONDO / 2 + 0.004); g.add(t);
    }
    // frontal: manetas azules o pantalla
    if (m.tipo === 'rele_tension' || m.tipo === 'contador' || m.tipo === 'contador_bidi') {
      const p = caja(w * 0.8, h * 0.28, 0.004, '#1b2430'); p.position.set(0, h * 0.08, FONDO / 2 + 0.002); g.add(p);
    } else if (m.tipo === 'inversor') {
      const p = caja(w * 0.8, h * 0.42, 0.006, '#d7e6f7'); p.position.set(0, -h * 0.1, FONDO / 2 + 0.003); g.add(p);
    } else if (m.tipo === 'spd' || m.tipo === 'spd_dc') {
      const p = caja(w * 0.8, h * 0.3, 0.004, '#f5d76e'); p.position.set(0, -h * 0.05, FONDO / 2 + 0.002); g.add(p);
    } else {
      const comun = ['diferencial', 'magneto_dif', 'contactor'].includes(m.tipo);
      const asas = comun ? 1 : u; const aw = comun ? Math.min(u, 2) * U * K - 0.008 : U * K - 0.006;
      for (let i = 0; i < asas; i++) {
        const a = caja(aw, h * 0.2, 0.014, '#1f5fc7'); a.position.set(comun ? -w / 2 + aw / 2 + 0.004 : -w / 2 + (i + 0.5) * U * K, -h * 0.12, FONDO / 2 + 0.007); g.add(a);
      }
      if (m.tipo === 'diferencial' || m.tipo === 'magneto_dif') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.006, 12), mat('#f08a24')); t.rotation.x = Math.PI / 2; t.position.set(w / 2 - 0.007, h * 0.12, FONDO / 2 + 0.003); g.add(t); }
    }
    if (m.etiqueta) { const e = caja(w - 0.003, 0.006, 0.002, '#f08a24'); e.position.set(0, h / 2 - 56 * K, FONDO / 2 + 0.001); g.add(e); }
  }
  g.position.set(x0 + w / 2, -(y0 + ALTO / 2) * K, 0);
  return g;
}

/** El cuadro entero: caja metálica, carriles DIN, módulos y cables de colores por fase. */
export function construirEscenaCuadro(cuadro) {
  const grupo = new THREE.Group(); const lay = disposicion(cuadro);
  const anchoMax = Math.max(...lay.filas.map((f) => f.ancho), U * 12) * K;
  const alto = lay.alto * K;
  const placa = caja(anchoMax + 0.12, alto + 0.04, 0.012, '#cfd6dc', { metalness: 0.2 }); placa.position.set(anchoMax / 2 - 0.01, -alto / 2 + ALTO * 0.2 * K, -FONDO / 2 - 0.007); grupo.add(placa);
  const marco = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(anchoMax + 0.12, alto + 0.04, 0.012)), new THREE.LineBasicMaterial({ color: 0x64748b }));
  marco.position.copy(placa.position); grupo.add(marco);
  let modulos = 0; let cables = 0;
  lay.filas.forEach((fila, i) => {
    const carril = caja(Math.max(fila.ancho, U * 8) * K + 0.02, 0.035, 0.004, '#9aa3ab', { metalness: 0.7 });
    carril.position.set(Math.max(fila.ancho, U * 8) * K / 2 - 0.004, -(fila.y + ALTO / 2) * K, -FONDO / 2 + 0.001); grupo.add(carril);
    const rieles = {};
    for (const { m, x, u } of fila.mods) {
      grupo.add(modulo3D(m, x * K, fila.y)); modulos++;
      if (m.tipo === 'borna') continue;
      const ts = terminales(m); const n = m.tipo === 'inversor' ? 4 : ts.length; if (u !== ts.length && m.tipo !== 'inversor') continue;
      const cw = (u * U) / n;
      ts.forEach((t, c) => {
        const cx = (x + cw * c + cw / 2) * K; const yTerm = -(fila.y + 11) * K;
        const yRail = -(fila.y - ({ L1: 150, L2: 136, L3: 122, N: 108, PE: 94, '+': 150, '-': 136 }[t] ?? 110)) * K;
        const z = FONDO / 2 + 0.012 + ({ L1: 0.000, L2: 0.004, L3: 0.008, N: 0.012, PE: 0.016, '+': 0.000, '-': 0.004 }[t] || 0);
        const col = COLOR_FASE[t] || '#444';
        grupo.add(cable(new THREE.Vector3(cx, yTerm, z), new THREE.Vector3(cx, yRail, z), col)); cables++;
        rieles[t] = Math.max(rieles[t] ?? 0, cx);
      });
    }
    for (const [t, xm] of Object.entries(rieles)) {
      const yRail = -(fila.y - ({ L1: 150, L2: 136, L3: 122, N: 108, PE: 94, '+': 150, '-': 136 }[t] ?? 110)) * K;
      const z = FONDO / 2 + 0.012 + ({ L1: 0, L2: 0.004, L3: 0.008, N: 0.012, PE: 0.016, '+': 0, '-': 0.004 }[t] || 0);
      grupo.add(cable(new THREE.Vector3(-0.02, yRail, z), new THREE.Vector3(xm, yRail, z), COLOR_FASE[t] || '#444', 0.0021)); cables++;
    }
  });
  const cajaCam = new THREE.Box3().setFromObject(grupo); const centro = cajaCam.getCenter(new THREE.Vector3());
  return { grupo, caja: cajaCam, centro, modulos, cables };
}

/** Instalación solar: casa con tejado inclinado, placas por cadenas, inversor, cuadro y cableado. */
export function construirEscenaSolar({ cadenas = [{ paneles: 10, wp: 450 }], inversorKw = 5, bateria = false, inclinacion = 30 } = {}) {
  const grupo = new THREE.Group();
  const suelo = caja(30, 0.1, 22, '#9cc08a'); suelo.position.set(4, -0.05, 0); grupo.add(suelo);
  const total = cadenas.reduce((a, c) => a + (Number(c.paneles) || 0), 0);
  const pw = 1.05, ph = 1.75, sep = 0.04;
  const cols = Math.max(2, Math.min(10, Math.ceil(Math.sqrt(total * 1.4))));
  const filas = Math.max(1, Math.ceil(total / cols));
  const inclin = inclinacion * Math.PI / 180;
  const largoTejado = cols * (pw + sep) + 1.5;
  const casaW = Math.max(8, largoTejado), casaD = Math.max(6, 2 * Math.cos(inclin) * (filas * (ph + sep) + 1)), casaH = 3;
  const casa = caja(casaW, casaH, casaD, '#e7e1d6'); casa.position.set(casaW / 2, casaH / 2, 0); grupo.add(casa);
  // tejado a dos aguas (la vertiente sur lleva las placas)
  const th = Math.tan(inclinacion * Math.PI / 180) * casaD / 2; const lado = Math.hypot(casaD / 2, th);
  for (const s of [1, -1]) {
    const t = caja(casaW + 0.4, 0.12, lado, '#8b4a3c'); t.position.set(casaW / 2, casaH + th / 2, s * casaD / 4); t.rotation.x = s * Math.atan2(th, casaD / 2); grupo.add(t);
  }
  const colores = ['#1b3a6b', '#1f4e8c', '#183060', '#24508f', '#162a52', '#2b5c9e'];
  let k = 0; const posiciones = [];
  cadenas.forEach((c, ci) => {
    for (let n = 0; n < (Number(c.paneles) || 0); n++, k++) {
      const col = k % cols, fil = Math.floor(k / cols);
      const p = new THREE.Group();
      p.add(caja(pw, 0.035, ph, '#cbd5e1', { metalness: 0.6 }));
      const cel = caja(pw - 0.06, 0.04, ph - 0.06, colores[ci % colores.length], { roughness: 0.25, metalness: 0.3 }); cel.position.y = 0.002; p.add(cel);
      for (let l = 1; l < 6; l++) { const r = caja(pw - 0.06, 0.042, 0.006, '#9db7dd'); r.position.set(0, 0.002, -ph / 2 + 0.03 + l * (ph - 0.06) / 6); p.add(r); }
      const sLado = 0.5 + (fil + 0.5) * (ph + sep); // distancia a la cumbrera, a lo largo de la vertiente
      p.position.set(0.75 + col * (pw + sep) + pw / 2, casaH + th - sLado * Math.sin(inclin) + 0.1, sLado * Math.cos(inclin));
      p.rotation.x = inclin;
      grupo.add(p); posiciones.push(p.position.clone());
    }
  });
  // inversor y cuadro en la pared
  const inv = caja(0.55, 0.7, 0.2, '#e8f1fb'); inv.position.set(casaW + 0.1, 1.6, 1.4); inv.rotation.y = 0; grupo.add(inv);
  const cua = caja(0.5, 0.65, 0.15, '#cfd6dc', { metalness: 0.3 }); cua.position.set(casaW + 0.1, 1.6, 0.5); grupo.add(cua);
  if (bateria) { const b = caja(0.6, 0.8, 0.25, '#2e9c40'); b.position.set(casaW + 0.15, 0.5, 1.4); grupo.add(b); }
  // cableado DC (rojo/negro) desde las placas al inversor y AC hasta el cuadro
  const bajada = new THREE.Vector3(casaW + 0.1, 1.9, 1.4);
  if (posiciones.length) {
    const alto = posiciones[0].clone();
    grupo.add(cable(alto, new THREE.Vector3(casaW + 0.1, alto.y, alto.z), '#e3262e', 0.012));
    grupo.add(cable(new THREE.Vector3(casaW + 0.1, alto.y, alto.z), bajada, '#e3262e', 0.012));
    grupo.add(cable(alto.clone().add(new THREE.Vector3(0, -0.03, 0)), new THREE.Vector3(casaW + 0.16, alto.y - 0.03, alto.z), '#111', 0.012));
  }
  grupo.add(cable(new THREE.Vector3(casaW + 0.1, 1.5, 1.4), new THREE.Vector3(casaW + 0.1, 1.5, 0.5), '#8d9399', 0.012));
  const cajaCam = new THREE.Box3().setFromObject(grupo); const centro = cajaCam.getCenter(new THREE.Vector3());
  return { grupo, caja: cajaCam, centro, paneles: total, kwp: cadenas.reduce((a, c) => a + (c.paneles * c.wp) / 1000, 0), inversorKw };
}

export function liberar(grupo) {
  grupo.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => m?.dispose?.()); });
}
