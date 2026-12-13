// Símbolos de aparatos y elementos (SVG). Cada uno se dibuja centrado en (x,y) con tamaño s en px.
import { ESTILO as E } from './estilo.js';
const st = (c = E.tinta, w = 1.4, f = 'none') => `fill="${f}" stroke="${c}" stroke-width="${w}"`;
const f = (n) => Number(n).toFixed(1);

export const SIMBOLOS = {
  radiador: (x, y, s) => `<rect x="${f(x - s)}" y="${f(y - s * 0.22)}" width="${f(s * 2)}" height="${f(s * 0.44)}" ${st('#d62828', 1.4, '#fff')}/>` + [-0.6, -0.2, 0.2, 0.6].map((k) => `<line x1="${f(x + k * s)}" y1="${f(y - s * 0.22)}" x2="${f(x + k * s)}" y2="${f(y + s * 0.22)}" ${st('#d62828', 1)}/>`).join(''),
  rejilla: (x, y, s) => `<rect x="${f(x - s / 2)}" y="${f(y - s / 2)}" width="${f(s)}" height="${f(s)}" ${st('#2f8f5b', 1.4, '#fff')}/><line x1="${f(x - s / 2)}" y1="${f(y - s / 2)}" x2="${f(x + s / 2)}" y2="${f(y + s / 2)}" ${st('#2f8f5b', 1)}/><line x1="${f(x + s / 2)}" y1="${f(y - s / 2)}" x2="${f(x - s / 2)}" y2="${f(y + s / 2)}" ${st('#2f8f5b', 1)}/>`,
  extractor: (x, y, s) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" ${st('#2f8f5b', 1.6, '#fff')}/>` + [0, 120, 240].map((a) => `<path d="M ${f(x)} ${f(y)} L ${f(x + s * 0.8 * Math.cos((a * Math.PI) / 180))} ${f(y + s * 0.8 * Math.sin((a * Math.PI) / 180))}" ${st('#2f8f5b', 2)}/>`).join(''),
  lavabo: (x, y, s) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 0.7)}" ry="${f(s * 0.5)}" ${st(E.tinta, 1.3, '#fff')}/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.1)}" ${st(E.tinta, 1)}/>`,
  bide: (x, y, s) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s * 0.45)}" ry="${f(s * 0.7)}" ${st(E.tinta, 1.3, '#fff')}/>`,
  ducha: (x, y, s) => `<rect x="${f(x - s * 0.6)}" y="${f(y - s * 0.6)}" width="${f(s * 1.2)}" height="${f(s * 1.2)}" ${st(E.tinta, 1.3, '#fff')}/><line x1="${f(x - s * 0.6)}" y1="${f(y - s * 0.6)}" x2="${f(x + s * 0.6)}" y2="${f(y + s * 0.6)}" ${st(E.tinta, 1)}/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.12)}" ${st(E.tinta, 1)}/>`,
  banera: (x, y, s) => `<rect x="${f(x - s * 0.9)}" y="${f(y - s * 0.45)}" width="${f(s * 1.8)}" height="${f(s * 0.9)}" rx="${f(s * 0.3)}" ${st(E.tinta, 1.3, '#fff')}/>`,
  inodoro: (x, y, s) => `<rect x="${f(x - s * 0.35)}" y="${f(y - s * 0.7)}" width="${f(s * 0.7)}" height="${f(s * 0.35)}" ${st(E.tinta, 1.3, '#fff')}/><ellipse cx="${f(x)}" cy="${f(y + s * 0.1)}" rx="${f(s * 0.38)}" ry="${f(s * 0.5)}" ${st(E.tinta, 1.3, '#fff')}/>`,
  fregadero: (x, y, s) => `<rect x="${f(x - s * 0.8)}" y="${f(y - s * 0.45)}" width="${f(s * 1.6)}" height="${f(s * 0.9)}" ${st(E.tinta, 1.3, '#fff')}/><rect x="${f(x - s * 0.65)}" y="${f(y - s * 0.3)}" width="${f(s * 0.6)}" height="${f(s * 0.6)}" ${st(E.tinta, 1)}/><rect x="${f(x + s * 0.05)}" y="${f(y - s * 0.3)}" width="${f(s * 0.6)}" height="${f(s * 0.6)}" ${st(E.tinta, 1)}/>`,
  lavavajillas: (x, y, s) => `<rect x="${f(x - s * 0.55)}" y="${f(y - s * 0.55)}" width="${f(s * 1.1)}" height="${f(s * 1.1)}" ${st(E.tinta, 1.3, '#fff')}/><text x="${f(x)}" y="${f(y + s * 0.2)}" font-size="${f(s * 0.7)}" text-anchor="middle" fill="${E.tinta}" font-family="Arial" font-weight="700">LV</text>`,
  lavadora: (x, y, s) => `<rect x="${f(x - s * 0.55)}" y="${f(y - s * 0.55)}" width="${f(s * 1.1)}" height="${f(s * 1.1)}" ${st(E.tinta, 1.3, '#fff')}/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.35)}" ${st(E.tinta, 1)}/>`,
  grifo: (x, y, s) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.35)}" ${st(E.tinta, 1.3, '#fff')}/>`,
  caldera: (x, y, s) => `<rect x="${f(x - s * 0.8)}" y="${f(y - s * 0.8)}" width="${f(s * 1.6)}" height="${f(s * 1.6)}" rx="3" ${st('#e0a100', 1.8, '#fff7e0')}/><path d="M ${f(x)} ${f(y - s * 0.45)} C ${f(x + s * 0.5)} ${f(y)} ${f(x + s * 0.3)} ${f(y + s * 0.5)} ${f(x)} ${f(y + s * 0.5)} C ${f(x - s * 0.3)} ${f(y + s * 0.5)} ${f(x - s * 0.5)} ${f(y)} ${f(x)} ${f(y - s * 0.45)} Z" ${st('#e0a100', 1.4, '#ffd54a')}/>`,
  placa: (x, y, s) => `<rect x="${f(x - s * 0.8)}" y="${f(y - s * 0.6)}" width="${f(s * 1.6)}" height="${f(s * 1.2)}" ${st(E.tinta, 1.3, '#fff')}/>` + [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]].map(([a, b]) => `<circle cx="${f(x + a * s)}" cy="${f(y + b * s)}" r="${f(s * 0.17)}" ${st('#e0a100', 1.4)}/>`).join(''),
  estufa: (x, y, s) => `<rect x="${f(x - s * 0.6)}" y="${f(y - s * 0.6)}" width="${f(s * 1.2)}" height="${f(s * 1.2)}" ${st('#e0a100', 1.6, '#fff7e0')}/>`,
  horno: (x, y, s) => `<rect x="${f(x - s * 0.6)}" y="${f(y - s * 0.6)}" width="${f(s * 1.2)}" height="${f(s * 1.2)}" ${st(E.tinta, 1.3, '#fff')}/><rect x="${f(x - s * 0.4)}" y="${f(y - s * 0.3)}" width="${f(s * 0.8)}" height="${f(s * 0.6)}" ${st(E.tinta, 1)}/>`,
  colector: (x, y, s) => `<rect x="${f(x - s)}" y="${f(y - s * 0.4)}" width="${f(s * 2)}" height="${f(s * 0.8)}" ${st(E.acento, 1.6, '#e8f0fc')}/><text x="${f(x)}" y="${f(y + s * 0.2)}" font-size="${f(s * 0.55)}" text-anchor="middle" fill="${E.acento}" font-family="Arial" font-weight="700">COL.</text>`,
  contador: (x, y, s) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.8)}" ${st(E.tinta, 1.6, '#fff')}/><text x="${f(x)}" y="${f(y + s * 0.25)}" font-size="${f(s * 0.8)}" text-anchor="middle" fill="${E.tinta}" font-family="Arial" font-weight="700">C</text>`,
  llave: (x, y, s) => `<path d="M ${f(x - s * 0.5)} ${f(y - s * 0.4)} L ${f(x + s * 0.5)} ${f(y + s * 0.4)} L ${f(x + s * 0.5)} ${f(y - s * 0.4)} L ${f(x - s * 0.5)} ${f(y + s * 0.4)} Z" ${st(E.tinta, 1.3, '#fff')}/>`,
  bajante: (x, y, s) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.8)}" ${st('#7a4b22', 2, '#f3e6d8')}/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.3)}" ${st('#7a4b22', 1.2, '#7a4b22')}/>`,
  acumulador: (x, y, s) => `<rect x="${f(x - s * 0.55)}" y="${f(y - s * 0.9)}" width="${f(s * 1.1)}" height="${f(s * 1.8)}" rx="${f(s * 0.4)}" ${st('#e4572e', 1.6, '#fff1ec')}/><text x="${f(x)}" y="${f(y + s * 0.2)}" font-size="${f(s * 0.6)}" text-anchor="middle" fill="#e4572e" font-family="Arial" font-weight="700">ACS</text>`,
};
export const nombreSimbolo = {
  radiador: 'Radiador', rejilla: 'Rejilla / boca de aire', extractor: 'Extractor', lavabo: 'Lavabo', bide: 'Bidé', ducha: 'Ducha', banera: 'Bañera', inodoro: 'Inodoro', fregadero: 'Fregadero',
  lavavajillas: 'Lavavajillas', lavadora: 'Lavadora', grifo: 'Grifo', caldera: 'Caldera', placa: 'Cocina / placa', estufa: 'Estufa', horno: 'Horno', colector: 'Colector', contador: 'Contador', llave: 'Llave de corte', bajante: 'Bajante', acumulador: 'Acumulador ACS',
};
export const simbolo = (k, x, y, s) => (SIMBOLOS[k] || SIMBOLOS.grifo)(x, y, s);
