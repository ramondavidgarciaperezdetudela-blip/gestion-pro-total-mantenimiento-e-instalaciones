// Formato de los informes: letra, tamaño, reglas de hoja (apartados enteros).
import assert from 'node:assert/strict';
import { FUENTES, TAMANOS, FORMATO_DEF, cssFormato, cssBase, UNIDADES } from '../src/lib/formatoInforme.js';

assert.ok(FUENTES.length >= 6 && TAMANOS.length >= 4, 'varias letras y tamaños a elegir');
assert.ok(TAMANOS.some((t) => t.id > FORMATO_DEF.zoom), 'se puede agrandar más que lo predeterminado');
assert.ok(FORMATO_DEF.zoom >= 115, 'por defecto la letra ya no sale pequeña');

const css = cssFormato({ fuente: 'verdana', zoom: 150 }, 'papel');
assert.match(css, /zoom:1\.5/);
assert.match(css, /Verdana/);
assert.match(css, /break-inside:avoid/);
assert.match(css, /@page\{size:A4/);
assert.doesNotMatch(cssFormato({ fuente: 'doc', zoom: 100 }, 'papel'), /font-family/);
assert.match(cssFormato({ fuente: 'doc', zoom: 130 }, 'pantalla'), /max-width:calc\(210mm/);

// Ningún apartado se parte: las tablas de datos, tarjetas y secciones se mantienen enteras.
for (const sel of ['table', '.section', '.section-card', '.bloque', '.datos-tabla', '.kpi-grid']) assert.ok(UNIDADES.includes(sel), sel);
assert.match(cssBase(), /\.datos-tabla/);
assert.match(cssBase(), /permitir-corte/);

console.log('Formato de informes: todas las pruebas correctas');
