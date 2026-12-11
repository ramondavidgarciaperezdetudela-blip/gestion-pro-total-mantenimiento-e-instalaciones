// Comprueba que todas las piezas del PDF/impresión universal están conectadas.
import fs from 'node:fs';
let fallos = 0;
const ok = (c, m) => { if (!c) { fallos++; console.error('FALLA:', m); } else console.log('ok:', m); };
const leer = (f) => fs.readFileSync(f, 'utf8');
const main = leer('electron/main.cjs'), pre = leer('electron/preload.cjs'), ph = leer('src/lib/printHelper.js'), lay = leer('src/Layout.jsx');
ok(/ipcMain\.handle\('gpt-guardar-pdf'/.test(main) && /printToPDF/.test(main), 'escritorio guarda PDF');
ok(/guardarPdf:.*gpt-guardar-pdf/.test(pre), 'preload expone guardarPdf');
ok(/export async function exportarPdf/.test(ph) && /export function pantallaAPdf/.test(ph), 'printHelper exporta PDF');
ok(/BotonesImprimirPantalla enBarra/.test(lay) && /contenidoRef/.test(lay), 'Layout muestra los botones en la barra superior de todas las pantallas');
ok(leer('src/components/BotonesImprimirPantalla.jsx').includes("'p'"), 'Ctrl+P recogido');
ok(/gpt-guardar-pdf'[\s\S]*?loadFile\(fichero\)/.test(main) && !/loadURL\('data:/.test(main.slice(main.indexOf("gpt-guardar-pdf"), main.indexOf("gpt-cadcraft-disponible"))), 'guardar PDF usa fichero temporal, no data:');
ok(/tardó demasiado/.test(main), 'guardar PDF tiene tiempos máximos');
ok(/r\.ok \|\| r\.cancelado/.test(ph), 'si guardarPdf falla se cae al diálogo de impresión');
process.exit(fallos ? 1 : 0);
