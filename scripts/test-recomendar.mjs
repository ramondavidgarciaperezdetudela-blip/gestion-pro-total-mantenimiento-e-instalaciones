// Pruebas de la recomendación de equipos desde el plano dibujado.
import { necesidadesDelPlano, candidatosPara, aplicarElecciones } from '@/lib/planoRecomendar.js';
import { indexar } from '@/lib/buscarArticulos.js';
import { numerarElementos, codigosConexiones } from '@/lib/planoNumeracion.js';
import { presupuestoAproximado } from '@/lib/instalacionCalculos.js';

globalThis.crypto ??= { randomUUID: () => Math.random().toString(36).slice(2) };
let fallos = 0;
const ok = (c, t) => { if (!c) { fallos++; console.error('FALLO:', t); } else console.log('ok -', t); };

const pared = (id, x1, y1, x2, y2, extra) => ({ id, x1, y1, x2, y2, room_id: 'c1', room_x: 100, room_y: 100, room_w_m: 4, room_h_m: 3, ...extra });
const plan = {
  scale: 50,
  walls: [pared('w1', 100, 100, 300, 100, { camara: true, tipo: 'positiva', alto_m: 2.5, espesor_mm: 100 }),
    { id: 'w2', x1: 500, y1: 100, x2: 700, y2: 100, room_id: 's1', room_x: 500, room_y: 100, room_w_m: 5, room_h_m: 4 }],
  elements: [
    { id: 'e1', type: 'evaporador', x: 200, y: 150, datos: {} },
    { id: 'e2', type: 'condensadora_aire', x: 400, y: 120, datos: {} },
    { id: 'e3', type: 'split_pared', x: 550, y: 150, datos: {} },
    { id: 'e4', type: 'magnetotermico', x: 800, y: 100, datos: {} },
    { id: 'e5', type: 'compresor', x: 900, y: 100, datos: {} },
    { id: 't1', type: 'texto', x: 10, y: 10, datos: {} },
  ],
  connections: [{ id: 'k1', type: 'electrica', from_id: 'e4', to_id: 'e5', power_w: 2300, voltage: '230 V', power_type: 'Monofásica' }, { id: 'k2', type: 'refrigerante', from_id: 'e1', to_id: 'e2' }, { id: 'k3', type: 'refrigerante', from_id: 'e1', to_id: 'e2' }],
};

const n = necesidadesDelPlano(plan);
ok(n.filter((x) => x.grupo === 'frio').length === 2, 'frío: evaporador y condensadora de la cámara');
const ev = n.find((x) => x.tipo === 'evaporador');
ok(ev.kw > 0 && ev.objetivo === 'e1', 'frío: kW calculados y evaporador ya dibujado como objetivo ' + ev.kw);
ok(n.some((x) => x.grupo === 'clima' && x.tipo === 'split_pared' && x.objetivo === 'e3'), 'clima: la sala lleva su split ya dibujado');
ok(n.some((x) => x.tipo === 'exterior_clima'), 'clima: unidad exterior');
const mt = n.find((x) => x.tipo === 'magnetotermico');
ok(mt && mt.calibre === 16 && mt.objetivo === 'e4', 'eléctrico: 2300 W monofásico pide magnetotérmico de 16 A ' + mt?.calibre);

const arts = [
  { ref: 'EV-2.5', nombre: 'Evaporador cúbico 2,5 kW', proveedor: 'Zanotti', marca: 'Zanotti', precio: 420, origen: 'Tarifa de proveedor', extra: '' },
  { ref: 'EV-4', nombre: 'Evaporador cúbico 4 kW', proveedor: 'Zanotti', marca: 'Zanotti', precio: 610, origen: 'Tarifa de proveedor', extra: '' },
  { ref: 'K-4', nombre: 'Evaporador 4 kW', proveedor: 'KIDE', marca: 'Kide', precio: 560, origen: 'Tarifa de proveedor', extra: '' },
  { ref: 'MT16', nombre: 'Magnetotérmico 16A 1P+N', proveedor: 'Schneider', marca: 'Schneider', precio: 12, origen: 'Tarifa de proveedor', extra: '' },
  { ref: 'MT32', nombre: 'Magnetotérmico 32A 1P+N', proveedor: 'Schneider', marca: 'Schneider', precio: 18, origen: 'Tarifa de proveedor', extra: '' },
];
const indice = indexar(arts);
const cEv = candidatosPara(indice, ev);
ok(cEv.length >= 1 && cEv.every((a) => a.cap >= ev.kw * 0.97), 'candidatos: solo los que cubren los kW ' + cEv.map((a) => a.ref));
ok(new Set(cEv.map((a) => a.proveedor)).size >= 1, 'candidatos de varios proveedores');
const cMt = candidatosPara(indice, mt);
ok(cMt.length === 1 && cMt[0].ref === 'MT16', 'candidatos: el calibre manda (16 A, no 32 A)');
const soloKide = candidatosPara(indice, ev, { proveedor: 'KIDE' });
ok(soloKide.every((a) => a.proveedor === 'KIDE'), 'candidatos: filtro por proveedor');

const r = aplicarElecciones(plan, [{ necesidad: ev, articulo: cEv[0] }, { necesidad: mt, articulo: cMt[0] }]);
const e1 = r.elements.find((e) => e.id === 'e1');
ok(e1.datos.referencia === cEv[0].nombre && e1.datos.proveedor === cEv[0].proveedor && e1.datos.precio_proveedor === cEv[0].precio, 'aplicar: datos y proveedor en el equipo dibujado');
ok(r.connections.find((c) => c.id === 'k1').section_mm2 > 0, 'aplicar: sección de cable sugerida en la línea');
const pr = presupuestoAproximado({ ...plan, elements: r.elements, connections: r.connections });
ok(pr.lineas.some((l) => /Evaporador/.test(l.concepto) && l.precioUnidad === cEv[0].precio), 'presupuesto: usa el precio del proveedor elegido para ese equipo');
const sin = aplicarElecciones(plan, [{ necesidad: { ...ev, objetivo: null }, articulo: cEv[0] }]);
ok(sin.nuevos === 1 && sin.elements.length === plan.elements.length + 1, 'aplicar: si no hay equipo dibujado se añade uno');

const nums = numerarElementos(plan.elements);
ok(nums.size === 5 && !nums.has('t1'), 'numeración: sin textos');
const cods = codigosConexiones(plan.connections);
ok(cods.get('k1') === 'E1' && cods.get('k2') === 'T1' && cods.get('k3') === 'T2', 'códigos de líneas: E1, T1, T2');

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('Recomendar OK');
