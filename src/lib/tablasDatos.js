/**
 * tablasDatos.js — Los datos «nombre y debajo el dato» pasan a TABLA.
 *
 * Recorre un documento ya pintado (hace falta para saber qué es el nombre y qué
 * es el dato por el tamaño y el grosor de la letra) y, donde encuentra una
 * rejilla de fichas del tipo «Etiqueta / Valor», la cambia por una tabla
 * ordenada: Etiqueta | Valor (en dos columnas de pares si hay muchas).
 */

const NO_FICHA = new Set(['SVG', 'IMG', 'CANVAS', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'TABLE', 'UL', 'OL', 'IFRAME', 'A', 'H1', 'H2', 'H3', 'H4', 'P_BLOCK']);

const limpia = (t) => String(t || '').replace(/\s+/g, ' ').trim();

/** Trozos de texto de una ficha, en orden, con el elemento que los pinta. */
function trozos(el, prof = 0, salida = []) {
  for (const n of el.childNodes) {
    if (n.nodeType === 3) {
      const t = limpia(n.nodeValue);
      if (t) salida.push({ t, el });
    } else if (n.nodeType === 1) {
      if (NO_FICHA.has(n.tagName)) return null;
      if (n.getAttribute?.('aria-hidden') === 'true' && !limpia(n.textContent)) continue;
      if (n.children.length === 0) {
        const t = limpia(n.textContent);
        if (t) salida.push({ t, el: n });
      } else if (prof < 2) {
        if (trozos(n, prof + 1, salida) === null) return null;
      } else return null;
    }
  }
  return salida;
}

function estiloDe(el) {
  const v = el.ownerDocument.defaultView;
  const cs = v ? v.getComputedStyle(el) : null;
  return { px: cs ? parseFloat(cs.fontSize) || 0 : 0, peso: cs ? parseInt(cs.fontWeight, 10) || 400 : 400 };
}

/** { etiqueta, valor } de una ficha, o null si no lo es. */
export function leerFicha(el) {
  if (!el || NO_FICHA.has(el.tagName) || el.tagName === 'TR' || el.tagName === 'LI') return null;
  const t = trozos(el);
  if (!t || t.length === 0 || t.length > 3) return null;
  const total = t.reduce((a, x) => a + x.t.length, 0);
  if (total > 90) return null;

  if (t.length === 1) {
    const m = t[0].t.match(/^([^:]{2,40}):\s+(\S.*)$/);
    return m ? { etiqueta: m[1].trim(), valor: m[2].trim() } : null;
  }
  const est = t.map((x) => estiloDe(x.el));
  let iValor = 1;
  if (est[0].px > est[1].px + 0.5 || (est[0].peso >= est[1].peso + 200 && est[0].px >= est[1].px && !/:\s*$/.test(t[0].t))) iValor = 0;
  if (t.length === 3) {
    // valor, etiqueta, nota (o etiqueta, valor, unidad)
    const mayor = est.reduce((best, e, i) => (e.px > est[best].px + 0.5 ? i : best), 0);
    if (mayor === 0 || (mayor === 1 && est[0].px < est[1].px - 0.5)) {
      const resto = t.filter((_, i) => i !== mayor).map((x) => x.t.replace(/:\s*$/, ''));
      return { etiqueta: resto.join(' · '), valor: t[mayor].t };
    }
    return { etiqueta: t[0].t.replace(/:\s*$/, ''), valor: `${t[1].t} ${t[2].t}`.trim() };
  }
  const et = t[iValor === 1 ? 0 : 1].t.replace(/:\s*$/, '');
  const va = t[iValor].t;
  return { etiqueta: et, valor: va };
}

function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/**
 * Cambia por tablas todas las rejillas de fichas de `raiz` (ya pintada).
 * @returns {number} cuántas tablas ha creado
 */
export function tabularizar(raiz) {
  if (!raiz) return 0;
  let hechas = 0;
  const candidatos = Array.from(raiz.querySelectorAll('*')).filter((c) => c.children.length >= 3 && !c.closest('table, svg, .datos-tabla'));
  for (const c of candidatos) {
    if (!c.isConnected) continue;
    const hijos = Array.from(c.children);
    if (hijos.length > 60) continue;
    // Sin texto suelto entre las fichas
    if (Array.from(c.childNodes).some((n) => n.nodeType === 3 && limpia(n.nodeValue))) continue;
    const fichas = hijos.map(leerFicha);
    if (fichas.some((f) => !f)) continue;
    // Si las fichas llevan todas el mismo texto (p. ej. una lista de enlaces) tampoco
    const filas = [];
    const pares = fichas.length >= 4 ? 2 : 1;
    for (let i = 0; i < fichas.length; i += pares) filas.push(fichas.slice(i, i + pares));
    const html = `<table class="datos-tabla"><tbody>${filas.map((fila) => `<tr>${fila.map((f) => `<th>${esc(f.etiqueta)}</th><td>${esc(f.valor)}</td>`).join('')}${fila.length < pares ? '<th></th><td></td>'.repeat(pares - fila.length) : ''}</tr>`).join('')}</tbody></table>`;
    c.removeAttribute('style');
    c.className = '';
    c.innerHTML = html;
    hechas += 1;
  }
  return hechas;
}
