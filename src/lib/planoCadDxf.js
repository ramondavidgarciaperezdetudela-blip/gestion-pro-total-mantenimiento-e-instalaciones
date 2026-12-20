/**
 * planoCadDxf.js — exporta el plano a DXF en espacio modelo, a ESCALA REAL (1 unidad = 1 mm),
 * listo para abrirlo en AutoCAD, BricsCAD, LibreCAD, QCAD o DraftSight y seguir dibujando.
 *
 * Capas: MUROS, CAMARAS, EQUIPOS_<capa>, TUBERIAS, ELECTRICO, CONDUCTOS, COTAS, TEXTOS y las
 * formas CAD en la capa que tengan (FRIO, VENTILACION, ELECTRICO, SEGURIDAD, ESTRUCTURA).
 * Vuelve a entrar con «Importar» (el eje Y se invierte igual que en planoDxfImport, tal_cual).
 */
import { CAT_CAPA } from './planoFrigorificoCatalogo.js';
import { esCad, trazadoCad, arcoPorTresPuntos } from './planoCad.js';
import { textoAscii } from './planoDxfExport.js';

const par = (c, v) => `${c}\n${v}\n`;
const n = (v) => Number(Number(v).toFixed(3)).toString();
const CAPA_CAD = { frio: 'FRIO', ventilacion: 'VENTILACION', electrico: 'ELECTRICO', seguridad: 'SEGURIDAD', estructura: 'ESTRUCTURA' };
const ACI_CAPA = { MUROS: 7, CAMARAS: 5, TUBERIAS: 4, ELECTRICO: 30, CONDUCTOS: 3, COTAS: 8, TEXTOS: 7, FRIO: 4, VENTILACION: 3, SEGURIDAD: 1, ESTRUCTURA: 6 };

