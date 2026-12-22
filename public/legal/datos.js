/* Rellena los textos legales con la ficha de la empresa guardada por el programa.
 * Solo usa textContent: un nombre de empresa con caracteres raros nunca se ejecuta como HTML. */
(function () {
  var CLAVE = 'gpt_datos_legales_v1';
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || 'null') || {}; } catch (e) { return {}; } }
  function rellenar(d) {
    document.querySelectorAll('[data-legal]').forEach(function (el) {
      if (!el.hasAttribute('data-hueco')) el.setAttribute('data-hueco', el.textContent);
      el.textContent = d[el.getAttribute('data-legal')] || el.getAttribute('data-hueco');
    });
    // Apartados opcionales: se ocultan si la ficha no tiene ese dato (no quedan corchetes a la vista).
    document.querySelectorAll('[data-legal-si]').forEach(function (el) { el.hidden = !d[el.getAttribute('data-legal-si')]; });
    document.querySelectorAll('[data-legal-no]').forEach(function (el) { el.hidden = !!d[el.getAttribute('data-legal-no')]; });
  }
  rellenar(leer());
  window.addEventListener('storage', function (e) { if (e.key === CLAVE) rellenar(leer()); });
  // El visor del programa manda aquí los datos más recientes.
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || !e.data) return;
    if (e.data.gpt === 'datos-legales') rellenar(e.data.datos || leer());
  });
})();
