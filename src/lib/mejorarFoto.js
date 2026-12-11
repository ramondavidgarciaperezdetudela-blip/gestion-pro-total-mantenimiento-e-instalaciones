/**
 * mejorarFoto.js — mejora automática de fotos, SIN internet y sin IA en la nube.
 *
 * Las cámaras de las tablets dan fotos oscuras, con el color virado, algo
 * borrosas y con ruido. Aquí se corrigen con procesado de imagen clásico que
 * se ejecuta en el propio aparato (nada sale de él):
 *
 *   1. Balance de blancos (mundo gris, con tope para no pasarse).
 *   2. Niveles automáticos: se estira el histograma (percentiles 0,5 % y 99,5 %).
 *   3. Luz: se ajusta el gamma hacia una luminosidad media agradable.
 *   4. Ruido: suavizado solo en zonas lisas (no borra bordes).
 *   5. Enfoque: máscara de enfoque suave sobre la luminosidad.
 *   6. Color: un poco más de viveza.
 *
 * Es mejora real de lo que la cámara captó; NO inventa detalle que la cámara
 * no vio (eso solo lo haría una IA generativa, y no cabe sin internet).
 */

const CLAVE = 'gpt_mejorar_fotos';
export const LADO_TRABAJO = 1800;

export function mejoraActivada(almacen = globalThis.localStorage) {
  try { return almacen.getItem(CLAVE) !== 'no'; } catch { return true; }
}
export function fijarMejora(activa, almacen = globalThis.localStorage) {
  try { almacen.setItem(CLAVE, activa ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
}

const acota = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Luminosidad de un píxel. */
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Percentil del histograma de luminosidad (0..1). */
function percentil(hist, total, p) {
  const objetivo = total * p; let acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= objetivo) return i; }
  return 255;
}

/**
 * Mejora in situ un ImageData-like ({data, width, height}). Devuelve un resumen
 * de lo aplicado (útil para pruebas y para decidir si la foto ya estaba bien).
 */
export function mejorarPixeles(img, { enfoque = 0.7, ruido = 1, viveza = 1.12 } = {}) {
  const { data, width: w, height: h } = img;
  const n = w * h;
  if (!n) return { ganancias: [1, 1, 1], gamma: 1, lo: 0, hi: 255 };

  // 1) Balance de blancos por mundo gris (muestreo).
  let sr = 0, sg = 0, sb = 0, c = 0;
  const salto = Math.max(1, Math.floor(n / 40000));
  for (let i = 0; i < n; i += salto) { sr += data[i * 4]; sg += data[i * 4 + 1]; sb += data[i * 4 + 2]; c++; }
  const mr = sr / c || 1, mg = sg / c || 1, mb = sb / c || 1;
  const gris = (mr + mg + mb) / 3;
  const tope = (g) => Math.min(1.5, Math.max(0.67, g));
  const gan = [tope(gris / mr), tope(gris / mg), tope(gris / mb)];

  // 2) Niveles: histograma de luminosidad tras el balance.
  const hist = new Uint32Array(256);
  for (let i = 0; i < n; i += salto) {
    const r = acota(data[i * 4] * gan[0]), g = acota(data[i * 4 + 1] * gan[1]), b = acota(data[i * 4 + 2] * gan[2]);
    hist[Math.round(luma(r, g, b))]++;
  }
  const total = Math.ceil(n / salto);
  let lo = percentil(hist, total, 0.005);
  let hi = percentil(hist, total, 0.995);
  if (hi - lo < 40) { lo = 0; hi = 255; } // casi plana: no estirar (sería ruido)
  const escala = 255 / Math.max(1, hi - lo);

  // 3) Gamma hacia una media de 118.
  let media = 0;
  for (let i = 0; i < 256; i++) media += hist[i] * Math.min(255, Math.max(0, (i - lo) * escala));
  media = media / total / 255;
  let gamma = media > 0.02 && media < 0.98 ? Math.log(118 / 255) / Math.log(media) : 1;
  gamma = Math.min(1.8, Math.max(0.6, gamma)); // sin excesos
  const tabla = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) {
    const v = Math.min(1, Math.max(0, (i - lo) * escala / 255));
    tabla[i] = Math.round(255 * Math.pow(v, gamma));
  }
  // la tabla se aplica por canal tras la ganancia del balance de blancos
  const L = new Float32Array(n); // luminosidad resultante
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    let r = tabla[Math.round(acota(data[o] * gan[0]))];
    let g = tabla[Math.round(acota(data[o + 1] * gan[1]))];
    let b = tabla[Math.round(acota(data[o + 2] * gan[2]))];
    // 6) viveza alrededor de la luminosidad
    if (viveza !== 1) {
      const y = luma(r, g, b);
      r = acota(y + (r - y) * viveza); g = acota(y + (g - y) * viveza); b = acota(y + (b - y) * viveza);
    }
    data[o] = r; data[o + 1] = g; data[o + 2] = b;
    L[i] = luma(r, g, b);
  }

  // 4) y 5) ruido en zonas lisas + máscara de enfoque, sobre la luminosidad.
  if ((ruido > 0 || enfoque > 0) && w > 2 && h > 2) {
    const cruz = (src) => {
      const out = new Float32Array(n);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          const x0 = x > 0 ? i - 1 : i, x1 = x < w - 1 ? i + 1 : i;
          const y0 = y > 0 ? i - w : i, y1 = y < h - 1 ? i + w : i;
          out[i] = (4 * src[i] + 2 * (src[x0] + src[x1] + src[y0] + src[y1])) / 12;
        }
      }
      return out;
    };
    const suave = cruz(L);          // desenfoque corto: para medir el detalle
    const mas = cruz(cruz(cruz(suave)));  // desenfoque más largo: sustituye al ruido
    // Ruido típico de la foto: mediana del detalle local (estimador robusto).
    const muestra = [];
    const paso = Math.max(1, Math.floor(n / 20000));
    for (let i = 0; i < n; i += paso) muestra.push(Math.abs(L[i] - suave[i]));
    muestra.sort((p, q) => p - q);
    const sigma = (muestra[Math.floor(muestra.length / 2)] || 0) / 0.6745;
    const umbral = Math.max(4, 3.4 * sigma);
    for (let i = 0; i < n; i++) {
      const d = L[i] - suave[i];
      let nuevo = L[i];
      if (Math.abs(d) < umbral) {
        // Zona lisa: es ruido, se sustituye por la media de alrededor.
        if (ruido > 0) nuevo = L[i] + (mas[i] - L[i]) * Math.min(1, 1.0 * ruido);
      } else if (enfoque > 0) {
        // Borde de verdad: se afina, sin pasarse.
        nuevo = L[i] + Math.max(-40, Math.min(40, d * enfoque * 1.2));
      }
      const delta = nuevo - L[i];
      if (delta) {
        const o = i * 4;
        data[o] = acota(data[o] + delta); data[o + 1] = acota(data[o + 1] + delta); data[o + 2] = acota(data[o + 2] + delta);
      }
    }
  }
  return { ganancias: gan, gamma, lo, hi };
}

