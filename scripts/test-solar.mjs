// Simulador solar (sol, sombras, producción) y revisión de normativa.
import assert from 'node:assert/strict';
import * as S from '../src/lib/solarSim.js';
import * as N from '../src/lib/normativa.js';
import * as Q from '../src/lib/cuadroElectrico.js';
import { memoriaHtml } from '../src/lib/memoriaSolar.js';
import { svgPlano } from '../src/lib/solarPlano.js';
import * as A from '../src/lib/normativaAuto.js';
import { svgUnifilar } from '../src/lib/unifilar.js';
import { unifilarADxf, dxfDeSvg } from '../src/lib/dxfEsquemas.js';
import { ELEMENTOS } from '../src/lib/planoFrigorificoCatalogo.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const cerca = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m} (${a.toFixed(2)} vs ${b})`);

// Posición del Sol (Madrid, 40,4° N)
cerca(S.posicionSol(40.4, 172, 12).el, 73, 0.6, 'elevación al mediodía del solsticio de verano');
cerca(S.posicionSol(40.4, 355, 12).el, 26.2, 0.6, 'elevación al mediodía del solsticio de invierno');
cerca(S.posicionSol(40.4, 80, 12).az, 180, 0.5, 'mediodía solar: el Sol está al sur');
ok(S.posicionSol(40.4, 172, 7).az < 180 && S.posicionSol(40.4, 172, 17).az > 180, 'por la mañana al este y por la tarde al oeste');
ok(S.posicionSol(40.4, 172, 0).el < 0, 'de noche el Sol está bajo el horizonte');
cerca(S.solarAReloj(12, -3.7, 172), 14.27, 0.12, 'hora del reloj en verano en Madrid (≈14:16)');

// Producción anual sin obstáculos
const sim = S.SIM_DEF(); const base = S.simularAnual(sim, 1, 10, 5);
ok(base.kwhPorKwp > 1400 && base.kwhPorKwp < 1750, `rendimiento en Madrid razonable (${Math.round(base.kwhPorKwp)} kWh/kWp)`);
ok(base.meses[5].kwh > base.meses[11].kwh * 1.8, 'verano produce mucho más que invierno');
ok(base.perdidaSombrasPct < 0.01 && !base.desborda, 'sin obstáculos no hay pérdidas por sombras y las placas caben');
const norte = S.simularAnual({ ...sim, azimut: 0 }, 1, 10, 5); ok(norte.kwh < base.kwh * 0.6, 'placas al norte producen mucho menos');
cerca(S.perdidasOrientacion(40.4, 30, 180).pct, 0, 0.5, 'orientación sur 30°: sin pérdidas');
ok(S.perdidasOrientacion(40.4, 30, 90).pct > 20, 'orientación este: pérdidas altas');

