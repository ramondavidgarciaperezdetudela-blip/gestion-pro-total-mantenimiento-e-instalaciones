// Contenido de un cuadro eléctrico o de control colocado en el plano: lista de elementos a montar con sus
// características técnicas, dibujo del cuadro y esquema unifilar. Se apoya en el modelo de cuadroElectrico.js
// (filas de módulos), así el mismo cuadro se puede dibujar, listar y exportar.
import { TIPOS, nuevoModulo, nuevaFila, unidadesDe, U_POR_FILA } from './cuadroElectrico.js';
import { linea, txt, conductores, magneto, diferencial, interruptor, fusible, spd, tierra, etiqueta, marco, cabecera, INK, ROJO, AZUL, VERDE } from './unifilar.js';

export const GRUPOS = { proteccion: 'Protección', maniobra: 'Maniobra y motores', control: 'Mando y control', medida: 'Medida', distribucion: 'Distribución', solar: 'Solar' };
const TIPOS_PLANO = ['general', 'seccionador', 'fusible', 'spd', 'rele_tension', 'diferencial', 'magneto', 'magneto_dif', 'contactor', 'guardamotor', 'rele_termico', 'arrancador',
  'rele_aux', 'fuente', 'controlador', 'sonda', 'reloj', 'contador', 'borna'];
export const TIPOS_DE_CUADRO = TIPOS_PLANO.map((id) => ({ id, ...TIPOS[id] }));

/** Campos que se piden para cada tipo de elemento del cuadro (además de marca, modelo y circuito). */
export function camposDe(tipo) {
  const t = TIPOS[tipo]; if (!t) return [];
  const op = (id, etiqueta, opciones) => ({ id, etiqueta, opciones });
  const c = [op('polos', 'Polos', t.polos)];
  const AMP = ['2', '4', '6', '10', '13', '16', '20', '25', '32', '40', '50', '63', '80', '100', '125', '160', '250'];
  if (!['spd', 'rele_tension', 'controlador', 'sonda', 'contador'].includes(tipo)) c.push(op('amp', 'Intensidad nominal (A)', AMP));
  if (['magneto', 'magneto_dif'].includes(tipo)) c.push(op('curva', 'Curva', ['B', 'C', 'D', 'K']));
  if (['diferencial', 'magneto_dif'].includes(tipo)) { c.push(op('sens', 'Sensibilidad (mA)', ['10', '30', '100', '300', '500'])); c.push(op('clase_dif', 'Clase', ['AC', 'A', 'A-Si', 'F', 'B'])); }
  if (['magneto', 'magneto_dif', 'general', 'diferencial', 'seccionador', 'fusible', 'guardamotor'].includes(tipo)) c.push(op('poder_corte', 'Poder de corte (kA)', ['3', '4.5', '6', '10', '15', '25', '36', '50']));
  if (tipo === 'spd') { c.push(op('clase', 'Tipo', ['T1', 'T2', 'T1+T2', 'T3'])); c.push(op('up_kv', 'Nivel de protección Up (kV)', ['0.9', '1.2', '1.5', '2', '2.5'])); c.push(op('in_ka', 'In 8/20 (kA)', ['5', '10', '15', '20', '30'])); }
  if (tipo === 'contactor') { c.push(op('categoria', 'Categoría', ['AC-1', 'AC-3', 'AC-4'])); c.push(op('bobina', 'Bobina', ['24 V AC', '24 V DC', '230 V AC', '400 V AC'])); }
  if (tipo === 'fusible') c.push(op('clase_fus', 'Clase', ['gG', 'aM', 'gL', 'gR']));
  if (tipo === 'seccionador' || tipo === 'general') c.push(op('mando', 'Mando', ['Manual', 'Con candado', 'Motorizado']));
  if (tipo === 'guardamotor' || tipo === 'rele_termico') c.push(op('clase_disp', 'Clase de disparo', ['10A', '10', '20', '30']));
  if (tipo === 'fuente') c.push(op('salida', 'Salida', ['24 V DC', '12 V DC', '24 V AC']));
  if (tipo === 'sonda') c.push(op('tipo_sonda', 'Tipo', ['NTC 10k', 'PT100', 'PT1000', 'PTC', 'Termopar K', 'Presión 4-20 mA', 'Presostato', 'Humedad', 'Otro']));
  if (tipo === 'controlador') c.push(op('tipo_ctrl', 'Tipo', ['Termostato digital', 'Controlador de frío con desescarche', 'PLC', 'Regulador de presión', 'Otro']));
  return c;
}

