// Prueba de los estilos visuales A (ingeniería), B (sala de control) y C (Carril DIN).
// Comprueba la elección automática por área, que se guarda y se aplica bien,
// y que los textos importantes de cada estilo se leen (contraste WCAG AA).
import { readFileSync } from 'node:fs';
import {
  ESTILOS, ESTILO_POR_AREA, normalizar, leerEstilo, guardarEstilo, estiloEfectivo, aplicarEstilo, CLAVE_ESTILO,
} from '../src/lib/estiloVisual.js';

let fallos = 0;
const ok = (c, t) => { if (!c) { fallos++; console.log('  ✗ ' + t); } else console.log('  ✓ ' + t); };

console.log('Elección del estilo');
ok(ESTILOS.map((e) => e.id).join() === 'auto,ingenieria,scada,carril', 'hay automático y las tres opciones');
ok(normalizar('scada') === 'scada' && normalizar('raro') === 'auto' && normalizar(null) === 'auto', 'valores desconocidos vuelven a automático');
ok(estiloEfectivo('auto', 'planos') === 'carril' && estiloEfectivo('auto', 'calculo') === 'carril', 'planos y cálculos usan Carril DIN (C)');
ok(estiloEfectivo('auto', 'operacion') === 'scada', 'operación y técnicos usan sala de control (B)');
ok(estiloEfectivo('auto', 'facturacion') === 'ingenieria' && estiloEfectivo('auto', 'clientes') === 'ingenieria', 'oficina y facturación usan ingeniería (A)');
ok(estiloEfectivo('auto', null) === 'carril', 'el cuadro general conserva el Carril DIN');
ok(estiloEfectivo('auto', 'area-nueva') === 'ingenieria', 'un área nueva sale en ingeniería');
ok(estiloEfectivo('scada', 'facturacion') === 'scada', 'si se elige uno fijo, manda sobre el área');

const menu = readFileSync(new URL('../src/componentes/tema/menu.js', import.meta.url), 'utf8');
const areas = [...menu.matchAll(/^\s{4}id: '([a-z]+)', texto:/gm)].map((m) => m[1]);
ok(areas.length >= 10 && areas.every((a) => ESTILO_POR_AREA[a]), 'todas las áreas del menú tienen estilo: ' + areas.join(', '));

console.log('\nGuardar y aplicar');
const m = new Map();
const almacen = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
const eventos = [];
const win = { dispatchEvent: (e) => eventos.push(e.detail) };
ok(leerEstilo(almacen) === 'auto', 'sin nada guardado: automático');
guardarEstilo('scada', almacen, win);
ok(m.get(CLAVE_ESTILO) === 'scada' && leerEstilo(almacen) === 'scada' && eventos[0] === 'scada', 'se guarda y avisa al resto del programa');
ok(CLAVE_ESTILO.startsWith('gpt_'), 'viaja en la copia de configuración (clave gpt_)');

const clases = new Set(); const attrs = {};
const doc = { body: { getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c) } } };
aplicarEstilo('scada', doc);
ok(attrs['data-gpt-estilo'] === 'scada' && clases.has('dark'), 'el estilo oscuro marca el cuerpo y activa el modo oscuro de las piezas');
aplicarEstilo('ingenieria', doc);
ok(attrs['data-gpt-estilo'] === 'ingenieria' && !clases.has('dark'), 'al volver a claro se quita el modo oscuro');
clases.add('dark'); aplicarEstilo('carril', doc);
ok(clases.has('dark'), 'no quita el modo oscuro que el usuario puso a mano');
aplicarEstilo('scada', { body: null });
ok(true, 'sin documento no falla');

console.log('\nContraste de cada estilo (WCAG AA: 4,5 texto normal)');
const css = readFileSync(new URL('../src/estilos/gpt-estilos.css', import.meta.url), 'utf8');
const tema = readFileSync(new URL('../src/estilos/gpt-tema.css', import.meta.url), 'utf8');
const vars = (bloque) => Object.fromEntries([...bloque.matchAll(/--gpt-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map((x) => [x[1], x[2]]));
const bloque = (sel) => { const i = css.indexOf(sel + ' {'); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); };
const C = vars(tema.slice(tema.indexOf(':root'), tema.indexOf('}', tema.indexOf(':root'))));
const A = vars(bloque('body[data-gpt-estilo="ingenieria"]'));
const B = vars(bloque('body[data-gpt-estilo="scada"]'));
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const parejas = [
  ['tinta', 'gris-armario', 'texto sobre el fondo'],
  ['tinta', 'papel-blanco', 'texto sobre paneles'],
  ['grafito', 'gris-armario', 'texto secundario sobre el fondo'],
  ['grafito', 'papel-blanco', 'texto secundario sobre paneles'],
  ['cromo-texto', 'cromo-fondo', 'menú y barra'],
  ['cromo-texto2', 'cromo-fondo', 'texto secundario del menú'],
  ['cromo-activo-texto', 'cromo-activo-fondo', 'apartado activo del menú'],
];
for (const [nombre, v] of [['A ingeniería', A], ['B sala de control', B]]) {
  for (const [t, f, que] of parejas) {
    const r = contraste(v[t], v[f]);
    ok(v[t] && v[f] && r >= 4.5, `${nombre}: ${que} ${r.toFixed(2)}:1`);
  }
  ok(contraste('#FFFFFF', v.azul) >= 4.5, `${nombre}: botón principal blanco sobre azul ${contraste('#FFFFFF', v.azul).toFixed(2)}:1`);
  ok(contraste('#FFFFFF', v.verde) >= 4.5, `${nombre}: estado cerrado blanco sobre verde ${contraste('#FFFFFF', v.verde).toFixed(2)}:1`);
}
ok(contraste('#0F172A', B.amarillo) >= 4.5, `B: urgencias con texto oscuro sobre ámbar ${contraste('#0F172A', B.amarillo).toFixed(2)}:1`);
ok(contraste(C.tinta, C['gris-armario']) >= 4.5, `C Carril DIN: texto sobre el fondo ${contraste(C.tinta, C['gris-armario']).toFixed(2)}:1`);
ok(/--gpt-cromo-fondo: var\(--gpt-tinta\)/.test(tema) && /--gpt-cromo-hover: #353B3F/.test(tema), 'el Carril DIN conserva sus colores de menú de siempre');

console.log('\nIconos propios');
const iconos = readFileSync(new URL('../src/componentes/tema/Iconos.jsx', import.meta.url), 'utf8');
ok(/stroke=\{color\}/.test(iconos) && /color = 'currentColor'/.test(iconos), 'los iconos toman el color del estilo sin cambiar su dibujo');
ok(!/lucide|fontawesome/i.test(css), 'los estilos no meten iconos genéricos');

console.log(fallos ? `\n${fallos} FALLOS` : '\nTODO OK'); process.exit(fallos ? 1 : 0);
