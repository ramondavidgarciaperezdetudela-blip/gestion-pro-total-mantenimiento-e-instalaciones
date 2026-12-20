/**
 * plano3DReal.js — construye la escena 3D REAL (three.js / WebGL) del plano de instalación.
 *
 * Mismos datos que la vista isométrica (paredes, equipos, conexiones en píxeles del plano) pero
 * como mallas 3D de verdad, que se pueden girar, acercar y recorrer por dentro:
 *  - Salas y cámaras: suelo, muros con su espesor y color, puertas (hoja abierta) y ventanas
 *    (cristal) que abren hueco real en el muro, techo opcional.
 *  - Equipos con forma reconocible: evaporador con ventiladores, condensadora con ventilador y
 *    batería, split de pared, cassette, conductos, rejillas, central, cuadro, vitrina, arcón…
 *  - Tuberías (aspiración aislada + línea de líquido), conductos, cables y desagües, a su altura.
 *
 * Unidades: METROS. Plano (x, y) → escena (x, 0, z=y): X a la derecha, Z hacia abajo del plano, Y arriba.
 * No toca el DOM: se puede probar en Node (sin WebGL) contando mallas.
 */
import * as THREE from 'three';
export { THREE };
import { CAT_COLOR } from './planoFrigorificoCatalogo.js';
import { esHueco, huecosDePared } from './planoHuecos.js';
import { materialDe, espesorPared, tieneCamaraAire, grosorCamaraAire } from './planoParedes.js';
import {
  ALTURA_SUELO, altoPared, recintosDe, altoEquipo, cotaEquipo, techoEn, claseDe, pintura,
} from './planoVista3D.js';
import { esCad, trazadoCad } from './planoCad.js';