/** Elemento nuevo con datos de partida según el tipo y el uso. */
export function nuevoElemento(tipo, extra = {}) { return nuevoModulo(tipo, { marca: '', modelo: '', circuito: '', cantidad: 1, ...extra }); }

/** Texto con las características técnicas de un elemento: «C 16 A · 1P+N · 6 kA». */
export function caracteristicas(m) {
  const d = [];
  const t = m.tipo;
  if (t === 'magneto' || t === 'magneto_dif') d.push(`${m.curva || 'C'} ${m.amp || ''} A`);
  else if (m.amp) d.push(`${m.amp} A`);
  if (m.polos) d.push(m.polos);
  if (m.sens && ['diferencial', 'magneto_dif'].includes(t)) d.push(`${m.sens} mA${m.clase_dif ? ' clase ' + m.clase_dif : ''}`);
  if (t === 'spd') d.push(`Tipo ${String(m.clase || 'T2').replace('T', '')}`, m.up_kv && `Up ${m.up_kv} kV`, m.in_ka && `In ${m.in_ka} kA`);
  if (m.poder_corte) d.push(`${m.poder_corte} kA`);
  if (t === 'contactor') d.push(m.categoria, m.bobina && `bobina ${m.bobina}`);
  if (t === 'fusible') d.push(m.clase_fus);
  if (m.mando && m.mando !== 'Manual') d.push(m.mando);
  if (m.clase_disp) d.push(`clase ${m.clase_disp}`);
  if (t === 'fuente') d.push(m.salida);
  if (t === 'sonda') d.push(m.tipo_sonda);
  if (t === 'controlador') d.push(m.tipo_ctrl);
  return d.filter(Boolean).join(' · ');
}

export const lista = (cuadro) => (cuadro?.filas || []).flatMap((f) => f.modulos);

/** Reparte los elementos en filas de carril de U_POR_FILA módulos. */
export function repartirFilas(mods, nombre = 'Cuadro', tension = '230/400V') {
  const filas = []; let fila = null; let u = 0;
  mods.forEach((m) => {
    const w = unidadesDe(m);
    if (!fila || u + w > U_POR_FILA) { fila = nuevaFila(`Fila ${filas.length + 1}`, []); filas.push(fila); u = 0; }
    fila.modulos.push(m); u += w;
  });
  if (!filas.length) filas.push(nuevaFila('Fila 1', []));
  return { nombre, tension, filas };
}

/** Filas de la tabla «Elementos a instalar en el cuadro». */
export function tablaElementos(cuadro) {
  return lista(cuadro).map((m, i) => ({ n: i + 1, tipo: m.tipo, nombre: TIPOS[m.tipo]?.nombre || m.tipo, grupo: GRUPOS[TIPOS[m.tipo]?.grupo] || '', carac: caracteristicas(m),
    marca: [m.marca, m.modelo].filter(Boolean).join(' '), circuito: m.circuito || m.etiqueta || '', cantidad: Number(m.cantidad) || 1, modulos: unidadesDe(m) }));
}

