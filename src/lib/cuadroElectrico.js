// «Cuadro eléctrico»: dibujo realista de cuadros (carril DIN, módulos, bornes, cables de colores por fase),
// con la parte solar (protecciones de continua, inversor, contador bidireccional). Todo se calcula aquí, sin
// internet: el dibujo sale como SVG, se exporta a DXF (para CADCraft o cualquier CAD) y la IA es opcional.
//
// Los módulos se dibujan con aspecto genérico (sin logotipos de fabricantes).

export const U = 44;          // ancho de una unidad (un polo / 17,5 mm) en el dibujo
export const ALTO = 236;      // alto de un módulo
export const ZONA = 230;      // espacio de cables sobre cada fila
export const MM_POR_U = 17.5; // para el DXF: 1 unidad = 17,5 mm reales
export const U_POR_FILA = 24; // módulos por fila de un carril típico

export const COLOR_FASE = { L1: '#8d9399', L2: '#111111', L3: '#e3262e', N: '#1d6fd6', PE: '#2e9c40', '+': '#e3262e', '-': '#111111' };
const ACI = { L1: 8, L2: 7, L3: 1, N: 5, PE: 3, '+': 1, '-': 7 };

export const TIPOS = {
  general:       { nombre: 'Interruptor general', polos: ['2P', '4P'], defecto: { polos: '4P', amp: 40 }, grupo: 'proteccion' },
  magneto:       { nombre: 'Magnetotérmico', polos: ['1P', '1P+N', '2P', '3P', '4P'], defecto: { polos: '1P+N', amp: 16, curva: 'C' }, grupo: 'proteccion' },
  diferencial:   { nombre: 'Diferencial', polos: ['2P', '4P'], defecto: { polos: '2P', amp: 40, sens: 30 }, grupo: 'proteccion' },
  magneto_dif:   { nombre: 'Magnetotérmico + diferencial', polos: ['1P+N', '3P+N'], defecto: { polos: '1P+N', amp: 16, curva: 'C', sens: 30 }, grupo: 'proteccion' },
  contactor:     { nombre: 'Contactor', polos: ['2P', '4P'], defecto: { polos: '2P', amp: 20 }, grupo: 'maniobra' },
  spd:           { nombre: 'Protector sobretensiones transitorias (SPD)', polos: ['1P+N', '3P+N'], defecto: { polos: '1P+N', clase: 'T2' }, grupo: 'proteccion' },
  rele_tension:  { nombre: 'Protector sobretensiones permanentes (relé)', polos: ['1P+N'], defecto: { polos: '1P+N', amp: 63 }, grupo: 'proteccion' },
  contador:      { nombre: 'Contador de energía', polos: ['1P+N', '3P+N'], defecto: { polos: '1P+N' }, grupo: 'medida' },
  reloj:         { nombre: 'Reloj programador', polos: ['1P+N'], defecto: { polos: '1P+N', amp: 16 }, grupo: 'maniobra' },
  borna:         { nombre: 'Bloque de distribución', polos: ['4P'], defecto: { polos: '4P', amp: 125 }, grupo: 'distribucion' },
  fusible_dc:    { nombre: 'Portafusibles DC (solar)', polos: ['2P'], defecto: { polos: '2P', amp: 15, tension: 1000 }, grupo: 'solar' },
  seccionador_dc:{ nombre: 'Seccionador DC (solar)', polos: ['2P', '4P'], defecto: { polos: '2P', amp: 32, tension: 1000 }, grupo: 'solar' },
  spd_dc:        { nombre: 'Protector sobretensiones DC', polos: ['2P'], defecto: { polos: '2P', tension: 1000 }, grupo: 'solar' },
  inversor:      { nombre: 'Inversor solar', polos: ['4P'], defecto: { polos: '4P', kw: 5 }, grupo: 'solar' },
  contador_bidi: { nombre: 'Contador bidireccional', polos: ['1P+N', '3P+N'], defecto: { polos: '1P+N' }, grupo: 'solar' },
  // Mando y control de instalaciones de frío, clima y fuerza
  seccionador:   { nombre: 'Interruptor-seccionador', polos: ['2P', '3P', '4P'], defecto: { polos: '3P', amp: 63 }, grupo: 'proteccion' },
  fusible:       { nombre: 'Portafusibles', polos: ['1P', '1P+N', '3P', '3P+N'], defecto: { polos: '3P', amp: 25 }, grupo: 'proteccion' },
  guardamotor:   { nombre: 'Guardamotor', polos: ['3P'], defecto: { polos: '3P', amp: 10 }, grupo: 'maniobra' },
  rele_termico:  { nombre: 'Relé térmico', polos: ['3P'], defecto: { polos: '3P', amp: 10 }, grupo: 'maniobra' },
  arrancador:    { nombre: 'Arrancador suave / variador', polos: ['3P'], defecto: { polos: '3P', amp: 25 }, grupo: 'maniobra' },
  rele_aux:      { nombre: 'Relé auxiliar / temporizador', polos: ['1P+N'], defecto: { polos: '1P+N', amp: 10 }, grupo: 'control' },
  fuente:        { nombre: 'Fuente de alimentación 24 V', polos: ['1P+N'], defecto: { polos: '1P+N', amp: 5 }, grupo: 'control' },
  controlador:   { nombre: 'Controlador / termostato digital / PLC', polos: ['1P+N'], defecto: { polos: '1P+N' }, grupo: 'control' },
  sonda:         { nombre: 'Sonda / sensor / presostato', polos: ['1P+N'], defecto: { polos: '1P+N' }, grupo: 'control' },
};
const UNIDADES_FIJAS = { rele_tension: 3, contador: 4, reloj: 2, borna: 7, inversor: 8, contador_bidi: 4, controlador: 4, sonda: 2, fuente: 3, rele_aux: 2, arrancador: 4, guardamotor: 3, rele_termico: 3 };

/** Terminales de un módulo según sus polos: nombre de cada columna (L1, L2, L3, N, + y -). */
export function terminales(m) {
  const p = String(m.polos || TIPOS[m.tipo]?.defecto?.polos || '1P+N').toUpperCase();
  const dc = /_dc$/.test(m.tipo);
  if (dc) return p === '4P' ? ['+', '-', '+', '-'] : ['+', '-'];
  if (m.tipo === 'inversor') return ['L1', 'L2', 'L3', 'N'];
  if (p === '1P') return [m.fase || 'L1'];
  if (p === '1P+N' || p === '2P') return [m.fase || 'L1', 'N'];
  if (p === '3P') return ['L1', 'L2', 'L3'];
  return ['L1', 'L2', 'L3', 'N'];
}
export const unidadesDe = (m) => UNIDADES_FIJAS[m.tipo] || terminales(m).length;

let _id = 0;
const nuevoId = () => `m${Date.now().toString(36)}${(++_id).toString(36)}`;

export function nuevoModulo(tipo, extra = {}) {
  const t = TIPOS[tipo];
  if (!t) throw new Error(`Tipo de módulo desconocido: ${tipo}`);
  return { id: nuevoId(), tipo, ...t.defecto, etiqueta: '', ...extra };
}
export const nuevaFila = (nombre = '', modulos = []) => ({ id: nuevoId(), nombre, modulos });
export const nuevoCuadro = (nombre = 'Cuadro') => ({ nombre, tension: '230/400V', filas: [nuevaFila('Fila 1')] });

const limpio = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const recorta = (t, n) => (String(t).length > n ? String(t).slice(0, Math.max(1, n - 1)) + '…' : String(t));

// ── Dibujo ──────────────────────────────────────────────────────────────────
function tornillo(cx, cy) {
  // Borne de caja con tornillo: aro de plástico oscuro, cuerpo metálico con degradado, ranura en cruz y brillo.
  let t = `<circle cx="${cx}" cy="${cy + 1.5}" r="14" fill="#000" opacity="0.18"/>`;
  t += `<circle cx="${cx}" cy="${cy}" r="13.5" fill="url(#gAro)" stroke="#1d1f22" stroke-width="1.5"/>`;
  t += `<circle cx="${cx}" cy="${cy}" r="9.5" fill="url(#gMetal)" stroke="#5b6168" stroke-width="1"/>`;
  for (let a = 0; a < 4; a++) { const r = a * Math.PI / 4; t += `<line x1="${(cx - 7 * Math.cos(r)).toFixed(1)}" y1="${(cy - 7 * Math.sin(r)).toFixed(1)}" x2="${(cx + 7 * Math.cos(r)).toFixed(1)}" y2="${(cy + 7 * Math.sin(r)).toFixed(1)}" stroke="#2a2d31" stroke-width="2.2" stroke-linecap="round"/>`; }
  t += `<ellipse cx="${cx - 3}" cy="${cy - 4}" rx="4" ry="2.2" fill="#fff" opacity="0.55"/>`;
  return t;
}

/** Degradados, brillos y sombras compartidos por todo el dibujo (le dan volumen: no son iconos planos). */
const DEFS_REALISTAS = `<defs>
<linearGradient id="gCuerpo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4e7ea"/><stop offset="0.12" stop-color="#fbfbfc"/><stop offset="0.88" stop-color="#f6f7f8"/><stop offset="1" stop-color="#d5d9dd"/></linearGradient>
<linearGradient id="gCuerpoV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#9aa1a8" stop-opacity="0.35"/></linearGradient>
<linearGradient id="gAsa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa8ff"/><stop offset="0.45" stop-color="#2f6fe0"/><stop offset="1" stop-color="#13409a"/></linearGradient>
<linearGradient id="gAsaBase" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f3a8f"/><stop offset="0.5" stop-color="#2b6ad9"/><stop offset="1" stop-color="#0f3a8f"/></linearGradient>
<linearGradient id="gNaranja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb04f"/><stop offset="1" stop-color="#d9731a"/></linearGradient>
<linearGradient id="gAmarillo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0ae00"/><stop offset="0.5" stop-color="#ffe14d"/><stop offset="1" stop-color="#d9a400"/></linearGradient>
<linearGradient id="gNegro" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0b0c"/><stop offset="0.5" stop-color="#3c3f44"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient>
<linearGradient id="gPantalla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3036"/><stop offset="1" stop-color="#0c0e10"/></linearGradient>
<linearGradient id="gCarril" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f3"/><stop offset="0.5" stop-color="#b4bbc2"/><stop offset="1" stop-color="#e3e7ea"/></linearGradient>
<linearGradient id="gVerde" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4ec26a"/><stop offset="1" stop-color="#1f7a35"/></linearGradient>
<radialGradient id="gMetal" cx="0.38" cy="0.35" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#c3c9cf"/><stop offset="1" stop-color="#7b838b"/></radialGradient>
<radialGradient id="gAro" cx="0.5" cy="0.5" r="0.6"><stop offset="0.6" stop-color="#4a4f55"/><stop offset="1" stop-color="#17191c"/></radialGradient>
<filter id="fSombra" x="-10%" y="-10%" width="125%" height="125%"><feDropShadow dx="3" dy="5" stdDeviation="4" flood-color="#000" flood-opacity="0.35"/></filter>
</defs>`;

function numerosTerminales(ts) {
  const arriba = []; const abajo = [];
  ts.forEach((t, i) => {
    if (t === 'N') { arriba.push('N'); abajo.push('N'); } else { arriba.push(String(1 + 2 * i)); abajo.push(String(2 + 2 * i)); }
  });
  return { arriba, abajo };
}

