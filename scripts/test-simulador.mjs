// Pruebas del simulador de sistemas (motores puros): sin alarmas en normal, disparos, paradas y rearme.
import { pasoFrio, nuevoEstadoFrio, ENTRADAS_FRIO, rearmarFrio, validarFrio } from '@/lib/simulador/motorFrio.js';
import { pasoClima, nuevoEstadoClima, ENTRADAS_CLIMA } from '@/lib/simulador/motorClima.js';
import { SISTEMAS } from '@/lib/simulador/configuracion.js';
import { pasoUTA, nuevoEstadoUTA, ENTRADAS_UTA } from '@/lib/simulador/motorUTA.js';
import { pasoVRF, nuevoEstadoVRF, ENTRADAS_VRF } from '@/lib/simulador/motorVRF.js';
import { pasoChiller, nuevoEstadoChiller, ENTRADAS_CHILLER, validarChiller } from '@/lib/simulador/motorChiller.js';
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

// ---- 1.196.0: apertura de la válvula, fugas, red eléctrica y cables entre unidades
const base = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO }, 4 * 3600).m;
// Mismo estado de partida y se cambia el dato un rato: así la cámara no cambia de temperatura y se compara igual con igual.
const cambio = (paso, nuevo, ent0, parche, seg = 600) => { const { est } = corre(paso, nuevo, { ...ent0 }, 4 * 3600); const ent = { ...ent0, ...parche }; let m; for (let t = 0; t < seg; t += 5) m = paso(est, ent, 5); return { est, m }; };
r = cambio(pasoFrio, nuevoEstadoFrio, ENTRADAS_FRIO, { aperturaTXV: 30 });
ok(r.m.SH > base.SH + 5 && r.m.pBaja < base.pBaja - 0.05, `frio: válvula cerrada sube el recalentamiento (${base.SH.toFixed(1)} -> ${r.m.SH.toFixed(1)}) y baja la presión de baja`);
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, aperturaTXV: 150 }, 4 * 3600);
ok(r.m.SH < base.SH - 3, `frio: válvula muy abierta baja el recalentamiento (${r.m.SH.toFixed(1)})`);
{
  const ent = { ...ENTRADAS_FRIO, fugaCircuito: 10, fugaLugar: 'evaporador' }; const est = nuevoEstadoFrio(ent);
  let m; for (let t = 0; t < 3 * 3600; t += 5) m = pasoFrio(est, ent, 5);
  ok(est.perdido > 25 && est.perdido < 35 && m.cargaEf < 75, 'frio: una fuga de 10 %/h pierde carga con el tiempo ' + est.perdido.toFixed(1));
  ok(m.fugaPPM > 500 && act(est).includes('fuga_gas'), 'frio: fuga en el evaporador sube el detector de la sala ' + Math.round(m.fugaPPM));
  ok(act(est).includes('fuga_circuito'), 'frio: avisa de pérdida de refrigerante');
}
{
  const ent = { ...ENTRADAS_FRIO, fugaCircuito: 10, fugaLugar: 'condensador' }; const est = nuevoEstadoFrio(ent);
  let m; for (let t = 0; t < 2 * 3600; t += 5) m = pasoFrio(est, ent, 5);
  ok(m.fugaPPM < 100, 'frio: fuga en el condensador (exterior) no sube el detector de la sala');
  ok(m.SH > base.SH + 3 && m.SC < base.SC, 'frio: la fuga sube el recalentamiento y baja el subenfriamiento ' + m.SH.toFixed(1));
}
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, redFallo: 'falta_S' }, 900);
ok(r.m.red.faltaFase && (act(r.est).includes('falta_fase') || act(r.est).includes('termico_compresor')), 'frio: falta de fase salta el relé o el térmico ' + act(r.est));
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, redFallo: 'secuencia' }, 900);
ok(act(r.est).includes('secuencia_fases') && !r.m.marcha, 'frio: secuencia invertida la detecta el relé de fases');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, redFallo: 'secuencia', releFases: false }, 3600);
ok(r.m.marcha && r.m.Q < base.Q * 0.75 && r.m.I < base.I, 'frio: sin relé la secuencia invertida funciona sin comprimir ' + r.m.Q.toFixed(2));
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, redFallo: 'sin_tension' }, 900);
ok(!r.m.marcha && act(r.est).includes('sin_alimentacion'), 'frio: sin tensión todo parado');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, alimentacion: 'monofasica', redFallo: 'falta_R' }, 900);
ok(!r.m.marcha && act(r.est).includes('sin_alimentacion'), 'frio: equipo monofásico sin fase queda sin tensión');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, tensionPct: 70 }, 3600);
ok(!r.m.marcha && act(r.est).includes('tension_fuera'), 'frio: con 70 % de tensión no arranca');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, tensionPct: 82 }, 3600);
ok(r.m.marcha && r.m.I > base.I, 'frio: tensión baja sube la intensidad');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, diferencial: 'salta' }, 900);
ok(!r.m.marcha && act(r.est).includes('diferencial'), 'frio: diferencial disparado para todo');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, cableMando: 'cortado' }, 3 * 3600);
ok(!r.m.marcha && r.m.tCam > -10 && act(r.est).includes('mando_cortado'), 'frio: cable de mando cortado, no arranca y avisa');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, cableMando: 'cortocircuito' }, 900);
ok(act(r.est).includes('fusible_mando') && !r.m.marcha, 'frio: cortocircuito en el mando funde el fusible');
r = corre(pasoFrio, nuevoEstadoFrio, { ...ENTRADAS_FRIO, cableVentEvap: 'cortado' }, 3600);
ok(r.m.evapFan === 'parado' && act(r.est).includes('vent_evap'), 'frio: ventiladores del evaporador sin alimentación');
r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA, comunicacion: 'cortado' }, 1800);
ok(!r.m.marcha && act(r.est).includes('comunicacion'), 'clima: cable de comunicación cortado para la unidad');
r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA, redFallo: 'sin_tension' }, 1800);
ok(!r.m.marcha && act(r.est).includes('sin_alimentacion'), 'clima: sin tensión en la exterior');
{
  const b = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA }, 3600).m;
  r = corre(pasoClima, nuevoEstadoClima, { ...ENTRADAS_CLIMA, aperturaTXV: 30 }, 3600);
  ok(r.m.SH > b.SH + 5, 'clima: válvula cerrada sube el recalentamiento');
  const ent = { ...ENTRADAS_CLIMA, fugaCircuito: 12, fugaLugar: 'condensador' }; const est = nuevoEstadoClima(ent);
  let m; for (let t = 0; t < 2.5 * 3600; t += 5) m = pasoClima(est, ent, 5);
  ok(m.cargaEf < 75 && m.SH > b.SH + 10, 'clima: la fuga reduce la carga y sube el recalentamiento ' + m.cargaEf.toFixed(0));
}

