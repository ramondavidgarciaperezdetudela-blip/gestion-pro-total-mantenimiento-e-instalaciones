import assert from 'node:assert/strict';
import fs from 'node:fs';
import { construirDatosLegales, fechaLegal, faltanDatos } from '@/lib/datosLegales.js';

const emp = { company_name: 'Frío Sur S.L.', nif: 'b12345678', address: 'C/ Mayor 1', postal_code: '43152', city: 'Perafort', province: 'Tarragona', email: 'info@friosur.es', iban: 'ES0000', email_config: { smtp_pass: 'secreto' } };
const d = construirDatosLegales(emp);
assert.equal(d.nombre, 'Frío Sur S.L.');
assert.equal(d.nif, 'B12345678');
assert.equal(d.domicilio, 'C/ Mayor 1, 43152 Perafort (Tarragona)');
assert.equal(d.email_privacidad, 'info@friosur.es');
assert.equal(d.tribunales, 'Perafort');
assert.ok(!JSON.stringify(d).includes('secreto') && !JSON.stringify(d).includes('ES0000'), 'nunca se copian IBAN ni contraseñas');
// La fecha solo cambia si cambia un dato
const a = fechaLegal(emp, null, '1 de enero de 2027');
assert.equal(fechaLegal(emp, a, '2 de enero de 2027').fecha, '1 de enero de 2027');
assert.equal(fechaLegal({ ...emp, company_name: 'Otro nombre' }, a, '2 de enero de 2027').fecha, '2 de enero de 2027');
assert.deepEqual(faltanDatos({}), ['Nombre de la empresa', 'NIF / CIF', 'Dirección', 'Email', 'Ciudad / Población']);
// Todos los huecos de las páginas tienen un dato que los rellena
const claves = new Set([...Object.keys(d), 'fecha']);
for (const p of ['aviso-legal', 'privacidad', 'cookies', 'terminos', 'eula']) {
  const html = fs.readFileSync(new URL(`../public/legal/${p}.html`, import.meta.url), 'utf8');
  assert.ok(html.includes('src="datos.js"'), `${p} carga datos.js`);
  for (const m of html.matchAll(/data-legal(?:-si|-no)?="([a-z_]+)"/g)) assert.ok(claves.has(m[1]), `${p}: hueco sin dato ${m[1]}`);
}
assert.equal(construirDatosLegales(emp).titular_nombre, '', 'la empresa que usa el programa no se pone como titular del programa');
console.log('Datos legales OK');