function svgModulo(m, x, y) {
  const ts = terminales(m); const u = unidadesDe(m); const w = u * U;
  const esRcd = m.tipo === 'diferencial' || m.tipo === 'magneto_dif';
  const dc = /_dc$/.test(m.tipo);
  let s = `<g data-modulo="${limpio(m.id)}" data-tipo="${m.tipo}">`;
  if (m.tipo === 'borna') {
    s += `<g filter="url(#fSombra)"><rect x="${x}" y="${y}" width="${w}" height="${ALTO}" rx="4" fill="url(#gVerde)" stroke="#14532d" stroke-width="2"/></g>`;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) s += `<rect x="${x + 10 + j * ((w - 20) / 7)}" y="${y + 20 + i * 52}" width="${(w - 20) / 7 - 8}" height="40" fill="#14602a" stroke="#0b3d1a"/>`;
    s += `<text x="${x + w / 2}" y="${y + ALTO / 2}" text-anchor="middle" font-size="16" font-weight="700" fill="#fff">${limpio(m.etiqueta || 'DISTRIBUCIÓN')} ${m.amp || ''}A</text></g>`;
    return s;
  }
  s += `<g filter="url(#fSombra)"><rect x="${x}" y="${y}" width="${w}" height="${ALTO}" rx="3" fill="url(#gCuerpo)" stroke="#8d949b" stroke-width="1.2"/></g>`;
  s += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${ALTO - 2}" rx="3" fill="url(#gCuerpoV)"/>`;
  s += `<line x1="${x + 2}" y1="${y + 58}" x2="${x + w - 2}" y2="${y + 58}" stroke="#aeb4ba" stroke-width="0.8"/><line x1="${x + 2}" y1="${y + ALTO - 62}" x2="${x + w - 2}" y2="${y + ALTO - 62}" stroke="#aeb4ba" stroke-width="0.8"/>`;
  for (let i = 1; i < u; i++) s += `<line x1="${x + i * U}" y1="${y + 3}" x2="${x + i * U}" y2="${y + ALTO - 3}" stroke="#c4c9ce" stroke-width="0.8"/>`;
  // tornillos y numeración
  const { arriba, abajo } = numerosTerminales(ts);
  const cols = m.tipo === 'inversor' ? 4 : ts.length;
  const cw = w / cols;
  for (let i = 0; i < cols; i++) {
    const cx = x + cw * i + cw / 2;
    s += tornillo(cx, y + 24) + tornillo(cx, y + ALTO - 24);
    s += `<text x="${cx}" y="${y + 52}" text-anchor="middle" font-size="14" fill="#111">${limpio(dc ? ts[i] : arriba[i])}</text>`;
    s += `<text x="${cx}" y="${y + ALTO - 44}" text-anchor="middle" font-size="14" fill="#111">${limpio(dc ? ts[i] : abajo[i])}</text>`;
  }
  // etiqueta naranja del circuito
  const et = m.codigo || m.etiqueta || '';
  if (et) {
    s += `<rect x="${x + 3}" y="${y + 56}" width="${w - 6}" height="15" rx="2" fill="url(#gNaranja)" stroke="#b45f10" stroke-width="0.6"/>`;
    s += `<text x="${x + w / 2}" y="${y + 68}" text-anchor="middle" font-size="${w > 90 ? 11 : 9}" font-weight="700" fill="#fff">${limpio(recorta(et.toUpperCase(), Math.max(4, Math.floor(w / 8.2))))}</text>`;
  }
  if (m.tipo === 'rele_tension') {
    s += `<rect x="${x + 6}" y="${y + 80}" width="${w - 12}" height="52" rx="4" fill="url(#gPantalla)" stroke="#000"/><rect x="${x + 9}" y="${y + 83}" width="${w - 18}" height="10" rx="3" fill="#fff" opacity="0.12"/><text x="${x + w / 2}" y="${y + 120}" text-anchor="middle" font-size="34" font-weight="700" fill="#ff2a2a" font-family="monospace">230</text>`;
    for (let i = 0; i < 3; i++) s += `<circle cx="${x + 24 + i * ((w - 48) / 2)}" cy="${y + 160}" r="11" fill="#222" stroke="#000"/>`;
  } else if (m.tipo === 'contador' || m.tipo === 'contador_bidi') {
    s += `<rect x="${x + 8}" y="${y + 84}" width="${w - 16}" height="60" rx="4" fill="url(#gPantalla)" stroke="#000"/><rect x="${x + 11}" y="${y + 87}" width="${w - 22}" height="9" rx="3" fill="#fff" opacity="0.14"/><text x="${x + w / 2}" y="${y + 123}" text-anchor="middle" font-size="22" fill="#9be7ff" font-family="monospace">kWh</text>`;
    s += `<text x="${x + w / 2}" y="${y + 170}" text-anchor="middle" font-size="12" fill="#111">${m.tipo === 'contador_bidi' ? 'BIDIRECCIONAL' : 'CONTADOR'}</text>`;
  } else if (m.tipo === 'reloj') {
    s += `<circle cx="${x + w / 2}" cy="${y + 120}" r="${Math.min(30, w / 2 - 6)}" fill="#f4f4f4" stroke="#111" stroke-width="2"/><line x1="${x + w / 2}" y1="${y + 120}" x2="${x + w / 2}" y2="${y + 98}" stroke="#111" stroke-width="2"/><line x1="${x + w / 2}" y1="${y + 120}" x2="${x + w / 2 + 14}" y2="${y + 126}" stroke="#111" stroke-width="2"/>`;
  } else if (m.tipo === 'inversor') {
    s += `<rect x="${x + 10}" y="${y + 80}" width="${w - 20}" height="110" rx="6" fill="#e8f1fb" stroke="#1d6fd6" stroke-width="2"/><text x="${x + w / 2}" y="${y + 125}" text-anchor="middle" font-size="18" font-weight="700" fill="#0b4a99">INVERSOR</text><text x="${x + w / 2}" y="${y + 150}" text-anchor="middle" font-size="16" fill="#0b4a99">${limpio(m.kw || '')} kW</text>`;
  } else if (m.tipo === 'spd' || m.tipo === 'spd_dc') {
    s += `<rect x="${x + 8}" y="${y + 90}" width="${w - 16}" height="70" fill="#fff3cd" stroke="#b58900" stroke-width="1.5"/><text x="${x + w / 2}" y="${y + 132}" text-anchor="middle" font-size="22" font-weight="700" fill="#b58900">⚡</text>`;
    s += `<text x="${x + w / 2}" y="${y + 178}" text-anchor="middle" font-size="12" fill="#111">${m.tipo === 'spd_dc' ? 'SPD DC' : 'SPD ' + (m.clase || 'T2')}${m.tension ? ' ' + m.tension + 'V' : ''}</text>`;
  } else {
    // magnetotérmico / diferencial / general / contactor / portafusibles / seccionador
    const rotulo = m.tipo === 'fusible_dc' ? `${m.amp || ''}A gPV` : m.tipo === 'diferencial' ? `${m.amp || ''}A ${m.sens || 30}mA` : (['contactor', 'general', 'seccionador_dc', 'seccionador', 'fusible', 'guardamotor', 'rele_termico', 'arrancador', 'rele_aux', 'fuente'].includes(m.tipo)) ? `${m.amp || ''}A` : m.tipo === 'controlador' || m.tipo === 'sonda' ? (m.marca || '').slice(0, 6) : `${m.curva || ''}${m.amp || ''}`;
    s += `<text x="${x + 6}" y="${y + 92}" font-size="${w > 70 ? 17 : 14}" font-weight="700" fill="#111">${limpio(rotulo)}</text>`;
    s += `<text x="${x + 6}" y="${y + 108}" font-size="9" fill="#444">${limpio(dc ? `DC ${m.tension || 1000}V` : '230/400V~ 50Hz')}</text>`;
    if (esRcd) {
      s += `<circle cx="${x + w - 20}" cy="${y + 84}" r="10" fill="url(#gNaranja)" stroke="#a45a10"/><ellipse cx="${x + w - 23}" cy="${y + 80}" rx="4" ry="2.5" fill="#fff" opacity="0.5"/><text x="${x + w - 20}" y="${y + 88}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">T</text>`;
      s += `<rect x="${x + 8}" y="${y + 112}" width="10" height="8" fill="#2fb344"/>`;
    }
    // manetas azules
    const asas = m.tipo === 'contactor' ? 1 : (m.tipo === 'diferencial' || m.tipo === 'magneto_dif' ? 1 : Math.max(1, Math.floor(u / 1)));
    const anchoAsa = m.tipo === 'diferencial' || m.tipo === 'magneto_dif' || m.tipo === 'contactor' ? (u > 2 ? 2 : u) * U - 16 : U - 14;
    for (let i = 0; i < asas; i++) {
      const ax = m.tipo === 'diferencial' || m.tipo === 'magneto_dif' || m.tipo === 'contactor' ? x + 8 : x + 7 + i * U;
      s += `<rect x="${ax - 2}" y="${y + 138}" width="${anchoAsa + 4}" height="52" rx="3" fill="#0b1f4d" opacity="0.28"/>`;
      s += `<rect x="${ax}" y="${y + 140}" width="${anchoAsa}" height="22" rx="2" fill="url(#gAsaBase)" stroke="#0a2c6b" stroke-width="1.5"/><rect x="${ax + 3}" y="${y + 160}" width="${anchoAsa - 6}" height="28" rx="3" fill="url(#gAsa)" stroke="#0a2c6b" stroke-width="1.5"/><rect x="${ax + 6}" y="${y + 163}" width="${Math.max(2, anchoAsa - 12)}" height="4" rx="2" fill="#fff" opacity="0.45"/>`;
    }
    s += `<text x="${x + 8}" y="${y + 134}" font-size="9" font-weight="700" fill="#1f5fc7">O-OFF</text>`;
  }
  return s + '</g>';
}

export const SW = 164;          // ancho del cuadro de información de salida
export const CARD_H = 62;       // alto del cuadro de información
export const PASO_N = 70;       // separación entre niveles de cuadros de información
export const SALIDA_TOP = 96;   // distancia entre el módulo y el primer nivel de cuadros

/** Reparte los cuadros de información de salida en niveles para que no se pisen entre sí ni con las líneas. */
function colocarSalidas(mods) {
  // El cuadro de cada módulo nace en su línea y se extiende hacia la derecha; de derecha a izquierda cada uno baja un nivel
  // más que los que quedan bajo él, así ninguna línea atraviesa un cuadro y ningún cuadro pisa a otro.
  const lista = mods.filter((q) => q.m.tipo !== 'borna'); let max = 0;
  for (let i = lista.length - 1; i >= 0; i--) {
    const q = lista[i]; const cx = q.x + (q.u * U) / 2; let nv = 0;
    for (let j = i + 1; j < lista.length; j++) { const cj = lista[j].x + (lista[j].u * U) / 2; if (cj <= cx - 8 + SW + 10) nv = Math.max(nv, lista[j].nivel + 1); }
    q.nivel = nv; q.cx = cx; q.cardX = cx - 8; max = Math.max(max, nv);
  }
  return max;
}

/** Posición de cada fila y de cada módulo (en unidades de dibujo). */
export function disposicion(cuadro) {
  const filas = []; let y = ZONA;
  for (const f of cuadro.filas) {
    let x = 0; const mods = [];
    for (const m of f.modulos) { const u = unidadesDe(m); mods.push({ m, x, u }); x += u * U; }
    const niv = colocarSalidas(mods); const salida = SALIDA_TOP + niv * PASO_N + CARD_H + 40;
    filas.push({ f, y, ancho: x, mods, salida }); y += ALTO + salida + ZONA;
  }
  return { filas, alto: y };
}

const yRail = (fila, t) => fila.y - ({ L1: 150, L2: 136, L3: 122, N: 108, PE: 94, '+': 150, '-': 136 }[t] ?? 110);

/** Un cable con relieve (sombra, funda, color y brillo). */
function trazoCable(d, c, grueso = 6) {
  return `<path d="${d}" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="${grueso + 3}" stroke-linecap="round" stroke-linejoin="round" transform="translate(2,3)"/>`
    + `<path d="${d}" fill="none" stroke="#0b0b0b" stroke-opacity="0.55" stroke-width="${grueso + 2}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${grueso}" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="0.38" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1.4,0)"/>`;
}
const nudo = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#d9a400" stroke="#4a3500" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2" fill="#4a3500"/>`;