// ---- Enfriadora de agua (aire y agua con torre)
{
  const CH = (o) => ({ ...ENTRADAS_CHILLER, ...o });
  r = corre(pasoChiller, nuevoEstadoChiller, CH({}), 6 * 3600);
  ok(act(r.est).length === 0 && finito(r.m), 'chiller aire normal: sin alarmas ' + act(r.est));
  const cb = corre(pasoChiller, nuevoEstadoChiller, CH({ cargaKW: 98 }), 3600).m;
  ok(cb.tSal > 3 && cb.tSal < 11 && cb.pAlta > cb.pBaja + 5, 'chiller aire: agua de salida cerca de consigna ' + cb.tSal.toFixed(1));
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ bombaEvap: 'parado' }), 1800);
  ok(act(r.est).includes('flujostato') && !r.m.marcha, 'chiller: bomba parada salta el flujostato y para el compresor ' + act(r.est));
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ condFan: 'parado', tAmb: 40 }), 3600);
  ok(act(r.est).includes('presostato_alta') || act(r.est).includes('descarga_alta'), 'chiller aire: ventiladores parados disparan alta o descarga ' + act(r.est));
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ filtroAgua: 80, cargaKW: 98 }), 1800);
  ok(act(r.est).includes('caudal_bajo') || act(r.est).includes('flujostato'), 'chiller: filtro Y sucio baja el caudal ' + act(r.est));
  const ag = corre(pasoChiller, nuevoEstadoChiller, CH({ tipoCond: 'agua', cargaKW: 98 }), 3600).m;
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ tipoCond: 'agua', fanTorre: 'parado', cargaKW: 98 }), 3600);
  ok(r.m.Tc > ag.Tc + 3, `chiller agua: torre sin ventilador sube la condensación (${ag.Tc.toFixed(0)} -> ${r.m.Tc.toFixed(0)})`);
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ tipoCond: 'agua', bombaCond: 'parado' }), 1800);
  ok(act(r.est).includes('flujostato_cond') && !r.m.marcha, 'chiller agua: bomba de condensación parada para el compresor');
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ tipoCond: 'agua', incrustacion: 70, cargaKW: 98 }), 3600);
  ok(r.m.Tc > ag.Tc + 3 && act(r.est).includes('incrustacion'), 'chiller agua: condensador incrustado ' + act(r.est));
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ tipoCond: 'agua', nivelTorre: 10 }), 1800);
  ok(act(r.est).includes('nivel_torre'), 'chiller agua: nivel de la torre bajo');
  r = corre(pasoChiller, nuevoEstadoChiller, CH({ redFallo: 'falta_S' }), 900);
  ok(r.m.red.faltaFase && (act(r.est).includes('falta_fase') || act(r.est).includes('termico_compresor')), 'chiller: falta de fase');
  ok(validarChiller(CH({ tConsigna: 3, glicol: 0 })).some((x) => x.nivel === 'mal'), 'chiller: agua a 3 °C sin glicol da aviso grave');
}