// Sombras: la casa está en (0,0), las placas miran al sur (y negativo)
const delSur = { ...sim, obstaculos: [{ id: 'e', tipo: 'edificio', x: 0, y: -13, w: 14, d: 8, h: 9, rot: 0 }] };
const delNorte = { ...sim, obstaculos: [{ id: 'e', tipo: 'edificio', x: 0, y: 13, w: 14, d: 8, h: 9, rot: 0 }] };
const invS = S.evaluarInstante(delSur, 1, 10, 5, 355, 12); const invN = S.evaluarInstante(delNorte, 1, 10, 5, 355, 12);
ok(invS.acW < invS.acSinSombrasW * 0.6, 'un edificio al sur da sombra a mediodía en invierno');
ok(Math.abs(invN.acW - invN.acSinSombrasW) < 1, 'un edificio al norte no da sombra a las placas');
ok(S.evaluarInstante(delSur, 1, 10, 5, 172, 12).acW > S.evaluarInstante(delSur, 1, 10, 5, 172, 12).acSinSombrasW * 0.99, 'en verano al mediodía el mismo edificio no sombrea');
ok(S.simularAnual(delSur, 1, 10, 5).perdidaSombrasPct > 3, 'las sombras bajan la producción anual');
const conOpt = S.simularAnual({ ...delSur, optimizadores: true }, 1, 10, 5); ok(conOpt.perdidaSombrasPct <= S.simularAnual(delSur, 1, 10, 5).perdidaSombrasPct + 1e-9, 'los optimizadores no empeoran las sombras');
// Árbol: sombra parcial por la copa
const arbol = { ...sim, obstaculos: [{ id: 'a', tipo: 'arbol', x: 0, y: -9, h: 8, r: 2.5, opac: 0.75 }] };
const iA = S.evaluarInstante(arbol, 1, 10, 5, 355, 12); ok(iA.acW < iA.acSinSombrasW, 'un árbol grande al sur resta potencia en invierno');
const iA2 = S.evaluarInstante({ ...arbol, obstaculos: [{ ...arbol.obstaculos[0], opac: 0.2 }] }, 1, 10, 5, 355, 12); ok(iA2.acW > iA.acW, 'un árbol más transparente sombrea menos');
// Filas en suelo: la fila de atrás recibe sombra de la de delante y se respeta la separación
const suelo = { ...sim, montaje: 'suelo', inclinacion: 30 }; const gs = S.generarPaneles(suelo, 3, 8);
ok(gs.paneles.length === 24 && gs.separacionFilas > 1, `3 filas en suelo, separación ${gs.separacionFilas.toFixed(1)} m`);
const apretado = { ...suelo, sepFilas: 0.2 }; ok(S.simularAnual(apretado, 3, 8, 8).perdidaSombrasPct > S.simularAnual(suelo, 3, 8, 8).perdidaSombrasPct, 'filas pegadas pierden más por sombras');
ok(S.sombrasSuelo(delSur, 1, 10, 200, 20).some((p) => p.id === 'e' && p.puntos.length >= 4) && S.sombrasSuelo(delSur, 1, 10, 200, -5).length === 0, 'polígonos de sombra en el suelo (y ninguno de noche)');
const noCaben = S.generarPaneles({ ...sim, casa: { ancho: 4, fondo: 4, alto: 3 } }, 2, 10); ok(noCaben.desborda && /no caben/.test(noCaben.aviso), 'avisa si las placas no caben en el tejado');
const ev = S.evaluarInstante(sim, 1, 10, 5); ok(svgPlano(sim, ev, S.sombrasSuelo(sim, 1, 10, ev.az, ev.el)).includes('data-panel'), 'plano SVG con placas');
ok(S.normalizarSim({ lat: 10 }).panel.wp === 450 && S.normalizarSim(null).casa.ancho > 0, 'datos antiguos se completan');

// Normativa
const viv = Q.cuadroDeCircuitos(Q.circuitosDeTexto(Q.EJEMPLO_VIVIENDA)); const rv = N.revisarNormativa(viv);
ok(rv.items.some((i) => i.ref === 'ITC-BT-24' && i.estado === 'ok'), 'todos los circuitos con diferencial');
ok(rv.items.some((i) => i.estado === 'aviso' && /ITC-BT-25/.test(i.ref) && /Calibre superior/.test(i.titulo)), 'calibre mayor que el previsto (C20 en tomas de cocina)');
const sinDif = Q.cuadroDeCircuitos(Q.circuitosDeTexto('Alumbrado C10 800W\nEnchufes C16 2000W'), { modo: 'grupos' }); sinDif.filas.forEach((f) => { f.modulos = f.modulos.filter((m) => m.tipo !== 'diferencial'); });
ok(N.revisarNormativa(sinDif).items.some((i) => i.estado === 'error' && /sin protección diferencial/.test(i.titulo)), 'circuitos sin diferencial = error');
const corto = Q.cuadroDeCircuitos(Q.circuitosDeTexto('Horno C10 5000W')); ok(N.revisarNormativa(corto).items.some((i) => i.estado === 'error' && /Calibre menor/.test(i.titulo)), 'calibre menor que la corriente = error');
const cable = Q.cuadroDeCircuitos(Q.circuitosDeTexto('Alumbrado salón C10 1000W')); const m0 = cable.filas.flatMap((f) => f.modulos).find((m) => m.tipo === 'magneto'); m0.seccion = 1.5; m0.longitud = 80;
ok(N.revisarNormativa(cable).items.some((i) => i.estado === 'error' && /Caída de tensión/.test(i.titulo)), 'caída de tensión excesiva (80 m con 1,5 mm²)');
m0.longitud = 10; ok(N.revisarNormativa(cable).items.some((i) => i.estado === 'ok' && /Caída de tensión/.test(i.titulo)), 'caída de tensión correcta con 10 m');
ok(N.caidaPct({ i: 10, l: 20, s: 2.5, tri: false }) > 1 && N.seccionPorCaida(20, 30, false, 3) >= 4, 'cálculo de caída y sección');
ok(N.izDe(2.5, false) === 24 && N.tipoCircuito('Horno')?.id === 'C3' && N.tipoCircuito('Enchufes cocina')?.id === 'C5' && N.tipoCircuito('Alumbrado')?.id === 'C1', 'tipos de circuito ITC-BT-25');