const col = (c) => new THREE.Color(c);
const matCache = new Map();
/** Material estándar compartido por color y opciones, para no crear miles de materiales. */
function mat(color, { alfa = 1, rugoso = 0.7, metal = 0.05, emisivo = null } = {}) {
  const k = `${color}|${alfa}|${rugoso}|${metal}|${emisivo}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: col(color), roughness: rugoso, metalness: metal, transparent: alfa < 1, opacity: alfa, depthWrite: alfa >= 1 });
    if (emisivo) { m.emissive = col(emisivo); m.emissiveIntensity = 0.6; }
    matCache.set(k, m);
  }
  return m;
}
const texCache = new Map();
/** Textura de ladrillo o bloque dibujada al vuelo (solo en navegador; en Node no hay canvas). */
function texturaMuro(tipo, color) {
  if (typeof document === 'undefined') return null;
  const k = `${tipo}|${color}`;
  if (texCache.has(k)) return texCache.get(k);
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
  const cx = cv.getContext('2d');
  cx.fillStyle = color; cx.fillRect(0, 0, 128, 128);
  cx.strokeStyle = 'rgba(245,245,244,0.85)'; cx.lineWidth = 3;
  const alto = tipo === 'ladrillo' ? 16 : 32; const largo = tipo === 'ladrillo' ? 40 : 64;
  for (let y = 0; y < 128; y += alto) {
    cx.beginPath(); cx.moveTo(0, y); cx.lineTo(128, y); cx.stroke();
    const off = ((y / alto) % 2) * (largo / 2);
    for (let x = -off; x < 128; x += largo) { cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x, y + alto); cx.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  texCache.set(k, t);
  return t;
}
export const liberarMateriales = () => { matCache.forEach((m) => m.dispose()); matCache.clear(); texCache.forEach((t) => t.dispose()); texCache.clear(); };

function caja(w, h, d, color, x, y, z, opts = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = opts.alfa === undefined || opts.alfa >= 1;
  m.receiveShadow = true;
  return m;
}
function cilindro(rSup, rInf, h, color, x, y, z, opts = {}, seg = 24) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rSup, rInf, h, seg), mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
/** Aristas finas para que los volúmenes se lean bien. */
function conAristas(mesh, color = '#0f172a', alfa = 0.35) {
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: col(color), transparent: true, opacity: alfa }));
  mesh.add(l);
  return mesh;
}

/** Ventilador axial visto de frente: disco oscuro, aro y aspas. Mira hacia +Z local. */
function ventilador(r, color = '#1f2937') {
  const g = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.07, 8, 28), mat('#94a3b8', { metal: 0.4, rugoso: 0.4 }));
  g.add(aro);
  const disco = new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat(color, { rugoso: 0.9 }));
  disco.position.z = -0.002; g.add(disco);
  for (let i = 0; i < 5; i++) {
    const aspa = new THREE.Mesh(new THREE.BoxGeometry(r * 0.85, r * 0.28, 0.006), mat('#cbd5e1', { metal: 0.3 }));
    aspa.position.set(Math.cos((i * 2 * Math.PI) / 5) * r * 0.45, Math.sin((i * 2 * Math.PI) / 5) * r * 0.45, 0.01);
    aspa.rotation.z = (i * 2 * Math.PI) / 5 + 0.4;
    g.add(aspa);
  }
  const eje = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.03, 12), mat('#475569'));
  eje.rotation.x = Math.PI / 2; eje.position.z = 0.012; g.add(eje);
  return g;
}

// ── Modelos de equipos (origen en el centro de la huella, base en y = 0; frente = +Z local) ─────────

function modeloEquipo(el, clase, ancho, fondo, alto, catColor) {
  const g = new THREE.Group();
  const cuerpo = pintura(el.type, clase, catColor);
  const C = (w, h, d, c, x, y, z, o) => { const m = caja(w, h, d, c, x, y, z, o); g.add(m); return m; };

  switch (clase) {
    case 'evaporador': {
      const cu = C(ancho, alto, fondo, '#e5e7eb', 0, alto / 2, 0, { rugoso: 0.5, metal: 0.15 }); conAristas(cu);
      C(ancho * 0.96, 0.03, fondo * 0.96, '#94a3b8', 0, 0.015, 0, { metal: 0.3 });      // bandeja de goteo
      const n = Math.max(1, Math.min(4, Math.round(ancho / 0.55)));
      const r = Math.min(alto * 0.4, (ancho / n) * 0.45, 0.3);
      for (let i = 0; i < n; i++) {
        const v = ventilador(r);
        v.position.set((-ancho / 2) + (ancho / n) * (i + 0.5), alto / 2, fondo / 2 + 0.004);
        g.add(v);
      }
      break;
    }
    case 'condensadora': {
      const cu = C(ancho, alto, fondo, '#d1d5db', 0, alto / 2, 0, { rugoso: 0.55, metal: 0.25 }); conAristas(cu);
      C(ancho * 1.02, 0.04, fondo * 1.02, '#9ca3af', 0, alto + 0.02, 0);                // tapa
      const r = Math.min(ancho, fondo) * 0.38;
      const v = ventilador(r, '#111827'); v.rotation.x = -Math.PI / 2; v.position.set(0, alto + 0.045, 0); g.add(v);
      const rej = new THREE.Mesh(new THREE.TorusGeometry(r * 0.66, 0.006, 6, 24), mat('#6b7280')); rej.rotation.x = Math.PI / 2; rej.position.set(0, alto + 0.06, 0); g.add(rej);
      for (let i = 0; i < 8; i++) {   // rejilla del lado de la batería
        C(ancho * 0.9, 0.012, 0.01, '#6b7280', 0, alto * (0.12 + 0.1 * i), fondo / 2 + 0.006);
      }
      C(ancho * 1.04, 0.05, 0.06, '#475569', 0, 0.025, fondo / 2 - 0.1); C(ancho * 1.04, 0.05, 0.06, '#475569', 0, 0.025, -fondo / 2 + 0.1); // bancada
      break;
    }
    case 'split': {
      const cu = C(ancho, alto, fondo, '#f8fafc', 0, alto / 2, 0, { rugoso: 0.35 }); conAristas(cu, '#94a3b8', 0.5);
      C(ancho * 0.94, alto * 0.18, 0.012, '#cbd5e1', 0, alto * 0.18, fondo / 2 + 0.004);   // lamas de salida
      C(ancho * 0.5, 0.006, 0.006, '#22c55e', ancho * 0.25, alto * 0.78, fondo / 2 + 0.006, { emisivo: '#22c55e' });
      break;
    }
    case 'central': {
      const cu = C(ancho, alto * 0.7, fondo, '#2563eb', 0, alto * 0.35, 0, { metal: 0.2 }); conAristas(cu);
      C(ancho * 0.9, alto * 0.18, fondo * 0.9, '#1e3a5f', 0, alto * 0.79, 0);
      const n = Math.max(2, Math.min(4, Math.round(ancho / 0.5)));
      for (let i = 0; i < n; i++) g.add(cilindro(0.11, 0.11, alto * 0.22, '#0f172a', (-ancho / 2) + (ancho / n) * (i + 0.5), alto * 0.9, 0, { metal: 0.4 }));
      g.add(cilindro(0.14, 0.14, alto * 0.45, '#475569', ancho * 0.3, alto * 0.22, fondo * 0.15, { metal: 0.5 }));
      break;
    }
    case 'panel': {
      // Panel fotovoltaico inclinado hacia el sur (+Z) sobre su estructura; la inclinación sale de la ficha.
      const inc = Math.min(60, Math.max(0, Number(el.datos?.inclinacion_grados) || 30)) * Math.PI / 180;
      const marco = new THREE.Group();
      marco.add(caja(ancho, 0.04, fondo, '#cbd5e1', 0, 0, 0, { metal: 0.5 }));
      marco.add(caja(ancho * 0.96, 0.012, fondo * 0.96, '#1e3a8a', 0, 0.026, 0, { metal: 0.6, rugoso: 0.25 }));
      for (let i = 1; i < 6; i++) marco.add(caja(0.006, 0.004, fondo * 0.96, '#93c5fd', -ancho * 0.48 + (ancho * 0.96 * i) / 6, 0.034, 0));
      for (let j = 1; j < 10; j++) marco.add(caja(ancho * 0.96, 0.004, 0.005, '#93c5fd', 0, 0.034, -fondo * 0.48 + (fondo * 0.96 * j) / 10));
      marco.rotation.x = inc;
      const mitad = Math.sin(inc) * fondo / 2;
      const alz = mitad + 0.3;
      marco.position.y = alz;
      g.add(marco);
      const zf = (fondo / 2) * Math.cos(inc);
      for (const sx of [-1, 1]) {
        C(0.04, alz - mitad, 0.04, '#64748b', sx * ancho * 0.38, (alz - mitad) / 2, zf);          // pata delantera (baja)
        C(0.04, alz + mitad, 0.04, '#64748b', sx * ancho * 0.38, (alz + mitad) / 2, -zf);         // pata trasera (alta)
      }
      break;
    }
    case 'cuadro': {
      const cu = C(ancho, alto, fondo, '#9ca3af', 0, alto / 2, 0, { metal: 0.3 }); conAristas(cu);
      C(ancho * 0.88, alto * 0.9, 0.012, '#d1d5db', 0, alto / 2, fondo / 2 + 0.004);
      C(0.02, 0.18, 0.02, '#111827', ancho * 0.36, alto / 2, fondo / 2 + 0.014);
      C(0.04, 0.04, 0.008, '#22c55e', -ancho * 0.3, alto * 0.82, fondo / 2 + 0.01, { emisivo: '#22c55e' });
      break;
    }
    case 'vitrina': {
      C(ancho, alto * 0.45, fondo, '#475569', 0, alto * 0.225, 0);
      C(ancho * 0.96, alto * 0.55, fondo * 0.96, '#bae6fd', 0, alto * 0.725, 0, { alfa: 0.35, rugoso: 0.1 });
      for (const y of [0.55, 0.75]) C(ancho * 0.9, 0.02, fondo * 0.85, '#e2e8f0', 0, alto * y, 0);
      break;
    }
    case 'arcon': {
      C(ancho, alto * 0.8, fondo, '#f1f5f9', 0, alto * 0.4, 0, { rugoso: 0.3 });
      C(ancho * 0.96, alto * 0.06, fondo * 0.96, '#bae6fd', 0, alto * 0.83, 0, { alfa: 0.45, rugoso: 0.1 });
      break;
    }
    case 'cilindro': g.add(cilindro(Math.min(ancho, fondo) / 2, Math.min(ancho, fondo) / 2, alto, cuerpo, 0, alto / 2, 0, { metal: 0.2 })); break;
    case 'ventilador': {
      g.add(cilindro(Math.min(ancho, fondo) / 2, Math.min(ancho, fondo) / 2, Math.max(0.12, alto * 0.5), '#64748b', 0, alto / 2, 0, { metal: 0.3 }));
      const v = ventilador(Math.min(ancho, fondo) * 0.4); v.rotation.x = -Math.PI / 2; v.position.set(0, alto / 2 + Math.max(0.12, alto * 0.5) / 2 + 0.005, 0); g.add(v);
      break;
    }
    case 'rejilla': {
      C(ancho, 0.04, fondo, '#e5e7eb', 0, 0.02, 0);
      const n = 5; for (let i = 0; i < n; i++) C(ancho * 0.9, 0.012, 0.012, '#9ca3af', 0, 0.045, -fondo * 0.35 + (fondo * 0.7 * i) / (n - 1));
      break;
    }
    case 'deposito': {
      const r = Math.min(ancho, fondo) / 2;
      g.add(cilindro(r, r, alto * 0.9, cuerpo, 0, alto * 0.45, 0, { metal: 0.35, rugoso: 0.35 }));
      const dom = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(cuerpo, { metal: 0.35, rugoso: 0.35 })); dom.position.y = alto * 0.9; g.add(dom);
      for (const a of [0.7, 2.4, 4.0]) g.add(cilindro(0.02, 0.02, alto * 0.1, '#475569', Math.cos(a) * r * 0.8, alto * 0.05 - 0.0, Math.sin(a) * r * 0.8));
      g.add(cilindro(0.03, 0.03, 0.2, '#b45309', r * 0.7, alto * 0.7, r * 0.7));
      break;
    }
    case 'caldera': {
      const cu = C(ancho, alto, fondo, '#e5e7eb', 0, alto / 2, 0, { rugoso: 0.35, metal: 0.2 }); conAristas(cu, '#94a3b8', 0.5);
      C(ancho * 0.4, alto * 0.14, 0.012, '#0f172a', 0, alto * 0.78, fondo / 2 + 0.005, { emisivo: '#22c55e' });
      for (const k of [-0.25, 0.25]) g.add(cilindro(0.025, 0.025, 0.02, '#475569', k * ancho, alto * 0.5, fondo / 2 + 0.01));
      g.add(cilindro(0.05, 0.05, 0.3, '#94a3b8', ancho * 0.25, alto + 0.15, -fondo * 0.15, { metal: 0.5 }));
      break;
    }
    case 'radiador': {
      const n = Math.max(3, Math.round(ancho / 0.08));
      for (let i = 0; i < n; i++) C((ancho / n) * 0.8, alto, Math.max(0.05, fondo * 0.6), '#f8fafc', (-ancho / 2) + (ancho / n) * (i + 0.5), alto / 2 + 0.1, 0, { rugoso: 0.3 });
      C(ancho, 0.03, Math.max(0.05, fondo * 0.6), '#e5e7eb', 0, alto + 0.11, 0);
      break;
    }
    case 'sanitario': {
      const t = el.type;
      if (t === 'lavabo') { C(ancho, 0.1, fondo, '#ffffff', 0, alto - 0.05, 0, { rugoso: 0.2 }); C(ancho * 0.3, alto - 0.1, fondo * 0.3, '#f1f5f9', 0, (alto - 0.1) / 2, -fondo * 0.25); C(ancho * 0.7, 0.01, fondo * 0.6, '#bae6fd', 0, alto + 0.002, 0, { alfa: 0.7 }); g.add(cilindro(0.012, 0.012, 0.12, '#94a3b8', 0, alto + 0.06, -fondo * 0.38, { metal: 0.7 })); }
      else if (t === 'inodoro') { C(ancho * 0.9, alto * 0.9, fondo * 0.35, '#ffffff', 0, alto * 0.55, -fondo * 0.33, { rugoso: 0.2 }); C(ancho * 0.8, alto * 0.7, fondo * 0.5, '#ffffff', 0, alto * 0.35, fondo * 0.15, { rugoso: 0.2 }); C(ancho * 0.7, 0.02, fondo * 0.45, '#e2e8f0', 0, alto * 0.72, fondo * 0.17); }
      else if (t === 'ducha') { C(ancho, 0.08, fondo, '#f1f5f9', 0, 0.04, 0, { rugoso: 0.25 }); C(ancho * 0.9, 0.01, fondo * 0.9, '#e2e8f0', 0, 0.085, 0); C(ancho, 1.9, 0.012, '#bae6fd', 0, 0.98, fondo / 2, { alfa: 0.25, rugoso: 0.05 }); g.add(cilindro(0.1, 0.1, 0.02, '#94a3b8', 0, 2.0, -fondo / 2 + 0.1, { metal: 0.6 })); }
      else if (t === 'banera') { C(ancho, alto, fondo, '#ffffff', 0, alto / 2, 0, { rugoso: 0.2 }); C(ancho * 0.9, 0.01, fondo * 0.78, '#bae6fd', 0, alto + 0.002, 0, { alfa: 0.7 }); }
      else { C(ancho, alto, fondo, '#cbd5e1', 0, alto / 2, 0, { metal: 0.6, rugoso: 0.25 }); for (const k of [-0.25, 0.25]) C(ancho * 0.4, 0.01, fondo * 0.7, '#94a3b8', k * ancho, alto + 0.002, 0); }
      break;
    }
    case 'luminaria': {
      C(ancho, 0.05, fondo, '#e5e7eb', 0, 0.025, 0); C(ancho * 0.92, 0.012, fondo * 0.8, '#fef9c3', 0, 0.006, 0, { emisivo: '#fde047' });
      break;
    }
    case 'bomba': {
      const r = Math.min(ancho, fondo) * 0.3;
      g.add(cilindro(r, r, 0.12, '#0369a1', 0, 0.16, 0, { metal: 0.3 }));
      C(ancho * 0.5, 0.2, fondo * 0.35, '#475569', 0, 0.32, 0, { metal: 0.4 });
      C(ancho, 0.06, 0.06, '#94a3b8', 0, 0.16, 0, { metal: 0.6 });
      break;
    }
    case 'camara': {
      const cu = C(ancho, alto, fondo, '#f8fafc', 0, alto / 2, 0, { alfa: 0.6 }); conAristas(cu, '#3b82f6', 0.5);
      break;
    }
    default: {
      if (el.type === 'cassette') {
        C(ancho, 0.05, fondo, '#f8fafc', 0, alto - 0.025, 0, { rugoso: 0.35 });
        C(ancho * 0.45, 0.012, fondo * 0.45, '#334155', 0, alto - 0.055, 0);
        for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) C(dx ? 0.03 : ancho * 0.5, 0.012, dz ? 0.03 : fondo * 0.5, '#94a3b8', dx * ancho * 0.36, alto - 0.054, dz * fondo * 0.36);
        C(ancho * 0.9, alto - 0.05, fondo * 0.9, '#e2e8f0', 0, (alto - 0.05) / 2, 0, { alfa: 0.25 });
      } else if (el.type === 'conductos') {
        const cu = C(ancho, alto, fondo, '#cbd5e1', 0, alto / 2, 0, { metal: 0.45, rugoso: 0.4 }); conAristas(cu);
      } else {
        const cu = C(ancho, alto, fondo, cuerpo, 0, alto / 2, 0); conAristas(cu);
      }
    }
  }
  return g;
}

// ── Muros, huecos, suelos ────────────────────────────────────────────────────────────────────────

const dp = (el, k, def) => { const v = (el.datos || {})[k]; return v === undefined || v === '' ? def : v; };
const siD = (el, k, def) => String(dp(el, k, def)) === 'Sí';

// Sonda: varilla con punta verde y un cuerpo pequeño, a la altura y sitio que le corresponden.
function sonda(x, y, z, color = '#22c55e') {
  const gs = new THREE.Group();
  gs.add(caja(0.025, 0.1, 0.025, '#e5e7eb', 0, 0, 0, { metal: 0.3 }));
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), mat(color, { rugoso: 0.4, emisivo: color }));
  bola.position.set(0, 0.07, 0);
  gs.add(bola);
  gs.position.set(x, y, z);
  return gs;
}

// Puerta de cámara frigorífica: hoja de panel igual que las paredes, con su tipo, rampa, hacha de seguridad,
// cuadro eléctrico, extractor de calor y sondas, con las medidas reales de la ficha.
function puertaCamara3D(grupo, el, h, w, esp, z1, colorPanel) {
  const g = 0.05, z0 = h.z0, ancho = h.t1 - h.t0, cx = (h.t0 + h.t1) / 2;
  const tipo = String(dp(el, 'tipo_puerta', 'Pivotante sin rampa'));
  const corredera = /corredera/i.test(tipo), rampa = /con rampa/i.test(tipo);
  const izq = /izquierda/i.test(String(dp(el, 'apertura', 'Derecha')));
  const sg = /dentro/i.test(String(dp(el, 'sentido', 'Hacia fuera'))) ? -1 : 1;
  const eh = Math.min(esp, Math.max(0.04, (Number(dp(el, 'espesor_hoja_mm', 100)) || 100) / 1000));
  const alturaHoja = z1 - z0 - g;
  const matHoja = { rugoso: 0.35, metal: 0.1 };
  if (corredera) {
    const lw = ancho * 0.9;
    const zc = sg * (esp / 2 + 0.03 + eh / 2);
    const tc = izq ? h.t1 - g - lw / 2 + lw * 0.45 : h.t0 + g + lw / 2 - lw * 0.45;   // hoja a medio abrir
    const hoja = caja(lw, alturaHoja, eh, colorPanel, tc, z0 + alturaHoja / 2, zc, matHoja); conAristas(hoja, '#3b82f6', 0.5);
    grupo.add(hoja);
    grupo.add(caja(ancho * 2.1, 0.05, 0.07, '#64748b', cx + (izq ? -ancho * 0.5 : ancho * 0.5), z1 + 0.07, zc, { metal: 0.5 }));
    grupo.add(caja(0.03, 0.18, 0.03, '#111827', tc + (izq ? lw * 0.4 : -lw * 0.4), z0 + 1.0, zc + sg * (eh / 2 + 0.03)));
  } else {
    const pivote = new THREE.Group();
    const ah = ancho - 2 * g;
    pivote.position.set(izq ? h.t0 + g : h.t1 - g, z0, sg * esp / 2);
    const hoja = caja(ah, alturaHoja, eh, colorPanel, izq ? ah / 2 : -ah / 2, alturaHoja / 2, sg * eh / 2, matHoja);
    conAristas(hoja, '#3b82f6', 0.5);
    pivote.add(hoja);
    pivote.add(caja(0.03, 0.2, 0.05, '#111827', izq ? ah * 0.92 : -ah * 0.92, 1.0, sg * (eh + 0.03)));       // maneta exterior
    if (siD(el, 'hacha_seguridad', 'Sí')) {                                                                  // hacha de seguridad (cara interior)
      const palanca = caja(0.03, 0.16, 0.03, '#dc2626', izq ? ah * 0.9 : -ah * 0.9, 1.0, -sg * 0.04, { emisivo: '#7f1d1d' });
      pivote.add(palanca);
    }
    pivote.rotation.y = sg * (izq ? 1 : -1) * (65 * Math.PI) / 180;
    grupo.add(pivote);
  }
  if (siD(el, 'hacha_seguridad', 'Sí') && corredera) {
    grupo.add(caja(0.03, 0.16, 0.03, '#dc2626', izq ? h.t1 - 0.12 : h.t0 + 0.12, z0 + 1.0, -sg * (esp / 2 + 0.03), { emisivo: '#7f1d1d' }));
  }
  if (rampa) {
    // Por fuera de la cámara (+z) salvo que se pida por dentro; no depende del sentido en que abre la hoja.
    const rs = /dentro/i.test(String(dp(el, 'rampa_lado', 'Fuera de la cámara'))) ? -1 : 1;
    const largoR = Math.min(3, Math.max(0.3, (Number(dp(el, 'rampa_largo_cm', 100)) || 100) / 100)), subida = Math.min(0.18, z0 + 0.15);
    const r = caja(ancho + 0.3, 0.05, largoR, '#d4a017', cx, subida / 2 + 0.02, rs * (esp / 2 + largoR / 2), { rugoso: 0.6 });
    r.rotation.x = rs * Math.atan2(subida, largoR);
    conAristas(r, '#78350f', 0.6);
    grupo.add(r);
  }
  if (siD(el, 'cuadro_electrico', 'No')) {
    const lado = izq ? h.t1 + 0.3 : h.t0 - 0.3;
    const cuadro = caja(0.3, 0.4, 0.14, '#9ca3af', lado, 1.5, sg * (esp / 2 + 0.07), { metal: 0.3 }); conAristas(cuadro, '#111827', 0.5);
    grupo.add(cuadro);
    grupo.add(caja(0.12, 0.08, 0.01, '#fde047', lado, 1.6, sg * (esp / 2 + 0.145), { emisivo: '#a16207' }));
  }
  if (siD(el, 'extractor_calor', 'No')) {
    grupo.add(caja(Math.min(ancho * 0.6, 0.6), 0.1, 0.14, '#fb923c', cx, z1 + 0.18, sg * (esp / 2 + 0.07), { metal: 0.2 }));
    grupo.add(caja(Math.min(ancho * 0.5, 0.5), 0.02, 0.1, '#7c2d12', cx, z1 + 0.18, sg * (esp / 2 + 0.145)));
  }
  const dentro = -sg;
  if (siD(el, 'sonda_ambiente', 'Sí')) grupo.add(sonda(h.t0 - 0.35, 1.7, dentro * (esp / 2 + 0.06), '#22c55e'));
  if (siD(el, 'sonda_producto', 'No')) grupo.add(sonda(cx, 0.9, dentro * (esp / 2 + 0.9), '#15803d'));
}

function construirMuro(w, elements, walls, scale, alturaSuelo, opc) {
  const grupo = new THREE.Group();
  const m = (px) => px / scale;
  const x1 = m(w.x1), y1 = m(w.y1), x2 = m(w.x2), y2 = m(w.y2);
  const largo = Math.hypot(x2 - x1, y2 - y1);
  if (largo < 0.01) return grupo;
  const alto = altoPared(w, alturaSuelo);
  const esp = w.camara ? Math.max(0.06, (Number(w.espesor_mm) || 100) / 1000) : (w.material || w.espesor_mm ? espesorPared(w) : 0.1);
  const color = w.color_pared || (w.camara ? '#f1f5f9' : (materialDe(w)?.color || '#d6d3d1'));
  const alfa = opc.murosTransparentes ? 0.3 : 1;
  const textura = !w.camara && !w.color_pared ? materialDe(w)?.textura : null;
  const aire = !w.camara && tieneCamaraAire(w);
  const aireM = aire ? grosorCamaraAire(w) / 1000 : 0;
  const hoja = aire ? Math.max(0.03, (esp - aireM) / 2) : esp;
  const unaHoja = (ta, tb, z0, z1, grosor, dz) => {
    const mm = caja(tb - ta, z1 - z0, grosor, color, (ta + tb) / 2, (z0 + z1) / 2, dz, { rugoso: w.camara ? 0.35 : 0.85, alfa });
    const tx = textura ? texturaMuro(textura, color) : null;
    if (tx) {
      const uv = mm.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ((tb - ta) / 0.5), uv.getY(i) * ((z1 - z0) / 0.5));
      mm.material = mm.material.clone(); mm.material.map = tx; mm.material.color = col('#ffffff'); mm.material.needsUpdate = true;
    }
    if (w.camara) conAristas(mm, w.tipo === 'negativa' ? '#6366f1' : '#3b82f6', 0.45);
    grupo.add(mm);
  };
  const pared = (ta, tb, z0, z1) => {
    if (tb - ta < 0.005 || z1 - z0 < 0.005) return;
    if (!aire) { unaHoja(ta, tb, z0, z1, esp, 0); return; }
    const dz = aireM / 2 + hoja / 2;
    unaHoja(ta, tb, z0, z1, hoja, -dz); unaHoja(ta, tb, z0, z1, hoja, dz);
    // Tapas arriba y abajo para cerrar la cámara de aire.
    grupo.add(caja(tb - ta, 0.01, aireM, '#bae6fd', (ta + tb) / 2, z1 - 0.005, 0, { alfa: 0.6 }));
  };
  const huecos = huecosDePared(w, elements, scale, walls);
  let cursor = 0;
  huecos.forEach((h) => {
    pared(cursor, h.t0, 0, alto);
    if (h.z0 > 0.02) pared(h.t0, h.t1, 0, Math.min(h.z0, alto));
    if (h.z1 < alto - 0.02) pared(h.t0, h.t1, Math.min(h.z1, alto), alto);
    cursor = h.t1;
  });
  pared(cursor, largo, 0, alto);

  // Marcos, hojas y cristales.
  huecos.forEach((h) => {
    const el = h.el, z0 = h.z0, z1 = Math.min(h.z1, alto), ancho = h.t1 - h.t0, g = 0.05;
    const marco = el.type === 'ventana' ? '#e2e8f0' : (w.camara ? '#94a3b8' : '#78716c');
    const cx = (h.t0 + h.t1) / 2;
    grupo.add(caja(g, z1 - z0, esp + 0.02, marco, h.t0 + g / 2, (z0 + z1) / 2, 0));
    grupo.add(caja(g, z1 - z0, esp + 0.02, marco, h.t1 - g / 2, (z0 + z1) / 2, 0));
    grupo.add(caja(ancho, g, esp + 0.02, marco, cx, z1 - g / 2, 0));
    if (el.type === 'ventana') {
      grupo.add(caja(ancho, g, esp + 0.04, marco, cx, z0 + g / 2, 0));
      grupo.add(caja(ancho - 2 * g, z1 - z0 - 2 * g, 0.02, '#7dd3fc', cx, (z0 + z1) / 2, 0, { alfa: 0.35, rugoso: 0.05, metal: 0.2 }));
      return;
    }
    if (el.type === 'puerta_camara' || el.type === 'camara_puerta') { puertaCamara3D(grupo, el, h, w, esp, z1, color); return; }
    const apertura = String((el.datos || {}).apertura || (el.datos || {}).variante || '');
    const colHoja = el.type === 'camara_puerta' || w.camara ? '#e2e8f0' : '#b45309';
    const alturaHoja = z1 - z0 - g;
    if (/corredera/i.test(apertura)) {
      grupo.add(caja(ancho / 2, alturaHoja, 0.04, colHoja, h.t0 + g + ancho / 4, z0 + alturaHoja / 2, esp / 2 + 0.04));
      return;
    }
    // Hoja abierta unos 65° hacia fuera, con bisagra en un lado.
    const bisagraIzq = !/izquierda|_izda/i.test(apertura);
    const pivote = new THREE.Group();
    const ah = ancho - 2 * g;
    const sg = /dentro/i.test(String((el.datos || {}).sentido || '')) ? -1 : 1;   // hacia qué lado abre
    pivote.position.set(bisagraIzq ? h.t0 + g : h.t1 - g, z0, sg * esp / 2);
    const hoja = caja(ah, alturaHoja, 0.05, colHoja, bisagraIzq ? ah / 2 : -ah / 2, alturaHoja / 2, sg * 0.025, { rugoso: 0.45 });
    conAristas(hoja, '#0f172a', 0.4);
    pivote.add(hoja);
    pivote.add(caja(0.02, 0.02, 0.07, '#111827', bisagraIzq ? ah * 0.9 : -ah * 0.9, alturaHoja * 0.5, sg * 0.04));  // tirador
    pivote.rotation.y = sg * (bisagraIzq ? 1 : -1) * (65 * Math.PI) / 180;
    grupo.add(pivote);
  });

  const ang = Math.atan2(y2 - y1, x2 - x1);
  const raiz = new THREE.Group();
  raiz.position.set(x1, 0, y1);
  raiz.rotation.y = -ang;
  raiz.add(grupo);
  return raiz;
}

// ── Tuberías, conductos, cables ──────────────────────────────────────────────────────────────────

const ALT_RUTA = { refrigerante: 2.25, electrica: 2.0, conducto: 2.4, desague: 0.12, agua_fria: 2.1, acs: 2.15, calefaccion: 2.2, gas: 2.05, solar_ida: 2.3, solar_retorno: 2.25, retorno_acs: 2.18 };

function tramoTubo(a, b, radio, color, opts = {}) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const l = dir.length();
  if (l < 0.001) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radio, radio, l, 10), mat(color, { rugoso: 0.5, metal: opts.metal ?? 0.35 }));
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  return m;
}

/** Diámetro en mm de un texto como 5/8", 16 mm o 22. */
export function diametroMm(txt) {
  const t = String(txt ?? '').replace(',', '.').trim();
  if (!t) return null;
  const frac = t.match(/(?:(\d+)\s+)?(\d+)\/(\d+)/);
  if (frac) return 25.4 * ((Number(frac[1]) || 0) + Number(frac[2]) / Number(frac[3]));
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? (n <= 4 ? n * 25.4 : n) : null;
}

/** Camino 3D con las esquinas redondeadas (curvas de tubería). Devuelve puntos Vector3. */
export function redondearRuta(pts, radio = 0.09, pasos = 6) {
  if (pts.length < 3) return pts.map((p) => p.clone());
  const out = [pts[0].clone()];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    const k = Math.min(radio, l1 / 2, l2 / 2);
    if (k < 0.004) { out.push(b.clone()); continue; }
    const p0 = b.clone().addScaledVector(a.clone().sub(b).normalize(), k);
    const p2 = b.clone().addScaledVector(c.clone().sub(b).normalize(), k);
    for (let j = 0; j <= pasos; j++) {
      const t = j / pasos, u = 1 - t;
      out.push(new THREE.Vector3(u * u * p0.x + 2 * u * t * b.x + t * t * p2.x, u * u * p0.y + 2 * u * t * b.y + t * t * p2.y, u * u * p0.z + 2 * u * t * b.z + t * t * p2.z));
    }
  }
  out.push(pts[pts.length - 1].clone());
  return out;
}

function construirConexion(c, porId, walls, scale, alturaSuelo) {
  const a = porId.get(c.from_id), b = porId.get(c.to_id);
  if (!a || !b) return null;
  const g = new THREE.Group();
  const m = (px) => px / scale;
  const techo = Math.min(techoEn(a, walls, scale, alturaSuelo) ?? alturaSuelo, techoEn(b, walls, scale, alturaSuelo) ?? alturaSuelo);
  const zr = c.type === 'desague' ? 0.12 : Math.min(ALT_RUTA[c.type] || 2.2, techo - 0.15);
  const ref = c.type === 'refrigerante';
  const dg = ref ? diametroMm(c.gas_diameter) : null, dl = ref ? diametroMm(c.liquid_diameter) : null;
  const gasL = { d: 0.04, r: dg ? (dg + 26) / 2000 : 0.022, color: '#111827' }, liqL = { d: -0.04, r: dl ? dl / 2000 : 0.011, color: '#b45309' };
  const lineas = ref
    ? (c.linea === 'liquido' ? [{ ...liqL, d: 0 }] : c.linea === 'gas' ? [{ ...gasL, d: 0 }] : [gasL, liqL])       // aspiración aislada + línea de líquido (cobre)
    : c.type === 'conducto' ? [{ d: 0, r: 0.16, color: '#9ca3af' }]
      : c.type === 'desague' ? [{ d: 0, r: 0.02, color: '#0d9488' }]
        : c.type === 'agua_fria' ? [{ d: 0, r: 0.016, color: '#2563eb' }]
          : c.type === 'acs' ? [{ d: 0, r: 0.02, color: '#1f2937' }, { d: 0, r: 0.013, color: '#dc2626' }]
            : c.type === 'calefaccion' ? [{ d: 0.03, r: 0.016, color: '#ea580c' }, { d: -0.03, r: 0.016, color: '#3b82f6' }]
              : c.type === 'gas' ? [{ d: 0, r: 0.017, color: '#ca8a04' }]
              : c.type === 'solar_ida' ? [{ d: 0, r: 0.02, color: '#b45309' }, { d: 0, r: 0.013, color: '#dc2626' }]
              : c.type === 'solar_retorno' ? [{ d: 0, r: 0.02, color: '#b45309' }, { d: 0, r: 0.013, color: '#2563eb' }]
              : c.type === 'retorno_acs' ? [{ d: 0, r: 0.016, color: '#1f2937' }, { d: 0, r: 0.011, color: '#f97316' }]
                : [{ d: 0, r: 0.012, color: '#f59e0b' }];

  // Ruta 3D: sale del equipo (por encima o lateral), recorre los puntos marcados
  // (con sus subidas y bajadas) y llega al equipo destino.
  const lateral = c.salida === 'lateral' && c.type !== 'conducto';
  const alto = (e) => cotaEquipo(e, walls, scale, alturaSuelo) + altoEquipo(e);
  const mitad = (e) => cotaEquipo(e, walls, scale, alturaSuelo) + altoEquipo(e) / 2;
  const hor = (p, q) => { const x = q.x - p.x, z = q.z - p.z; const l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
  const xy = [a, ...(c.path || []), b].map((q) => ({ x: m(q.x), z: m(q.y), dz: Number(q.dz) || 0 }));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let nivel = zr;
  const pts = [];
  const s0 = xy[0], s1 = xy[1], e1 = xy[xy.length - 1], e0 = xy[xy.length - 2];
  if (lateral) {
    const d = hor(s0, s1);
    pts.push(V(s0.x, mitad(a), s0.z), V(s0.x + d.x * 0.35, mitad(a), s0.z + d.z * 0.35), V(s0.x + d.x * 0.35, nivel, s0.z + d.z * 0.35));
  } else {
    pts.push(V(s0.x, alto(a), s0.z), V(s0.x, nivel, s0.z));
  }
  for (let i = 1; i < xy.length - 1; i++) {
    const q = xy[i];
    pts.push(V(q.x, nivel, q.z));
    if (q.dz) { nivel = Math.max(0.05, Math.min(techo - 0.1, nivel + q.dz)); pts.push(V(q.x, nivel, q.z)); }
  }
  if (lateral) {
    const d = hor(e1, e0);
    pts.push(V(e1.x + d.x * 0.35, nivel, e1.z + d.z * 0.35), V(e1.x + d.x * 0.35, mitad(b), e1.z + d.z * 0.35), V(e1.x, mitad(b), e1.z));
  } else {
    pts.push(V(e1.x, nivel, e1.z), V(e1.x, alto(b), e1.z));
  }
  // quita puntos repetidos
  const ruta = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 0.002);
  const curva = redondearRuta(ruta, Math.max(0.06, lineas[0].r * 3.5));
  // dirección horizontal de cada punto (para separar las dos tuberías)
  let tx = 1, tz = 0;
  const dir = curva.map((p, i) => {
    const n = curva[i + 1] || p, o = curva[i - 1] || p;
    const hx = (curva[i + 1] ? n.x - p.x : p.x - o.x), hz = (curva[i + 1] ? n.z - p.z : p.z - o.z);
    const l = Math.hypot(hx, hz);
    if (l > 0.001) { tx = hx / l; tz = hz / l; }
    return { tx, tz };
  });
  lineas.forEach(({ d, r, color }) => {
    const puntos = curva.map((p, i) => V(p.x + -dir[i].tz * d, p.y, p.z + dir[i].tx * d));
    for (let i = 0; i + 1 < puntos.length; i++) { const t = tramoTubo(puntos[i], puntos[i + 1], r, color); if (t) g.add(t); }
  });
  return g;
}

// ── Etiquetas ─────────────────────────────────────────────────────────────────────────────────────

/** Sprite de texto (para «mostrar nombres»). Solo se llama en el navegador. */
export function etiquetaSprite(texto, color = '#1e293b') {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = 'bold 28px system-ui, sans-serif';
  const w = Math.ceil(ctx.measureText(texto).width) + 24;
  cv.width = w; cv.height = 44;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(1, 1, w - 2, 42, 10) : ctx.rect(1, 1, w - 2, 42); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(texto, 12, 23);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set((w / 44) * 0.22, 0.22, 1);
  sp.renderOrder = 10;
  return sp;
}

// ── Escena completa ──────────────────────────────────────────────────────────────────────────────

/**
 * @returns {{ grupo: THREE.Group, caja: THREE.Box3, centro: THREE.Vector3, recintos: object[], stats: {muros:number, equipos:number, conexiones:number, formas:number} }}
 */
export function construirEscena3D({ walls = [], elements = [], connections = [], scale = 50, alturaSuelo = ALTURA_SUELO, techo = false, murosTransparentes = false, nombres = false } = {}) {
  const raiz = new THREE.Group();
  raiz.name = 'instalacion';
  const m = (px) => px / scale;
  const stats = { muros: 0, equipos: 0, conexiones: 0, formas: 0 };

  // Suelos y techos de salas y cámaras.
  const recintos = recintosDe(walls, alturaSuelo);
  recintos.forEach((r) => {
    const color = r.colorSuelo || (r.camara ? (r.tipo === 'negativa' ? '#e0e7ff' : '#e0f2fe') : '#e7e5e4');
    const x0 = m(r.x), z0 = m(r.y);
    const s = caja(r.ancho, 0.07, r.largo, color, x0 + r.ancho / 2, -0.035, z0 + r.largo / 2, { rugoso: 0.5 });
    s.castShadow = false;
    raiz.add(s);
    if (techo) {
      const t = caja(r.ancho, 0.05, r.largo, r.camara ? '#f1f5f9' : '#e7e5e4', x0 + r.ancho / 2, r.alto + 0.025, z0 + r.largo / 2, { alfa: 0.45 });
      t.castShadow = false;
      raiz.add(t);
    }
    if (nombres) {
      const sp = etiquetaSprite(`${r.camara ? (r.tipo === 'negativa' ? 'Cámara negativa' : 'Cámara positiva') : 'Sala'} ${r.ancho}×${r.largo} m`, r.camara ? '#2563eb' : '#78716c');
      if (sp) { sp.position.set(x0 + r.ancho / 2, 0.15, z0 + r.largo / 2); raiz.add(sp); }
    }
  });

  walls.forEach((w) => { raiz.add(construirMuro(w, elements, walls, scale, alturaSuelo, { murosTransparentes })); stats.muros++; });

  // Equipos.
  elements.forEach((el) => {
    if (['texto', 'cota', 'trazo', 'cad'].includes(el.type) || esHueco(el)) return;
    let ancho = el.w_m || 0.5, fondo = el.h_m || 0.5;
    const alto = altoEquipo(el);
    const z0 = cotaEquipo(el, walls, scale, alturaSuelo);
    const clase = claseDe(el.type);
    const catColor = CAT_COLOR[el.cat] || el.color || '#64748b';
    const mod = modeloEquipo(el, clase, ancho, fondo, alto, catColor);
    mod.position.set(m(el.x), z0, m(el.y));
    mod.rotation.y = -(((Number(el.rot) || 0) * Math.PI) / 180);
    if (el.flip_x) mod.scale.x = -1;
    raiz.add(mod);
    stats.equipos++;
    if (nombres) {
      const sp = etiquetaSprite(el.label || el.type, catColor);
      if (sp) { sp.position.set(m(el.x), z0 + alto + 0.2, m(el.y)); raiz.add(sp); }
    }
  });

  // Sonda de desescarche: va en el evaporador (si alguna puerta de cámara la lleva).
  if (elements.some((e) => (e.type === 'puerta_camara') && siD(e, 'sonda_desescarche', 'No'))) {
    elements.filter((e) => claseDe(e.type) === 'evaporador').forEach((ev) => {
      const alto = altoEquipo(ev);
      raiz.add(sonda(m(ev.x), cotaEquipo(ev, walls, scale, alturaSuelo) + alto * 0.55, m(ev.y) + (ev.h_m || 0.5) / 2 + 0.03, '#16a34a'));
    });
  }

  // Conexiones.
  const porId = new Map(elements.map((e) => [e.id, e]));
  connections.forEach((c) => { const t = construirConexion(c, porId, walls, scale, alturaSuelo); if (t) { raiz.add(t); stats.conexiones++; } });

  // Formas CAD: líneas finas sobre el suelo (para ver el dibujo en 3D).
  elements.forEach((el) => {
    if (!esCad(el)) return;
    const { pts, cerrada } = trazadoCad(el);
    if (pts.length < 2) return;
    const v = pts.map((p) => new THREE.Vector3(m(p.x), 0.02, m(p.y)));
    if (cerrada) v.push(v[0].clone());
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color: col(el.color || '#7C3AED') }));
    raiz.add(l);
    stats.formas++;
  });

  const caja3 = new THREE.Box3().setFromObject(raiz);
  if (caja3.isEmpty()) caja3.set(new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 2.6, 6));
  const centro = caja3.getCenter(new THREE.Vector3());
  return { grupo: raiz, caja: caja3, centro, recintos, stats };
}

/** Libera geometrías y texturas de un grupo (los materiales van en caché compartida). */
export function liberarEscena(grupo) {
  grupo.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material?.map) { o.material.map.dispose(); o.material.dispose(); }
  });
}

/** Punto de partida del recorrido interior (m): el centro de la primera cámara o sala; si no hay, el centro del plano. */
export function puntoDeEntrada(recintos, centro, scale = 50) {
  const r = recintos.find((q) => q.camara) || recintos[0];
  if (!r) return { x: centro.x, z: centro.z };
  return { x: r.x / scale + r.ancho / 2, z: r.y / scale + r.largo / 2 };
}