export function construirDXFModelo({ walls = [], elements = [], connections = [], scale = 50, nombre = 'plano' } = {}) {
  const ents = [];
  const capas = new Map();
  const X = (px) => (px / scale) * 1000;
  const Y = (py) => -(py / scale) * 1000; // el CAD tiene Y hacia arriba
  const capa = (c) => { if (!capas.has(c)) capas.set(c, ACI_CAPA[c] ?? 7); return c; };

  const linea = (L, a, b) => ents.push(par(0, 'LINE') + par(8, capa(L)) + par(10, n(X(a.x))) + par(20, n(Y(a.y))) + par(30, 0) + par(11, n(X(b.x))) + par(21, n(Y(b.y))) + par(31, 0));
  const poli = (L, pts, cerrada) => {
    let e = par(0, 'POLYLINE') + par(8, capa(L)) + par(66, 1) + par(10, 0) + par(20, 0) + par(30, 0) + par(70, cerrada ? 1 : 0);
    pts.forEach((p) => { e += par(0, 'VERTEX') + par(8, L) + par(10, n(X(p.x))) + par(20, n(Y(p.y))) + par(30, 0); });
    ents.push(e + par(0, 'SEQEND') + par(8, L));
  };
  const texto = (L, p, t, altoMm = 120, grados = 0) => {
    const tx = textoAscii(t); if (!tx.trim()) return;
    ents.push(par(0, 'TEXT') + par(8, capa(L)) + par(10, n(X(p.x))) + par(20, n(Y(p.y))) + par(30, 0) + par(40, n(altoMm)) + par(1, tx) + par(50, n(grados)));
  };

  // Paredes (en las cámaras, capa propia).
  for (const w of walls) linea(w.camara ? 'CAMARAS' : 'MUROS', { x: w.x1, y: w.y1 }, { x: w.x2, y: w.y2 });

  // Formas CAD.
  for (const el of elements) {
    if (!esCad(el)) continue;
    const L = CAPA_CAD[CAT_CAPA[el.cat]] || 'ESTRUCTURA';
    const { forma, points: p } = el.datos;
    if (forma === 'circulo') {
      ents.push(par(0, 'CIRCLE') + par(8, capa(L)) + par(10, n(X(p[0].x))) + par(20, n(Y(p[0].y))) + par(30, 0) + par(40, n(X(Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)))));
    } else if (forma === 'arco' && p.length >= 3) {
      const g = arcoPorTresPuntos(p[0], p[1], p[2]);
      if (!g) { linea(L, p[0], p[2]); continue; }
      // En pantalla (Y hacia abajo) un barrido positivo es horario; en el CAD, al invertir Y, pasa a ser antihorario inverso.
      const gr = (r) => ((((r * 180) / Math.PI) % 360) + 360) % 360;
      const ini = g.barrido >= 0 ? gr(-(g.a0 + g.barrido)) : gr(-g.a0);
      const fin = g.barrido >= 0 ? gr(-g.a0) : gr(-(g.a0 + g.barrido));
      ents.push(par(0, 'ARC') + par(8, capa(L)) + par(10, n(X(g.cx))) + par(20, n(Y(g.cy))) + par(30, 0) + par(40, n(X(g.radio))) + par(50, n(ini)) + par(51, n(fin)));
    } else {
      const { pts, cerrada } = trazadoCad(el);
      if (pts.length === 2 && !cerrada) linea(L, pts[0], pts[1]); else poli(L, pts, cerrada);
    }
  }

  // Trazos a mano alzada y cotas.
  for (const el of elements) {
    if (el.type === 'trazo' && el.datos?.points?.length > 1) poli('ESTRUCTURA', el.datos.points, false);
    else if (el.type === 'cota') {
      const a = { x: el.x, y: el.y }, b = { x: el.datos?.x2 ?? el.x, y: el.datos?.y2 ?? el.y };
      linea('COTAS', a, b);
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      const ang = (Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI;
      texto('COTAS', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, `${(l / scale).toFixed(2)} m`, 120, ang);
    } else if (el.type === 'texto') texto('TEXTOS', { x: el.x, y: el.y }, el.datos?.text || '', 150);
  }

  // Equipos: su huella con giro + etiqueta.
  for (const el of elements) {
    if (esCad(el) || ['trazo', 'cota', 'texto'].includes(el.type)) continue;
    const w = (el.w_m || 0.5) * scale, h = (el.h_m || 0.5) * scale;
    const a = ((Number(el.rot) || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([dx, dy]) => ({ x: el.x + dx * c - dy * s, y: el.y + dx * s + dy * c }));
    const L = `EQUIPOS_${(CAPA_CAD[CAT_CAPA[el.cat]] || 'FRIO')}`;
    poli(L, pts, true);
    texto('TEXTOS', { x: el.x - w / 2, y: el.y + h / 2 + 12 }, el.label || el.type, 100);
  }

  // Conexiones (tuberías, cables, conductos, desagües).
  const porId = new Map(elements.map((e) => [e.id, e]));
  const capaConn = { refrigerante: 'TUBERIAS', desague: 'DESAGUES', electrica: 'ELECTRICO', conducto: 'CONDUCTOS', agua_fria: 'AGUA-FRIA', acs: 'ACS', calefaccion: 'CALEFACCION', gas: 'GAS', solar_ida: 'SOLAR-IDA', solar_retorno: 'SOLAR-RETORNO', retorno_acs: 'ACS-RETORNO' };
  for (const c of connections) {
    const a = porId.get(c.from_id), b = porId.get(c.to_id);
    if (!a || !b) continue;
    poli(capaConn[c.type] || 'TUBERIAS', [{ x: a.x, y: a.y }, ...(c.path || []), { x: b.x, y: b.y }], false);
  }

  const nombres = [...capas.keys()];
  const cab = par(0, 'SECTION') + par(2, 'HEADER') + par(9, '$ACADVER') + par(1, 'AC1009') + par(9, '$INSUNITS') + par(70, 4) + par(0, 'ENDSEC');
  const tablas = par(0, 'SECTION') + par(2, 'TABLES')
    + par(0, 'TABLE') + par(2, 'LTYPE') + par(70, 1) + par(0, 'LTYPE') + par(2, 'CONTINUOUS') + par(70, 0) + par(3, 'Solid line') + par(72, 65) + par(73, 0) + par(40, 0) + par(0, 'ENDTAB')
    + par(0, 'TABLE') + par(2, 'LAYER') + par(70, nombres.length + 1) + par(0, 'LAYER') + par(2, '0') + par(70, 0) + par(62, 7) + par(6, 'CONTINUOUS')
    + nombres.map((q) => par(0, 'LAYER') + par(2, q) + par(70, 0) + par(62, capas.get(q)) + par(6, 'CONTINUOUS')).join('')
    + par(0, 'ENDTAB') + par(0, 'ENDSEC');
  const texto_ = cab + tablas + par(0, 'SECTION') + par(2, 'ENTITIES') + ents.join('') + par(0, 'ENDSEC') + par(0, 'EOF');
  return { texto: texto_, capas: nombres, entidades: ents.length, nombre };
}

export function exportarDXFModelo(datos, nombreArchivo = 'plano') {
  const r = construirDXFModelo(datos);
  const blob = new Blob([r.texto], { type: 'application/dxf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${nombreArchivo}.dxf`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return r;
}
