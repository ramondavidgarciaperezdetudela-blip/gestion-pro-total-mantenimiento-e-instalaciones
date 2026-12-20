import { useCallback, useEffect, useRef, useState } from 'react';
import { activas } from '@/lib/simulador/alarmas';

/** Hace correr el motor de un sistema: tiempo acelerado, cambios de datos al instante y rearme manual. */
export function useSimulador(cfg) {
  const [ent, setEnt] = useState(cfg.entradas);
  const entRef = useRef(ent); entRef.current = ent;
  const estRef = useRef(cfg.nuevo(cfg.entradas));
  const [m, setM] = useState(() => cfg.paso(estRef.current, cfg.entradas, 0, { solo: true }));
  const [, setVer] = useState(0);
  const [corre, setCorre] = useState(true);
  const [vel, setVel] = useState(60);

  useEffect(() => {
    if (!corre) return undefined;
    const id = setInterval(() => {
      let resto = 0.25 * vel; let mm = null;
      while (resto > 0) { const dt = Math.min(5, resto); mm = cfg.paso(estRef.current, entRef.current, dt); resto -= dt; }
      setM(mm); setVer((v) => v + 1);
    }, 250);
    return () => clearInterval(id);
  }, [corre, vel, cfg]);

  const recalcula = useCallback(() => { setM(cfg.paso(estRef.current, entRef.current, 0, { solo: true })); setVer((v) => v + 1); }, [cfg]);
  const cambia = useCallback((patch) => { setEnt((p) => { const n = { ...p, ...patch }; entRef.current = n; return n; }); setTimeout(recalcula, 0); }, [recalcula]);
  const reinicia = useCallback(() => { const e = { ...cfg.entradas }; entRef.current = e; setEnt(e); estRef.current = cfg.nuevo(e); setTimeout(recalcula, 0); }, [cfg, recalcula]);
  const rearma = useCallback(() => { const r = cfg.rearmar(estRef.current, entRef.current); recalcula(); return r; }, [cfg, recalcula]);
  const silencia = useCallback(() => { estRef.current.sirenaSilenciada = !estRef.current.sirenaSilenciada; recalcula(); }, [recalcula]);
  // Acciones sobre el estado (no son datos del equipo): desescarche, hielo, rearme, sirena.
  const accion = useCallback((nombre, arg) => {
    const e = estRef.current;
    if (nombre === 'desescarche') {
      if (e.desc && !e.desc.activo) { e.desc.manual = true; cfg.paso(e, entRef.current, 1); e.log.unshift({ t: e.t, texto: 'Desescarche forzado a mano', nivel: 'info', tipo: 'info' }); }
    } else if (nombre === 'paraDesescarche') { if (e.desc?.activo) { e.desc.activo = false; e.desc.desdeUlt = 0; e.log.unshift({ t: e.t, texto: 'Desescarche cortado a mano', nivel: 'info', tipo: 'info' }); } }
    else if (nombre === 'hielo') e.hielo = arg;
    else if (nombre === 'recargar') { e.perdido = 0; e.log.unshift({ t: e.t, texto: 'Refrigerante recargado hasta la carga original', nivel: 'info', tipo: 'info' }); }
    else if (nombre === 'rearmar') cfg.rearmar(e, entRef.current);
    else if (nombre === 'silenciar') e.sirenaSilenciada = !e.sirenaSilenciada;
    recalcula();
  }, [cfg, recalcula]);
  const desescarche = useCallback(() => accion('desescarche'), [accion]);
  const avanza = useCallback((segundos) => { let r = segundos; let mm = null; while (r > 0) { const dt = Math.min(5, r); mm = cfg.paso(estRef.current, entRef.current, dt); r -= dt; } if (mm) setM(mm); setVer((v) => v + 1); }, [cfg]);

  // Pone valores directamente en el estado del simulador (p. ej. la temperatura de la cámara que se ha medido).
  const ponEstado = useCallback((parche) => { Object.assign(estRef.current, parche); recalcula(); }, [recalcula]);

  const est = estRef.current;
  return { ent, est, m, corre, setCorre, vel, setVel, ponEstado, accion, cambia, reinicia, rearma, silencia, desescarche, avanza, alarmas: activas(est, cfg.defs) };
}
