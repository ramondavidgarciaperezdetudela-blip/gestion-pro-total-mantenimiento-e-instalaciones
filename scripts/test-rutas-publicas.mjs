// Las páginas que abre un cliente SIN cuenta (enlace de presupuesto, SAT, nota
// informativa o verificación) tienen que estar en RUTAS_PUBLICAS: si falta
// una, al cliente lo manda a la pantalla de acceso y el enlace «no abre»
// (así se detectó una vez: /nota-publica se quedó fuera al añadirla).
import { readFileSync } from 'node:fs';

let fallos = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'MAL'} ${m}`); if (!c) fallos++; };

const s = readFileSync('src/App.jsx', 'utf8');
const lista = s.match(/const RUTAS_PUBLICAS = \[([^\]]*)\];/)?.[1] || '';
const rutasDeclaradas = [...lista.matchAll(/'([^']+)'/g)].map((m) => m[1]);

// Toda página servida al cliente sin sesión (enlace con «-publico», «-publica»
// o «verificar-documento») debe estar en la lista.
const paginasPublicas = [...s.matchAll(/<Route path="(\/[a-z-]*(?:publico|publica|verificar-documento))"/g)].map((m) => m[1]);
ok(paginasPublicas.length >= 4, `se han encontrado las rutas públicas (${paginasPublicas.length})`);
for (const r of paginasPublicas) {
  ok(rutasDeclaradas.some((d) => r.startsWith(d)), `${r} está en RUTAS_PUBLICAS (si no, el enlace manda al cliente a iniciar sesión)`);
}

if (fallos) { console.log(`\n${fallos} fallos`); process.exit(1); }
console.log('\nTODO OK');