/** Resumen por tipo y módulos de carril ocupados frente a los previstos. */
export const TAMANOS_CUADRO = [12, 18, 24, 36, 48, 72, 96, 144];
export const tamanoNecesario = (ocupados) => TAMANOS_CUADRO.find((t) => t >= ocupados) || ocupados;
export function resumenMontaje(cuadro, modulosPrevistos) {
  const mods = lista(cuadro); const por = {}; let ocupados = 0;
  mods.forEach((m) => { const q = Number(m.cantidad) || 1; por[m.tipo] = (por[m.tipo] || 0) + q; ocupados += unidadesDe(m) * q; });
  const avisos = [];
  if (modulosPrevistos && ocupados > modulosPrevistos) avisos.push(`Los elementos ocupan ${ocupados} módulos y el cuadro previsto tiene ${modulosPrevistos}: al guardar se ampliará a ${tamanoNecesario(ocupados)} módulos (con un 20 % de reserva sería ${tamanoNecesario(Math.ceil(ocupados * 1.2))}).`);
  const hayDif = mods.some((m) => m.tipo === 'diferencial' || m.tipo === 'magneto_dif');
  if (mods.some((m) => m.tipo === 'magneto') && !hayDif) avisos.push('No hay ningún diferencial: los circuitos de fuerza y alumbrado lo necesitan (ITC-BT-24).');
  if (!mods.some((m) => ['general', 'seccionador'].includes(m.tipo)) && mods.length) avisos.push('Falta el interruptor general o seccionador de cabecera.');
  mods.forEach((m) => { if (m.tipo === 'contactor' && !mods.some((x) => ['guardamotor', 'rele_termico'].includes(x.tipo)) && Number(m.amp) >= 9) { /* sin aviso por contactor suelto */ } });
  return { porTipo: por, ocupados, avisos };
}

/** Montaje habitual para un grupo de frío o una cámara: cabecera, protección de sobretensiones, diferencial y salidas. */
export function montajeTipico(uso = 'camara', tri = true) {
  const P = tri ? '3P+N' : '1P+N'; const o = (t, x) => nuevoElemento(t, x);
  const m = [
    o('general', { polos: tri ? '4P' : '2P', amp: tri ? '63' : '40', etiqueta: 'General' }),
    o('spd', { polos: P, clase: 'T2', up_kv: '1.5', in_ka: '20', etiqueta: 'SPD' }),
    o('diferencial', { polos: tri ? '4P' : '2P', amp: '40', sens: '300', clase_dif: 'A', etiqueta: 'D1', circuito: 'Frío (compresor y ventiladores)' }),
    o('magneto', { polos: tri ? '3P' : '1P+N', amp: '25', curva: 'D', poder_corte: '6', etiqueta: 'Q1', circuito: 'Compresor', potencia: '' }),
    o('contactor', { polos: tri ? '3P' : '2P', amp: '25', categoria: 'AC-3', bobina: '230 V AC', etiqueta: 'KM1', circuito: 'Compresor' }),
    o('guardamotor', { polos: '3P', amp: '14', clase_disp: '10', poder_corte: '50', etiqueta: 'QM1', circuito: 'Compresor' }),
    o('magneto', { polos: '1P+N', amp: '10', curva: 'C', poder_corte: '6', etiqueta: 'Q2', circuito: 'Ventiladores evaporador' }),
    o('contactor', { polos: '2P', amp: '16', categoria: 'AC-1', bobina: '230 V AC', etiqueta: 'KM2', circuito: 'Ventiladores evaporador' }),
    o('diferencial', { polos: '2P', amp: '25', sens: '30', clase_dif: 'A', etiqueta: 'D2', circuito: 'Alumbrado y resistencias' }),
    o('magneto', { polos: '1P+N', amp: '10', curva: 'C', poder_corte: '6', etiqueta: 'Q3', circuito: 'Alumbrado de cámara' }),
    o('magneto', { polos: '1P+N', amp: '16', curva: 'C', poder_corte: '6', etiqueta: 'Q4', circuito: 'Resistencias de desescarche' }),
    o('contactor', { polos: '2P', amp: '25', categoria: 'AC-1', bobina: '230 V AC', etiqueta: 'KM3', circuito: 'Resistencias de desescarche' }),
    o('fuente', { amp: '2', salida: '24 V DC', etiqueta: 'PS', circuito: 'Mando' }),
    o('controlador', { tipo_ctrl: 'Controlador de frío con desescarche', etiqueta: 'REG', circuito: 'Regulación de temperatura' }),
    o('sonda', { tipo_sonda: 'NTC 10k', etiqueta: 'S1', circuito: 'Sonda de cámara' }),
    o('sonda', { tipo_sonda: 'NTC 10k', etiqueta: 'S2', circuito: 'Sonda de desescarche' }),
  ];
  if (uso !== 'camara') return m.filter((x) => x.tipo !== 'sonda');
  return m;
}