// ---- UTA
{
  const U = (o) => ({ ...ENTRADAS_UTA, ...o });
  const ub = corre(pasoUTA, nuevoEstadoUTA, U({}), 4 * 3600);
  ok(act(ub.est).length === 0 && Math.abs(ub.m.tLocal - 24) < 1.5, 'UTA normal: el local llega a la consigna ' + ub.m.tLocal.toFixed(1));
  { // El regulador no depende del paso de cálculo y se estabiliza en la consigna
    const sim = (dtp) => { const e = U({}); const st = nuevoEstadoUTA(e); let mm; for (let t = 0; t < 4 * 3600; t += dtp) mm = pasoUTA(st, e, dtp); return { st, mm }; };
    const a1 = sim(1); const a5 = sim(5);
    ok(Math.abs(a1.mm.tLocal - 24) < 0.3 && Math.abs(a5.mm.tLocal - 24) < 0.3, 'UTA: el regulador llega a 24 °C con paso de 1 s y de 5 s');
    ok(Math.abs(a1.mm.valv - a5.mm.valv) < 0.03, 'UTA: la válvula acaba igual con distinto paso de cálculo');
    const c = corre(pasoUTA, nuevoEstadoUTA, U({ valvulaEstado: 'atascada_cerrada' }), 3 * 3600);
    ok(c.m.tLocal > 27 && c.m.Qfrio < 1, 'UTA: válvula atascada cerrada, el local se calienta y no hay frío');
    const d = corre(pasoUTA, nuevoEstadoUTA, U({ bombaAgua: 'parado' }), 3 * 3600);
    ok(d.m.tLocal > ub.m.tLocal + 2, 'UTA: bomba parada, el local no llega a la consigna');
    const f = corre(pasoUTA, nuevoEstadoUTA, U({ filtroSucio: 100, filtroFino: 100 }), 1800);
    ok(f.m.caudal < ub.m.caudal * 0.8 && act(f.est).includes('filtro'), 'UTA: filtros sucios, menos caudal y aviso del presostato');
  }
  r = corre(pasoUTA, nuevoEstadoUTA, U({ ventEstado: 'correa_rota' }), 1800);
  ok(act(r.est).includes('correa') && r.m.caudal < 800 && r.m.I < ub.m.I, 'UTA: correa rota, caudal casi nulo y menos intensidad');
  r = corre(pasoUTA, nuevoEstadoUTA, U({ ventEstado: 'bloqueado' }), 600);
  ok(act(r.est).includes('termico_vent'), 'UTA: turbina bloqueada salta el térmico');
  r = corre(pasoUTA, nuevoEstadoUTA, U({ filtroSucio: 100, filtroFino: 100 }), 3600);
  ok(act(r.est).includes('filtro') && r.m.caudal < ub.m.caudal * 0.8, 'UTA: filtros colmatados bajan el caudal ' + r.m.caudal);
  r = corre(pasoUTA, nuevoEstadoUTA, U({ valvulaEstado: 'atascada_cerrada' }), 3 * 3600);
  ok(r.m.tLocal > 27 && act(r.est).includes('no_llega'), 'UTA: válvula atascada cerrada, el local no se enfría ' + r.m.tLocal.toFixed(1));
  r = corre(pasoUTA, nuevoEstadoUTA, U({ valvulaEstado: 'atascada_abierta' }), 3 * 3600);
  ok(r.m.tImp < ub.m.tImp - 3, 'UTA: válvula atascada abierta impulsa muy frío ' + r.m.tImp.toFixed(1));
  r = corre(pasoUTA, nuevoEstadoUTA, U({ bombaAgua: 'parado' }), 3 * 3600);
  ok(act(r.est).includes('bomba_agua') && r.m.tLocal > 27, 'UTA: sin agua fría no enfría');
  r = corre(pasoUTA, nuevoEstadoUTA, U({ humo: true }), 300);
  ok(act(r.est).includes('humo') && r.m.caudal === 0, 'UTA: humo para el ventilador');
  r = corre(pasoUTA, nuevoEstadoUTA, U({ redFallo: 'sin_tension' }), 600);
  ok(r.m.caudal === 0 && act(r.est).includes('sin_alimentacion'), 'UTA: sin tensión');
}

