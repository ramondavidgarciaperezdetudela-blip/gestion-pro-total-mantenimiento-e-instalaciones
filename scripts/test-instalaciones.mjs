// Pruebas de los cálculos, planos y memoria de calefacción, ventilación, agua, desagüe y gas.
import { MODELO_DEF, disponer, nuevaEstancia } from '../src/lib/instalaciones/modelo.js';
import { calcular, CALCULOS, diametro, perdidasEstancia, CALEF_DEF } from '../src/lib/instalaciones/calculos.js';
import { svgPlanoInstalacion, planoInstalacionADxf } from '../src/lib/instalaciones/plano.js';
import { tablaResultados, cifrasClave, memoriaInstalaciones } from '../src/lib/instalaciones/resultados.js';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
// El menú importa '@/utils' (TypeScript): se prueba con una copia que lo sustituye por una función equivalente.
const fuente = fs.readFileSync('src/componentes/tema/menu.js', 'utf8').replace("import { createPageUrl } from '@/utils';", 'const createPageUrl = (p) => p;');
const tmp = path.join(os.tmpdir(), `menu-test-${process.pid}.mjs`); fs.writeFileSync(tmp, fuente);
const { AREAS, ubicarPagina } = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);

let n = 0; const ok = (c, m) => { n++; if (!c) { console.error('FALLO:', m); process.exit(1); } };
const m = MODELO_DEF();
const d = disponer(m.estancias);
ok(d.rects.length === m.estancias.length && d.rects.every((r) => r.w > 0 && r.h > 0), 'planta: todas las estancias tienen rectángulo');
// ningún solape entre estancias
const solapa = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
ok(d.rects.every((a, i) => d.rects.every((b, j) => i === j || !solapa(a, b))), 'planta: las estancias no se solapan');

const res = {}; for (const t of Object.keys(CALCULOS)) res[t] = calcular(t, m);
ok(Object.values(res).every((r) => r.error === 0), 'el ejemplo no tiene errores de normativa');
ok(Object.values(res).every((r) => r.todoOk), 'el ejemplo sale todo en verde');

// Calefacción
const cal = res.calefaccion;
ok(cal.total > 2000 && cal.total < 9000, `calefacción: potencia razonable (${cal.total} W)`);
const frio = perdidasEstancia(m.estancias[0], m, { ...CALEF_DEF, tExt: -10 }).potencia; const templado = perdidasEstancia(m.estancias[0], m, { ...CALEF_DEF, tExt: 5 }).potencia;
ok(frio > templado, 'calefacción: más frío fuera, más potencia');
ok(calcular('calefaccion', m, { sistema: 'suelo' }).salas.some((s) => s.suelo), 'calefacción: suelo radiante calcula tubo y circuitos');
ok(cal.caldera >= 24, 'calefacción: caldera mixta de al menos 24 kW');
// Ventilación (CTE DB-HS3)
const v = res.ventilacion; const bano = v.salas.find((s) => s.tipo === 'bano'); const dorm = v.salas.find((s) => s.nombre === 'Dormitorio principal');
ok(bano.q === 15 && bano.modo === 'extraccion', 'ventilación: baño 15 l/s en extracción');
ok(dorm.modo === 'admision' && dorm.q >= 8, 'ventilación: dormitorio principal ≥ 8 l/s');
ok(Math.abs(v.qAdm - v.qExt) <= 0.1 * v.qExt, 'ventilación: admisión y extracción equilibradas');
// Agua (CTE DB-HS4)
const a = res.agua;
ok(a.presionFinal >= 100 && a.kv > 0.2 && a.kv < 1, 'agua: presión final y simultaneidad coherentes');
ok(a.general.v <= 1.5 + 0.01, 'agua: velocidad en la general dentro de límites');
ok(calcular('agua', m, { presionRed: 120 }).error > 0, 'agua: con poca presión de red avisa de error');
ok(diametro(0.5, 'cobre', 1.0).dn >= 28, 'diámetro: 0,5 l/s necesita al menos Ø28 a 1 m/s');
// Desagüe (CTE DB-HS5)
const ds = res.desague;
ok(ds.ud === 23, `desagüe: UD del ejemplo = 23 (${ds.ud})`);
ok(ds.bajante >= 100, 'desagüe: la bajante no baja de 100 mm por el inodoro');
ok(calcular('desague', m, { pendiente: 8 }).error > 0, 'desagüe: pendiente fuera de rango da error');
// Gas
const g = res.gas;
ok(g.kw === 32 && g.general.dn >= 15, 'gas: 32 kW y tubo general ≥ Ø15');
ok(g.perdida <= g.perdidaMax, 'gas: pérdida de carga dentro del máximo');
ok(calcular('gas', m, { combustible: 'GLP' }).aviso > 0, 'gas: propano avisa de comprobar el depósito');

