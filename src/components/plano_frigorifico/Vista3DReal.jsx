import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  RotateCcw, Camera, Video, Maximize2, Minimize2, Footprints, Orbit, Eye, EyeOff, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Loader2,
} from 'lucide-react';
import { construirEscena3D, liberarEscena, liberarMateriales, puntoDeEntrada } from '@/lib/plano3DReal';
import { ALTURA_SUELO } from '@/lib/planoVista3D';

/**
 * Vista3DReal — el plano en 3D de verdad (WebGL, three.js).
 *
 *  - ÓRBITA: arrastra para girar, rueda o pellizco para acercar, botón derecho / dos dedos para desplazar.
 *  - RECORRIDO: «Entrar» te pone dentro de la cámara o sala a 1,65 m del suelo; arrastra para mirar y
 *    muévete con las flechas del teclado / WASD o con los botones de pantalla.
 *  - Para el cliente: foto PNG, vídeo girando 360° (WebM) y pantalla completa.
 *
 * Si el dispositivo no admite WebGL avisa con `onFallo` y el contenedor muestra la vista isométrica.
 */
const ojos = 1.65;

export default function Vista3DReal({ walls = [], elements = [], connections = [], scale = 50, alturaSuelo = ALTURA_SUELO, onFallo, nombreArchivo = 'instalacion-3d' }) {
  const rootRef = useRef(null);
  const contRef = useRef(null);
  const canvasRef = useRef(null);
  const est = useRef({});          // renderer, cámara, controles… sin re-render
  const [techo, setTecho] = useState(false);
  const [transp, setTransp] = useState(false);
  const [nombres, setNombres] = useState(false);
  const [giroAuto, setGiroAuto] = useState(false);
  const [modo, setModo] = useState('orbita');   // 'orbita' | 'recorrido'
  const [grabando, setGrabando] = useState(false);
  const [pantalla, setPantalla] = useState(false);
  const [info, setInfo] = useState(null);
  const modoRef = useRef(modo); modoRef.current = modo;
  const giroRef = useRef(giroAuto); giroRef.current = giroAuto;
  const teclas = useRef(new Set());
  const mirada = useRef({ yaw: 0, pitch: 0 });
  const datosRef = useRef({}); datosRef.current = { walls, elements, connections, scale, alturaSuelo, techo, transp, nombres };

  // ── Escena (se reconstruye al cambiar el plano o los interruptores) ──
  const reconstruir = useCallback(() => {
    const s = est.current;
    if (!s.scene) return;
    if (s.grupo) { s.scene.remove(s.grupo); liberarEscena(s.grupo); }
    const d = datosRef.current;
    const r = construirEscena3D({ walls: d.walls, elements: d.elements, connections: d.connections, scale: d.scale, alturaSuelo: d.alturaSuelo, techo: d.techo, murosTransparentes: d.transp, nombres: d.nombres });
    s.grupo = r.grupo; s.resultado = r;
    s.scene.add(r.grupo);
    // Suelo de referencia
    if (s.rejilla) s.scene.remove(s.rejilla);
    const tam = Math.max(r.caja.max.x - r.caja.min.x, r.caja.max.z - r.caja.min.z, 6) * 2.2;
    const rej = new THREE.GridHelper(tam, Math.round(tam), 0x94a3b8, 0xcbd5e1);
    rej.position.set(r.centro.x, -0.075, r.centro.z);
    rej.material.transparent = true; rej.material.opacity = 0.45;
    s.rejilla = rej; s.scene.add(rej);
    if (s.sombra) {
      const t = Math.max(r.caja.max.x - r.caja.min.x, r.caja.max.z - r.caja.min.z, 6);
      const c = s.sombra.shadow.camera; c.left = -t; c.right = t; c.top = t; c.bottom = -t; c.near = 0.5; c.far = t * 4 + 20; c.updateProjectionMatrix();
      s.sombra.position.set(r.centro.x + t * 0.5, t * 1.4 + 6, r.centro.z + t * 0.4);
      s.sombra.target.position.copy(r.centro); s.scene.add(s.sombra.target);
    }
  }, []);

  const encuadrar = useCallback((vista = 'iso') => {
    const s = est.current;
    if (!s.camara || !s.resultado) return;
    const { caja, centro } = s.resultado;
    const esfera = caja.getBoundingSphere(new THREE.Sphere());
    const c = s.camara;
    const asp = c.aspect || 1.6;
    const vf = (c.fov * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    const dist = (Math.max(esfera.radius, 1.5) / Math.sin(Math.min(vf, hf) / 2)) * 0.95;
    const dir = vista === 'planta' ? new THREE.Vector3(0.001, 1, 0.001)
      : vista === 'frontal' ? new THREE.Vector3(0, 0.35, 1)
        : new THREE.Vector3(0.7, 0.62, 0.9);
    dir.normalize();
    s.controles.target.set(centro.x, Math.min(centro.y, 1.0), centro.z);
    c.position.copy(s.controles.target).addScaledVector(dir, dist);
    c.near = 0.05; c.far = dist * 8 + 100; c.updateProjectionMatrix();
    s.controles.update();
  }, []);

  // ── Crear renderer una vez ──
  useEffect(() => {
    const cont = contRef.current, canvas = canvasRef.current;
    if (!cont || !canvas) return undefined;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'default' });
    } catch (e) {
      onFallo?.(String(e?.message || e));
      return undefined;
    }
    if (!renderer.getContext()) { onFallo?.('Sin contexto WebGL'); return undefined; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8eef6');
    scene.fog = new THREE.Fog('#e8eef6', 60, 220);
    scene.add(new THREE.HemisphereLight('#ffffff', '#9aa6b6', 2.7));
    const sol = new THREE.DirectionalLight('#ffffff', 2.3);
    sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0004;
    scene.add(sol);
    const camara = new THREE.PerspectiveCamera(42, 16 / 9, 0.05, 400);
    const controles = new OrbitControls(camara, canvas);
    controles.enableDamping = true; controles.dampingFactor = 0.08;
    controles.maxPolarAngle = Math.PI * 0.495;
    controles.screenSpacePanning = true;
    est.current = { renderer, scene, camara, controles, sombra: sol };

    const medir = () => {
      const w = Math.max(200, cont.clientWidth);
      const completa = !!document.fullscreenElement && document.fullscreenElement.contains(cont);
      const alto = completa ? Math.max(200, cont.clientHeight) : Math.max(240, Math.min(Math.round((w * 9) / 16), Math.round(window.innerHeight * 0.62)));
      renderer.setSize(w, alto, false);
      canvas.style.width = '100%'; canvas.style.height = `${alto}px`;
      camara.aspect = w / alto; camara.updateProjectionMatrix();
    };
    medir();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    ro?.observe(cont);
    window.addEventListener('resize', medir);

    let raf = 0, ultimo = performance.now(), vivo = true;
    const bucle = (t) => {
      if (!vivo) return;
      raf = requestAnimationFrame(bucle);
      if (document.hidden) return;
      const dt = Math.min(0.1, (t - ultimo) / 1000); ultimo = t;
      const s = est.current;
      if (modoRef.current === 'recorrido') {
        const k = teclas.current, v = 1.6 * dt, g = 1.6 * dt;
        const { yaw } = mirada.current;
        const fx = Math.sin(yaw), fz = -Math.cos(yaw);
        let mx = 0, mz = 0;
        if (k.has('w') || k.has('arrowup')) { mx += fx * v; mz += fz * v; }
        if (k.has('s') || k.has('arrowdown')) { mx -= fx * v; mz -= fz * v; }
        if (k.has('a')) { mx -= -fz * v; mz -= fx * v; }
        if (k.has('d')) { mx += -fz * v; mz += fx * v; }
        if (k.has('arrowleft')) mirada.current.yaw -= g;
        if (k.has('arrowright')) mirada.current.yaw += g;
        camara.position.x += mx; camara.position.z += mz; camara.position.y = ojos;
        const { yaw: yw, pitch } = mirada.current;
        camara.lookAt(camara.position.x + Math.sin(yw) * Math.cos(pitch), ojos + Math.sin(pitch), camara.position.z - Math.cos(yw) * Math.cos(pitch));
      } else {
        controles.autoRotate = giroRef.current; controles.autoRotateSpeed = 1.6;
        controles.update();
      }
      renderer.render(scene, camara);
    };
    raf = requestAnimationFrame(bucle);

    reconstruir();
    encuadrar('iso');

    return () => {
      vivo = false; cancelAnimationFrame(raf);
      ro?.disconnect(); window.removeEventListener('resize', medir);
      controles.dispose();
      if (est.current.grupo) liberarEscena(est.current.grupo);
      liberarMateriales();
      renderer.dispose();
      est.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconstruir cuando cambian plano o interruptores (sin mover la cámara).
  useEffect(() => { reconstruir(); }, [walls, elements, connections, scale, alturaSuelo, techo, transp, nombres, reconstruir]);
  useEffect(() => { if (est.current.resultado && !est.current.encuadrado) { est.current.encuadrado = true; encuadrar('iso'); } }, [walls, encuadrar]);

  // ── Recorrido por dentro ──
  const entrar = () => {
    const s = est.current;
    if (!s.resultado) return;
    const p = puntoDeEntrada(s.resultado.recintos, s.resultado.centro, scale);
    s.camara.position.set(p.x, ojos, p.z);
    mirada.current = { yaw: 0, pitch: 0 };
    s.controles.enabled = false;
    s.camara.near = 0.05;
    setGiroAuto(false);
    setModo('recorrido');
  };
  const salir = () => {
    const s = est.current;
    if (!s.controles) return;
    s.controles.enabled = true;
    setModo('orbita');
    encuadrar('iso');
  };
  // Mirar arrastrando en el recorrido.
  const arrastre = useRef(null);
  const alPulsar = (e) => { if (modoRef.current !== 'recorrido') return; arrastre.current = { x: e.clientX, y: e.clientY, ...mirada.current }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const alMover = (e) => {
    const a = arrastre.current; if (!a || modoRef.current !== 'recorrido') return;
    mirada.current = { yaw: a.yaw + (e.clientX - a.x) * 0.006, pitch: Math.max(-1.2, Math.min(1.2, a.pitch - (e.clientY - a.y) * 0.005)) };
  };
  const alSoltar = () => { arrastre.current = null; };
  useEffect(() => {
    const dn = (e) => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; const k = e.key.toLowerCase(); if (modoRef.current === 'recorrido' && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { teclas.current.add(k); e.preventDefault(); } };
    const up = (e) => teclas.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);
  const mover = (k, on) => { if (on) teclas.current.add(k); else teclas.current.delete(k); };

  // ── Foto y vídeo para el cliente ──
  const foto = () => {
    const s = est.current; if (!s.renderer) return;
    s.renderer.render(s.scene, s.camara);
    const url = s.renderer.domElement.toDataURL('image/png');
    descargar(url, `${nombreArchivo}.png`);
  };
  const video = async () => {
    const s = est.current; if (!s.renderer || grabando) return;
    if (typeof MediaRecorder === 'undefined' || !s.renderer.domElement.captureStream) { setInfo('Este dispositivo no permite grabar vídeo desde el visor. Usa la foto o la captura de pantalla.'); return; }
    if (modoRef.current === 'recorrido') salir();
    setGrabando(true); setInfo('Grabando un giro de 360° (unos 10 segundos)…');
    const stream = s.renderer.domElement.captureStream(30);
    const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported?.(t)) || '';
    const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo, videoBitsPerSecond: 6_000_000 } : undefined);
    const trozos = [];
    rec.ondataavailable = (e) => { if (e.data?.size) trozos.push(e.data); };
    const fin = new Promise((res) => { rec.onstop = res; });
    encuadrar('iso');
    s.controles.autoRotate = false;
    const objetivo = s.controles.target.clone();
    const rel = s.camara.position.clone().sub(objetivo);
    rec.start();
    const t0 = performance.now(), dur = 10000;
    await new Promise((res) => {
      const paso = (t) => {
        const f = Math.min(1, (t - t0) / dur), a = f * Math.PI * 2;
        const cs = Math.cos(a), sn = Math.sin(a);
        s.camara.position.set(objetivo.x + rel.x * cs - rel.z * sn, objetivo.y + rel.y, objetivo.z + rel.x * sn + rel.z * cs);
        s.camara.lookAt(objetivo);
        if (f < 1) requestAnimationFrame(paso); else res();
      };
      requestAnimationFrame(paso);
    });
    rec.stop(); await fin;
    const blob = new Blob(trozos, { type: tipo || 'video/webm' });
    const url = URL.createObjectURL(blob);
    descargar(url, `${nombreArchivo}.${(tipo || 'video/webm').includes('mp4') ? 'mp4' : 'webm'}`);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    encuadrar('iso'); setGrabando(false); setInfo('Vídeo guardado en tus descargas.');
  };

  // ── Pantalla completa ──
  useEffect(() => {
    const h = () => setPantalla(document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  const alternarPantalla = () => {
    const c = rootRef.current; if (!c) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else c.requestFullscreen?.().catch(() => setInfo('Tu navegador no permite pantalla completa aquí.'));
  };

  const hayAlgo = walls.length > 0 || elements.some((e) => !['texto', 'cota', 'trazo', 'cad'].includes(e.type));
  const Btn = ({ children, ...p }) => <button type="button" {...p} className={`flex items-center gap-1 rounded border px-2 py-1 text-xs hover:bg-slate-50 disabled:opacity-50 ${p.className || ''}`}>{children}</button>;

  return (
    <div ref={rootRef} className={pantalla ? 'flex h-screen w-screen flex-col gap-2 bg-white p-3' : 'space-y-2'} data-prueba="vista3d-real">
      <div className="flex flex-wrap items-center gap-1.5">
        {modo === 'orbita'
          ? <Btn onClick={entrar} data-prueba="3d-entrar" title="Recorrer por dentro a pie"><Footprints className="h-3.5 w-3.5" /> Entrar</Btn>
          : <Btn onClick={salir} data-prueba="3d-salir"><Orbit className="h-3.5 w-3.5" /> Salir al exterior</Btn>}
        {modo === 'orbita' && (
          <>
            <Btn onClick={() => encuadrar('iso')} data-prueba="3d-iso"><RotateCcw className="h-3.5 w-3.5" /> Centrar</Btn>
            <Btn onClick={() => encuadrar('planta')}>Planta</Btn>
            <Btn onClick={() => encuadrar('frontal')}>Alzado</Btn>
            <label className="flex cursor-pointer select-none items-center gap-1 text-xs"><input type="checkbox" checked={giroAuto} onChange={(e) => setGiroAuto(e.target.checked)} data-prueba="3d-giro" /> Girar solo</label>
          </>
        )}
        <label className="flex cursor-pointer select-none items-center gap-1 text-xs"><input type="checkbox" checked={techo} onChange={(e) => setTecho(e.target.checked)} data-prueba="3d-techo" /> Techo</label>
        <label className="flex cursor-pointer select-none items-center gap-1 text-xs"><input type="checkbox" checked={transp} onChange={(e) => setTransp(e.target.checked)} data-prueba="3d-transp" /> Muros transparentes</label>
        <label className="flex cursor-pointer select-none items-center gap-1 text-xs">{nombres ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}<input type="checkbox" checked={nombres} onChange={(e) => setNombres(e.target.checked)} data-prueba="3d-nombres" /> Nombres</label>
        <span className="ml-auto flex items-center gap-1.5">
          <Btn onClick={foto} data-prueba="3d-foto" title="Descargar imagen PNG para el cliente"><Camera className="h-3.5 w-3.5" /> Foto</Btn>
          <Btn onClick={video} disabled={grabando} data-prueba="3d-video" title="Grabar un vídeo girando alrededor">{grabando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />} Vídeo 360°</Btn>
          <Btn onClick={alternarPantalla} data-prueba="3d-pantalla" title="Pantalla completa">{pantalla ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}</Btn>
        </span>
      </div>
      <p className="text-[11px] text-slate-500">
        {modo === 'recorrido'
          ? 'Recorrido: arrastra para mirar · flechas o W A S D (o los botones) para andar.'
          : 'Arrastra para girar · rueda o pellizco para acercar · botón derecho o dos dedos para desplazar.'}
        {info && <span className="ml-2 font-semibold text-sky-700" data-prueba="3d-info">{info}</span>}
      </p>
      <div ref={contRef} className={`relative w-full touch-none bg-slate-100 ${pantalla ? 'min-h-0 flex-1' : ''}`}>
        <canvas ref={canvasRef} data-prueba="3d-lienzo" className={`${pantalla ? 'absolute inset-0' : 'block'} w-full cursor-grab rounded-lg border border-slate-200 active:cursor-grabbing`}
          onPointerDown={alPulsar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} onContextMenu={(e) => e.preventDefault()} />
        {modo === 'recorrido' && (
          <div className="absolute bottom-3 left-3 grid grid-cols-3 gap-1" data-prueba="3d-mandos">
            <span />
            <PadBtn k="w" mover={mover}><ArrowUp className="h-4 w-4" /></PadBtn>
            <span />
            <PadBtn k="arrowleft" mover={mover}><ArrowLeft className="h-4 w-4" /></PadBtn>
            <PadBtn k="s" mover={mover}><ArrowDown className="h-4 w-4" /></PadBtn>
            <PadBtn k="arrowright" mover={mover}><ArrowRight className="h-4 w-4" /></PadBtn>
          </div>
        )}
      </div>
      {!hayAlgo && <p className="text-center text-xs text-slate-400">Coloca paredes y equipos en el plano y aparecerán aquí en 3D.</p>}
    </div>
  );
}

function PadBtn({ k, mover, children }) {
  const on = (e) => { e.preventDefault(); mover(k, true); };
  const off = () => mover(k, false);
  return (
    <button type="button" onPointerDown={on} onPointerUp={off} onPointerLeave={off} onPointerCancel={off}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white/85 shadow active:bg-sky-100">{children}</button>
  );
}

function descargar(url, nombre) {
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}