const solar = Q.cuadroSolar({ cadenas: [{ paneles: 10, wp: 450 }, { paneles: 10, wp: 450 }], inversorKw: 5, sim: S.SIM_DEF() }); const rs = N.revisarNormativa(solar);
ok(rs.cumple && rs.solar.dim.nStr === 2, 'instalación solar de ejemplo sin errores');
ok(rs.items.some((i) => i.estado === 'aviso' && /plano de situación/i.test(i.titulo)), 'avisa si falta el plano de situación');
const alta = Q.cuadroSolar({ cadenas: [{ paneles: 16, wp: 450 }], inversorKw: 5, sim: S.SIM_DEF() }); ok(N.revisarNormativa(alta).items.some((i) => i.estado === 'error' && /circuito abierto/.test(i.titulo)), '16 placas en serie superan los 600 V = error');
const poca = Q.cuadroSolar({ cadenas: [{ paneles: 3, wp: 450 }], inversorKw: 5, sim: S.SIM_DEF() }); ok(N.revisarNormativa(poca).items.some((i) => i.estado === 'error' && /por debajo del mínimo MPPT/.test(i.titulo)), '3 placas por cadena = por debajo del MPPT');
const mono = Q.cuadroSolar({ cadenas: [{ paneles: 14, wp: 450 }], inversorKw: 6, trifasico: false, sim: S.SIM_DEF() }); ok(N.revisarNormativa(mono).items.some((i) => i.estado === 'error' && /monofásico de 6 kW/.test(i.titulo)), 'monofásico de más de 5 kW = error (RD 1699/2011)');
const sombreada = Q.cuadroSolar({ cadenas: [{ paneles: 10, wp: 450 }], inversorKw: 5, sim: { ...S.SIM_DEF(), obstaculos: delSur.obstaculos } }); ok(N.revisarNormativa(sombreada).items.some((i) => i.estado === 'aviso' && /sombras/.test(i.titulo)), 'sombras por encima del 10 % = aviso');
const conMapa = Q.cuadroSolar({ cadenas: [{ paneles: 10, wp: 450 }], inversorKw: 5, sim: { ...S.SIM_DEF(), mapa: { img: 'data:image/jpeg;base64,AAAA', ref: '1234', coord: 'X', nota: '' } } });
ok(N.revisarNormativa(conMapa).items.some((i) => i.estado === 'ok' && /Plano de situación adjunto/.test(i.titulo)), 'plano de situación adjunto = correcto');
const memo = memoriaHtml(conMapa);
ok(memo.includes('Plano de situación') && memo.includes('data:image/jpeg') && memo.includes('esquema de conexionado') && memo.includes('Estudio de sombras') && memo.includes('Revisión de normativa'), 'la memoria incluye mapa, esquema, sombras y normativa');
const eq = Q.equiposSolar({ cadenas: [{ paneles: 10, wp: 450 }], inversorKw: 5, bateria: true }); ok(eq.length === 14 && eq.every((e, i) => e.n === i + 1) && eq.some((e) => e.id === 'bateria'), 'lista de equipos numerada con batería');
ok(Q.rumbo(180) === 'Sur' && Q.rumbo(90) === 'Este' && Q.rumbo(0) === 'Norte', 'rumbos');