// Planos 2D / DXF / tablas / memoria
for (const t of Object.keys(res)) {
  const svg = svgPlanoInstalacion(t, m, res[t], { cliente: 'Cliente X' });
  ok(svg.startsWith('<svg') && svg.includes('LEYENDA') && svg.includes('Cliente X') && svg.includes('DN '), `plano ${t}: SVG con leyenda, cliente y etiquetas DN`);
  ok(planoInstalacionADxf(t, m, res[t]).includes('ENTITIES'), `plano ${t}: DXF`);
  const tb = tablaResultados(t, res[t]); ok(tb.cab.length && tb.filas.length, `tabla ${t}`); ok(cifrasClave(t, res[t]).length >= 4, `cifras ${t}`);
}
const svgs = Object.fromEntries(Object.keys(res).map((t) => [t, svgPlanoInstalacion(t, m, res[t])]));
const html = memoriaInstalaciones(m, res, svgs, { cliente: 'Cliente X' });
ok((html.match(/<section class="pag/g) || []).length === 11 && html.includes('Cliente: Cliente X') && html.includes('@page{size:A4 landscape'), 'memoria: portada + 5 cálculos + 5 planos, una por hoja A4');
// una vivienda con otra forma también se calcula y dibuja
const m2 = { ...m, estancias: [nuevaEstancia({ id: 'x', nombre: 'Local', tipo: 'otra', largo: 6, ancho: 5, ocupantes: 6, aparatos: { lavabo: 1, inodoro: 1 }, gas: { caldera: 1 } })], plantas: 9 };
for (const t of Object.keys(CALCULOS)) ok(svgPlanoInstalacion(t, m2, calcular(t, m2)).length > 500, `local sin pasillo: plano ${t}`);
ok(calcular('desague', m2).aviso > 0, 'desagüe: más de 7 plantas pide ventilación secundaria');

// Menú: Cálculos / Planos / Memorias
const area = (id) => AREAS.find((x) => x.id === id);
const paginas = (id) => area(id).apartados.map((x) => x.pagina.split('?')[0]);
ok(['ColdRoomCalc', 'ThermalCalc', 'ACPotenciaCalc', 'Instalaciones', 'ElectricalCalc', 'SolarCalc', 'CalculoCamaraGPT'].every((p) => paginas('calculo').includes(p)), 'menú: todos los cálculos (A/C, cámaras, instalaciones…) en «Cálculos»');
ok(area('calculo').apartados.filter((x) => x.pagina.startsWith('Instalaciones?tipo=')).length === 5, 'menú: cinco instalaciones en Cálculos');
ok(['PlanoFrigorifico', 'PlanoIA', 'CADCraft', 'CuadroElectrico', 'Instalaciones'].every((p) => paginas('planos').includes(p)), 'menú: todos los planos juntos');
ok(paginas('memorias').includes('Memorias'), 'menú: apartado Memorias');
ok(!paginas('comercial').some((p) => ['CADCraft', 'PlanoIA', 'PlanoFrigorifico', 'CalculoCamaraGPT'].includes(p)), 'menú: lo movido ya no está en Comercial');
ok(ubicarPagina('Instalaciones', '?tipo=agua').apartado.id === 'Calculo-agua', 'menú: Instalaciones?tipo=agua se resalta en Cálculos');
ok(ubicarPagina('Instalaciones', '?tipo=gas&vista=plano').apartado.id === 'Plano-gas', 'menú: la vista plano se resalta en Planos');
ok(ubicarPagina('CuadroElectrico', '?tipo=solar').apartado.id === 'InstalacionSolar', 'menú: instalación solar sigue resaltándose');
console.log(`test:instalaciones OK (${n} comprobaciones)`);
