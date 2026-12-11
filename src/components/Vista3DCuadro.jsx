import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw, Camera } from 'lucide-react';
import { construirEscenaCuadro, construirEscenaSolar, liberar } from '@/lib/cuadro3D';

/** Visor 3D (WebGL) del cuadro eléctrico o de la instalación solar: gira, acerca y se hace foto. */
export default function Vista3DCuadro({ modo = 'cuadro', cuadro, solar, onFallo, nombreArchivo = 'cuadro-3d' }) {
  const cont = useRef(null); const est = useRef({});
  const [info, setInfo] = useState('');

  useEffect(() => {
    const el = cont.current; if (!el) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { onFallo?.(e); return undefined; }
    const w = el.clientWidth || 800; const h = el.clientHeight || 520;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.setSize(w, h); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(modo === 'solar' ? '#bcdcf5' : '#dfe4e9');
    // Reflejos suaves (entorno de estudio) + luz principal con sombras
    const pm = new THREE.PMREMGenerator(renderer); const ent = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = ent.texture; scene.environmentIntensity = modo === 'solar' ? 0.8 : 0.6;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.5));
    const sol = new THREE.DirectionalLight(0xfff4e0, 2.2); sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
    scene.add(sol, sol.target);
    const camara = new THREE.PerspectiveCamera(40, w / h, 0.01, 500);
    const controles = new OrbitControls(camara, renderer.domElement); controles.enableDamping = true;
    let r;
    try { r = modo === 'solar' ? construirEscenaSolar(solar || {}) : construirEscenaCuadro(cuadro); } catch (e) { onFallo?.(e); renderer.dispose(); return undefined; }
    scene.add(r.grupo);
    {
      const big = r.caja.getBoundingSphere(new THREE.Sphere()); const t = big.radius * 1.6;
      sol.position.copy(r.centro).add(modo === 'solar' ? new THREE.Vector3(0.6, 1.2, 0.9).multiplyScalar(t) : new THREE.Vector3(0.4, 0.9, 1.4).multiplyScalar(t));
      sol.target.position.copy(r.centro); const c = sol.shadow.camera; c.left = -t; c.right = t; c.top = t; c.bottom = -t; c.near = 0.01; c.far = t * 6; c.updateProjectionMatrix();
    }
    const esfera = r.caja.getBoundingSphere(new THREE.Sphere());
    const d = esfera.radius / Math.sin((camara.fov * Math.PI) / 360) * 0.9;
    controles.target.copy(r.centro);
    camara.position.copy(r.centro).add(modo === 'solar' ? new THREE.Vector3(0.9, 0.55, 1.2).normalize().multiplyScalar(d) : new THREE.Vector3(0.25, 0.1, 1).normalize().multiplyScalar(d));
    controles.update();
    setInfo(modo === 'solar' ? `${r.paneles} paneles · ${r.kwp.toFixed(2)} kWp · inversor ${r.inversorKw} kW` : `${r.modulos} módulos · ${r.cables} cables`);
    let vivo = true; let id;
    const bucle = () => { if (!vivo) return; controles.update(); renderer.render(scene, camara); id = requestAnimationFrame(bucle); };
    bucle();
    const ajustar = () => { const a = el.clientWidth || w; const b = el.clientHeight || h; renderer.setSize(a, b); camara.aspect = a / b; camara.updateProjectionMatrix(); };
    window.addEventListener('resize', ajustar);
    est.current = { renderer, camara, controles, r, scene };
    return () => { vivo = false; cancelAnimationFrame(id); window.removeEventListener('resize', ajustar); controles.dispose(); liberar(r.grupo); ent.dispose(); pm.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  }, [modo, cuadro, solar]); // eslint-disable-line react-hooks/exhaustive-deps

  const foto = () => {
    const s = est.current; if (!s.renderer) return;
    s.renderer.render(s.scene, s.camara);
    s.renderer.domElement.toBlob((b) => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${nombreArchivo}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); });
  };
  const reencuadrar = () => {
    const s = est.current; if (!s.r) return;
    const esfera = s.r.caja.getBoundingSphere(new THREE.Sphere()); const d = esfera.radius / Math.sin((s.camara.fov * Math.PI) / 360) * 0.9;
    s.controles.target.copy(s.r.centro);
    s.camara.position.copy(s.r.centro).add((modo === 'solar' ? new THREE.Vector3(0.9, 0.55, 1.2) : new THREE.Vector3(0.25, 0.1, 1)).normalize().multiplyScalar(d)); s.controles.update();
  };
  return (
    <div className="relative" data-prueba="vista3d-cuadro" data-modo={modo}>
      <div ref={cont} className="h-[62vh] min-h-[360px] w-full overflow-hidden rounded-xl border bg-white" />
      <div className="absolute right-2 top-2 flex gap-1">
        <button className="rounded bg-white/90 p-2 shadow" title="Volver a la vista inicial" onClick={reencuadrar}><RotateCcw className="h-4 w-4" /></button>
        <button className="rounded bg-white/90 p-2 shadow" title="Foto PNG" onClick={foto}><Camera className="h-4 w-4" /></button>
      </div>
      <p className="absolute bottom-2 left-3 rounded bg-white/85 px-2 py-0.5 text-xs text-slate-600">{info} · arrastra para girar, rueda para acercar</p>
    </div>
  );
}