// ---- VRV/VRF
{
  const V = (o) => ({ ...ENTRADAS_VRF, ...o });
  const vb = corre(pasoVRF, nuevoEstadoVRF, V({}), 4 * 3600);
  ok(vb.m.unidades.every((x) => Math.abs(x.t - 24) < 1.5) && act(vb.est).filter((a) => vb.est.alarmas[a].activa && !a.endsWith('no_llega')).length === 0, 'VRF normal: las cuatro interiores llegan a consigna ' + vb.m.unidades.map((x) => x.t.toFixed(1)));
  r = corre(pasoVRF, nuevoEstadoVRF, V({ bus: 'cortado' }), 1800);
  ok(!r.m.marcha && act(r.est).includes('bus') && act(r.est).includes('u1_com'), 'VRF: bus cortado, todo sin respuesta ' + act(r.est).slice(0, 4));
  r = corre(pasoVRF, nuevoEstadoVRF, V({ u1Estado: 'eev_cerrada' }), 3 * 3600);
  ok(r.m.unidades[0].t > 27 && r.m.unidades[1].t < 26, 'VRF: EEV cerrada deja una interior sin frío y las demás bien ' + r.m.unidades[0].t.toFixed(1));
  r = corre(pasoVRF, nuevoEstadoVRF, V({ u2Estado: 'eev_abierta' }), 3 * 3600);
  ok(r.m.SH < 4, 'VRF: EEV abierta baja el recalentamiento ' + r.m.SH.toFixed(1));
  r = corre(pasoVRF, nuevoEstadoVRF, V({ u3Estado: 'sin_comunicacion' }), 3 * 3600);
  ok(act(r.est).includes('u3_com') && r.m.unidades[2].t > 27, 'VRF: interior sin comunicación no recibe frío');
  r = corre(pasoVRF, nuevoEstadoVRF, V({ u2Dir: 1 }), 1800);
  ok(act(r.est).includes('dir_duplicada'), 'VRF: direcciones repetidas ' + act(r.est).slice(0, 3));
  r = corre(pasoVRF, nuevoEstadoVRF, V({ placaExt: 'fallo' }), 900);
  ok(!r.m.marcha && act(r.est).includes('placa_ext'), 'VRF: placa del inverter averiada');
  r = corre(pasoVRF, nuevoEstadoVRF, V({ redFallo: 'falta_S' }), 900);
  ok(r.m.red.faltaFase && (act(r.est).includes('falta_fase') || act(r.est).includes('termico_compresor')), 'VRF: falta de fase');
  r = corre(pasoVRF, nuevoEstadoVRF, V({ carga: 50 }), 3600);
  ok(r.m.SH > 12, 'VRF: falta de gas sube el recalentamiento ' + r.m.SH.toFixed(1));
}

// ---- Todos los simuladores del selector arrancan sanos, sin NaN y con lecturas y averías coherentes
for (const [id, cfg] of Object.entries(SISTEMAS)) {
  const rr = corre(cfg.paso, cfg.nuevo, { ...cfg.entradas }, 6 * 3600);
  const graves = act(rr.est).filter((a) => rr.est.alarmas[a].activa && cfg.defs.find((d) => d.id === a)?.nivel === 'disparo');
  ok(graves.length === 0 && finito(rr.m), `${id}: arranca sano, sin disparos ni NaN ${graves}`);
  ok(cfg.lecturas(rr.m, cfg.entradas).every(([, v]) => !String(v).includes('NaN')), `${id}: las lecturas no tienen NaN`);
  const claves = new Set(Object.keys(cfg.entradas));
  const mal = [];
  for (const [t, patch] of cfg.averias) for (const k of Object.keys(patch)) if (!claves.has(k)) mal.push(`${t}:${k}`);
  for (const g of cfg.grupos) for (const c of g.campos) if (!claves.has(c.k)) mal.push(`control ${c.k}`);
  ok(mal.length === 0, `${id}: averías y controles usan datos que existen ${mal}`);
  for (const [t, patch] of cfg.averias) { const e2 = { ...cfg.entradas, ...patch }; const x = corre(cfg.paso, cfg.nuevo, e2, 1800); if (!finito(x.m)) { ok(false, `${id}: avería "${t}" produce NaN`); } }
}