function x0Etiqueta() { return 4; }
function svgCables(fila, idx, todas) {
  let s = '';
  const colorDe = (t) => COLOR_FASE[t] || '#444';
  const usados = new Map();
  const gen = idx === 0 ? fila.mods.find((q) => q.m.tipo === 'general') : null; // el general recibe la acometida del contador y alimenta las barras
  const yTop = fila.y - ZONA + 40;
  for (const { m, x, u } of fila.mods) {
    if (m.tipo === 'borna') continue;
    const ts = terminales(m); const cw = (u * U) / (m.tipo === 'inversor' ? 4 : ts.length);
    const esGen = gen && m === gen.m;
    ts.forEach((t, i) => {
      if (u !== ts.length && m.tipo !== 'inversor') return;
      const cx = x + cw * i + cw / 2; const yr = yRail(fila, t); const c = colorDe(t);
      const yt = fila.y + 24 - 13;
      const trazo = esGen ? `M${cx} ${yt - 22} V${yTop + 4}` : `M${cx} ${yt - 22} V${yr + 14} Q${cx} ${yr} ${cx - 14} ${yr}`;
      s += trazoCable(trazo, c);
      s += `<rect x="${cx - 8}" y="${yt - 24}" width="16" height="22" rx="2" fill="url(#gNegro)" stroke="#000" stroke-width="0.8"/><rect x="${cx - 9}" y="${yt - 62}" width="18" height="40" rx="2" fill="#f2c200" stroke="#7a5f00" stroke-width="0.8"/>`;
      s += `<text transform="translate(${cx + 4},${yt - 24}) rotate(-90)" font-size="${m.codigo ? 9 : 11}" font-weight="700" fill="#111">${limpio((m.codigo ? m.codigo + ' ' : '') + t)}</text>`;
      if (!esGen) { const prev = usados.get(t); usados.set(t, Math.max(prev ?? 0, cx)); }
    });
    if (esGen) {
      // salida del general (bornes de abajo) hasta el principio de las barras: por debajo de la fila y por la izquierda
      ts.forEach((t, i) => {
        const cx = x + cw * i + cw / 2; const yb = fila.y + ALTO - 11; const yf = fila.y + ALTO + 50 + i * 8; const xv = -66 - i * 9; const yr = yRail(fila, t);
        s += trazoCable(`M${cx} ${yb} V${yf} H${xv} V${yr} H-30`, colorDe(t), 5);
        s += nudo(-30, yr);
        if (!usados.has(t)) usados.set(t, -30);
      });
      // acometida: del contador al general
      const gx = x + (u * U) / 2;
      s += `<circle cx="${gx}" cy="${yTop - 14}" r="17" fill="#fff" stroke="#111" stroke-width="2"/><text x="${gx}" y="${yTop - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="#111">kWh</text>`;
      s += `<line x1="${gx}" y1="${yTop - 31}" x2="${gx}" y2="${yTop - 52}" stroke="#111" stroke-width="2"/>`;
      s += `<text x="${gx + 26}" y="${yTop - 16}" font-size="13" font-weight="700" fill="#0b4a99">ENTRADA: desde el contador (derivación individual)</text>`;
      s += `<text x="${gx + 26}" y="${yTop - 2}" font-size="11" fill="#444">Los cables de abajo entran por los bornes superiores del interruptor general</text>`;
      s += `<path d="M${gx - 6} ${yTop + 18} l6 9 l6 -9" fill="#0b4a99"/>`;
    }
  }
  for (const [t, xmax] of usados) {
    const yr = yRail(fila, t);
    s += `<line x1="-30" y1="${yr + 2}" x2="${xmax}" y2="${yr + 2}" stroke="#000" stroke-opacity="0.3" stroke-width="8" stroke-linecap="round"/><line x1="-30" y1="${yr}" x2="${xmax}" y2="${yr}" stroke="#0b0b0b" stroke-opacity="0.55" stroke-width="8" stroke-linecap="round"/><line x1="-30" y1="${yr}" x2="${xmax}" y2="${yr}" stroke="${colorDe(t)}" stroke-width="6" stroke-linecap="round"/>`;
  }
  // alimentación entre filas: las barras de la fila de arriba continúan en la de abajo (con nudo de conexión en cada extremo)
  if (idx > 0) {
    const ant = todas[idx - 1]; let k = 0;
    const previos = new Set(ant.mods.flatMap(({ m }) => (m.tipo === 'borna' ? [] : terminales(m))));
    for (const t of ['L1', 'L2', 'L3', 'N']) {
      if (!usados.has(t) || !previos.has(t)) continue;
      const xv = -30 - k * 9; k++;
      const y0 = yRail(ant, t); const y1 = yRail(fila, t);
      s += trazoCable(`M-30 ${y0} H${xv} V${y1} H-30`, colorDe(t), 5);
      s += nudo(-30, y0) + nudo(-30, y1);
    }
    if (k) s += `<text x="${x0Etiqueta()}" y="${yRail(fila, 'L1') - 14}" font-size="11" font-weight="700" fill="#0b4a99">viene de la fila ${idx}</text>`;
  }
  return s;
}

/** El cuadro como SVG (texto), con carril DIN, módulos, cables de colores y rótulos. */
/** Cada diferencial con los magnetotérmicos que cuelgan de él (aguas abajo): [{dif, ids:[idMagneto…]}]. */
export function gruposDeDiferenciales(cuadro) {
  const g = new Map(); let dif = null;
  for (const f of cuadro.filas) {
    if (f.modulos.some((m) => m.tipo === 'inversor') || /^(continua|inversor|alterna)/i.test(f.nombre || '')) continue;
    for (const m of f.modulos) {
      if (m.tipo === 'diferencial') { dif = m; g.set(m.id, { dif: m, hijos: [] }); } else if (m.tipo === 'magneto' && dif) g.get(dif.id).hijos.push(m);
      else if (m.tipo === 'magneto_dif' || m.tipo === 'general') dif = null;
    }
  }
  return g;
}
/** Llave bajo la fila que une cada diferencial con sus magnetotérmicos, para ver de un vistazo qué protege cada uno. */
function svgGrupos(fila, grupos) {
  let s = ''; const y = fila.y + ALTO + 4;
  for (const { dif, hijos } of grupos.values()) {
    const xs = [dif, ...hijos].map((m) => fila.mods.find((q) => q.m.id === m.id)).filter(Boolean); if (xs.length < 2 && !fila.mods.some((q) => q.m.id === dif.id)) continue;
    if (!xs.length) continue;
    const x1 = Math.min(...xs.map((q) => q.x)) + 2; const x2 = Math.max(...xs.map((q) => q.x + q.u * U)) - 2;
    const cod = hijos.map((h) => h.codigo).filter(Boolean); const txt = `${dif.codigo || 'Dif.'} → ${cod.length > 1 ? `${cod[0]}–${cod[cod.length - 1]}` : cod[0] || 'sin térmicos'}`;
    s += `<path d="M${x1} ${y} v6 H${x2} v-6" fill="none" stroke="#c0392b" stroke-width="1.6"/><text x="${(x1 + x2) / 2}" y="${y + 19}" text-anchor="middle" font-size="12" font-weight="700" fill="#c0392b">${limpio(txt)}</text>`;
  }
  return s;
}

const COL_TIPO = { magneto: '#2f6fe0', magneto_dif: '#2f6fe0', diferencial: '#14449f', general: '#444', spd: '#b8860b', spd_dc: '#b8860b', rele_tension: '#b01818', contador: '#1b2430' };
const num1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Texto del cuadro de información que sale de cada módulo: a dónde va la línea y la carga total del circuito. */
export function infoSalida(m, grupos, total) {
  const ts = terminales(m); const tri = ts.filter((t) => /^L/.test(t)).length > 1; const V = tri ? Math.sqrt(3) * 400 : 230;
  const cod = m.codigo || ''; const nombre = String(m.etiqueta || '').replace(/\s*C\d+.*$/, '').trim();
  const col = COL_TIPO[m.tipo] || '#555'; const corta = (t, n = 30) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const carga = (w) => (w ? `Carga: ${Math.round(w)} W · ${num1(w / V)} A` : 'Carga: sin indicar');
  if (['magneto', 'magneto_dif', 'contactor', 'reloj'].includes(m.tipo)) {
    const w = Number(m.potencia) || 0; const sec = Number(m.seccion) || 0; const l = Number(m.longitud) || 0;
    return { col, tit: `${cod || 'Circuito'} · ${m.curva || ''}${m.amp || ''} A${m.tipo === 'magneto_dif' ? ` +${m.sens || 30}mA` : ''}`, l: [corta(`Va a: ${nombre || 'receptor'}`), carga(w), sec ? `${tri ? 4 : 2}×${sec} mm² Cu${l ? ` · ${l} m` : ''}` : 'Sección: por definir'] };
  }
  if (m.tipo === 'diferencial') {
    const hijos = grupos?.get(m.id)?.hijos || []; const w = hijos.reduce((a, h) => a + (Number(h.potencia) || 0), 0);
    return { col, tit: `${cod || 'Dif.'} · ${m.amp || ''} A · ${m.sens || 30} mA`, l: [corta(`Alimenta: ${hijos.map((h) => h.codigo || '?').join(', ') || 'ningún circuito'}`), `Carga total: ${Math.round(w)} W`, w ? `Corriente: ${num1(w / V)} A` : 'Clase A'] };
  }
  if (m.tipo === 'general') return { col, tit: `${cod || 'General'} · ${m.amp || ''} A`, l: ['Va a: barras de reparto', `Carga total: ${Math.round(total || 0)} W`, total ? `Corriente: ${num1(total / V)} A` : 'Corta toda la instalación'] };
  if (m.tipo === 'spd' || m.tipo === 'spd_dc') return { col, tit: `SPD ${m.clase || 'T2'}${m.tipo === 'spd_dc' ? ' DC' : ''}`, l: ['Va a: tierra (PE)', 'Descarga sobretensiones', 'transitorias (rayo, maniobras)'] };
  if (m.tipo === 'rele_tension') return { col, tit: 'Relé U> · permanente', l: ['Actúa sobre: bobina del', 'interruptor general', 'Corta si la tensión sube'] };
  if (m.tipo === 'contador') return { col, tit: 'Contador', l: ['Va a: derivación individual', 'Mide la energía (kWh)', ''] };
  if (m.tipo === 'inversor') return { col, tit: 'Inversor', l: ['Va a: red / cuadro general', `${m.kw || ''} kW`, 'Conectado a la red'] };
  return { col, tit: corta(TIPOS[m.tipo]?.nombre || m.tipo, 24), l: ['Va a: instalación', '', ''] };
}
/** Cuadro de información (SVG). */
function svgTarjeta(x, y, info) {
  let t = `<g data-tarjeta="1"><rect x="${x + 2}" y="${y + 3}" width="${SW}" height="${CARD_H}" rx="5" fill="#000" opacity="0.18"/><rect x="${x}" y="${y}" width="${SW}" height="${CARD_H}" rx="5" fill="#fff" stroke="${info.col}" stroke-width="1.8"/><path d="M${x} ${y + 17} v-12 a5 5 0 0 1 5 -5 h${SW - 10} a5 5 0 0 1 5 5 v12 z" fill="${info.col}"/>`;
  t += `<text x="${x + SW / 2}" y="${y + 12.5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${limpio(info.tit)}</text>`;
  info.l.forEach((l, i) => { if (l) t += `<text x="${x + 6}" y="${y + 31 + i * 12}" font-size="9.5" ${i === 0 ? 'font-weight="700"' : ''} fill="#1b2430">${limpio(l)}</text>`; });
  return t + '</g>';
}
/** Línea de salida de cada módulo hasta su cuadro de información (a dónde va y qué carga lleva). */
function svgSalidas(fila, grupos, total) {
  let s = '';
  for (const q of fila.mods) {
    if (q.m.tipo === 'borna') continue;
    const info = infoSalida(q.m, grupos, total); const yTarj = fila.y + ALTO + SALIDA_TOP + q.nivel * PASO_N; const cx = q.cx;
    if (q.m.tipo !== 'general') {
      const c = COLOR_FASE[terminales(q.m)[0]] || '#444'; const yb = fila.y + ALTO - 11;
      s += trazoCable(`M${cx} ${yb} V${yTarj - 7}`, c, 4);
      s += `<path d="M${cx - 6} ${yTarj - 8} h12 l-6 8 z" fill="${info.col}"/>`;
    }
    s += svgTarjeta(q.cardX, yTarj, info);
  }
  return s;
}

