// Pruebas del simulador de sistemas (motores puros): sin alarmas en normal, disparos, paradas y rearme.
import { pasoFrio, nuevoEstadoFrio, ENTRADAS_FRIO, rearmarFrio, validarFrio } from '@/lib/simulador/motorFrio.js';
import { pasoClima, nuevoEstadoClima, ENTRADAS_CLIMA } from '@/lib/simulador/motorClima.js';
import { pasoVent, nuevoEstadoVent, ENTRADAS_VENT } from '@/lib/simulador/motorVentilacion.js';

let fallos = 0;
const ok = (c, t) => { if (!c) { fallos++; console.error('FALLO:', t); } else console.log('ok -', t); };
const act = (est) => Object.keys(est.alarmas).filter((k) => est.alarmas[k].activa);
const corre = (paso, nuevo, ent, seg, est = nuevo(ent)) => { let m; for (let t = 0; t < seg; t += 5) m = paso(est, ent, 5); return { est, m }; };
const finito = (o) => Object.values(o).every((v) => typeof v !== 'number' || Number.isFinite(v));

let r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO }, 6 * 3600);
ok(act(r.est).length === 0, 'frio normal: sin alarmas ' + act(r.est));
ok(finito(r.m), 'frio normal: sin NaN');
ok(r.m.tCam < -15 && r.m.tCam > -20, 'frio normal: cámara cerca de la consigna ' + r.m.tCam.toFixed(1));
ok(r.m.pAlta > r.m.pBaja + 8, 'frio normal: presión alta mayor que baja');

const ent1 = { ...ENTRADAS_FRIO, condFan: 'parado' };
r = corre(pasoFrio, nuevoEstadoFrio, ent1, 3600);
ok(act(r.est).includes('presostato_alta'), 'frio: ventilador del condensador parado dispara AP');
ok(r.m.paradas.has('compresor'), 'frio: AP para el compresor');
ent1.condFan = 'ok';
rearmarFrio(r.est, ent1);
for (let t = 0; t < 600; t += 5) pasoFrio(r.est, ent1, 5);
ok(!act(r.est).includes('presostato_alta'), 'frio: tras rearmar con la causa resuelta la alarma desaparece ' + act(r.est));

r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, compEstado: 'gripado' }, 600);
ok(act(r.est).includes('termico_compresor'), 'frio: compresor gripado salta el térmico');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, compEstado: 'motor_quemado' }, 600);
ok(act(r.est).includes('fallo_motor'), 'frio: motor quemado');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, fugaPPM: 900 }, 300);
ok(act(r.est).includes('fuga_gas') && r.m.sirena && r.m.ventEmergencia, 'frio: fuga activa sirena y ventilación de emergencia');
ok(r.m.paradas.has('compresor') && r.m.paradas.has('solenoide'), 'frio: fuga para compresor y solenoide');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, carga: 50 }, 2 * 3600);
ok(act(r.est).includes('falta_gas'), 'frio: falta de gas detectada');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, carga: 140 }, 3 * 3600);
ok(act(r.est).includes('golpe_liquido'), 'frio: exceso de gas, golpe de líquido');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, aceite: 25 }, 1800);
ok(act(r.est).includes('presostato_aceite'), 'frio: poco aceite');
ok(validarFrio({ ...ENTRADAS_FRIO, ith: 2, inom: 3.4 }).some((v) => v.nivel === 'mal'), 'frio: térmico menor que nominal se avisa');

r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA }, 4 * 3600);
ok(act(r.est).length === 0 && finito(r.m), 'clima normal: sin alarmas ni NaN ' + act(r.est));
ok(Math.abs(r.m.tInt - 24) < 3, 'clima normal: llega cerca de consigna ' + r.m.tInt.toFixed(1));

r = corre(pasoVent, nuevoEstadoVent, { ...ENTRADAS_VENT }, 1800);
ok(act(r.est).length === 0 && finito(r.m), 'vent normal: sin alarmas ' + act(r.est));
r = corre(pasoVent, nuevoEstadoVent, { ...ENTRADAS_VENT, humo: true }, 120);
ok(act(r.est).includes('humo') && r.m.paradas.has('ventilador'), 'vent: humo para el ventilador');
r = corre(pasoVent, nuevoEstadoVent, { ...ENTRADAS_VENT, filtroSucio: 100 }, 1800);
ok(act(r.est).includes('filtro'), 'vent: filtro colmatado');
r = corre(pasoVent, nuevoEstadoVent, { ...ENTRADAS_VENT, personas: 60 }, 7200);
ok(act(r.est).includes('rite'), 'vent: ocupación excesiva incumple RITE');

// --- Desescarche manual, resistencias, contactor y sonda ---
{
  const ent = { ...ENTRADAS_FRIO }; const est = nuevoEstadoFrio(ent);
  for (let t = 0; t < 3600; t += 5) pasoFrio(est, ent, 5);
  est.desc.manual = true; est.hielo = 0.5; let m = pasoFrio(est, ent, 5);
  ok(m.desescarche && est.desc.activo, 'frio: el desescarche forzado empieza');
  for (let t = 0; t < 300; t += 5) m = pasoFrio(est, ent, 5);
  ok(est.desc.activo, 'frio: el desescarche dura al menos 7 minutos');
  for (let t = 0; t < 1200; t += 5) m = pasoFrio(est, ent, 5);
  ok(!est.desc.activo && est.hielo < 0.05, 'frio: con resistencias el desescarche funde el hielo y termina');
}
{
  const ent = { ...ENTRADAS_FRIO, resistencias: 'quemadas' }; const est = nuevoEstadoFrio(ent);
  for (let t = 0; t < 3600; t += 5) pasoFrio(est, ent, 5);
  est.desc.manual = true; est.hielo = 0.8;
  for (let t = 0; t < 1500; t += 5) pasoFrio(est, ent, 5);
  ok(est.hielo > 0.5, 'frio: con resistencias quemadas el hielo no se funde ' + est.hielo.toFixed(2));
  ok(act(est).includes('resist_quemadas'), 'frio: avisa de resistencias sin calentar ' + act(est));
}
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, contactor: 'abierto' }, 3 * 3600);
ok(!r.m.marcha && r.m.tCam > -10 && act(r.est).includes('sin_arranque'), 'frio: contactor abierto, no arranca y avisa');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, contactor: 'pegado', tConsigna: -10 }, 6 * 3600);
ok(r.m.marcha && r.m.tCam < -12, 'frio: contactor pegado, no para y la cámara baja de más ' + r.m.tCam.toFixed(1));
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, sondaOffset: -4 }, 8 * 3600);
ok(r.m.tCam > -18, 'frio: sonda que marca de menos deja la cámara más caliente ' + r.m.tCam.toFixed(1));
r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA, placa: 'fallo' }, 1800);
ok(!r.m.marcha && act(r.est).includes('placa'), 'clima: placa averiada para la unidad');
r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA, valvula4v: 'atascada' }, 3600);
ok(r.m.Qutil < 1.5, 'clima: válvula de 4 vías atascada da poca potencia ' + r.m.Qutil.toFixed(2));

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('Simulador OK');
