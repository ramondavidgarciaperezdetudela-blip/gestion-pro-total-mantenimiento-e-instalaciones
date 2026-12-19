// Pruebas del cálculo de cargas térmicas por local (pantalla «Cargas térmicas sobre plano»).
import { cargasVerano, cargasInvierno, cargasProyecto, potenciaComercial, potenciaExterior, superficieLocal, kW } from '../src/lib/cargasTermicasLocales.js';
import { LOCALES_EJEMPLO, CONDICIONES_EJEMPLO } from '../src/lib/cargasTermicasEjemplo.js';
import { elementoDe } from '../src/lib/planoFrigorificoCatalogo.js';

let total = 0, fallos = 0;
const ok = (c, t, d = '') => { total++; if (!c) { fallos++; console.log('  ✗ ' + t + (d ? ' — ' + d : '')); } };
const salon = LOCALES_EJEMPLO[0];

console.log('1. Partes del cálculo de verano');
ok(superficieLocal(salon) === 20, 'salón 5 x 4 = 20 m²');
const v = cargasVerano(salon, CONDICIONES_EJEMPLO);
ok(v.partes.solar === 900, 'solar: 3,6 m² al oeste con g 0,5 = 900 W', String(v.partes.solar));
ok(v.partes.ventilacionSensible === 224, 'ventilación sensible: 0,34 x 54 x 12,2 = 224 W', String(v.partes.ventilacionSensible));
ok(Object.values(v.partes).reduce((a, b) => a + b, 0) === v.total, 'el total es la suma de las partes');
ok(v.sensible + v.latente === v.total, 'sensible + latente = total');
ok(v.fcs > 0.7 && v.fcs < 1, 'factor de calor sensible entre 0,7 y 1', String(v.fcs));

console.log('2. Invierno y locales sin climatizar');
const i = cargasInvierno(salon, CONDICIONES_EJEMPLO);
ok(Math.abs(i.partes.intermitencia - (i.partes.transmision + i.partes.ventilacionSensible) * 0.1) <= 1, 'suplemento de intermitencia del 10 %');
const lav = LOCALES_EJEMPLO.find((l) => !l.climatizado);
ok(cargasVerano(lav, CONDICIONES_EJEMPLO).total === 0 && cargasInvierno(lav, CONDICIONES_EJEMPLO).total === 0, 'un local sin climatizar no suma');
const calido = { ...CONDICIONES_EJEMPLO, verano: { ...CONDICIONES_EJEMPLO.verano, ext: 40 } };
ok(cargasVerano(salon, calido).total > v.total, 'más calor exterior, más carga');

console.log('3. Proyecto y selección de equipos');
const p = cargasProyecto(LOCALES_EJEMPLO, CONDICIONES_EJEMPLO);
ok(p.ratio > 60 && p.ratio < 160, 'ratio de vivienda realista', String(p.ratio));
ok(p.sensibleVerano + p.latenteVerano === p.verano, 'totales del proyecto cuadran');
ok(potenciaComercial(2900) === 3.5, 'interior: 2,9 kW pide 3,5 kW');
ok(potenciaExterior(8010) === 8.5, 'exterior: 8,01 kW pide 8,5 kW');
ok(potenciaComercial(99000) === null, 'fuera de gama da null');
ok(kW(2640) === '2,64', 'formato con coma decimal');

console.log('4. Los equipos del ejemplo existen en el catálogo del plano');
for (const l of LOCALES_EJEMPLO) for (const e of l.equipos) ok(!!elementoDe(e), `${l.nombre}: ${e} está en el catálogo`);
ok(!!elementoDe('exterior_clima'), 'la unidad exterior usa exterior_clima del catálogo');

console.log(`\n${total} comprobaciones, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