const LEY_BASE = ['general', 'magneto', 'diferencial', 'magneto_dif', 'spd', 'rele_tension'];
const LEY_DESC = {
  general: ['Interruptor general', 'ICP / IGA: corta toda la instalación'],
  magneto: ['Magnetotérmico (C16 = curva C, 16 A)', 'Protege cada circuito de sobrecarga y cortocircuito'],
  diferencial: ['Diferencial (botón T, 30 mA)', 'Protege a las personas de contactos indirectos'],
  magneto_dif: ['Magnetotérmico + diferencial', 'Los dos en un solo aparato (un circuito)'],
  spd: ['Protector sobretensiones transitorias', 'SPD: rayo y maniobras (ventana amarilla)'],
  rele_tension: ['Protector sobretensiones permanentes', 'Relé U>: corta si la tensión se mantiene alta'],
  contador: ['Contador de energía', 'Medida en kWh (pantalla)'],
  contactor: ['Contactor', 'Maniobra a distancia de cargas'],
  reloj: ['Reloj programador', 'Conecta y desconecta a una hora'],
  borna: ['Bloque de distribución', 'Reparte fases, neutro o tierra'],
  fusible_dc: ['Portafusibles DC', 'Protege cada cadena de placas'],
  seccionador_dc: ['Seccionador DC', 'Corta la corriente continua de las placas'],
  spd_dc: ['Protector sobretensiones DC', 'SPD del lado de las placas'],
  inversor: ['Inversor solar', 'Convierte la corriente continua en alterna'],
};
function tiposLeyenda(cuadro) {
  const usados = new Set((cuadro?.filas || []).flatMap((f) => f.modulos.map((m) => m.tipo)));
  const tipos = [...LEY_BASE]; for (const t of Object.keys(LEY_DESC)) if (usados.has(t) && !tipos.includes(t)) tipos.push(t);
  return tipos;
}
const ICON_H = 96;
export function altoLeyenda(cuadro, ancho = 1300) {
  const cols = Math.max(2, Math.floor(ancho / 330)); return 128 + Math.ceil(tiposLeyenda(cuadro).length / cols) * ICON_H + 120;
}
/** Leyenda: icono de cada elemento del cuadro (el mismo dibujo, en pequeño), colores de conductor y rótulos. */
export function svgLeyendaCuadro(x0, y0, cuadro, ancho = 1300) {
  let s = `<g data-leyenda="cuadro"><text x="${x0}" y="${y0}" font-size="15" font-weight="700" fill="#111">LEYENDA</text>`;
  const cond = [['L1 (fase 1)', COLOR_FASE.L1], ['L2 (fase 2)', COLOR_FASE.L2], ['L3 (fase 3)', COLOR_FASE.L3], ['N (neutro)', COLOR_FASE.N], ['PE (tierra)', 'url(#gPE)']];
  s += `<defs><linearGradient id="gPE" x1="0" x2="1"><stop offset="0" stop-color="#2e9c40"/><stop offset=".5" stop-color="#2e9c40"/><stop offset=".5" stop-color="#f2d200"/><stop offset="1" stop-color="#f2d200"/></linearGradient></defs>`;
  cond.forEach(([t, c], i) => { const x = x0 + i * 140; s += `<rect x="${x}" y="${y0 + 12}" width="34" height="9" rx="4" fill="${c}" stroke="#222" stroke-width="0.6"/><text x="${x + 42}" y="${y0 + 21}" font-size="12" fill="#222">${t}</text>`; });
  s += `<text x="${x0}" y="${y0 + 52}" font-size="13" font-weight="700" fill="#111">ELEMENTOS DEL CUADRO (mismo dibujo que en el esquema)</text>`;
  const cols = Math.max(2, Math.floor(ancho / 330)); const tipos = tiposLeyenda(cuadro);
  tipos.forEach((t, i) => {
    const x = x0 + (i % cols) * 330; const y = y0 + 64 + Math.floor(i / cols) * ICON_H;
    const mod = nuevoModulo(t, t === 'magneto' ? { amp: 16, curva: 'C' } : {});
    const ic = svgModulo(mod, 0, 0).replace(/data-modulo="[^"]*"/, 'data-leyenda-icono="' + t + '"');
    const esc = t === "inversor" ? 0.26 : 0.36; const w = unidadesDe(mod) * U * esc;
    s += `<g transform="translate(${x + (64 - Math.min(w, 64)) / 2},${y}) scale(${esc})">${ic}</g><rect x="${x - 2}" y="${y - 2}" width="${Math.min(w, 64) + 4 + (64 - Math.min(w, 64))}" height="${ALTO * esc + 4}" fill="none"/>`;
    s += `<text x="${x + 72}" y="${y + 24}" font-size="12.5" font-weight="700" fill="#111">${limpio(LEY_DESC[t][0])}</text><text x="${x + 72}" y="${y + 40}" font-size="11" fill="#444">${limpio(LEY_DESC[t][1])}</text>`;
  });
  const y2 = y0 + 64 + Math.ceil(tipos.length / cols) * ICON_H + 8;
  s += `<text x="${x0}" y="${y2}" font-size="13" font-weight="700" fill="#111">LÍNEAS Y RÓTULOS</text>`;
  s += `<rect x="${x0}" y="${y2 + 12}" width="13" height="16" rx="2" fill="#f2c200" stroke="#7a5f00"/><text x="${x0 + 20}" y="${y2 + 25}" font-size="12" fill="#222">Manguito del cable: circuito y conductor (C1 L1 = circuito 1, fase 1)</text>`;
  s += `<path d="M${x0 + 560} ${y2 + 20} v6 h40 v-6" fill="none" stroke="#c0392b" stroke-width="1.6"/><text x="${x0 + 608}" y="${y2 + 25}" font-size="12" fill="#222">D1 → C1–C5: el diferencial D1 protege los térmicos C1 a C5</text>`;
  s += nudo(x0 + 6, y2 + 50) + `<text x="${x0 + 20}" y="${y2 + 54}" font-size="12" fill="#222">Nudo de conexión (cable que se une a otro)</text>`;
  s += svgTarjeta(x0 + 560, y2 + 38, { col: '#2f6fe0', tit: 'C1 · C10 A', l: ['Va a: a dónde lleva la línea', 'Carga: W y A del circuito', '2×1,5 mm² Cu · longitud'] });
  s += `<text x="${x0 + 740}" y="${y2 + 60}" font-size="12" fill="#222">Cuadro de información de cada salida:</text><text x="${x0 + 740}" y="${y2 + 75}" font-size="12" fill="#222">código, protección, destino y carga total.</text>`;
  return s + '</g>';
}
/** Leyenda como SVG independiente (para ponerla bajo la vista 3D). */
export function svgLeyendaSuelta(cuadro, ancho = 1000) {
  const al = altoLeyenda(cuadro, ancho) + 20;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${al}" width="100%" font-family="Arial, Helvetica, sans-serif" data-leyenda-3d="1">${DEFS_REALISTAS}${svgLeyendaCuadro(10, 24, cuadro, ancho)}</svg>`;
}

export function svgCuadro(cuadro, { conCables = true, titulo = true, leyenda = true } = {}) {
  const lay = disposicion(cuadro);
  const ancho = Math.max(U_POR_FILA * U, ...lay.filas.map((f) => f.ancho)) + 300;
  const alto = leyenda ? lay.alto - ZONA + 90 + altoLeyenda(cuadro, ancho) : lay.alto - ZONA + 60;
  const ox = 150;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-ox} ${-30} ${ancho} ${alto + 40}" width="${ancho}" height="${alto + 40}" font-family="Arial, Helvetica, sans-serif" data-cuadro="1">`;
  s += DEFS_REALISTAS;
  s += `<rect x="${-ox}" y="-30" width="${ancho}" height="${alto + 40}" fill="#fff"/>`;
  if (titulo) s += `<text x="0" y="-8" font-size="20" font-weight="700" fill="#111">${limpio(cuadro.nombre || 'Cuadro eléctrico')} — ${limpio(cuadro.tension || '')}</text>`;
  const grupos = gruposDeDiferenciales(cuadro); const total = resumenCuadro(cuadro).total;
  lay.filas.forEach((fila, i) => {
    s += `<g data-fila="${limpio(fila.f.id)}">`;
    s += `<rect x="-6" y="${fila.y + 6}" width="${Math.max(fila.ancho, U * 8) + 12}" height="${ALTO - 12}" fill="url(#gCarril)" opacity="0.9"/><line x1="-6" y1="${fila.y + 30}" x2="${Math.max(fila.ancho, U * 8) + 6}" y2="${fila.y + 30}" stroke="#7f878f" stroke-width="1"/><line x1="-6" y1="${fila.y + ALTO - 30}" x2="${Math.max(fila.ancho, U * 8) + 6}" y2="${fila.y + ALTO - 30}" stroke="#7f878f" stroke-width="1"/>`; // carril DIN
    if (conCables) s += svgCables(fila, i, lay.filas);
    for (const { m, x } of fila.mods) s += svgModulo(m, x, fila.y);
    s += svgSalidas(fila, grupos, total);
    s += svgGrupos(fila, grupos);
    s += `<text x="0" y="${fila.y + ALTO + fila.salida - 14}" font-size="13" fill="#555">${limpio(fila.f.nombre || `Fila ${i + 1}`)} · ${fila.mods.reduce((a, q) => a + q.u, 0)} / ${U_POR_FILA} módulos</text>`;
    s += '</g>';
  });
  if (leyenda) s += svgLeyendaCuadro(0, lay.alto - ZONA + 100, cuadro, ancho - 300);
  return s + '</svg>';
}

// ── Cálculos ────────────────────────────────────────────────────────────────
export function resumenCuadro(cuadro) {
  const porTipo = {}; const potencia = { L1: 0, L2: 0, L3: 0 }; const avisos = [];
  cuadro.filas.forEach((f, i) => {
    const u = f.modulos.reduce((a, m) => a + unidadesDe(m), 0);
    if (u > U_POR_FILA) avisos.push(`La fila ${i + 1} (${f.nombre || ''}) tiene ${u} módulos y en un carril caben ${U_POR_FILA}: pasa alguno a otra fila.`);
    for (const m of f.modulos) {
      porTipo[m.tipo] = (porTipo[m.tipo] || 0) + 1;
      const w = Number(m.potencia) || 0;
      if (w > 0 && ['magneto', 'magneto_dif', 'contactor'].includes(m.tipo)) {
        const ts = terminales(m).filter((t) => t !== 'N');
        if (ts.length === 1) potencia[ts[0]] = (potencia[ts[0]] || 0) + w;
        else ts.forEach((t) => { potencia[t] += w / ts.length; });
      }
    }
  });
  const v = Object.values(potencia); const max = Math.max(...v); const min = Math.min(...v);
  if (max > 0 && (max - min) / max > 0.25) avisos.push(`Las fases están desequilibradas (${Math.round(potencia.L1)} / ${Math.round(potencia.L2)} / ${Math.round(potencia.L3)} W). Usa «Equilibrar fases».`);
  return { porTipo, potencia, total: v.reduce((a, b) => a + b, 0), avisos };
}

/** Reparte los circuitos monofásicos entre L1, L2 y L3 para igualar la potencia (los más grandes primero). */
export function equilibrarFases(cuadro) {
  const mono = [];
  for (const f of cuadro.filas) for (const m of f.modulos) if (['magneto', 'magneto_dif'].includes(m.tipo) && terminales({ ...m, fase: 'L1' }).filter((t) => t !== 'N').length === 1) mono.push(m);
  const carga = { L1: 0, L2: 0, L3: 0 };
  mono.sort((a, b) => (Number(b.potencia) || Number(b.amp) * 230 || 0) - (Number(a.potencia) || Number(a.amp) * 230 || 0));
  for (const m of mono) {
    const f = Object.keys(carga).sort((a, b) => carga[a] - carga[b])[0];
    m.fase = f; carga[f] += Number(m.potencia) || Number(m.amp) * 230 || 0;
  }
  return carga;
}

