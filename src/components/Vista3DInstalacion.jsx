import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Camera } from 'lucide-react';
import { construirEscenaInstalacion, liberarEscena } from '@/lib/instalaciones/escena3D';

/** Vista 3D (WebGL) de la instalación: gira con el ratón o el dedo, acerca con la rueda y se hace foto PNG. */
export default function Vista3DInstalacion({ tipo, modelo, res, onFallo, nombreArchivo = 'instalacion-3d' }) {
  const cont = useRef(null); const est = useRef({}); const [info, setInfo] = useState('');
  useEffect(() => {
    const el = cont.current; if (!el) return undefined;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { onFallo?.(e); return undefined; }
    const w = el.clientWidth || 800; const h = el.clientHeight || 520;
    renderer.shadowMap.enabled = true; renderer.setSize(w, h); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#eef2f6');
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.1));
    const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; scene.add(sol, sol.target);
    const camara = new THREE.PerspectiveCamera(40, w / h, 0.05, 500); const controles = new OrbitControls(camara, renderer.domElement); controles.enableDamping = true;
    let r; try { r = construirEscenaInstalacion(tipo, modelo, res); } catch (e) { onFallo?.(e); renderer.dispose(); return undefined; }
    scene.add(r.grupo);
    const esf = r.caja.getBoundingSphere(new THREE.Sphere()); const dist = esf.radius / Math.sin((camara.fov * Math.PI) / 360) * 0.95;
    sol.position.copy(r.centro).add(new THREE.Vector3(0.5, 1.2, 0.7).multiplyScalar(esf.radius * 1.6)); sol.target.position.copy(r.centro);
    const c = sol.shadow.camera; c.left = -esf.radius; c.right = esf.radius; c.top = esf.radius; c.bottom = -esf.radius; c.near = 0.1; c.far = esf.radius * 8; c.updateProjectionMatrix();
    controles.target.copy(r.centro); camara.position.copy(r.centro).add(new THREE.Vector3(0.1, 0.85, 1.0).normalize().multiplyScalar(dist)); controles.update();
    setInfo(r.resumen);
    let vivo = true; let id; const bucle = () => { if (!vivo) return; controles.update(); renderer.render(scene, camara); id = requestAnimationFrame(bucle); }; bucle();
    const ajustar = () => { const a = el.clientWidth || w; const b = el.clientHeight || h; renderer.setSize(a, b); camara.aspect = a / b; camara.updateProjectionMatrix(); };
    window.addEventListener('resize', ajustar);
    est.current = { renderer, camara, controles, r, scene, dist };
    return () => { vivo = false; cancelAnimationFrame(id); window.removeEventListener('resize', ajustar); controles.dispose(); liberarEscena(r.grupo); renderer.dispose(); if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement); };
  }, [tipo, modelo, res]); // eslint-disable-line react-hooks/exhaustive-deps
  const foto = () => { const s = est.current; if (!s.renderer) return; s.renderer.render(s.scene, s.camara); s.renderer.domElement.toBlob((b) => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = `${nombreArchivo}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }); };
  const reencuadrar = () => { const s = est.current; if (!s.r) return; s.controles.target.copy(s.r.centro); s.camara.position.copy(s.r.centro).add(new THREE.Vector3(0.1, 0.85, 1.0).normalize().multiplyScalar(s.dist)); s.controles.update(); };
  return (
    <div className="relative" data-prueba="vista3d-instalacion" data-tipo={tipo}>
      <div ref={cont} className="h-[60vh] min-h-[340px] w-full overflow-hidden rounded-xl border bg-white" />
      <div className="absolute right-2 top-2 flex gap-1">
        <button className="rounded bg-white/90 p-2 shadow" title="Vista inicial" onClick={reencuadrar}><RotateCcw className="h-4 w-4" /></button>
        <button className="rounded bg-white/90 p-2 shadow" title="Foto PNG" onClick={foto}><Camera className="h-4 w-4" /></button>
      </div>
      <p className="absolute bottom-2 left-3 rounded bg-white/85 px-2 py-0.5 text-xs text-slate-600">{info} · arrastra para girar, rueda para acercar</p>
    </div>
  );
}
