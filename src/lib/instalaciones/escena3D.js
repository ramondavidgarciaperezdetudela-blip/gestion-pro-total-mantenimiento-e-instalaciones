// Escena 3D (three.js) de cada instalación sobre la planta de la vivienda. Unidades: metros (x, y en planta; z = altura).
import * as THREE from 'three';
import { ESTILO as E } from './estilo.js';
import { disponer, num } from './modelo.js';
import { puntoEn } from './plano.js';

const col = (c) => new THREE.Color(c);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: col(c), roughness: 0.55, metalness: 0.1, ...o });
const COLOR = { ida: '#d62828', retorno: '#1d6fd1', fria: '#1d6fd1', acs: '#e4572e', desague: '#7a4b22', gas: '#e0a100', extraccion: '#2f8f5b', admision: '#5aa9d6' };

/** Tramo de tubo (cilindro) entre dos puntos 3D. */
function tubo(a, b, radio, color) {
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b); const l = va.distanceTo(vb); if (l < 0.001) return null;
  const g = new THREE.CylinderGeometry(radio, radio, l, 14); const m = new THREE.Mesh(g, mat(color, { metalness: 0.3, roughness: 0.4 }));
  m.position.copy(va.clone().add(vb).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  m.castShadow = true; return m;
}
function conducto(a, b, ancho, alto, color) {
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b); const l = va.distanceTo(vb); if (l < 0.001) return null;
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, alto, ancho), mat(color, { transparent: true, opacity: 0.85 }));
  m.position.copy(va.clone().add(vb).multiplyScalar(0.5)); m.rotation.y = -Math.atan2(vb.z - va.z, vb.x - va.x); m.castShadow = true; return m;
}
const caja = (x, y, z, w, h, p, c, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), mat(c, o)); m.position.set(x, y, z); m.castShadow = true; return m; };