// ---- Corrección automática, secciones, códigos y unifilar ----
const lista = Q.circuitosDeTexto(Q.EJEMPLO_VIVIENDA); const qv = Q.cuadroDeCircuitos(lista, { modo: 'grupos' });
const mods = qv.filas.flatMap((f) => f.modulos);
ok(mods.filter((m) => m.tipo === 'magneto_dif').length === 0 && mods.filter((m) => m.tipo === 'diferencial').length === 2, 'por defecto: magnetotérmicos con 2 diferenciales (9 circuitos, máx. 5 por diferencial), no un diferencial por circuito');
ok(mods.filter((m) => m.tipo === 'magneto').map((m) => m.codigo).join() === 'C1,C2,C3,C4,C5,C6,C7,C8,C9' && mods.filter((m) => m.tipo === 'diferencial').map((m) => m.codigo).join() === 'D1,D2', 'circuitos C1…C9 y diferenciales D1, D2');
ok(N.circuitos(qv).every((c) => c.dif && !c.propio), 'cada magnetotérmico cuelga de su diferencial aunque pase de fila');
A.rellenarSecciones(qv); ok(N.circuitos(qv).every((c) => c.m.seccion >= 1.5), 'las secciones se rellenan solas');
const h = N.circuitos(qv).find((c) => /Horno/.test(c.m.etiqueta)).m; const antes = h.seccion; h.longitud = 120; A.rellenarSecciones(qv);
ok(h.seccion > antes, `con 120 m el horno sube de ${antes} a ${h.seccion} mm² por caída de tensión`); ok(A.seccionCircuito(h).caida <= 5, 'la caída resultante es ≤ 5 %');
const malo = Q.cuadroDeCircuitos(lista, { modo: 'grupos' }); malo.filas.forEach((f) => { f.modulos = f.modulos.filter((m) => !['diferencial', 'general', 'spd'].includes(m.tipo)); });
ok(N.revisarNormativa(malo).cuenta.error > 0, 'cuadro sin diferencial ni general tiene errores');
const fix = A.corregirNormativa(malo); ok(fix.revision.cuenta.error === 0 && fix.cambios.length > 3 && fix.cuadro !== malo, 'la corrección automática deja 0 errores y lista los cambios sin tocar el original');
ok(N.circuitos(malo).some((c) => !c.dif), 'el cuadro original no se modifica (se puede deshacer)');
const largo = Q.cuadroSolar({ cadenas: [{ paneles: 16, wp: 450 }], inversorKw: 8, sim: S.SIM_DEF() }); ok(N.revisarNormativa(largo).items.some((i) => i.estado === 'error'), 'cadena de 16 placas con 8 kW monofásico: hay errores');
const fs = A.corregirNormativa(largo); ok(fs.revision.cuenta.error === 0 && fs.cuadro.solar.trifasico && fs.cuadro.solar.cadenas[0].paneles < 16, 'solar: reparte placas dentro del rango del inversor y pasa a trifásico por encima de 5 kW');
const ue = svgUnifilar(fix.cuadro); ok(ue.includes('ESQUEMA UNIFILAR') && ue.includes('>C1<') && ue.includes('D1') && ue.includes('Interruptor general') && ue.includes('Derivación individual') && ue.includes('SPD T2'), 'unifilar eléctrico completo: acometida, general, SPD, C1.., D1..');
const us = svgUnifilar(fs.cuadro); ok(us.includes('INVERSOR') && us.includes('Seccionador DC') && us.includes('Contador') && us.includes('H1Z2Z2-K') && us.includes('Cálculos de dimensionado'), 'unifilar solar: cadenas, DC, inversor, AC, contador y cálculos');
ok(memoriaHtml(fs.cuadro).includes('Esquema unifilar'), 'la memoria incluye el unifilar');

