// Prueba del diagnóstico inverso del simulador: de las medidas de una avería sale la avería.
import { SISTEMAS } from '@/lib/simulador/configuracion.js';
import { diagnosticar, MEDIDAS } from '@/lib/simulador/diagnostico.js';

let fallos = 0;
const ok = (c, t) => { if (!c) { fallos++; console.error('FALLO:', t); } else console.log('ok -', t); };

function medidasDe(cfg, patch, extra = {}) {
  const ent = { ...cfg.entradas, ...patch };
  const est = cfg.nuevo(ent);
  if (cfg.id === 'frio') { est.tCam = -18; ent.tConsigna = -48; }
  if (cfg.id === 'clima') { ent.consigna = ent.tInt - 30; }
  est.pedido = true; est.marcha = true; est.sinMarcha = 999;
  const m = cfg.paso(est, ent, 0, { solo: true });
  const v = {};
  for (const md of MEDIDAS[cfg.id]) { const x = md.leer(m, ent); if (md.tol && Number.isFinite(x)) v[md.k] = Math.round(x * 100) / 100; }
  return { v: { ...v, ...extra }, ent };
}

const frio = SISTEMAS.frio;
let t0 = Date.now();
let { v } = medidasDe(frio, { carga: 55 }, { tCam: -18 });
let d = diagnosticar(frio, frio.entradas, v);
ok(d.ok && d.causas.some((c) => c.k === 'carga' && c.valor < 75), 'frio: baja presión y mucho recalentamiento -> falta de gas ' + JSON.stringify(d.causas.map((c) => c.texto)));
console.log('   tardó ms', Date.now() - t0);
({ v } = medidasDe(frio, { suciedad: 80 }, { tCam: -18 }));
d = diagnosticar(frio, frio.entradas, v);
ok(d.causas.some((c) => c.k === 'suciedad' || c.k === 'condFan'), 'frio: alta presión alta -> condensador sucio o ventilador ' + JSON.stringify(d.causas.map((c) => c.texto)));
({ v } = medidasDe(frio, { condFan: 'parado' }, { tCam: -18 }));
d = diagnosticar(frio, frio.entradas, v);
ok(d.causas.some((c) => c.k === 'condFan' || c.k === 'suciedad'), 'frio: ventilador del condensador parado ' + JSON.stringify(d.causas.map((c) => c.texto)));
({ v } = medidasDe(frio, {}, { tCam: -18 }));
d = diagnosticar(frio, { ...frio.entradas, carga: 60 }, v);
ok(d.ok && d.bien, 'frio: lecturas de un equipo sano -> sin avería ' + JSON.stringify(d.causas.map((c) => c.texto)));
ok(d.parche.carga === 100, 'frio: el parche devuelve el equipo a su estado sano');
d = diagnosticar(frio, frio.entradas, { pBaja: 1 });
ok(!d.ok, 'frio: con una sola medida pide más datos');

const clima = SISTEMAS.clima;
({ v } = medidasDe(clima, { carga: 55 }));
d = diagnosticar(clima, clima.entradas, v);
ok(d.ok && d.causas.some((c) => c.k === 'carga'), 'clima: falta de gas ' + JSON.stringify(d.causas.map((c) => c.texto)));
({ v } = medidasDe(clima, { suciedadExt: 80 }));
d = diagnosticar(clima, clima.entradas, v);
ok(d.causas.some((c) => c.k === 'suciedadExt' || c.k === 'ventExt'), 'clima: unidad exterior sucia ' + JSON.stringify(d.causas.map((c) => c.texto)));

const vent = SISTEMAS.vent;
const vm = { caudal: 0, presion: 0 };
{
  const ent = { ...vent.entradas, filtroSucio: 90 }; const est = vent.nuevo(ent); const m = vent.paso(est, ent, 0, { solo: true });
  d = diagnosticar(vent, vent.entradas, { caudal: m.caudal, presion: m.presion, I: Math.round(m.I * 100) / 100 });
  ok(d.ok && d.causas.some((c) => c.k === 'filtroSucio' || c.k === 'compuerta'), 'ventilación: poco caudal -> filtro o compuerta ' + JSON.stringify(d.causas.map((c) => c.texto)));
}
console.log(fallos ? `${fallos} fallos` : 'Diagnostico del simulador OK');
process.exit(fallos ? 1 : 0);