// ── Creación a partir de una lista de circuitos (sin IA) ─────────────────────
/** «Alumbrado C10 1200W», «Horno 20A», «Aire trifásico C25 3P»… → circuitos. */
export function circuitosDeTexto(texto) {
  const out = [];
  for (const crudo of String(texto || '').split(/\r?\n|;/)) {
    let l = crudo.trim(); if (!l) continue;
    let amp = null; let curva = 'C'; let polos = '1P+N'; let potencia = null;
    let m = l.match(/\b([BCD])\s?(\d{1,3})\b/i); if (m) { curva = m[1].toUpperCase(); amp = Number(m[2]); l = l.replace(m[0], ' '); }
    if (!amp) { m = l.match(/(\d{1,3})\s?A\b/i); if (m) { amp = Number(m[1]); l = l.replace(m[0], ' '); } }
    m = l.match(/(\d{2,6}(?:[.,]\d+)?)\s?(kW|W)\b/i); if (m) { const v = Number(m[1].replace(',', '.')); potencia = /kw/i.test(m[2]) ? v * 1000 : v; l = l.replace(m[0], ' '); }
    m = l.match(/\b([1-4])\s?P(\s?\+\s?N)?\b/i); if (m) { polos = m[1] === '3' ? (m[2] ? '3P+N' : '3P') : (m[1] === '4' ? '4P' : (m[1] === '1' ? '1P+N' : '2P')); l = l.replace(m[0], ' '); }
    if (/tri[fp]|380|400\s?V/i.test(l) && !/[1-4]P/i.test(crudo)) polos = '3P';
    const etiqueta = l.replace(/trif[aá]sic[oa]?|monof[aá]sic[oa]?/gi, ' ').replace(/[-–,·]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28);
    if (!amp && potencia) amp = [6, 10, 16, 20, 25, 32, 40, 50, 63].find((a) => a * (polos.startsWith('3') ? 690 : 230) * 0.8 >= potencia) || 63;
    if (!amp) amp = /alumbr|luz|ilumin/i.test(etiqueta) ? 10 : 16;
    out.push({ etiqueta: etiqueta || 'Circuito', amp, curva, polos, potencia });
  }
  return out;
}

export function cuadroDeCircuitos(circuitos, { nombre = 'Cuadro de vivienda', modo = 'grupos', general = true, spd = true, porFila = U_POR_FILA } = {}) {
  const q = nuevoCuadro(nombre);
  const cabecera = [];
  if (general) cabecera.push(nuevoModulo('general', { polos: circuitos.some((c) => c.polos.startsWith('3')) ? '4P' : '2P', amp: 40, etiqueta: 'General' }));
  if (spd) cabecera.push(nuevoModulo('spd', { polos: circuitos.some((c) => c.polos.startsWith('3')) ? '3P+N' : '1P+N' }));
  const unidades = []; // cada unidad se queda junta en una fila (un diferencial con sus magnetotérmicos)
  if (modo === 'rcbo') {
    for (const c of circuitos) unidades.push([nuevoModulo('magneto_dif', { polos: c.polos.startsWith('3') ? '3P+N' : '1P+N', amp: c.amp, curva: c.curva, etiqueta: c.etiqueta, potencia: c.potencia })]);
  } else {
    const n = circuitos.length; const ngr = Math.max(1, Math.ceil(n / 5)); const tam = Math.ceil(n / ngr); const tri = circuitos.some((x) => x.polos.startsWith('3'));
    for (let g = 0; g < ngr; g++) {
      const cs = circuitos.slice(g * tam, (g + 1) * tam); if (!cs.length) break;
      const w = cs.reduce((a, c) => a + (Number(c.potencia) || 0), 0); const ib = w * 0.7 / (tri ? 690 : 230);
      const amp = [25, 40, 63, 80, 100].find((x) => x >= Math.max(ib, 25)) || 100;
      unidades.push([nuevoModulo('diferencial', { polos: tri ? '4P' : '2P', amp, sens: 30, etiqueta: `Grupo ${g + 1}` }), ...cs.map((c) => nuevoModulo('magneto', { polos: c.polos, amp: c.amp, curva: c.curva, etiqueta: c.etiqueta, potencia: c.potencia }))]);
    }
  }
  q.filas = [];
  let actual = nuevaFila('Fila 1', cabecera); let u = cabecera.reduce((a, m) => a + unidadesDe(m), 0);
  for (const un of unidades) {
    const w = un.reduce((a, m) => a + unidadesDe(m), 0);
    if (u + w > porFila && actual.modulos.length) { q.filas.push(actual); actual = nuevaFila(`Fila ${q.filas.length + 1}`); u = 0; }
    for (const m of un) { const wm = unidadesDe(m); if (u + wm > porFila) { q.filas.push(actual); actual = nuevaFila(`Fila ${q.filas.length + 1}`); u = 0; } actual.modulos.push(m); u += wm; }
  }
  q.filas.push(actual);
  equilibrarFases(q);
  asignarCodigos(q);
  return q;
}

/** Pone a cada magnetotérmico su nombre C1, C2… y a cada diferencial D1, D2… por orden en el cuadro. */
export function asignarCodigos(q) {
  let c = 0; let d = 0;
  for (const f of q.filas) { if (f.modulos.some((m) => m.tipo === 'inversor')) continue; for (const m of f.modulos) { if (m.tipo === 'magneto' || m.tipo === 'magneto_dif') m.codigo = `C${++c}`; else if (m.tipo === 'diferencial') m.codigo = `D${++d}`; } }
  return q;
}

// ── Solar ───────────────────────────────────────────────────────────────────
/**
 * Cuadro solar: protecciones de continua por cadena, inversor y protecciones de alterna con contador.
 * spec = { cadenas: [{ paneles, wp, voc?, isc? }], inversorKw, trifasico }
 */
export function cuadroSolar({ cadenas = [{ paneles: 10, wp: 450 }], inversorKw = 5, trifasico = false, nombre = 'Instalación fotovoltaica', bateria = false, sim = null } = {}) {
  const q = nuevoCuadro(nombre);
  const dc = nuevaFila('Continua (DC)');
  cadenas.forEach((c, i) => {
    const isc = Number(c.isc) || 12;
    dc.modulos.push(nuevoModulo('fusible_dc', { amp: Math.max(10, Math.ceil(isc * 1.25)), etiqueta: `Cadena ${i + 1}` }));
  });
  dc.modulos.push(nuevoModulo('seccionador_dc', { polos: cadenas.length > 1 ? '4P' : '2P', amp: 32, etiqueta: 'Seccionador DC' }));
  dc.modulos.push(nuevoModulo('spd_dc', { etiqueta: 'SPD DC' }));
  const inv = nuevaFila('Inversor');
  inv.modulos.push(nuevoModulo('inversor', { kw: inversorKw, etiqueta: 'Inversor' }));
  const ac = nuevaFila('Alterna (AC)');
  const iac = Math.ceil((inversorKw * 1000) / (trifasico ? 400 * 1.732 : 230) * 1.25);
  const calibre = [10, 16, 20, 25, 32, 40, 50, 63].find((a) => a >= iac) || 63;
  ac.modulos.push(nuevoModulo('magneto', { polos: trifasico ? '4P' : '2P', amp: calibre, curva: 'C', etiqueta: 'Salida inversor' }));
  ac.modulos.push(nuevoModulo('diferencial', { polos: trifasico ? '4P' : '2P', amp: Math.max(25, calibre), sens: 30, etiqueta: 'Diferencial AC' }));
  ac.modulos.push(nuevoModulo('spd', { polos: trifasico ? '3P+N' : '1P+N', etiqueta: 'SPD AC' }));
  ac.modulos.push(nuevoModulo('contador_bidi', { polos: trifasico ? '3P+N' : '1P+N', etiqueta: 'Red' }));
  q.filas = [dc, inv, ac];
  q.solar = { cadenas, inversorKw, trifasico, bateria };
  if (sim) q.solar.sim = sim;
  return q;
}

export const calibreAc = (kw, tri) => { const iac = Math.ceil((kw * 1000) / (tri ? 400 * 1.732 : 230) * 1.25); return [10, 16, 20, 25, 32, 40, 50, 63].find((a) => a >= iac) || 63; };
const RUMBOS = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
export const rumbo = (az) => RUMBOS[Math.round((((az % 360) + 360) % 360) / 45) % 8];

/** Lista numerada de equipos de la instalación solar (para el esquema, el listado y el panel de detalle). */
export function equiposSolar({ cadenas = [], inversorKw = 5, trifasico = false, bateria = false, sim = {}, dim = null } = {}) {
  const nStr = cadenas.length; const wp = Number(cadenas[0]?.wp) || 450; const N = cadenas.reduce((a, c) => a + (Number(c.paneles) || 0), 0);
  const p = sim.panel || { w: 1.13, h: 1.76, voc: 41.5, isc: 13.9 }; const inv = sim.inversor || { vmax: 600, mpptMin: 125, mpptMax: 550, nmppt: 2 };
  const cal = calibreAc(inversorKw, trifasico); const kwp = ((N * wp) / 1000).toFixed(2);
  const L = [
    { id: 'paneles', nombre: 'Módulos fotovoltaicos', detalle: `${N} × ${wp} Wp = ${kwp} kWp · ${p.w}×${p.h} m · Voc ${p.voc} V · Isc ${p.isc} A` },
    { id: 'cadenas', nombre: 'Cableado de cadenas', detalle: `${nStr} cadena(s) de ${cadenas[0]?.paneles ?? 0} placas · cable solar H1Z2Z2-K ${dim?.secDc ?? 4} mm² · conectores MC4 · tensión máx. ${dim ? Math.round(dim.vocFrio) : '—'} V` },
    { id: 'fusibles', nombre: 'Fusibles de cadena (gPV)', detalle: `${nStr * 2} fusibles cilíndricos 10×38, ${Math.max(10, Math.ceil((p.isc || 12) * 1.25))} A, 1000 V DC (obligatorios con 3 o más cadenas en paralelo)` },
    { id: 'seccionador', nombre: 'Seccionador de continua', detalle: `${nStr > 1 ? '4P' : '2P'} 32 A 1000 V DC, con maneta bloqueable` },
    { id: 'spd_dc', nombre: 'Protector sobretensiones DC', detalle: 'Tipo 2, 1000 V DC, con indicador de estado y conexión a tierra' },
    { id: 'inversor', nombre: 'Inversor', detalle: `${inversorKw} kW ${trifasico ? 'trifásico' : 'monofásico'} · ${inv.nmppt} MPPT · Vmáx ${inv.vmax} V · rango MPPT ${inv.mpptMin}–${inv.mpptMax} V · con antiisla y protecciones de tensión/frecuencia` },
  ];
  if (bateria) L.push({ id: 'bateria', nombre: 'Batería', detalle: 'Almacenamiento con protección y seccionador de continua propios; inversor híbrido' });
  L.push(
    { id: 'magneto_ac', nombre: 'Magnetotérmico de salida', detalle: `${trifasico ? '4P' : '2P'} ${cal} A curva C (protege la línea de generación, 125 % de la corriente nominal)` },
    { id: 'dif_ac', nombre: 'Diferencial', detalle: `${trifasico ? '4P' : '2P'} ${Math.max(25, cal)} A 30 mA clase A (clase B si el inversor no es aislado)` },
    { id: 'spd_ac', nombre: 'Protector sobretensiones AC', detalle: `Tipo 2, ${trifasico ? '3P+N' : '1P+N'}, 40 kA` },
    { id: 'cuadro', nombre: 'Cuadro general de la vivienda', detalle: 'Punto de conexión del generador y de los consumos interiores' },
    { id: 'contador', nombre: 'Contador bidireccional', detalle: `${trifasico ? 'Trifásico' : 'Monofásico'}, mide consumo y excedentes (compensación simplificada)` },
    { id: 'red', nombre: 'Red de distribución', detalle: 'Conexión a la red de la compañía distribuidora' },
    { id: 'tierra', nombre: 'Puesta a tierra', detalle: 'Pica o barra equipotencial; cable verde-amarillo mínimo 6 mm² a marcos, estructura, inversor y protectores' },
  );
  return L.map((e, i) => ({ ...e, n: i + 1 }));
}

