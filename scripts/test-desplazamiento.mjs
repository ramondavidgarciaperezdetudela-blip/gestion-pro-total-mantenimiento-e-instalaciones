// Pruebas del desplazamiento, las dietas y el asesor de días.
import { CONFIG_DESPLAZAMIENTO as C, kmFacturables, estimarHorasTrabajo, asesorarDias, calcularDesplazamiento, aplicarLineasAuto, distanciaPorCarretera } from '@/lib/desplazamiento.js';

let fallos = 0;
const ok = (c, t) => { if (!c) { fallos++; console.error('FALLO:', t); } else console.log('ok -', t); };

ok(kmFacturables(8, C).kmDia === 0, 'hasta 10 km no se cobra nada');
ok(kmFacturables(10, C).kmDia === 0, 'justo 10 km tampoco');
ok(kmFacturables(40, C).kmDia === 60, '40 km: se cobran 30 de ida y 30 de vuelta = 60 km al día');
ok(kmFacturables(40, { ...C, restar_franquicia: false }).kmDia === 80, 'sin descontar la franquicia: 80 km');
ok(kmFacturables(40, { ...C, ida_vuelta: false }).kmDia === 30, 'solo ida: 30 km');

ok(estimarHorasTrabajo([{ description: 'Mano de obra instalación', quantity: 12 }, { description: 'Compresor', quantity: 1 }, { description: 'Desplazamiento (horas)', quantity: 5, reference: 'AUTO-DESPL' }]) === 12, 'horas de trabajo leídas de las líneas (sin contar las automáticas)');

const a = asesorarDias({ kmIda: 80, minutosIda: 60, horasTrabajo: 14, diasMinimos: 1, tecnicos: 1 }, C);
ok(a.dias === 3 && a.diasDieta === 3 && a.noches === 0, '80 km, 14 h: 6 h útiles al día = 3 días, dietas los 3 días, sin dormir (80 km < 120) ' + JSON.stringify([a.dias, a.diasDieta, a.noches]));
const b = asesorarDias({ kmIda: 200, minutosIda: 120, horasTrabajo: 20, diasMinimos: 2, tecnicos: 2 }, C);
ok(b.dias === 3 && b.noches === 2, '200 km, 2 técnicos: 4 h de viaje, 4 h útiles, 20 h / (2x4) = 3 días y 2 noches ' + JSON.stringify([b.dias, b.noches]));
const c = asesorarDias({ kmIda: 5, minutosIda: 8, horasTrabajo: 3, diasMinimos: 1 }, C);
ok(c.dias === 1 && c.diasDieta === 0, 'cerca y trabajo corto: 1 día sin dietas');
const d = asesorarDias({ kmIda: 5, minutosIda: 8, horasTrabajo: 2, diasMinimos: 3 }, C);
ok(d.dias === 3, 'el mínimo del usuario manda si el trabajo pide menos');

const r = calcularDesplazamiento({ kmIda: 80, dias: 3, diasDieta: 3, noches: 0, tecnicos: 1, destino: 'Calle Mayor 1, Reus, Tarragona' }, C);
ok(r.kmTotal === 420 && r.importeDesplazamiento === 210, '80 km x3 días: 140 km al día x 3 = 420 km x 0,50 = 210 € ' + r.importeDesplazamiento);
ok(r.importeDietas === 75 && r.lineas.length === 2, 'dietas 3 x 25 = 75 €');
ok(calcularDesplazamiento({ kmIda: 6, dias: 1, diasDieta: 0, noches: 0 }, C).lineas.length === 0, 'por debajo de 10 km no hay línea');
const items = aplicarLineasAuto([{ description: 'Compresor', reference: 'X1', quantity: 1, unit_price: 500, total: 500 }, { description: 'viejo', reference: 'AUTO-DESPL', quantity: 1, unit_price: 1 }], r.lineas, () => ({ _id: 1 }));
ok(items.length === 3 && items.filter((i) => i.reference === 'AUTO-DESPL').length === 1 && items[1].total === 210, 'las líneas automáticas se sustituyen sin tocar el resto');

const sinRed = async () => { throw new Error('sin red'); };
const dd = await distanciaPorCarretera('Calle Mayor 1, Reus', C, sinRed);
ok(dd.ok === false, 'sin conexión se avisa en lugar de inventar');
const falso = async (url) => ({ json: async () => (url.includes('nominatim') ? [{ lat: url.includes('Reus') ? '41.1561' : '41.15', lon: url.includes('Reus') ? '1.1069' : '1.14' }] : (() => { throw new Error('osrm caído'); })()) });
globalThis.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = v; } };
const e = await distanciaPorCarretera('Calle Mayor 1, Reus', C, falso);
ok(e.ok && e.estimada && e.km > 0 && e.km < 20, 'sin ruta se estima en línea recta x 1,3 y se marca como estimada ' + JSON.stringify(e));

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('Desplazamiento OK');