// ---- Dibujo manual, protectores de sobretensión, DXF y catálogo ----
const man = Q.nuevoCuadro('Manual'); man.filas[0].modulos.push(Q.nuevoModulo('general', { polos: '2P', amp: 40 }));
const d1 = A.anadirGrupo(man, 0, 2); A.completarCuadro(man);
ok(A.grupoDe(man, d1.id).length === 2 && d1.codigo === 'D1', 'manual: un diferencial con 2 térmicos debajo (D1 protege C1 y C2)');
const t3 = A.anadirTermico(man, d1.id, { etiqueta: 'Enchufes salón', potencia: 2000 }); A.completarCuadro(man);
ok(A.grupoDe(man, d1.id).map((m) => m.codigo).join() === 'C1,C2,C3' && t3.codigo === 'C3' && t3.seccion >= 2.5, 'manual: el térmico nuevo cuelga del diferencial, se numera C3 y recibe sección');
ok(Q.svgCuadro(man).includes('D1 → C1–C3'), 'el dibujo 2D muestra la llave D1 → C1–C3');
ok(A.anadirSobretension(man, 'ambas').length === 2 && man.filas.flatMap((f) => f.modulos).some((m) => m.tipo === 'rele_tension') && man.filas.flatMap((f) => f.modulos).some((m) => m.tipo === 'spd' && m.clase === 'T2'), 'protector transitorio (SPD tipo 2) y permanente (relé) añadidos');
ok(A.anadirSobretension(man, 'ambas').length === 0, 'no duplica los protectores');
const fixM = A.corregirNormativa(man); const umf = svgUnifilar(fixM.cuadro);
ok(fixM.revision.cuenta.error === 0 && umf.includes('Sobretensión permanente') && umf.includes('SPD T2') && umf.includes('D1 · '), 'unifilar de un cuadro dibujado a mano: correcto, con SPD T2, protección permanente y D1');
ok(Q.svgCuadro(fixM.cuadro).includes('C1 L1'), 'el cable lleva su número (C1 L1)');
const dxfC = Q.cuadroADxf(fixM.cuadro); ok(dxfC.includes('CUADRO-NUMERACION') && dxfC.includes('CUADRO-DIFERENCIAL') && dxfC.includes('CUADRO-GRUPOS') && /^[\x00-\x7f]*$/.test(dxfC), 'DXF del cuadro: capas por tipo, numeración de cables, grupos y solo ASCII');
const dxfU = unifilarADxf(fixM.cuadro); ok(dxfU.includes('ESQUEMA-TRAZO') && dxfU.includes('UNIFILAR') && /^[\x00-\x7f]*$/.test(dxfU) && (dxfU.match(/\nLINE\n/g) || []).length > 150, 'DXF del unifilar con líneas, textos y solo ASCII');
ok(unifilarADxf(fs.cuadro).includes('INVERSOR'), 'DXF del unifilar solar');
ok(dxfDeSvg('<svg><g transform="rotate(-90 10 10)"><line x1="10" y1="10" x2="20" y2="10" stroke="#111"/></g></svg>').includes('ENTITIES'), 'conversor SVG→DXF con giros');
ok(ELEMENTOS.length >= 140 && ['fusible', 'spd_transitorias', 'rele_sobretension', 'caldera', 'aerotermia', 'valvula_3_vias', 'caja_cadenas', 'optimizador_solar', 'cargador_ve'].every((id) => ELEMENTOS.some((e) => e.id === id)) && ELEMENTOS.some((e) => e.cat === 'hidraulica'), 'catálogo ampliado: eléctrico, hidráulica, clima y solar');
ok(new Set(ELEMENTOS.map((e) => e.id)).size === ELEMENTOS.length, 'sin identificadores repetidos en el catálogo');

// --- 1.182.0: todo en verde, confirmaciones y memoria en hojas A4 ---
{
  const v0 = Q.cuadroDeCircuitos(Q.circuitosDeTexto(Q.EJEMPLO_VIVIENDA), { modo: 'grupos' });
  const cv = A.corregirNormativa(v0);
  ok(cv.revision.todoOk === true && cv.revision.cuenta.error === 0 && cv.revision.cuenta.aviso === 0 && cv.revision.cuenta.info === 0, 'autocorrección: vivienda queda con todo en verde (sin errores, avisos ni pendientes)');
  ok(['basica', 'elevada'].includes(cv.cuadro.electrificacion), 'autocorrección: fija el grado de electrificación');
  ok(N.circuitos(cv.cuadro).every((c) => c.m.seccion && c.m.longitud), 'autocorrección: ningún circuito sin sección ni longitud');
  ok(cv.cuadro.filas.flatMap((f) => f.modulos).filter((m) => ['general', 'magneto', 'magneto_dif'].includes(m.tipo)).every((m) => m.pdc >= 4.5), 'autocorrección: poder de corte asignado');
  const sc = A.corregirNormativa(Q.cuadroSolar({ cadenas: [{ paneles: 10, wp: 450 }], inversorKw: 5, sim: S.SIM_DEF() }));
  const pend = sc.revision.items.filter((i) => i.confirmar);
  ok(pend.length > 0 && !sc.revision.todoOk, 'solar: lo que solo puede comprobar el instalador queda como confirmación pendiente');
  const q = JSON.parse(JSON.stringify(sc.cuadro)); q.confirmado = Object.fromEntries(pend.map((i) => [i.confirmar, true]));
  const rq = N.revisarNormativa(q); ok(rq.items.filter((i) => i.confirmar).length === 0 || rq.items.filter((i) => i.confirmar).every((i) => i.estado === 'ok'), 'al confirmar, los puntos pasan a correcto');
  const mh = memoriaHtml(sc.cuadro);
  ok((mh.match(/<section class="pag/g) || []).length >= 7 && mh.includes('page:vert') && mh.includes('@page vert') && mh.includes('break-before:page'), 'memoria: una hoja por apartado/esquema, con orientación automática');
}
console.log(`test:solar OK (${n} comprobaciones)`);