/** Esquema completo de conexionado: placas → cadenas → protecciones DC → inversor → protecciones AC → cuadro general → contador → red, con tierras, orientación y lista de equipos. */
export function svgEsquemaSolar({ cadenas = [{ paneles: 10, wp: 450 }], inversorKw = 5, trifasico = false, bateria = false, nombre = 'Instalación fotovoltaica', sim = {}, dim = null } = {}) {
  const eq = equiposSolar({ cadenas, inversorKw, trifasico, bateria, sim, dim }); const num = (id) => eq.find((e) => e.id === id)?.n ?? '';
  const hCad = 84; const y0 = 96; const yFin = y0 + Math.max(2, cadenas.length) * hCad; const yMid = (y0 + yFin) / 2; const yTierra = yFin + 70;
  const filasTabla = Math.ceil(eq.length / 2); const yTabla = yTierra + 70; const H = yTabla + 40 + filasTabla * 22;
  const az = Number(sim.azimut ?? 180); const inc = Number(sim.inclinacion ?? 30);
  const rojo = COLOR_FASE['+']; const negro = '#111';
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 ${H}" width="1400" height="${H}" font-family="Arial, Helvetica, sans-serif" data-solar="1"><defs>`
    + '<linearGradient id="spPan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d5ea8"/><stop offset=".55" stop-color="#16315e"/><stop offset="1" stop-color="#0d1f3f"/></linearGradient>'
    + '<linearGradient id="spInv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7fbff"/><stop offset="1" stop-color="#c9dbef"/></linearGradient>'
    + '<linearGradient id="spCaja" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8dc"/><stop offset="1" stop-color="#f1dc93"/></linearGradient>'
    + '<linearGradient id="spBat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f8ec"/><stop offset="1" stop-color="#b9e2c1"/></linearGradient>'
    + '<filter id="spSombra" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="1.5" dy="2.5" stdDeviation="2.2" flood-color="#000" flood-opacity=".28"/></filter></defs>'
    + `<rect width="1400" height="${H}" fill="#fff"/>`;
  s += `<text x="24" y="34" font-size="22" font-weight="700" fill="#111">${limpio(nombre)} — esquema de conexionado</text>`;
  s += `<text x="24" y="56" font-size="12" fill="#555">${cadenas.reduce((a, c) => a + c.paneles, 0)} placas · ${cadenas.reduce((a, c) => a + c.paneles * c.wp, 0) / 1000} kWp · inversor ${inversorKw} kW ${trifasico ? 'trifásico 400 V' : 'monofásico 230 V'}</text>`;
  const badge = (x, y, id) => `<g data-equipo="${id}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="11" fill="#0b4a99"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${num(id)}</text></g>`;
  // Orientación (brújula con la dirección a la que miran las placas)
  s += `<g transform="translate(1290 52) scale(.8)" data-equipo="paneles" style="cursor:pointer"><circle r="40" fill="#f4f7fb" stroke="#9fb3cc" stroke-width="2"/><text y="-44" text-anchor="middle" font-size="12" font-weight="700" fill="#b00020">N</text>`
    + '<path d="M0 -36 L5 -26 L-5 -26Z" fill="#b00020"/>'
    + `<g transform="rotate(${az})"><line x1="0" y1="14" x2="0" y2="-26" stroke="#0b4a99" stroke-width="5"/><path d="M0 -34 L9 -20 L-9 -20Z" fill="#0b4a99"/></g><rect x="-12" y="-8" width="24" height="16" fill="#fff" stroke="#555" opacity=".9"/></g>`;
  s += `<text x="1290" y="100" text-anchor="middle" font-size="12" font-weight="700" fill="#0b4a99">Placas al ${rumbo(az)} (${Math.round(az)}°)</text><text x="1290" y="114" text-anchor="middle" font-size="12" fill="#333">Inclinación ${inc}° · ${sim.montaje === 'suelo' ? 'en suelo' : 'en tejado'}</text>`;
  // Caja de protecciones DC
  s += `<g filter="url(#spSombra)"><rect x="420" y="${y0 - 28}" width="300" height="${yFin - y0 + 40}" rx="8" fill="url(#spCaja)" stroke="#b58900" stroke-width="2"/></g><text x="570" y="${y0 - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="#6d5200">PROTECCIONES DE CONTINUA (DC)</text>`;
  // Cadenas de placas
  cadenas.forEach((c, i) => {
    const y = y0 + i * hCad; const n = Math.min(12, Number(c.paneles) || 1); const w = Math.max(14, Math.min(34, 330 / n - 3));
    s += `<g data-cadena="${i + 1}" data-equipo="paneles" style="cursor:pointer" filter="url(#spSombra)">`;
    for (let k = 0; k < n; k++) {
      const x = 30 + k * (w + 3);
      s += `<rect x="${x}" y="${y}" width="${w}" height="46" rx="1.5" fill="url(#spPan)" stroke="#c9d3df" stroke-width="2"/>`;
      s += `<path d="M${x + w / 3} ${y + 2}V${y + 44}M${x + (2 * w) / 3} ${y + 2}V${y + 44}M${x + 2} ${y + 15}H${x + w - 2}M${x + 2} ${y + 31}H${x + w - 2}" stroke="#7fa3d6" stroke-width=".7" opacity=".8"/>`;
    }
    s += '</g>';
    s += `<text x="30" y="${y + 62}" font-size="12" font-weight="700" fill="#111">Cadena ${i + 1}: ${c.paneles} × ${c.wp} Wp = ${((c.paneles * c.wp) / 1000).toFixed(2)} kWp</text>`;
    if (dim) s += `<text x="30" y="${y + 76}" font-size="11" fill="#555">Voc frío ${Math.round(dim.vocFrio)} V · Isc ${sim.panel?.isc ?? 13.9} A · cable ${dim.secDc} mm² H1Z2Z2-K</text>`;
    const xe = 30 + n * (w + 3);
    s += `<path d="M${xe} ${y + 12}H430" stroke="${rojo}" stroke-width="3" fill="none"/><path d="M${xe} ${y + 30}H430" stroke="${negro}" stroke-width="3" fill="none"/>`;
    // fusibles de cadena
    for (const [yy, col] of [[y + 12, rojo], [y + 30, negro]]) s += `<g data-equipo="fusibles" style="cursor:pointer"><rect x="440" y="${yy - 6}" width="30" height="12" rx="2" fill="#fff" stroke="#111" stroke-width="1.6"/><line x1="440" y1="${yy}" x2="470" y2="${yy}" stroke="${col}" stroke-width="1.5"/></g><path d="M430 ${yy}H440M470 ${yy}H520" stroke="${col}" stroke-width="3" fill="none"/>`;
    // tierra del marco
    s += `<path d="M${xe - 8} ${y + 46}V${yTierra}" stroke="#2e9c40" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>`;
  });
  s += badge(360, y0 - 18, 'cadenas');
  s += badge(440, y0 - 36, 'fusibles');
  const yR = yMid - 12; const yN = yMid + 12;
  const nS = cadenas.length;
  s += `<path d="M520 ${y0 + 12}V${y0 + (nS - 1) * hCad + 12}" stroke="${rojo}" stroke-width="3" fill="none"/><path d="M520 ${yR}H600" stroke="${rojo}" stroke-width="3" fill="none"/>`;
  s += `<path d="M530 ${y0 + 30}V${y0 + (nS - 1) * hCad + 30}" stroke="${negro}" stroke-width="3" fill="none"/><path d="M530 ${yN}H600" stroke="${negro}" stroke-width="3" fill="none"/>`;
  // seccionador (dos contactos abiertos con maneta)
  s += `<g data-equipo="seccionador" style="cursor:pointer"><rect x="600" y="${yMid - 28}" width="60" height="56" rx="4" fill="#fff" stroke="#111" stroke-width="2"/>`;
  for (const [yy, col] of [[yR, rojo], [yN, negro]]) s += `<circle cx="610" cy="${yy}" r="2.6" fill="${col}"/><circle cx="650" cy="${yy}" r="2.6" fill="${col}"/><line x1="610" y1="${yy}" x2="644" y2="${yy - 9}" stroke="${col}" stroke-width="2"/>`;
  s += `<line x1="620" y1="${yMid - 28}" x2="620" y2="${yMid - 38}" stroke="#111" stroke-width="3"/><rect x="612" y="${yMid - 46}" width="16" height="9" fill="#e3262e" stroke="#111"/></g>`;
  s += badge(630, yMid + 42, 'seccionador');
  s += `<path d="M660 ${yR}H700M660 ${yN}H700" stroke-width="3" fill="none" stroke="${rojo}"/><path d="M660 ${yN}H700" stroke="${negro}" stroke-width="3" fill="none"/>`;
  // protector DC a tierra
  s += `<g data-equipo="spd_dc" style="cursor:pointer"><rect x="546" y="${yMid + 28}" width="30" height="22" rx="3" fill="#fff" stroke="#111" stroke-width="1.8"/><path d="M552 ${yMid + 34}l8 4l-8 4l8 4" stroke="#111" fill="none" stroke-width="1.6"/></g><path d="M561 ${yN}V${yMid + 28}M561 ${yMid + 50}V${yTierra}" stroke="#2e9c40" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>`;
  s += badge(590, yMid + 62, 'spd_dc');
  // Inversor
  const xI = 760; const hI = 190;
  s += `<g data-equipo="inversor" style="cursor:pointer" filter="url(#spSombra)"><rect x="${xI}" y="${yMid - hI / 2}" width="190" height="${hI}" rx="12" fill="url(#spInv)" stroke="#1d6fd6" stroke-width="3"/><text x="${xI + 95}" y="${yMid - 40}" text-anchor="middle" font-size="19" font-weight="700" fill="#0b4a99">INVERSOR</text><text x="${xI + 95}" y="${yMid - 16}" text-anchor="middle" font-size="14" fill="#0b4a99">${inversorKw} kW ${trifasico ? 'trifásico' : 'monofásico'}</text>`
    + `<rect x="${xI + 45}" y="${yMid - 4}" width="100" height="34" rx="3" fill="#0c1116"/><text x="${xI + 95}" y="${yMid + 19}" text-anchor="middle" font-size="16" font-family="monospace" fill="#42e08a">${inversorKw}.00 kW</text>`
    + `<text x="${xI + 8}" y="${yMid + 62}" font-size="11" fill="#0b4a99">DC ◄ MPPT 1 · 2</text><text x="${xI + 182}" y="${yMid + 62}" text-anchor="end" font-size="11" fill="#0b4a99">AC ►</text></g>`;
  s += `<path d="M700 ${yR}H${xI}" stroke="${rojo}" stroke-width="3" fill="none"/><path d="M700 ${yN}H${xI}" stroke="${negro}" stroke-width="3" fill="none"/>`;
  s += badge(xI + 95, yMid - hI / 2 - 14, 'inversor');
  s += `<path d="M${xI + 40} ${yMid + hI / 2}V${yTierra}" stroke="#2e9c40" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>`;
  if (bateria) {
    const yB = yMid + hI / 2 + 34;
    s += `<g data-equipo="bateria" style="cursor:pointer" filter="url(#spSombra)"><rect x="${xI + 40}" y="${yB}" width="110" height="46" rx="5" fill="url(#spBat)" stroke="#2e9c40" stroke-width="2"/><rect x="${xI + 150}" y="${yB + 14}" width="7" height="18" fill="#2e9c40"/><text x="${xI + 95}" y="${yB + 28}" text-anchor="middle" font-size="13" font-weight="700" fill="#1b5e20">BATERÍA</text></g><path d="M${xI + 120} ${yMid + hI / 2}V${yB}" stroke="${rojo}" stroke-width="3" fill="none"/>`;
    s += badge(xI + 175, yB + 10, 'bateria');
  }
  // Protecciones AC
  const xA = 990; const lineas = trifasico ? 'L1 L2 L3 N' : 'L N';
  s += `<path d="M${xI + 190} ${yMid}H${xA}" stroke="${COLOR_FASE.L1}" stroke-width="3" fill="none"/><path d="M${xI + 190} ${yMid + 14}H${xA}" stroke="${COLOR_FASE.N}" stroke-width="3" fill="none"/>`;
  s += `<g filter="url(#spSombra)"><rect x="${xA}" y="${yMid - 70}" width="150" height="150" rx="8" fill="#fff" stroke="#111" stroke-width="2"/></g><text x="${xA + 75}" y="${yMid - 52}" text-anchor="middle" font-size="12" font-weight="700">PROTECCIONES AC</text>`;
  s += `<g data-equipo="magneto_ac" style="cursor:pointer"><rect x="${xA + 12}" y="${yMid - 38}" width="40" height="40" rx="4" fill="#f4f5f6" stroke="#111" stroke-width="1.6"/><path d="M${xA + 22} ${yMid - 14}q5 -16 10 0t10 0" stroke="#111" fill="none" stroke-width="1.8"/><text x="${xA + 32}" y="${yMid + 14}" text-anchor="middle" font-size="9">C${calibreAc(inversorKw, trifasico)}A</text></g>`;
  s += `<g data-equipo="dif_ac" style="cursor:pointer"><rect x="${xA + 58}" y="${yMid - 38}" width="40" height="40" rx="4" fill="#f4f5f6" stroke="#111" stroke-width="1.6"/><circle cx="${xA + 78}" cy="${yMid - 20}" r="9" fill="none" stroke="#111" stroke-width="1.8"/><text x="${xA + 78}" y="${yMid - 17}" text-anchor="middle" font-size="9" font-weight="700">T</text><text x="${xA + 78}" y="${yMid + 14}" text-anchor="middle" font-size="9">30mA</text></g>`;
  s += `<g data-equipo="spd_ac" style="cursor:pointer"><rect x="${xA + 104}" y="${yMid - 38}" width="34" height="40" rx="4" fill="#f4f5f6" stroke="#111" stroke-width="1.6"/><path d="M${xA + 112} ${yMid - 24}l9 5l-9 5l9 5" stroke="#111" fill="none" stroke-width="1.6"/><text x="${xA + 121}" y="${yMid + 14}" text-anchor="middle" font-size="9">SPD</text></g>`;
  s += `<text x="${xA + 75}" y="${yMid + 40}" text-anchor="middle" font-size="11" fill="#555">${lineas} + PE</text>`;
  s += badge(xA + 32, yMid + 64, 'magneto_ac') + badge(xA + 78, yMid + 64, 'dif_ac') + badge(xA + 121, yMid + 64, 'spd_ac');
  s += `<path d="M${xA + 121} ${yMid + 2}V${yTierra}" stroke="#2e9c40" stroke-width="1.6" stroke-dasharray="5 3" fill="none"/>`;
  // Cuadro general, contador y red
  const xG = 1190;
  s += `<path d="M${xA + 150} ${yMid}H${xG}" stroke="${COLOR_FASE.L1}" stroke-width="3" fill="none"/><path d="M${xA + 150} ${yMid + 14}H${xG}" stroke="${COLOR_FASE.N}" stroke-width="3" fill="none"/>`;
  s += `<g data-equipo="cuadro" style="cursor:pointer" filter="url(#spSombra)"><rect x="${xG}" y="${yMid - 40}" width="110" height="90" rx="6" fill="#eef1f4" stroke="#111" stroke-width="2"/><text x="${xG + 55}" y="${yMid - 14}" text-anchor="middle" font-size="13" font-weight="700">CUADRO</text><text x="${xG + 55}" y="${yMid + 4}" text-anchor="middle" font-size="13" font-weight="700">GENERAL</text><text x="${xG + 55}" y="${yMid + 24}" text-anchor="middle" font-size="10" fill="#555">Consumos</text></g>`;
  s += badge(xG + 55, yMid - 52, 'cuadro');
  s += `<path d="M${xG + 55} ${yMid + 50}V${yMid + 96}" stroke="${COLOR_FASE.L1}" stroke-width="3" fill="none"/>`;
  s += `<g data-equipo="contador" style="cursor:pointer" filter="url(#spSombra)"><rect x="${xG + 10}" y="${yMid + 96}" width="90" height="56" rx="5" fill="#2c3e50"/><text x="${xG + 55}" y="${yMid + 118}" text-anchor="middle" font-size="12" fill="#9be7ff">kWh ⇄</text><text x="${xG + 55}" y="${yMid + 140}" text-anchor="middle" font-size="10" fill="#fff">CONTADOR</text></g>`;
  s += badge(xG + 118, yMid + 104, 'contador');
  s += `<path d="M${xG + 55} ${yMid + 152}V${yMid + 190}" stroke="${COLOR_FASE.L1}" stroke-width="3" fill="none"/><g data-equipo="red" style="cursor:pointer"><path d="M${xG + 15} ${yMid + 190}h80l-12 24h-56z" fill="#444"/><text x="${xG + 55}" y="${yMid + 232}" text-anchor="middle" font-size="12" font-weight="700">RED</text></g>`;
  // Puesta a tierra
  s += `<path d="M30 ${yTierra}H${xG + 55}" stroke="#2e9c40" stroke-width="3" stroke-dasharray="9 4" fill="none"/><text x="34" y="${yTierra + 16}" font-size="11" fill="#1b5e20" font-weight="700">Barra de puesta a tierra (PE)</text>`;
  s += `<g data-equipo="tierra" style="cursor:pointer"><path d="M${xG + 55} ${yTierra}V${yTierra + 18}M${xG + 40} ${yTierra + 18}h30M${xG + 46} ${yTierra + 24}h18M${xG + 51} ${yTierra + 30}h8" stroke="#2e9c40" stroke-width="2.4" fill="none"/></g>`;
  s += badge(xG + 95, yTierra + 18, 'tierra');
  // Leyenda y lista de equipos
  s += `<text x="24" y="${yTabla}" font-size="15" font-weight="700" fill="#111">Lista de equipos (toca un número para ver el detalle)</text>`;
  eq.forEach((e, i) => {
    const col = i < filasTabla ? 0 : 1; const fila = i % filasTabla; const x = 24 + col * 690; const y = yTabla + 24 + fila * 22;
    s += `<g data-equipo="${e.id}" style="cursor:pointer"><circle cx="${x + 9}" cy="${y - 4}" r="9" fill="#0b4a99"/><text x="${x + 9}" y="${y}" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">${e.n}</text><text x="${x + 24}" y="${y}" font-size="11" fill="#111"><tspan font-weight="700">${limpio(e.nombre)}:</tspan> ${limpio(recorta(e.detalle, 96))}</text></g>`;
  });
  s += `<g font-size="11"><line x1="30" y1="${H - 12}" x2="52" y2="${H - 12}" stroke="${rojo}" stroke-width="3"/><text x="58" y="${H - 8}">Positivo DC</text><line x1="150" y1="${H - 12}" x2="172" y2="${H - 12}" stroke="${negro}" stroke-width="3"/><text x="178" y="${H - 8}">Negativo DC</text><line x1="280" y1="${H - 12}" x2="302" y2="${H - 12}" stroke="#2e9c40" stroke-width="2" stroke-dasharray="5 3"/><text x="308" y="${H - 8}">Tierra</text><line x1="370" y1="${H - 12}" x2="392" y2="${H - 12}" stroke="${COLOR_FASE.L1}" stroke-width="3"/><text x="398" y="${H - 8}">Fase</text><line x1="450" y1="${H - 12}" x2="472" y2="${H - 12}" stroke="${COLOR_FASE.N}" stroke-width="3"/><text x="478" y="${H - 8}">Neutro</text></g>`;
  return s + '</svg>';
}

