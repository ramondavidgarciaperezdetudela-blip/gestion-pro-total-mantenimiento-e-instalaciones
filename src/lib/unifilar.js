// Esquema unifilar completo (IEC): acometida → CGP → LGA → contador → DI → protecciones → circuitos, y la instalación solar de cadenas a red.
import { circuitos, tipoCircuito, dimensionadoSolar, caidaPct, SECCIONES, izDe } from './normativa.js';
import { resumenCuadro, asignarCodigos } from './cuadroElectrico.js';
import { normalizarSim } from './solarSim.js';

const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = (x) => (Math.round(x * 10) / 10).toString().replace('.', ',');
export const INK = '#1a2433'; export const ROJO = '#c0392b'; export const AZUL = '#0b4a99'; export const VERDE = '#2e8b3d';
const trif = (m) => /^(3P|4P)/i.test(m.polos || '');

// ---- símbolos (línea vertical que pasa por x; y = parte superior) ----
export const linea = (x1, y1, x2, y2, c = INK, w = 1.6, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
export const txt = (x, y, s, { size = 11, anchor = 'start', bold = false, color = INK, rot = 0 } = {}) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" font-weight="${bold ? 700 : 400}" fill="${color}" font-family="Arial,Helvetica,sans-serif"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(s)}</text>`;
/** Marcas oblicuas de número de conductores sobre un tramo vertical. */
export function conductores(x, y, n) { let s = ''; const k = Math.min(n, 5); for (let i = 0; i < k; i++) s += linea(x - 5, y + 5 + i * 4, x + 5, y - 1 + i * 4, INK, 1.2); return s + (n > 5 ? txt(x + 9, y + 8, `${n}`, { size: 9 }) : ''); }
export function magneto(x, y, { rcd = false } = {}) {
  let s = linea(x, y, x, y + 10) + linea(x, y + 10, x + 11, y + 30) + linea(x, y + 30, x, y + 42);
  s += `<rect x="${x - 4}" y="${y + 6}" width="8" height="8" fill="#fff" stroke="${INK}" stroke-width="1.4"/>${linea(x - 4, y + 6, x + 4, y + 14, INK, 1.2)}${linea(x - 4, y + 14, x + 4, y + 6, INK, 1.2)}`;
  s += `<path d="M ${x + 6} ${y + 20} l 5 -4 l 0 8 z" fill="${INK}"/>`; // disparo térmico/magnético
  if (rcd) s += `<circle cx="${x + 13}" cy="${y + 32}" r="6" fill="#fff" stroke="${ROJO}" stroke-width="1.5"/>${linea(x + 7, y + 32, x + 19, y + 32, ROJO, 1.2)}${linea(x + 19, y + 32, x + 25, y + 32, ROJO, 1.2, 'stroke-dasharray="2 2"')}`;
  return s;
}
export function diferencial(x, y) {
  return linea(x, y, x, y + 10) + linea(x, y + 10, x + 11, y + 30) + linea(x, y + 30, x, y + 42)
    + `<rect x="${x - 10}" y="${y + 14}" width="20" height="12" rx="6" fill="#fff" stroke="${ROJO}" stroke-width="1.6"/><text x="${x}" y="${y + 24}" font-size="8" text-anchor="middle" fill="${ROJO}" font-weight="700" font-family="Arial">Δ</text>`
    + `<circle cx="${x + 21}" cy="${y + 33}" r="3" fill="none" stroke="${ROJO}" stroke-width="1.4"/>`;
}
export function interruptor(x, y) { return linea(x, y, x, y + 10) + linea(x, y + 10, x + 11, y + 30) + linea(x, y + 30, x, y + 42) + `<rect x="${x - 4}" y="${y + 6}" width="8" height="8" fill="#fff" stroke="${INK}" stroke-width="1.4"/>`; }
export function fusible(x, y) { return linea(x, y, x, y + 42) + `<rect x="${x - 5}" y="${y + 9}" width="10" height="24" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`; }
export function spd(x, y) { return linea(x, y, x, y + 14) + `<rect x="${x - 8}" y="${y + 14}" width="16" height="26" fill="#fff" stroke="${INK}" stroke-width="1.5"/><path d="M ${x} ${y + 18} l -4 8 h 8 l -4 8" fill="none" stroke="${ROJO}" stroke-width="1.4"/>` + linea(x, y + 40, x, y + 52) + tierra(x, y + 52); }
export function tierra(x, y) { return linea(x, y, x, y + 6, VERDE, 1.6) + linea(x - 9, y + 6, x + 9, y + 6, VERDE, 2) + linea(x - 6, y + 10, x + 6, y + 10, VERDE, 2) + linea(x - 3, y + 14, x + 3, y + 14, VERDE, 2); }
function contador(x, y, t = 'kWh') { return `<circle cx="${x}" cy="${y + 18}" r="16" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + linea(x, y, x, y + 2) + linea(x, y + 34, x, y + 42) + txt(x, y + 22, t, { size: 10, anchor: 'middle', bold: true }); }
export function etiqueta(x, y, lineas, { anchor = 'start' } = {}) { return lineas.map((l, i) => txt(x, y + i * 13, l, { anchor, bold: i === 0, size: i === 0 ? 11 : 10, color: i === 0 ? INK : '#44505f' })).join(''); }
export function marco(w, h, titulo, nombre, subtit) {
  return `<rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="#fff" stroke="${INK}" stroke-width="2"/>` + txt(24, 36, titulo, { size: 18, bold: true, color: AZUL }) + txt(24, 54, `${nombre}${subtit ? ' · ' + subtit : ''}`, { size: 11, color: '#44505f' });
}
export const cabecera = (w, h, s) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" data-unifilar="1" style="background:#fff">${s}</svg>`;


/** Leyenda de símbolos y líneas del unifilar (varias filas). */
function leyendaUnifilar(y0, W, { solar = false } = {}) {
  const rele = (x, y) => `<rect x="${x - 9}" y="${y + 6}" width="18" height="26" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + txt(x, y + 24, 'U>', { size: 11, anchor: 'middle', bold: true, color: ROJO }) + linea(x, y, x, y + 6) + linea(x, y + 32, x, y + 42);
  const muestra = (c, w = 2.2) => (x, y) => linea(x - 16, y + 20, x + 16, y + 20, c, w);
  const placa = (x, y) => `<rect x="${x - 16}" y="${y + 8}" width="32" height="24" fill="#e9f1fb" stroke="${AZUL}" stroke-width="1.4"/>` + linea(x - 5, y + 8, x - 5, y + 32, AZUL, 0.8) + linea(x + 6, y + 8, x + 6, y + 32, AZUL, 0.8) + linea(x - 16, y + 20, x + 16, y + 20, AZUL, 0.8);
  const inv = (x, y) => `<rect x="${x - 16}" y="${y + 6}" width="32" height="28" fill="#fdf2e0" stroke="${INK}" stroke-width="1.5"/>` + linea(x - 16, y + 34, x + 16, y + 6, INK, 1) + txt(x - 9, y + 18, '=', { size: 11, bold: true }) + txt(x + 9, y + 31, '~', { size: 11, bold: true });
  const items = [
    [magneto, ['Magnetotérmico', 'protege cada circuito']], [diferencial, ['Diferencial', 'protege a las personas']], [(x, y) => magneto(x, y, { rcd: true }), ['Magneto + diferencial', 'circuito con RCBO']],
    [(x, y) => interruptor(x, y), ['Interruptor general', 'ICP / IGA']], [fusible, ['Fusible CGP', 'caja general de protección']], [(x, y) => spd(x, y - 8), ['Protector sobretensiones', 'transitorias (SPD)']], [rele, ['Relé U>', 'sobretensión permanente']], [(x, y) => contador(x, y), ['Contador', 'medida de energía']],
    [(x, y) => tierra(x, y + 10), ['Tierra / PE', 'toma de tierra']], [(x, y) => conductores(x, y + 16, 3), ['Nº de conductores', 'marcas sobre la línea']], [muestra(INK, 3), ['Línea de potencia', 'fases y neutro']], [muestra(VERDE, 2), ['Conductor PE', 'protección (verde)']],
  ];
  if (solar) items.push([placa, ['Placas FV', 'cadena en serie']], [inv, ['Inversor', 'DC → AC']], [muestra(ROJO, 2.2), ['Cable DC +', 'rojo (negro = DC −)']]);
  const porFila = Math.max(4, Math.floor((W - 60) / 170)); let s = linea(24, y0 - 8, W - 24, y0 - 8, '#b8c4d6', 1) + txt(24, y0 + 8, 'LEYENDA', { size: 12, bold: true });
  items.forEach(([f, t], i) => { const x = 54 + (i % porFila) * 170; const y = y0 + 18 + Math.floor(i / porFila) * 62; s += `<g data-leyenda-item="1">${f(x, y)}</g>` + txt(x + 22, y + 18, t[0], { size: 10, bold: true }) + txt(x + 22, y + 31, t[1], { size: 9, color: '#44505f' }); });
  return { svg: `<g data-leyenda="unifilar">${s}</g>`, alto: 26 + Math.ceil(items.length / porFila) * 62 };
}

/** Unifilar de un cuadro eléctrico de vivienda/local. */
export function svgUnifilarCuadro(cuadro) {
  cuadro = JSON.parse(JSON.stringify(cuadro)); asignarCodigos(cuadro);
  const lista = circuitos(cuadro); const todos = cuadro.filas.flatMap((f) => f.modulos);
  const tri = todos.some((m) => trif(m) && !['inversor', 'fusible_dc', 'seccionador_dc', 'spd_dc'].includes(m.tipo));
  const gen = todos.find((m) => m.tipo === 'general'); const hayS = todos.some((m) => m.tipo === 'spd');
  const P = resumenCuadro(cuadro).total; const fases = tri ? 4 : 2; const ibTot = P ? P / (tri ? Math.sqrt(3) * 400 : 230) : 0;
  // grupos: cada diferencial con sus magnetotérmicos; los magneto_dif van sueltos
  const grupos = []; let g = null;
  for (const c of lista) { if (c.propio) { grupos.push({ dif: null, c: [c] }); g = null; } else { if (!g || g.dif !== c.dif) { g = { dif: c.dif, c: [] }; grupos.push(g); } g.c.push(c); } }
  const COLW = 124; const ncol = Math.max(1, lista.length); const W = Math.max(1180, 150 + ncol * COLW + 70);
  const lg = leyendaUnifilar(676, W); const HC = 676 + lg.alto + 40;
  const Y = { cadena: 96, bus: 262, dif: 292, sub: 356, mag: 380, fin: 560 };
  let s = marco(W, HC, 'ESQUEMA UNIFILAR', cuadro.nombre || 'Cuadro', `${tri ? 'trifásico 3N~ 400/230 V' : 'monofásico 1N~ 230 V'} · 50 Hz · esquema de distribución TT`);
  // ---- cabecera: acometida hasta el embarrado ----
  const ch = [['RED', 'Red de distribución', null], ['CGP', 'Caja general de protección', 'f'], ['LGA', 'Línea general de alimentación', 'l'], ['CONT', 'Contador', 'c'], ['DI', 'Derivación individual', 'l'], ['ICP', gen ? `Interruptor general ${gen.amp} A` : 'Interruptor general (falta)', 'i']];
  const x0 = 64; const paso = 168; const yc = Y.cadena;
  const iDI = Math.max(Number(gen?.amp) || 0, ibTot * 0.6, 25); const dimLGA = SECCIONES.find((x) => izDe(x, tri) >= iDI && x >= 10) || 10; const secDI = SECCIONES.find((x) => x >= 6 && izDe(x, tri) >= iDI) || 6;
  // línea horizontal de acometida
  s += linea(x0, yc + 18, x0 + paso * 5 + 78, yc + 18);
  ch.forEach(([id, nom, t], i) => {
    const x = x0 + i * paso;
    if (i > 0) s += linea(x - paso + 20, yc + 18, x, yc + 18);
    const giro = `rotate(-90 ${x} ${yc + 18})`;
    if (id === 'RED') s += `<circle cx="${x}" cy="${yc + 18}" r="10" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + txt(x, yc + 22, '~', { size: 14, anchor: 'middle', bold: true });
    else if (t === 'f') s += `<g transform="${giro} translate(${0} ${0})"><g transform="translate(${x - x} ${0})">${fusible(x, yc - 3)}</g></g>`;
    else if (t === 'c') s += `<circle cx="${x}" cy="${yc + 18}" r="15" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + txt(x, yc + 22, 'kWh', { size: 10, anchor: 'middle', bold: true });
    else if (t === 'i') s += `<g transform="${giro}">${interruptor(x, yc - 3)}</g>`;
    else s += conductores(x, yc + 18, fases + 0);
    s += txt(x, yc - 20, id, { size: 12, anchor: 'middle', bold: true, color: AZUL });
    const det = id === 'RED' ? [tri ? '3N~ 400/230 V' : '1N~ 230 V'] : id === 'CGP' ? [`Fusibles ${ESTAND_CGP(iDI / 1.25)} A`, 'con borna de neutro'] : id === 'LGA' ? [`${fases}×${dimLGA} mm² Cu`, 'RZ1-K (AS) 0,6/1 kV'] : id === 'CONT' ? ['Medida homologada', 'distribuidora'] : id === 'DI' ? [`${fases}×${secDI}+TT mm² Cu`, 'ES07Z1-K / H07Z1-K'] : [`${gen ? gen.polos : ''} ${gen?.amp || '?'} A`, `IB simultánea ${n1(ibTot * 0.6)} A`];
    s += etiqueta(x, yc + 54, [nom, ...det], { anchor: 'middle' });
  });
  // bajada al embarrado
  const xb = x0 + 5 * paso; const xd = xb + 78; s += linea(xd, yc + 18, xd, Y.bus - 70) + conductores(xd, Y.bus - 100, fases);
  // SPD en cabecera del cuadro
  const xBus0 = 44; const xBus1 = 150 + ncol * COLW - 30;
  s += linea(xd, Y.bus - 70, xd, Y.bus - 20) ;
  s += `<path d="M ${xd} ${Y.bus - 20} V ${Y.bus} H ${xBus1}" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
  const spdM = todos.find((m) => m.tipo === 'spd'); const releM = todos.find((m) => m.tipo === 'rele_tension');
  if (hayS) { const xs = xd; s += linea(xs, Y.bus - 46, xs + 56, Y.bus - 46) + spd(xs + 56, Y.bus - 46) + txt(xs + 74, Y.bus - 24, `SPD ${spdM?.clase || 'T2'} · transitorias`, { size: 10, bold: true }); }
  if (releM) { const xs = xd; s += linea(xs, Y.bus - 46, xs - 56, Y.bus - 46) + `<rect x="${xs - 74}" y="${Y.bus - 46}" width="36" height="30" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + txt(xs - 56, Y.bus - 26, 'U>', { size: 13, anchor: 'middle', bold: true, color: ROJO }) + linea(xs - 56, Y.bus - 16, xs - 56, Y.bus - 4, ROJO, 1.5) + txt(xs - 56, Y.bus + 22, 'Sobretensión permanente', { size: 10, anchor: 'middle', bold: true }) + txt(xs - 56, Y.bus + 35, 'relé U> + bobina del general', { size: 9, anchor: 'middle', color: '#44505f' }); }
  s += linea(xBus0, Y.bus, xd, Y.bus, INK, 3.2) + linea(xBus0, Y.bus, xBus1, Y.bus, INK, 3.2) + txt(xBus0, Y.bus - 8, `Embarrado ${tri ? 'L1·L2·L3·N' : 'F·N'} + barra de tierra (PE)`, { size: 10, color: '#44505f' });
  // ---- circuitos ----
  let col = 0; const tablaFilas = [];
  for (const gr of grupos) {
    const n = gr.c.length; const xi = 150 + col * COLW; const xf = 150 + (col + n - 1) * COLW; const xm = (xi + xf) / 2; const nombreG = gr.dif;
    let yIni = Y.bus;
    if (nombreG) {
      s += linea(xm, Y.bus, xm, Y.dif) + `<g>${diferencial(xm, Y.dif)}</g>`;
      s += etiqueta(xm + 30, Y.dif + 10, [`${nombreG.codigo || 'Dif.'} · ${nombreG.amp} A`, `${nombreG.sens || 30} mA · clase A`, `Protege ${gr.c.map((c) => c.m.codigo || '').filter(Boolean).join(', ') || n + ' circuito(s)'}`]);
      s += linea(xm, Y.dif + 42, xm, Y.sub) + (n > 1 ? linea(xi, Y.sub, xf, Y.sub, INK, 2.6) : '');
      yIni = Y.sub;
    }
    gr.c.forEach((c, k) => {
      const m = c.m; const x = 150 + (col + k) * COLW; const t = tipoCircuito(m.etiqueta); const tr = trif(m);
      const w = Number(m.potencia) || 0; const ib = w ? w / (tr ? Math.sqrt(3) * 400 : 230) : 0; const l = Number(m.longitud) || 0; const sec = Number(m.seccion) || 0;
      const cai = l && sec ? caidaPct({ i: ib || m.amp, l, s: sec, tri: tr }) : null;
      const yIniC = nombreG ? Y.sub : Y.bus;
      s += linea(x, yIniC, x, Y.mag) + magneto(x, Y.mag, { rcd: c.propio });
      s += linea(x, Y.mag + 42, x, Y.fin - 10) + conductores(x, Y.mag + 62, tr ? 4 : 2);
      const cod = m.codigo || t?.id || `C${col + k + 1}`; s += txt(x + 14, Y.mag + 12, `${cod}`, { size: 11, bold: true, color: AZUL }) + txt(x + 14, Y.mag + 24, `${m.curva || 'C'}${m.amp} A`, { size: 10, bold: true });
      if (c.propio) s += txt(x + 28, Y.mag + 46, `${m.sens || 30} mA`, { size: 9, color: ROJO });
      // cable
      const cab = sec ? `${tr ? '4' : '2'}×${sec}+TT mm²` : 'sección por definir';
      s += txt(x + 14, Y.mag + 150, cab, { size: 9, rot: -90 });
      if (l) s += txt(x + 26, Y.mag + 150, `${l} m${cai != null ? ` · ΔU ${n1(cai)} %` : ''}`, { size: 9, rot: -90, color: '#44505f' });
      // caja final
      s += `<rect x="${x - 50}" y="${Y.fin - 10}" width="100" height="74" rx="6" fill="#f3f7fc" stroke="${AZUL}" stroke-width="1.4"/>`;
      s += txt(x, Y.fin + 6, cod, { size: 12, anchor: 'middle', bold: true, color: AZUL });
      s += etiqueta(x, Y.fin + 20, [((m.etiqueta || 'Circuito').replace(/\s*C\d+.*/, '')).slice(0, 18), w ? `${w} W` : '', `IB ${n1(ib)} A`, t ? `(${t.id} ITC-BT-25)` : ''].filter(Boolean), { anchor: 'middle' }).replace(/font-weight="700"/, 'font-weight="400"');
      tablaFilas.push({ id: cod, nombre: m.etiqueta || 'Circuito', amp: m.amp, sec, w, ib, l, cai, tri: tr, dif: gr.dif ? `${gr.dif.amp} A/${gr.dif.sens || 30} mA` : c.propio ? `integrado ${m.sens || 30} mA` : '—' });
    });
    if (nombreG && n > 1) s += `<rect x="${xi - 40}" y="${Y.dif - 8}" width="${xf - xi + 80}" height="${Y.fin - Y.dif + 90}" fill="none" stroke="#b8c4d6" stroke-dasharray="5 4" rx="8"/>`;
    col += n;
  }
  // barra de PE: une el borne de tierra de cada circuito, la barra del cuadro y el electrodo (ITC-BT-18/26)
  const yPE = Y.fin + 84; const xUlt = 150 + (ncol - 1) * COLW;
  s += linea(xBus0, Y.bus + 6, xBus0, yPE, VERDE, 2.2) + linea(xBus0, yPE, xUlt, yPE, VERDE, 2.2);
  for (let k = 0; k < ncol; k++) { const x = 150 + k * COLW; s += linea(x, Y.fin + 64, x, yPE, VERDE, 1.4) + `<circle cx="${x}" cy="${yPE}" r="2.6" fill="${VERDE}"/>`; }
  s += txt(xBus0 + 8, yPE - 6, 'Barra de PE (conductor de protección de cada circuito)', { size: 9, color: VERDE, bold: true });
  s += linea(xBus0, Y.bus + 70, 24, Y.bus + 70, VERDE, 2) + tierra(24, Y.bus + 70) + txt(52, Y.bus + 106, 'Toma de tierra', { size: 9, color: VERDE, bold: true }) + txt(52, Y.bus + 118, 'RT ≤ 37 Ω', { size: 9, color: '#44505f' });
  if (hayS) s += txt(xd + 74, Y.bus - 12, 'protegido por su propio magnetotérmico (C 20–25 A) y a PE', { size: 9, color: '#44505f' });
  s += lg.svg;
  s += txt(W - 24, HC - 12, 'Esquema generado a partir de los datos introducidos · orientativo, no sustituye al proyecto o memoria técnica de diseño firmada.', { size: 9, anchor: 'end', color: '#6a7686' });
  return { svg: cabecera(W, HC, s), tabla: tablaFilas };
}
const ESTAND_CGP = (ib) => [40, 63, 80, 100, 125, 160, 200, 250].find((a) => a >= Math.max(ib * 1.25, 40)) || 250;

/** Unifilar de la instalación solar: cadenas → protecciones DC → inversor → protecciones AC → red. */
export function svgUnifilarSolar(cuadro) {
  const solar = cuadro.solar; const sim = normalizarSim(solar.sim); const d = dimensionadoSolar(solar, sim);
  const cad = solar.cadenas; const n = cad.length; const colStr = 96; const H = Math.max(640, 300 + n * 0);
  const W = 1500; const lgS = leyendaUnifilar(600, 1500, { solar: true }); const HS = 600 + lgS.alto + 40; const xs = 90; const yIni = 130; const sep = Math.min(110, Math.max(70, 360 / Math.max(1, n)));
  const yMid = yIni + ((n - 1) * sep) / 2 + 20; const tri = d.tri; const fases = tri ? 4 : 2;
  let s = marco(W, HS, 'ESQUEMA UNIFILAR — INSTALACIÓN FOTOVOLTAICA', cuadro.nombre, `${d.N} placas · ${n1(d.kwp)} kWp · inversor ${d.kw} kW ${tri ? 'trifásico' : 'monofásico'} · conectada a red`);
  const xFus = 330; const xBus = 470; const xSec = 560; const xSpdDc = 660; const xInv = 790; const xMag = 1000; const xDif = 1085; const xSpdAc = 1170; const xCnt = 1260; const xRed = 1390;
  // cadenas
  cad.forEach((c, i) => {
    const y = yIni + i * sep;
    s += `<rect x="${xs}" y="${y}" width="150" height="46" fill="#e9f1fb" stroke="${AZUL}" stroke-width="1.6" rx="3"/>`;
    for (let k = 1; k < 5; k++) s += linea(xs + k * 30, y, xs + k * 30, y + 46, AZUL, 0.8);
    s += linea(xs, y + 23, xs + 150, y + 23, AZUL, 0.8);
    s += txt(xs + 75, y - 6, `Cadena ${i + 1}: ${c.paneles} × ${c.wp || sim.panel.wp} Wp`, { size: 11, anchor: 'middle', bold: true });
    s += txt(xs + 75, y + 62, `Voc ${n1(sim.panel.voc * c.paneles)} V · Isc ${n1(sim.panel.isc)} A`, { size: 9, anchor: 'middle', color: '#44505f' });
    s += `<path d="M ${xs + 150} ${y + 14} H ${xFus - 10}" stroke="${ROJO}" stroke-width="1.8" fill="none"/><path d="M ${xs + 150} ${y + 32} H ${xFus - 10}" stroke="#111" stroke-width="1.8" fill="none"/>`;
    s += txt(xs + 160, y + 10, '+', { size: 11, bold: true, color: ROJO }) + txt(xs + 160, y + 46, '−', { size: 12, bold: true });
    // fusible de cadena (horizontal)
    s += `<rect x="${xFus - 10}" y="${y + 6}" width="34" height="14" fill="#fff" stroke="${INK}" stroke-width="1.5"/><rect x="${xFus - 10}" y="${y + 26}" width="34" height="14" fill="#fff" stroke="${INK}" stroke-width="1.5"/>`;
    s += linea(xFus + 24, y + 13, xBus - 4 + i * 0, y + 13, ROJO, 1.8) + linea(xFus + 24, y + 33, xBus + 12, y + 33, '#111', 1.8);
    s += txt(xFus + 7, y + 56, 'gPV ' + Math.max(10, Math.ceil(sim.panel.isc * 1.25)) + ' A', { size: 9, anchor: 'middle' });
  });
  // cable de cadena (etiqueta)
  s += txt(xs + 235, yIni - 24, `Cable solar H1Z2Z2-K 1×${d.secDc} mm² · caída ${n1(d.caidaDc)} %`, { size: 10, bold: true });
  // barras + y -
  const yTop = yIni + 13; const yBot = yIni + (n - 1) * sep + 33;
  s += linea(xBus, yTop, xBus, yMid - 6, ROJO, 3) + linea(xBus + 12, yBot, xBus + 12, yMid + 8, '#111', 3);
  s += linea(xBus, yMid - 6, xSec, yMid - 6, ROJO, 2.2) + linea(xBus + 12, yMid + 8, xSec, yMid + 8, '#111', 2.2);
  s += linea(xBus, yTop, xBus, yIni - 2 + 13, ROJO, 3);
  // seccionador DC
  s += `<g transform="rotate(-90 ${xSec + 20} ${yMid})">${interruptor(xSec + 20, yMid - 15)}</g>` + txt(xSec + 20, yMid - 40, 'Seccionador DC', { size: 11, anchor: 'middle', bold: true, color: AZUL }) + txt(xSec + 20, yMid + 52, `${n > 1 ? '4P' : '2P'} 1000 V CC · ${Math.max(32, Math.ceil(d.iDcMin * Math.max(1, d.porMppt)))} A`, { size: 9, anchor: 'middle', color: '#44505f' });
  s += linea(xSec + 40, yMid - 6, xInv - 10, yMid - 6, ROJO, 2.2) + linea(xSec + 40, yMid + 8, xInv - 10, yMid + 8, '#111', 2.2);
  // SPD DC
  s += linea(xSpdDc, yMid - 6, xSpdDc, yMid - 6) + `<g transform="translate(0 ${yMid + 8 - 0})">${spd(xSpdDc, 0)}</g>` + txt(xSpdDc + 14, yMid + 58, 'SPD tipo 2 DC', { size: 10, bold: true });
  // inversor
  s += `<rect x="${xInv - 10}" y="${yMid - 66}" width="150" height="148" rx="4" fill="#fdf2e0" stroke="${INK}" stroke-width="2"/>` + linea(xInv - 10, yMid + 82 - 148 + 148, xInv + 140, yMid - 66, INK, 1.4) + txt(xInv + 20, yMid - 42, '=', { size: 22, bold: true }) + txt(xInv + 106, yMid + 62, '~', { size: 22, bold: true });
  s += txt(xInv + 65, yMid - 74, `INVERSOR ${d.kw} kW`, { size: 12, anchor: 'middle', bold: true, color: AZUL }) + etiqueta(xInv + 65, yMid + 102, [`${tri ? 'Trifásico' : 'Monofásico'} · ${d.sim.inversor.nmppt} MPPT`, `Rango MPPT ${d.sim.inversor.mpptMin}–${d.sim.inversor.mpptMax} V`, `η ${Math.round(d.sim.inversor.eta * 100)} %`], { anchor: 'middle' });
  // salida AC
  const yac = yMid;
  s += linea(xInv + 140, yac, xCnt - 16, yac, INK, 2.2) + conductores(xInv + 190, yac, fases);
  s += txt(xInv + 150, yac + 28, `Cable AC ${fases}×${d.secAc} mm² Cu + TT`, { size: 10, bold: true }) + txt(xInv + 150, yac + 41, `${n1(d.iAc)} A · caída ${n1(d.caidaAc)} %`, { size: 10, color: '#44505f' });
  const mag = cuadro.filas.flatMap((f) => f.modulos).find((m) => m.tipo === 'magneto'); const dif = cuadro.filas.flatMap((f) => f.modulos).find((m) => m.tipo === 'diferencial');
  const sym = (fn, x, t1, t2, t3) => `<g transform="rotate(-90 ${x} ${yac})">${fn(x, yac - 21)}</g>` + etiqueta(x, yac - 60, [t1, t2, t3].filter(Boolean), { anchor: 'middle' });
  s += sym(magneto, xMag, 'Magnetotérmico', mag ? `${mag.polos} ${mag.curva || 'C'}${mag.amp} A` : '', '');
  s += sym(diferencial, xDif, 'Diferencial', dif ? `${dif.polos} ${dif.amp} A` : '', `${dif?.sens || 30} mA clase A`);
  // SPD AC
  s += linea(xSpdAc, yac, xSpdAc, yac + 8) + `<g>${spd(xSpdAc, yac + 8)}</g>` + txt(xSpdAc + 14, yac + 60, 'SPD tipo 2 AC', { size: 10, bold: true });
  // contador bidireccional
  s += `<circle cx="${xCnt}" cy="${yac}" r="18" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` + txt(xCnt, yac + 4, '⇄ kWh', { size: 10, anchor: 'middle', bold: true }) + etiqueta(xCnt, yac - 40, ['Contador', 'bidireccional'], { anchor: 'middle' });
  s += linea(xCnt + 18, yac, xRed - 20, yac, INK, 2.2) + `<circle cx="${xRed}" cy="${yac}" r="18" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` + txt(xRed, yac + 6, '~', { size: 18, anchor: 'middle', bold: true }) + etiqueta(xRed, yac - 40, ['Red / cuadro', 'general'], { anchor: 'middle' });
  // tierra común
  const yt = yac + 150; s += linea(xSec - 20, yt, xRed, yt, VERDE, 2) + linea(xSpdDc, yMid + 66, xSpdDc, yt, VERDE, 1.5) + linea(xInv + 138, yMid + 82, xInv + 138, yt, VERDE, 1.5) + linea(xSpdAc, yac + 60, xSpdAc, yt, VERDE, 1.5) + tierra(xSec + 100, yt) + txt(xSec + 120, yt + 22, 'Tierra común: carcasas, estructura de placas y SPD (equipotencialidad)', { size: 10, color: VERDE, bold: true });
  // tabla de cálculo
  const yT = 450; s += `<line x1="24" y1="${yT - 14}" x2="${W - 24}" y2="${yT - 14}" stroke="#b8c4d6"/>` + txt(24, yT + 2, 'Cálculos de dimensionado (UNE-HD 60364-7-712, ITC-BT-40)', { size: 12, bold: true });
  const filas = [
    [`Tensión máx. cadena en frío (${d.sim.tmin} °C)`, `${Math.round(d.vocFrio)} V ≤ ${d.sim.inversor.vmax} V`], [`Tensión en caliente (70 °C)`, `${Math.round(d.vmpCal)} V ≥ ${d.sim.inversor.mpptMin} V`], ['Corriente por MPPT', `${n1(d.porMppt * d.sim.panel.isc)} A ≤ ${d.sim.inversor.imax} A`],
    ['Cable de cadena (1,25·Isc)', `${d.secDc} mm² · ${n1(d.iDcMin)} A · ΔU ${n1(d.caidaDc)} %`], ['Cable de salida AC (1,25·In)', `${d.secAc} mm² · ${n1(d.iAc)} A · ΔU ${n1(d.caidaAc)} %`], ['Relación placas/inversor', `${n1(d.ratio)} (${n1(d.kwp)} kWp / ${d.kw} kW)`]];
  filas.forEach(([a, b], i) => { const x = 24 + (i % 3) * 480; const y = yT + 22 + Math.floor(i / 3) * 34; s += txt(x, y, a, { size: 10, color: '#44505f' }) + txt(x, y + 14, b, { size: 11, bold: true }); });
  s += txt(W - 24, yac + 188, 'Conexión a la red interior: aguas abajo del general, protegida por magnetotérmico + diferencial (ITC-BT-40, RD 244/2019)', { size: 9, color: '#44505f', anchor: 'end' });
  s += lgS.svg;
  s += txt(W - 24, HS - 12, 'Esquema generado a partir de los datos introducidos · orientativo, no sustituye al proyecto o memoria técnica de diseño firmada.', { size: 9, anchor: 'end', color: '#6a7686' });
  return { svg: cabecera(W, HS, s), tabla: filas };
}

/** Todos los unifilares del cuadro: el eléctrico (si hay circuitos) y el solar (si hay instalación). */
export function svgUnifilar(cuadro) { return cuadro.solar ? svgUnifilarSolar(cuadro).svg : svgUnifilarCuadro(cuadro).svg; }