// ───────── Esquema unifilar del cuadro del plano ─────────
const CAJA = { magneto: 'Q', diferencial: 'D', contactor: 'KM', guardamotor: 'QM', rele_termico: 'FR', arrancador: 'SS', fusible: 'F', seccionador: 'QS', general: 'IG' };
const resumenCorto = (m) => caracteristicas(m).split(' · ').slice(0, 2).join(' · ');
const trz = (m) => /^(3P|4P)/i.test(m.polos || '');
const CADENA = ['contactor', 'guardamotor', 'rele_termico', 'arrancador', 'fusible', 'seccionador'];

/** Agrupa los elementos en cabecera, grupos de diferencial con sus salidas, y elementos de mando. */
export function estructuraUnifilar(cuadro) {
  const mods = lista(cuadro); const cab = []; const grupos = []; const mando = [];
  let g = null; let salida = null; let enSalidas = false;
  for (const m of mods) {
    if (['controlador', 'sonda', 'fuente', 'rele_aux', 'reloj', 'contador', 'borna'].includes(m.tipo)) { mando.push(m); continue; }
    if (!enSalidas && ['general', 'seccionador', 'spd', 'rele_tension', 'spd_dc', 'fusible'].includes(m.tipo)) { cab.push(m); continue; }
    enSalidas = true;
    if (m.tipo === 'diferencial') { g = { dif: m, salidas: [] }; grupos.push(g); salida = null; continue; }
    if (m.tipo === 'magneto' || m.tipo === 'magneto_dif') {
      if (!g && m.tipo === 'magneto') { g = { dif: null, salidas: [] }; grupos.push(g); }
      salida = { cab: m, cadena: [] };
      if (m.tipo === 'magneto_dif') { grupos.push({ dif: null, propio: true, salidas: [salida] }); g = null; }
      else g.salidas.push(salida);
      continue;
    }
    if (CADENA.includes(m.tipo)) { if (salida) salida.cadena.push(m); else cab.push(m); }
  }
  return { cab, grupos, mando };
}

