// Consentimiento de cookies y almacenamiento (LSSI-CE art. 22.2 y guía de la AEPD).
// Categorías: "tecnicas" (siempre activas, exentas), "preferencias", "analitica" y "marketing".
// El programa hoy solo usa las técnicas; las otras tres quedan preparadas para que ningún script o
// recurso de un tercero se cargue antes de que la persona lo acepte.
const CLAVE = 'gpt_consentimiento_cookies_v1';
const CADUCA_MS = 365 * 24 * 3600 * 1000; // la AEPD recomienda volver a preguntar como máximo cada 24 meses

export const CATEGORIAS = [
  { id: 'tecnicas', nombre: 'Técnicas (necesarias)', obligatoria: true, texto: 'Sesión, idioma, licencia y copia local de tus datos. Sin ellas el programa no funciona.' },
  { id: 'preferencias', nombre: 'Preferencias y servicios de terceros', obligatoria: false, texto: 'Logotipos de empresas pedidos a servicios externos (Clearbit, DuckDuckGo, Google) y emojis descargados.' },
  { id: 'analitica', nombre: 'Analítica', obligatoria: false, texto: 'Medición de uso anónima. Hoy el programa no usa ninguna.' },
  { id: 'marketing', nombre: 'Marketing', obligatoria: false, texto: 'Publicidad personalizada. Hoy el programa no usa ninguna.' },
];

export function leerConsentimiento() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE) || 'null');
    if (!c || Date.now() - c.fecha > CADUCA_MS) return null;
    return c;
  } catch { return null; }
}

export function guardarConsentimiento(elegido) {
  const c = { tecnicas: true, preferencias: !!elegido.preferencias, analitica: !!elegido.analitica, marketing: !!elegido.marketing, fecha: Date.now() };
  try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin almacenamiento: se vuelve a preguntar */ }
  try { window.dispatchEvent(new CustomEvent('gpt-consentimiento', { detail: c })); } catch { /* entorno sin window */ }
  return c;
}

export const hayConsentimiento = (categoria) => categoria === 'tecnicas' || !!leerConsentimiento()?.[categoria];
export function revocarConsentimiento() { try { localStorage.removeItem(CLAVE); window.dispatchEvent(new CustomEvent('gpt-consentimiento', { detail: null })); } catch { /* nada */ } }