/** Nitidez medida (varianza del laplaciano): sirve para comprobar que mejora. */
export function nitidez(img) {
  const { data, width: w, height: h } = img;
  let s = 0, s2 = 0, c = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const f = (xx, yy) => { const o = (yy * w + xx) * 4; return luma(data[o], data[o + 1], data[o + 2]); };
      const l = 4 * f(x, y) - f(x - 1, y) - f(x + 1, y) - f(x, y - 1) - f(x, y + 1);
      s += l; s2 += l * l; c++;
    }
  }
  return c ? s2 / c - (s / c) ** 2 : 0;
}

/**
 * Mejora un fichero de foto y devuelve otro File (JPEG). Si algo falla o no es
 * una foto, devuelve el original: nunca estropea ni bloquea la subida.
 */
export async function mejorarFoto(file, { calidad = 0.9 } = {}) {
  try {
    if (!file || !String(file.type || '').startsWith('image/')) return file;
    if (/png|gif|svg/i.test(file.type)) return file; // logos, firmas, planos: no se tocan
    if (typeof document === 'undefined') return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const i = new Image(); const t = setTimeout(() => rej(new Error('tiempo')), 15000);
      i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); rej(new Error('imagen')); };
      i.src = url;
    }).finally(() => URL.revokeObjectURL(url));
    const k = Math.min(1, LADO_TRABAJO / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
    const lienzo = document.createElement('canvas'); lienzo.width = w; lienzo.height = h;
    const ctx = lienzo.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const datos = ctx.getImageData(0, 0, w, h);
    mejorarPixeles(datos);
    ctx.putImageData(datos, 0, 0);
    const blob = await new Promise((res) => lienzo.toBlob(res, 'image/jpeg', calidad));
    if (!blob) return file;
    return new File([blob], (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg', lastModified: Date.now() });
  } catch (e) {
    console.warn('mejorarFoto: se sube la original:', e?.message || e);
    return file;
  }
}

/** Como mejorarFoto, pero solo si el ajuste está encendido (lo está de serie). */
export async function mejorarFotoSiProcede(file) {
  return mejoraActivada() ? mejorarFoto(file) : file;
}