// ── DXF (CADCraft y cualquier CAD) ──────────────────────────────────────────
/** DXF en milímetros reales: módulos, carriles, cables por fase y textos, en capas con color. */
/** Texto seguro para DXF antiguo (ASCII): quita tildes y cambia símbolos que algunos lectores no entienden. */
export const aAscii = (t) => String(t ?? '').replace(/×/g, 'x').replace(/²/g, '2').replace(/Ω/g, 'ohm').replace(/Δ/g, 'D').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/[·•]/g, '-').replace(/[–—−→]/g, '-').replace(/[°º]/g, 'o').replace(/η/g, 'n').replace(/⇄/g, '<>').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '?');
export function cuadroADxf(cuadro) {
  const k = MM_POR_U / U; // dibujo → mm
  const lay = disposicion(cuadro); const grupos = gruposDeDiferenciales(cuadro);
  const ent = []; const capas = new Set(['0']);
  const Y = (y) => -y * k;
  const f2 = (v) => Number(v).toFixed(2);
  const linea = (capa, x1, y1, x2, y2) => { capas.add(capa); ent.push(['0', 'LINE', '8', capa, '10', f2(x1 * k), '20', f2(Y(y1)), '30', '0', '11', f2(x2 * k), '21', f2(Y(y2)), '31', '0'].join('\n')); };
  const rect = (capa, x, y, w, h) => { linea(capa, x, y, x + w, y); linea(capa, x + w, y, x + w, y + h); linea(capa, x + w, y + h, x, y + h); linea(capa, x, y + h, x, y); };
  const circulo = (capa, cx, cy, r) => { capas.add(capa); ent.push(['0', 'CIRCLE', '8', capa, '10', f2(cx * k), '20', f2(Y(cy)), '30', '0', '40', f2(r * k)].join('\n')); };
  const texto = (capa, x, y, alto, t, giro = 0) => { capas.add(capa); const e = ['0', 'TEXT', '8', capa, '10', f2(x * k), '20', f2(Y(y)), '30', '0', '40', f2(alto * k), '1', aAscii(t).replace(/[\r\n]+/g, ' ')]; if (giro) e.push('50', String(giro)); ent.push(e.join('\n')); };
  // texto que cabe: el alto se reduce hasta que el rótulo entra en el ancho disponible (así no se solapan los nombres)
  const ajustado = (capa, x, y, ancho, altoMax, t, giro = 0) => { const alto = Math.max(4, Math.min(altoMax, ancho / (Math.max(1, String(t).length) * 0.62))); texto(capa, x, y, alto, t, giro); };
  const capaDe = (m) => (m.tipo === 'diferencial' || m.tipo === 'magneto_dif' ? 'DIFERENCIAL' : m.tipo === 'magneto' ? 'MAGNETOTERMICO' : m.tipo === 'general' ? 'GENERAL' : /spd|rele/.test(m.tipo) ? 'SOBRETENSIONES' : /contador/.test(m.tipo) ? 'MEDIDA' : /dc|inversor/.test(m.tipo) ? 'SOLAR' : 'OTROS');
  texto('CUADRO-TEXTO', 0, -14, 16, `${cuadro.nombre || 'Cuadro eléctrico'} ${cuadro.tension || ''}`);
  lay.filas.forEach((fila, i) => {
    rect('CUADRO-CARRIL', -6, fila.y + 6, Math.max(fila.ancho, U * 8) + 12, ALTO - 12);
    linea('CUADRO-CARRIL', -6, fila.y + 30, Math.max(fila.ancho, U * 8) + 6, fila.y + 30); linea('CUADRO-CARRIL', -6, fila.y + ALTO - 30, Math.max(fila.ancho, U * 8) + 6, fila.y + ALTO - 30);
    texto('CUADRO-TEXTO', 0, fila.y + ALTO + 34, 11, `${fila.f.nombre || `Fila ${i + 1}`} · ${fila.mods.reduce((a, q) => a + q.u, 0)}/${U_POR_FILA} módulos`);
    for (const { m, x, u } of fila.mods) {
      const w = u * U; const capa = `CUADRO-${capaDe(m)}`;
      rect(capa, x, fila.y, w, ALTO);                                    // cuerpo del módulo
      rect(capa, x + 3, fila.y + 40, w - 6, ALTO - 80);                  // frontal
      if (['magneto', 'magneto_dif', 'diferencial', 'general', 'contactor', 'seccionador_dc'].includes(m.tipo)) {
        const lw = Math.min(w - 12, U * 1.3); const lx = x + (w - lw) / 2;
        rect('CUADRO-PALANCA', lx, fila.y + ALTO * 0.46, lw, ALTO * 0.2); linea('CUADRO-PALANCA', lx, fila.y + ALTO * 0.56, lx + lw, fila.y + ALTO * 0.56);
        if (m.tipo === 'diferencial' || m.tipo === 'magneto_dif') { rect('CUADRO-PALANCA', x + 8, fila.y + ALTO * 0.7, 18, 12); texto('CUADRO-TEXTO', x + 11, fila.y + ALTO * 0.7 + 3, 7, 'T'); }
      }
      if (m.tipo === 'spd' || m.tipo === 'spd_dc') { rect('CUADRO-SOBRETENSIONES', x + 8, fila.y + 80, w - 16, 70); linea('CUADRO-SOBRETENSIONES', x + w * 0.55, fila.y + 88, x + w * 0.4, fila.y + 118); linea('CUADRO-SOBRETENSIONES', x + w * 0.4, fila.y + 118, x + w * 0.6, fila.y + 118); linea('CUADRO-SOBRETENSIONES', x + w * 0.6, fila.y + 118, x + w * 0.45, fila.y + 146); }
      if (m.tipo === 'rele_tension' || /contador/.test(m.tipo)) { rect('CUADRO-MEDIDA', x + 8, fila.y + 84, w - 16, 56); texto('CUADRO-TEXTO', x + 12, fila.y + 118, 14, m.tipo === 'rele_tension' ? 'U>' : 'kWh'); }
      if (m.tipo === 'inversor') { rect('CUADRO-SOLAR', x + 10, fila.y + 70, w - 20, 120); linea('CUADRO-SOLAR', x + 10, fila.y + 190, x + w - 10, fila.y + 70); texto('CUADRO-TEXTO', x + 20, fila.y + 175, 14, '='); texto('CUADRO-TEXTO', x + w - 40, fila.y + 95, 14, '~'); }
      const ts = terminales(m); const n = m.tipo === 'inversor' ? 4 : ts.length; const cw = w / n;
      for (let c = 0; c < n; c++) for (const yy of [fila.y + 24, fila.y + ALTO - 24]) { circulo('CUADRO-BORNES', x + cw * c + cw / 2, yy, 11); linea('CUADRO-BORNES', x + cw * c + cw / 2 - 7, yy, x + cw * c + cw / 2 + 7, yy); }
      // rótulos: cada uno ajustado a su módulo; el nombre largo va en vertical para no pisar al vecino
      const rotulo = m.tipo === 'inversor' ? `${m.kw || ''}kW` : m.tipo === 'diferencial' ? `${m.amp || ''}A/${m.sens || 30}mA` : m.tipo === 'spd' ? `SPD ${m.clase || 'T2'}` : ['rele_tension', 'contador', 'contador_bidi', 'spd_dc'].includes(m.tipo) ? '' : `${m.curva || ''}${m.amp || ''}${m.tipo === 'general' || m.tipo === 'contactor' ? 'A' : ''}`;
      if (m.codigo) ajustado('CUADRO-TEXTO-CIRCUITO', x + 4, fila.y + ALTO * 0.3, w - 8, 18, m.codigo);
      if (rotulo) ajustado('CUADRO-TEXTO', x + 4, fila.y + ALTO * 0.8, w - 8, 13, rotulo);
      const nombre = m.etiqueta || TIPOS[m.tipo]?.nombre || '';
      if (nombre) texto('CUADRO-TEXTO', x + w / 2 + 4, fila.y + ALTO * 0.78 + 80, Math.min(11, w / 3), String(nombre).slice(0, 18), 90);
      if (m.tipo !== 'borna' && u === ts.length) ts.forEach((t, c) => {
        const cx = x + cw * c + cw / 2; const yr = yRail(fila, t);
        linea(`CUADRO-CABLE-${t === '+' ? 'DCP' : t === '-' ? 'DCN' : t}`, cx, fila.y + 11, cx, yr);
        texto('CUADRO-NUMERACION', cx + 6, fila.y - 40, 8, `${m.codigo ? m.codigo + ' ' : ''}${t}`, 90); // número del cable, junto al cable (no encima)
      });
    }
    for (const { dif, hijos } of grupos.values()) {
      const xs = [dif, ...hijos].map((m) => fila.mods.find((q) => q.m.id === m.id)).filter(Boolean); if (!xs.length) continue;
      const x1 = Math.min(...xs.map((q) => q.x)) + 2; const x2 = Math.max(...xs.map((q) => q.x + q.u * U)) - 2; const cod = hijos.map((h) => h.codigo).filter(Boolean);
      linea('CUADRO-GRUPOS', x1, fila.y + ALTO + 4, x1, fila.y + ALTO + 10); linea('CUADRO-GRUPOS', x1, fila.y + ALTO + 10, x2, fila.y + ALTO + 10); linea('CUADRO-GRUPOS', x2, fila.y + ALTO + 10, x2, fila.y + ALTO + 4);
      texto('CUADRO-GRUPOS', x1, fila.y + ALTO + 24, 10, `${dif.codigo || 'Dif.'} -> ${cod.length > 1 ? `${cod[0]}-${cod[cod.length - 1]}` : cod[0] || ''}`);
    }
  });
  const colorCapas = { '0': 7, 'CUADRO-CARRIL': 8, 'CUADRO-BORNES': 8, 'CUADRO-TEXTO': 2, 'CUADRO-TEXTO-CIRCUITO': 4, 'CUADRO-NUMERACION': 6, 'CUADRO-GRUPOS': 1, 'CUADRO-MAGNETOTERMICO': 5, 'CUADRO-DIFERENCIAL': 1, 'CUADRO-GENERAL': 7, 'CUADRO-SOBRETENSIONES': 2, 'CUADRO-MEDIDA': 3, 'CUADRO-SOLAR': 4, 'CUADRO-OTROS': 7, 'CUADRO-PALANCA': 9, 'CUADRO-CABLE-L1': ACI.L1, 'CUADRO-CABLE-L2': ACI.L2, 'CUADRO-CABLE-L3': ACI.L3, 'CUADRO-CABLE-N': ACI.N, 'CUADRO-CABLE-PE': ACI.PE, 'CUADRO-CABLE-DCP': 1, 'CUADRO-CABLE-DCN': 7 };
  const tabla = [...capas].map((c) => ['0', 'LAYER', '2', c, '70', '0', '62', String(colorCapas[c] || 7), '6', 'CONTINUOUS'].join('\n')).join('\n');
  return ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(capas.size), tabla, '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ent.join('\n'), '0', 'ENDSEC', '0', 'EOF'].join('\n') + '\n';
}

