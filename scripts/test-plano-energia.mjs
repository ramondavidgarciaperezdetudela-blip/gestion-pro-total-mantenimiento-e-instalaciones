// Comprueba los menús nuevos del plano: cada equipo está en su apartado, tiene dibujo CAD y no hay ids duplicados.
import { ELEMENTOS, APARTADOS, elementosDeApartado, apartadoDe } from '@/lib/planoFrigorificoCatalogo.js';
import { ELEMENTOS_ENERGIA, ENERGIA, IDS_RELACIONADOS } from '@/lib/planoCatalogoEnergia.js';
import { TIENE_DIBUJO_CAD } from '@/lib/planoBloquesCad.js';
import { LINEAS } from '@/lib/planoLineas.js';
import fs from 'node:fs';
let fallos = 0;
const mal = (m) => { fallos++; console.log('FALLO', m); };
const ids = ELEMENTOS.map((e) => e.id);
ids.forEach((id, i) => { if (ids.indexOf(id) !== i) mal(`id duplicado ${id}`); });
for (const a of ['aerotermia', 'solar_termica', 'uta', 'vrf', 'gas', 'fontaneria']) {
  if (!APARTADOS.some((x) => x.id === a)) mal(`falta apartado ${a}`);
  const lista = elementosDeApartado(a);
  if (lista.length < 25) mal(`apartado ${a} pobre: ${lista.length}`);
  for (const r of IDS_RELACIONADOS[a]) if (!ids.includes(r)) mal(`relacionado inexistente ${a}/${r}`);
  console.log(a, lista.length, 'equipos');
}
for (const e of ELEMENTOS_ENERGIA) {
  if (!ids.includes(e.id)) mal(`no está en el catálogo ${e.id}`);
  if (apartadoDe(e) !== e.apartado) mal(`apartado de ${e.id}`);
  if (!TIENE_DIBUJO_CAD(e)) mal(`sin dibujo CAD ${e.id}`);
}
// Cada equipo nuevo tiene dibujo realista
const src = fs.readFileSync(new URL('../src/components/plano_frigorifico/simbolosEnergia.jsx', import.meta.url), 'utf8');
for (const e of ENERGIA) if (!new RegExp(`\\b${e[0]}:`).test(src)) mal(`sin dibujo realista ${e[0]}`);
for (const t of ['solar_ida', 'solar_retorno', 'retorno_acs']) if (!LINEAS[t]?.tuberia) mal(`línea ${t}`);
if (fallos) { console.log(`${fallos} fallos`); process.exit(1); }
console.log('Plano energía OK', ENERGIA.length, 'equipos nuevos');