const simbolo = (m, x, y) => {
  if (m.tipo === 'contactor') return linea(x, y, x, y + 10) + linea(x, y + 10, x + 11, y + 30) + linea(x, y + 30, x, y + 42) + `<rect x="${x - 8}" y="${y + 10}" width="22" height="20" fill="none" stroke="${AZUL}" stroke-dasharray="3 2" stroke-width="1.2"/>`;
  if (m.tipo === 'guardamotor' || m.tipo === 'rele_termico') return linea(x, y, x, y + 42) + `<rect x="${x - 9}" y="${y + 10}" width="18" height="22" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + `<path d="M ${x - 5} ${y + 24} q 3 -10 5 0 t 5 0" fill="none" stroke="${ROJO}" stroke-width="1.3"/>`;
  if (m.tipo === 'arrancador') return linea(x, y, x, y + 42) + `<rect x="${x - 12}" y="${y + 8}" width="24" height="26" fill="#fdf2e0" stroke="${INK}" stroke-width="1.5"/>` + txt(x, y + 25, 'SS', { size: 10, anchor: 'middle', bold: true });
  if (m.tipo === 'fusible') return fusible(x, y);
  if (m.tipo === 'seccionador' || m.tipo === 'general') return interruptor(x, y);
  if (m.tipo === 'diferencial') return diferencial(x, y);
  return magneto(x, y);
};

/** SVG del esquema unifilar a partir de los elementos del cuadro. */
export function svgUnifilarPlano(cuadro, { nombre = 'Cuadro', carga = '' } = {}) {
  const { cab, grupos, mando } = estructuraUnifilar(cuadro);
  const tri = lista(cuadro).some((m) => trz(m));
  const salidas = grupos.flatMap((g) => g.salidas);
  const COL = 150; const n = Math.max(1, salidas.length);
  const W = Math.max(900, 170 + n * COL + 60);
  const maxCad = Math.max(0, ...salidas.map((s) => s.cadena.length));
  const Y = { bus: 250, dif: 290, sub: 360, mag: 392, cad: 480, carga: 480 + maxCad * 64 + 20 };
  const mandoH = mando.length ? 40 + Math.ceil(mando.length / Math.max(1, Math.floor((W - 80) / 190))) * 46 : 0;
  const H = Y.carga + 110 + mandoH + 70;
  let s = marco(W, H, 'ESQUEMA UNIFILAR', nombre, `${tri ? 'trifásico 3N~ 400/230 V' : 'monofásico 1N~ 230 V'} · 50 Hz${carga ? ' · ' + carga : ''}`);
  // acometida y cabecera
  const xA = 70; s += linea(xA, 84, xA, Y.bus - 8, INK, 1.8) + `<circle cx="${xA}" cy="84" r="10" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + txt(xA, 88, '~', { size: 14, anchor: 'middle', bold: true });
  s += txt(xA + 16, 80, 'Acometida', { size: 11, bold: true }) + txt(xA + 16, 93, tri ? '3N~ 400/230 V' : '1N~ 230 V', { size: 10, color: '#44505f' });
  const cabSerie = cab.filter((m) => !['spd', 'rele_tension', 'spd_dc'].includes(m.tipo));
  cabSerie.forEach((m, i) => {
    const y = 108 + i * 0; // en serie sobre la bajada, repartidos
    const yy = 100 + i * ((Y.bus - 130) / Math.max(1, cabSerie.length));
    s += `<rect x="${xA - 3}" y="${yy - 2}" width="6" height="52" fill="#fff"/>` + simbolo(m, xA, yy) + conductores(xA, yy - 14, tri ? 4 : 2);
    s += etiqueta(xA + 18, yy + 8, [`${CAJA[m.tipo] || ''} ${TIPOS[m.tipo]?.nombre || ''}`.trim(), resumenCorto(m), [m.marca, m.modelo].filter(Boolean).join(' ')].filter(Boolean));
  });
  const prot = cab.filter((m) => ['spd', 'rele_tension', 'spd_dc'].includes(m.tipo));
  prot.forEach((m, i) => {
    const xs = xA + 240 + i * 220;
    s += linea(xs, Y.bus, xs, Y.bus - 10) + spd(xs, Y.bus - 50) + `<g transform="translate(0 ${2 * (Y.bus - 50)}) scale(1 -1)">${tierra(xs, Y.bus - 50 - 0 + 0)}</g>`.replace(/^/, '');
    s += etiqueta(xs + 20, Y.bus - 76, [m.tipo === 'spd' ? `SPD ${m.clase || 'T2'}` : 'Relé de sobretensión permanente', resumenCorto(m)].filter(Boolean));
  });
  const x1 = 150 + (n - 1) * COL + 30;
  s += linea(xA, Y.bus, x1, Y.bus, INK, 3.2) + txt(xA + 8, Y.bus - 8, `Embarrado ${tri ? 'L1·L2·L3·N' : 'F·N'} + PE`, { size: 10, color: '#44505f' });
  // salidas
  let col = 0;
  for (const g of grupos) {
    const k = g.salidas.length; const xi = 150 + col * COL; const xf = 150 + (col + k - 1) * COL; const xm = (xi + xf) / 2;
    if (g.dif) {
      s += linea(xm, Y.bus, xm, Y.dif) + diferencial(xm, Y.dif) + linea(xm, Y.dif + 42, xm, Y.sub) + (k > 1 ? linea(xi, Y.sub, xf, Y.sub, INK, 2.6) : '');
      s += etiqueta(xm + 30, Y.dif + 8, [`${g.dif.etiqueta || 'Dif.'} · ${g.dif.amp || ''} A`, `${g.dif.sens || 30} mA clase ${g.dif.clase_dif || 'A'}`, g.dif.circuito || '', [g.dif.marca, g.dif.modelo].filter(Boolean).join(' ')].filter(Boolean));
      s += `<rect x="${xi - 46}" y="${Y.dif - 10}" width="${xf - xi + 92}" height="${Y.carga - Y.dif + 88}" fill="none" stroke="#b8c4d6" stroke-dasharray="5 4" rx="8"/>`;
    }
    g.salidas.forEach((sa, j) => {
      const x = 150 + (col + j) * COL; const m = sa.cab; const t = trz(m);
      s += linea(x, g.dif ? Y.sub : Y.bus, x, Y.mag) + (g.propio ? magneto(x, Y.mag, { rcd: true }) : magneto(x, Y.mag));
      s += txt(x + 14, Y.mag + 12, m.etiqueta || `Q${col + j + 1}`, { size: 11, bold: true, color: AZUL }) + txt(x + 14, Y.mag + 24, `${m.curva || 'C'}${m.amp || ''} A ${m.polos || ''}`, { size: 9, bold: true });
      if (m.poder_corte) s += txt(x + 14, Y.mag + 36, `${m.poder_corte} kA`, { size: 9, color: '#44505f' });
      s += linea(x, Y.mag + 42, x, Y.cad - 6) + conductores(x, Y.mag + 62, t ? 4 : 2);
      sa.cadena.forEach((c, q) => {
        const y = Y.cad + q * 64;
        s += simbolo(c, x, y) + linea(x, y + 42, x, y + 64);
        s += txt(x + 16, y + 14, c.etiqueta || CAJA[c.tipo] || '', { size: 10, bold: true, color: AZUL }) + txt(x + 16, y + 26, resumenCorto(c).slice(0, 22), { size: 9 });
      });
      const yc = Y.carga; s += linea(x, yc - 22 + 0, x, yc);
      s += `<rect x="${x - 56}" y="${yc}" width="112" height="74" rx="6" fill="#f3f7fc" stroke="${AZUL}" stroke-width="1.4"/>`;
      s += `<circle cx="${x}" cy="${yc + 22}" r="12" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + txt(x, yc + 26, /compresor|motor|ventilador|bomba/i.test(sa.cab.circuito || '') ? 'M' : '~', { size: 12, anchor: 'middle', bold: true });
      s += txt(x, yc + 50, (m.circuito || 'Circuito').slice(0, 20), { size: 10, anchor: 'middle', bold: true }) + txt(x, yc + 63, [m.potencia && `${m.potencia} W`, m.seccion && `${m.seccion} mm²`].filter(Boolean).join(' · '), { size: 9, anchor: 'middle', color: '#44505f' });
    });
    col += k;
  }
  // mando y control
  if (mando.length) {
    const y0 = Y.carga + 100; s += linea(24, y0 - 6, W - 24, y0 - 6, '#b8c4d6', 1) + txt(24, y0 + 10, 'MANDO Y CONTROL', { size: 12, bold: true });
    const por = Math.max(1, Math.floor((W - 80) / 190));
    mando.forEach((m, i) => { const x = 40 + (i % por) * 190; const y = y0 + 22 + Math.floor(i / por) * 46;
      s += `<rect x="${x}" y="${y}" width="178" height="38" rx="5" fill="#fff" stroke="${VERDE}" stroke-width="1.3" stroke-dasharray="${m.tipo === 'sonda' ? '4 3' : '0'}"/>`;
      s += txt(x + 6, y + 15, `${m.etiqueta || ''} ${TIPOS[m.tipo]?.nombre || ''}`.slice(0, 30), { size: 10, bold: true }) + txt(x + 6, y + 29, [resumenCorto(m), [m.marca, m.modelo].filter(Boolean).join(' ')].filter(Boolean).join(' · ').slice(0, 34), { size: 9, color: '#44505f' }); });
  }
  s += txt(W - 24, H - 12, 'Esquema generado a partir de los elementos del cuadro · orientativo, no sustituye al proyecto firmado.', { size: 9, anchor: 'end', color: '#6a7686' });
  return cabecera(W, H, s);
}
