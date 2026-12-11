import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
    renderer.setSize(w, h); renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(modo === 'solar' ? '#cfe6f7' : '#eef1f4');
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.85));
    const sol = new THREE.DirectionalLight(0xffffff, 0.9); sol.position.set(3, 6, 5); scene.add(sol);
    const camara = new THREE.PerspectiveCamera(40, w / h, 0.01, 500);
    const controles = new OrbitControls(camara, renderer.domElement); controles.enableDamping = true;
    let r;
    try { r = modo === 'solar' ? construirEscenaSolar(solar || {}) : construirEscenaCuadro(cuadro); } catch (e) { onFallo?.(e); renderer.dispose(); return undefined; }
    scene.add(r.grupo);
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
    return () => { vivo = false; cancelAnimationFrame(id); window.removeEventListener('resize', ajustar); controles.dispose(); liberar(r.grupo); renderer.dispose(); renderer.domElement.remove(); };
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