export const ESQUEMA_CUADRO = {
  type: 'object',
  properties: {
    nombre: { type: 'string' }, tension: { type: 'string' },
    filas: { type: 'array', items: { type: 'object', properties: { nombre: { type: 'string' }, modulos: { type: 'array', items: { type: 'object', properties: {
      tipo: { type: 'string', enum: Object.keys(TIPOS) }, polos: { type: 'string' }, amp: { type: 'number' }, curva: { type: 'string' }, sens: { type: 'number' },
      etiqueta: { type: 'string' }, fase: { type: 'string' }, potencia: { type: 'number' }, kw: { type: 'number' } }, required: ['tipo'] } } }, required: ['modulos'] } },
  },
  required: ['filas'],
};

export function construirPromptCuadro({ notas = '', hayBoceto = false } = {}) {
  const tipos = Object.entries(TIPOS).map(([id, t]) => `- ${id}: ${t.nombre} (polos posibles: ${t.polos.join(', ')})`).join('\n');
  return [
    'Eres un electricista proyectista español. Dibuja un cuadro eléctrico a partir de ' + (hayBoceto ? 'la imagen (boceto, foto o esquema) y ' : '') + 'las notas.',
    'Devuelve SOLO JSON con filas de carril DIN (máximo 24 unidades por fila; 1 polo = 1 unidad) y sus módulos, de izquierda a derecha.',
    'Tipos permitidos:', tipos,
    'Reglas: cada circuito lleva etiqueta corta (ALUMBRADO, ENCHUFES, HORNO…); curva B/C/D; calibre normalizado (6,10,16,20,25,32,40,50,63);',
    'diferencial 30 mA para circuitos de vivienda; reparte los monofásicos entre L1, L2 y L3; en solar usa fusible_dc por cadena, seccionador_dc, spd_dc, inversor y contador_bidi.',
    'No inventes marcas ni referencias. Si falta un dato, usa un valor típico y no lo comentes.',
    notas ? `Notas del usuario: ${notas}` : '',
  ].filter(Boolean).join('\n');
}

/** Valida lo que devuelve la IA y lo convierte en un cuadro seguro. */
export function normalizarCuadro(bruto) {
  let o = bruto;
  if (typeof o === 'string') { const m = o.match(/\{[\s\S]*\}/); try { o = JSON.parse(m ? m[0] : o); } catch { throw new Error('La IA no devolvió un cuadro válido.'); } }
  if (!o || !Array.isArray(o.filas) || !o.filas.length) throw new Error('La IA no devolvió filas de módulos.');
  const q = nuevoCuadro(String(o.nombre || 'Cuadro').slice(0, 60)); q.tension = String(o.tension || '230/400V').slice(0, 20); q.filas = [];
  let total = 0;
  for (const f of o.filas.slice(0, 12)) {
    const fila = nuevaFila(String(f.nombre || `Fila ${q.filas.length + 1}`).slice(0, 40));
    for (const m of (Array.isArray(f.modulos) ? f.modulos : []).slice(0, 60)) {
      if (!TIPOS[m?.tipo] || ++total > 400) continue;
      const t = TIPOS[m.tipo]; const polos = t.polos.includes(String(m.polos || '').toUpperCase()) ? String(m.polos).toUpperCase() : t.defecto.polos;
      const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 && Number(v) < 5000 ? Number(v) : d);
      fila.modulos.push(nuevoModulo(m.tipo, {
        polos, amp: num(m.amp, t.defecto.amp), curva: ['B', 'C', 'D'].includes(String(m.curva || '').toUpperCase()) ? String(m.curva).toUpperCase() : t.defecto.curva,
        sens: num(m.sens, t.defecto.sens), kw: num(m.kw, t.defecto.kw), etiqueta: String(m.etiqueta || '').slice(0, 28),
        fase: ['L1', 'L2', 'L3'].includes(m.fase) ? m.fase : undefined, potencia: num(m.potencia, undefined),
      }));
    }
    if (fila.modulos.length) q.filas.push(fila);
  }
  if (!q.filas.length) throw new Error('La IA no devolvió módulos reconocibles.');
  return q;
}

export async function dibujarCuadroIA({ invocar, notas = '', imagenes = [], archivos = [] }) {
  if (typeof invocar !== 'function') throw new Error('No hay IA disponible.');
  if (!notas.trim() && !imagenes.length && !archivos.length) throw new Error('Escribe qué cuadro quieres o pon una foto del boceto.');
  const salida = await invocar({
    prompt: construirPromptCuadro({ notas, hayBoceto: imagenes.length + archivos.length > 0 }),
    response_json_schema: ESQUEMA_CUADRO, ...(archivos.length ? { file_urls: archivos } : {}), ...(imagenes.length ? { imagenes } : {}), maxTokens: 12000,
  });
  return normalizarCuadro(salida);
}

export const EJEMPLO_VIVIENDA = 'Alumbrado salón C10 1200W\nAlumbrado dormitorios C10 900W\nEnchufes salón C16 3000W\nEnchufes cocina C20 3500W\nHorno C20 3500W\nLavadora C16 2500W\nTermo eléctrico C16 1500W\nAire acondicionado C20 2200W\nCalefacción C25 4000W';