export function construirEscenaInstalacion(tipo, m, res) {
  const grupo = new THREE.Group(); const d = disponer(m.estancias);
  // Plano de planta → 3D: x = x, z = y (profundidad), y = altura.
  const P3 = (x, y, h) => [x, h, y];
  const H = Math.max(2.4, ...m.estancias.map((e) => num(e.alto, 2.5)));
  // Suelos y muros translúcidos
  for (const e of m.estancias) {
    const r = d.rects.find((q) => q.id === e.id);
    const suelo = caja(r.x + r.w / 2, -0.05, r.y + r.h / 2, r.w, 0.1, r.h, e.tipo === 'bano' || e.tipo === 'aseo' ? '#dcecf4' : '#e9ecef', { roughness: 0.95, transparent: true, opacity: tipo === 'desague' ? 0.3 : 0.92 }); suelo.castShadow = false; suelo.receiveShadow = true; grupo.add(suelo);
    const mu = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w, H, r.h)), new THREE.LineBasicMaterial({ color: col('#1b2430') })); mu.position.set(r.x + r.w / 2, H / 2, r.y + r.h / 2); grupo.add(mu);
    const pared = caja(r.x + r.w / 2, H / 2, r.y + r.h / 2, r.w - 0.02, H, r.h - 0.02, '#cdd6e0', { transparent: true, opacity: 0.08, depthWrite: false }); pared.castShadow = false; grupo.add(pared);
  }
  const tec = d.tecnico;
  const recorrido = (pts, tipoL, zAlto, zFin, radio) => {
    const q = pts.map(([x, y]) => P3(x, y, zAlto)); for (let i = 1; i < q.length; i++) { const t = tubo(q[i - 1], q[i], radio, COLOR[tipoL]); if (t) grupo.add(t); }
    const f = pts[pts.length - 1]; const bajada = tubo(P3(f[0], f[1], zAlto), P3(f[0], f[1], zFin), radio, COLOR[tipoL]); if (bajada) grupo.add(bajada);
  };
  const rectDe = (id) => d.rects.find((q) => q.id === id);
  const lista = res.salas || [];
  if (tipo === 'calefaccion') {
    lista.filter((q) => q.emite).forEach((q) => {
      recorrido(q.ruta, 'ida', 0.12, 0.12, 0.014); recorrido(q.ruta.map(([x, y]) => [x + 0.07, y + 0.07]), 'retorno', 0.12, 0.12, 0.014);
      const r = rectDe(q.id); const p = puntoEn(r, 0, 1, 0.3);
      if (res.par.sistema === 'suelo') { const pl = caja(r.x + r.w / 2, 0.01, r.y + r.h / 2, r.w * 0.85, 0.02, r.h * 0.85, '#f2a1a1', { transparent: true, opacity: 0.7 }); grupo.add(pl); } else grupo.add(caja(p.x, 0.4, p.y, Math.max(0.5, Math.min(1.8, q.elementos * 0.08)), 0.6, 0.1, '#e8e8e8', { emissive: col('#d62828'), emissiveIntensity: 0.12 }));
    });
    grupo.add(caja(tec.x, 0.8, tec.y, 0.4, 0.7, 0.3, '#f5f5f5')); grupo.add(caja(tec.x, 0.8, tec.y, 0.2, 0.3, 0.32, '#e0a100'));
  }
  if (tipo === 'ventilacion') {
    const zc = H - 0.25;
    lista.filter((q) => q.q > 0).forEach((q) => {
      const pts = q.ruta; const w = Math.max(0.08, (q.conducto.di / 1000)); const t = q.modo === 'extraccion' ? 'extraccion' : 'admision';
      for (let i = 1; i < pts.length; i++) { const c = conducto(P3(pts[i - 1][0], pts[i - 1][1], zc), P3(pts[i][0], pts[i][1], zc), w, w, COLOR[t]); if (c) grupo.add(c); }
      const f = pts[pts.length - 1]; const bj = tubo(P3(f[0], f[1], zc), P3(f[0], f[1], H - 0.05), w / 2, COLOR[t]); if (bj) grupo.add(bj);
      grupo.add(caja(f[0], H - 0.03, f[1], 0.3, 0.04, 0.3, '#f4f4f4'));
    });
    grupo.add(caja(tec.x, zc, tec.y, 0.5, 0.35, 0.5, '#2f8f5b'));
  }
  if (tipo === 'agua') {
    lista.forEach((q) => {
      recorrido(q.ruta, 'fria', H - 0.3, 0.6, 0.012); recorrido(q.ruta.map(([x, y]) => [x + 0.06, y + 0.06]), 'acs', H - 0.35, 0.6, 0.012);
      const r = rectDe(q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.45); grupo.add(caja(p.x, 0.4, p.y, 0.45, 0.8, 0.4, '#ffffff', { roughness: 0.2 })); } });
    });
    grupo.add(caja(tec.x, 0.2, tec.y, 0.25, 0.25, 0.25, '#1d6fd1')); const ac = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 20), mat('#f4f4f4')); ac.position.set(tec.x + 0.7, 0.55, tec.y); grupo.add(ac);
  }
  if (tipo === 'desague') {
    lista.forEach((q) => {
      const r = rectDe(q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.45); grupo.add(caja(p.x, 0.4, p.y, 0.45, 0.8, 0.4, '#ffffff', { roughness: 0.2 })); const bj = tubo(P3(p.x, p.y, 0.8), P3(p.x, p.y, -0.25), 0.02, COLOR.desague); if (bj) grupo.add(bj); } });
      const rr = q.ruta.map(([x, y]) => P3(x, y, -0.25)); for (let j = 1; j < rr.length; j++) { const t = tubo(rr[j - 1], rr[j], Math.max(0.02, q.dn / 2000), COLOR.desague); if (t) grupo.add(t); }
    });
    const b = tubo(P3(tec.x, tec.y, H + 0.6), P3(tec.x, tec.y, -0.6), res.bajante / 2000 + 0.01, COLOR.desague); if (b) grupo.add(b);
  }
  if (tipo === 'gas') {
    lista.forEach((q) => {
      recorrido(q.ruta, 'gas', H - 0.2, 0.9, 0.013);
      const r = rectDe(q.id); const n = q.aparatos.reduce((a, b) => a + b.cant, 0); let i = 0;
      q.aparatos.forEach((ap) => { for (let c = 0; c < ap.cant; c++) { const p = puntoEn(r, i++, n, 0.5); grupo.add(caja(p.x, ap.k === 'caldera' ? 1.6 : 0.45, p.y, ap.k === 'caldera' ? 0.4 : 0.6, ap.k === 'caldera' ? 0.7 : 0.9, 0.4, ap.k === 'caldera' ? '#f5f5f5' : '#bbbbbb')); } });
    });
    grupo.add(caja(tec.x, 1.2, tec.y, 0.3, 0.4, 0.2, '#e0a100'));
  }
  const box = new THREE.Box3().setFromObject(grupo); const centro = box.getCenter(new THREE.Vector3());
  return { grupo, caja: box, centro, resumen: `${m.estancias.length} estancias · ${d.ancho.toFixed(1)} × ${d.alto.toFixed(1)} m` };
}
export function liberarEscena(g) { g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((x) => x.dispose()); }); }
