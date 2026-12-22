// Los cinco textos legales ya rellenos, para imprimirlos o guardarlos en PDF desde el programa.
// El HTML va dentro del propio programa (?raw): vale igual en web, Windows y Android, también sin red.
import avisoLegal from '../../public/legal/aviso-legal.html?raw';
import privacidad from '../../public/legal/privacidad.html?raw';
import cookies from '../../public/legal/cookies.html?raw';
import terminos from '../../public/legal/terminos.html?raw';
import eula from '../../public/legal/eula.html?raw';
import { leerDatosLegales } from '@/lib/datosLegales';
import { printDocument, exportarPdf } from '@/lib/printHelper';

const FUENTES = { 'aviso-legal': avisoLegal, privacidad, cookies, terminos, eula };

export const DOCUMENTOS_LEGALES = [
  ['aviso-legal', 'Aviso Legal'],
  ['privacidad', 'Política de Privacidad'],
  ['cookies', 'Política de Cookies'],
  ['terminos', 'Términos y Condiciones'],
  ['eula', 'Licencia de uso (EULA)'],
];

const titulo = (pagina) => DOCUMENTOS_LEGALES.find(([p]) => p === pagina)?.[1] || 'Texto legal';

/** Mismas reglas que public/legal/datos.js. Solo textContent: los datos nunca se interpretan como HTML. */
export function htmlLegal(pagina, datos = leerDatosLegales() || {}) {
  const doc = new DOMParser().parseFromString(FUENTES[pagina], 'text/html');
  doc.querySelectorAll('[data-legal]').forEach((el) => { const v = datos[el.getAttribute('data-legal')]; if (v) el.textContent = v; });
  doc.querySelectorAll('[data-legal-si]').forEach((el) => { el.hidden = !datos[el.getAttribute('data-legal-si')]; });
  doc.querySelectorAll('[data-legal-no]').forEach((el) => { el.hidden = !!datos[el.getAttribute('data-legal-no')]; });
  doc.querySelectorAll('script, [hidden]').forEach((n) => n.remove());
  // Márgenes de hoja y bloques que no se parten entre una página y la siguiente.
  doc.querySelectorAll('body > p, body > ul, body > ol').forEach((n) => n.setAttribute('data-bloque', ''));
  doc.head.insertAdjacentHTML('beforeend', '<style>body{margin:0 !important;max-width:none !important;padding:12mm 14mm !important}p[data-bloque]{padding-bottom:8px;margin-bottom:4px}</style>');
  return `<!doctype html>\n${doc.documentElement.outerHTML}`;
}

/** Devuelven el mensaje que se enseña al usuario. */
export async function imprimirLegal(pagina) {
  const ok = await printDocument(htmlLegal(pagina), titulo(pagina));
  return ok === false ? 'No se pudo abrir la impresión. Prueba con el botón PDF.' : '';
}

export async function pdfLegal(pagina) {
  // Sin tildes en el nombre del fichero: algunos sistemas lo cambian por "download".
  const nombre = titulo(pagina).normalize('NFD').replace(/[^\w ]/g, '');
  const r = await exportarPdf(htmlLegal(pagina), nombre);
  if (r?.cancelado) return '';
  return r?.ok ? `PDF guardado: ${r.ruta || titulo(pagina)}` : `No se pudo crear el PDF: ${r?.error || 'error desconocido'}`;
}