// ---- Calefacción, gas, fontanería y solar
{
  const C = SISTEMAS.calefaccion; const G = SISTEMAS.gas; const F = SISTEMAS.fontaneria; const V = SISTEMAS.fv; const T = SISTEMAS.solar_termica;
  const run = (cfg, o, seg = 3600) => corre(cfg.paso, cfg.nuevo, { ...cfg.entradas, ...o }, seg);
  let q = run(C, {}, 4 * 3600);
  ok(act(q.est).length === 0 && q.m.tLocal > 19.5 && q.m.tLocal < 22, 'Calefacción sana: la casa llega a la consigna ' + q.m.tLocal.toFixed(1));
  q = run(C, { ionizacion: 'fallo' }, 1800); ok(act(q.est).includes('sin_llama') && !q.m.quem, 'Calefacción: sin ionización se bloquea');
  q = run(C, { tiro: 'obstruido' }, 1800); ok(act(q.est).includes('tiro'), 'Calefacción: humos obstruidos corta el quemador');
  q = run(C, { fugaAgua: 3 }, 6 * 3600); ok(q.m.presion < 1.3, 'Calefacción: la fuga baja la presión ' + q.m.presion.toFixed(2));
  q = run(C, { bombaEstado: 'parado' }, 3600); ok(act(q.est).includes('bomba') && q.m.tLocal < 13.5, 'Calefacción: sin circulador la casa no se calienta');
  q = run(G, {}, 3600); ok(act(q.est).length === 0 && q.m.presionApar > 17, 'Gas sano: sin alarmas y con presión en aparatos');
  q = run(G, { fugaLh: 600, ventilacionPct: 0 }, 3600); ok(act(q.est).includes('gas_corte') && q.m.cierre, 'Gas: fuga grande sin ventilación corta la electroválvula');
  q = run(G, { fugaLh: 600, ventilacionPct: 5, detector: 'averiado' }, 3600); ok(!q.m.cierre && q.m.lieReal > 20, 'Gas: con el detector averiado el gas sube sin cortar ' + q.m.lieReal.toFixed(0));
  q = run(G, { calentador: true, tiroCaldera: 'obstruido', ventilacionPct: 20 }, 3600); ok(act(q.est).includes('co_alto') || act(q.est).includes('co_aviso'), 'Gas: calentador con humos obstruidos sube el CO');
  q = run(F, {}, 3 * 3600); ok(act(q.est).length === 0 && q.m.presion > 2 && q.m.ciclosH < 60, 'Fontanería sana: presión y pocos arranques ' + q.m.ciclosH.toFixed(0));
  q = run(F, { vaso: 'perdido' }, 3 * 3600); ok(act(q.est).includes('termico_bomba') || q.m.ciclosH > 60, 'Fontanería: vaso sin aire, arranques continuos');
  q = run(F, { llaveGeneral: 'cerrada' }, 3 * 3600); ok(act(q.est).includes('deposito_vacio'), 'Fontanería: sin agua de red se vacía el depósito y para la bomba');
  q = run(F, { resistencia: 'quemada' }, 4 * 3600); ok(act(q.est).includes('acs_fria'), 'Fontanería: resistencia quemada, agua caliente fría');
  q = run(V, {}, 3600); ok(act(q.est).length === 0 && q.m.pr > 0.9, 'FV sana: rendimiento alto');
  q = run(V, { string2: 'cortado' }, 3600); ok(act(q.est).includes('string_cortado') && q.m.pac < 3.5, 'FV: cadena cortada, mitad de producción');
  q = run(V, { aislamiento: 'derivacion' }, 600); ok(act(q.est).includes('aislamiento') && q.m.pac === 0, 'FV: fallo de aislamiento para el inversor');
  q = run(V, { red: 'sin_red' }, 600); ok(q.m.pac === 0 && act(q.est).includes('sin_red'), 'FV: sin red (anti-isla)');
  q = run(T, {}, 4 * 3600); ok(act(q.est).length === 0 && q.m.tAcum > 40, 'Solar térmica sana: calienta el acumulador ' + q.m.tAcum.toFixed(0));
  q = run(T, { bomba: 'parado' }, 4 * 3600); ok(act(q.est).includes('estancamiento'), 'Solar térmica: bomba parada, estancamiento');
  q = run(T, { antirretorno: 'bloqueada', irradiancia: 0 }, 4 * 3600); ok(act(q.est).includes('circulacion_inversa'), 'Solar térmica: antirretorno, circulación inversa de noche');
}

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('Simulador OK');
