// Tablas y cifras clave de cada cálculo (pantalla y memoria técnica).
import { TIPOS_INSTALACION } from './calculos.js';
import { NOMBRES, NORMA } from './estilo.js';

export function tablaResultados(tipo, r) {
  if (tipo === 'calefaccion') return { cab: ['Estancia', 'T. int. °C', 'Pérdidas W', 'W/m²', 'Emisor', 'Caudal l/h', 'Tubo', 'Long. m'], filas: r.salas.map((s) => [s.nombre, s.tInt, s.emite ? s.potencia : '—', s.emite ? Math.round(s.potencia / s.area) : '—', !s.emite ? 'Sin calefacción' : s.suelo ? `Suelo radiante: ${s.suelo.tubo} m, ${s.suelo.circuitos} circ.` : `${s.elementos} elementos`, s.emite ? s.caudalLh : '—', s.emite ? `Ø${s.ramal.dn}` : '—', s.emite ? s.longitud : '—']) };
  if (tipo === 'ventilacion') return { cab: ['Estancia', 'Función', 'Caudal l/s', 'Conducto Ø mm', 'Velocidad m/s', 'Criterio'], filas: r.salas.map((s) => [s.nombre, s.modo === 'extraccion' ? 'Extracción' : s.modo === 'admision' ? 'Admisión' : 'Paso', s.q, s.conducto ? s.conducto.di : '—', s.conducto ? s.conducto.v : '—', s.nota]) };
  if (tipo === 'agua') return { cab: ['Local', 'Aparatos', 'Q instalado l/s', 'Q cálculo l/s', 'Tubo', 'Velocidad m/s', 'Long. m'], filas: r.salas.map((s) => [s.nombre, s.aparatos.map((a) => `${a.cant} ${a.nombre}`).join(', '), s.qInst, s.qCalc, `Ø${s.ramal.dn}`, s.ramal.v, s.longitud]) };
  if (tipo === 'desague') return { cab: ['Local', 'Aparatos', 'UD', 'Ramal Ø mm', 'Long. m'], filas: r.salas.map((s) => [s.nombre, s.aparatos.map((a) => `${a.cant} ${a.nombre}`).join(', '), s.ud, s.dn, s.longitud]) };
  return { cab: ['Local', 'Aparatos', 'Potencia kW', 'Caudal m³/h', 'Tubo', 'Long. m', 'Ventilación cm²'], filas: r.salas.map((s) => [s.nombre, s.aparatos.map((a) => `${a.cant} ${a.nombre}`).join(', '), s.kw, s.q, `Ø${s.dn}`, s.longitud, s.abertura]) };
}
export function cifrasClave(tipo, r) {
  if (tipo === 'calefaccion') return [['Potencia total', `${(r.total / 1000).toFixed(2)} kW`], ['Caldera', `${r.caldera} kW`], ['Caudal total', `${r.qTotal} l/h`], ['Tubería general', `Ø${r.general.dn} mm`], ['Altura de bomba', `${r.alturaBomba} m.c.a.`]];
  if (tipo === 'ventilacion') return [['Extracción', `${r.qExt} l/s`], ['Admisión', `${r.qAdm} l/s`], ['Extractor', `${r.extractor} m³/h`], ['Colector', `Ø${r.colector.di} mm`]];
  if (tipo === 'agua') return [['Aparatos', r.nAparatos], ['Coef. simultaneidad', r.kv], ['Caudal de cálculo', `${r.qGen} l/s`], ['Acometida/general', `Ø${r.general.dn} mm`], ['Presión final', `${r.presionFinal} kPa`], ['Acumulador ACS', `${r.acumulador} l`]];
  if (tipo === 'desague') return [['Unidades de desagüe', r.ud], ['Bajante', `Ø${r.bajante} mm`], ['Colector', `Ø${r.colector} mm`], ['Bajante pluvial', `Ø${r.pluvial} mm`], ['Caudal pluvial', `${r.caudalPluvial} l/s`]];
  return [['Potencia instalada', `${r.kw} kW`], ['Caudal', `${r.q} m³/h`], ['Tubería general', `Ø${r.general.dn} mm`], ['Pérdida de carga', `${r.perdida} mbar (máx. ${r.perdidaMax})`]];
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sec = (c) => `<section class="pag hor">${c}</section>`;
const fig = (titulo, svg) => `<section class="pag fig hor"><h2>${esc(titulo)}</h2><div class="cuerpo">${svg}</div></section>`;
const css = `@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:12px;margin:0}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;border-bottom:2px solid #0b4a99;padding-bottom:3px;margin:0 0 8px}section.pag{page-break-before:always;break-before:page}section.pag:first-of-type{page-break-before:auto;break-before:auto}section.fig{overflow:hidden;page-break-inside:avoid;height:188mm}section.fig .cuerpo{height:calc(100% - 14mm)}section.fig .cuerpo svg{display:block;width:100%;height:100%}table{border-collapse:collapse;width:100%;margin-bottom:8px}thead{display:table-header-group}tr{page-break-inside:avoid}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left;font-size:11px}.e-error{color:#b00020}.e-aviso{color:#a15c00}.e-ok{color:#1b7a2e}.peq{font-size:10px;color:#555}.cifras{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.cifras div{border:1px solid #bbb;border-radius:6px;padding:4px 10px}.cifras b{display:block;font-size:14px}`;

/** Memoria técnica A4 de las instalaciones calculadas: una hoja por apartado y por plano. */
export function memoriaInstalaciones(m, resultados, svgs, o = {}) {
  const hoy = new Date().toLocaleDateString('es-ES'); const tipos = Object.keys(resultados);
  let h = `<!doctype html><html><head><meta charset="utf-8"><title>Memoria de instalaciones — ${esc(m.nombre)}</title><style>${css}</style></head><body>`;
  let p1 = `<h1>Memoria técnica de instalaciones — ${esc(m.nombre)}</h1><div class="peq">${o.cliente ? `Cliente: ${esc(o.cliente)} · ` : ''}${hoy} · Documento orientativo; debe validarlo un técnico competente</div><h2 style="margin-top:12px">1. Resumen y revisión de normativa</h2><table><thead><tr><th>Instalación</th><th>Normativa</th><th>Correcto</th><th>Avisos</th><th>Errores</th></tr></thead>`;
  tipos.forEach((t) => { const r = resultados[t]; p1 += `<tr><td>${esc(NOMBRES[t])}</td><td>${esc(NORMA[t])}</td><td class="e-ok">${r.ok}</td><td class="e-aviso">${r.aviso}</td><td class="e-error">${r.error}</td></tr>`; });
  p1 += `</table><p class="peq">Estancias: ${esc(m.estancias.map((e) => `${e.nombre} (${e.largo}×${e.ancho} m)`).join(' · '))}</p>`;
  h += sec(p1);
  tipos.forEach((t, i) => {
    const r = resultados[t]; const tb = tablaResultados(t, r);
    let c = `<h2>${i + 2}. ${esc(TIPOS_INSTALACION[t])} — cálculo</h2><div class="cifras">${cifrasClave(t, r).map(([a, b]) => `<div>${esc(a)}<b>${esc(b)}</b></div>`).join('')}</div>`;
    c += `<table><thead><tr>${tb.cab.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead>${tb.filas.map((f) => `<tr>${f.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
    c += `<h2 style="margin-top:10px">Revisión de normativa</h2><table><thead><tr><th></th><th>Referencia</th><th>Punto</th><th>Detalle</th></tr></thead>${r.items.map((x) => `<tr><td class="e-${x.estado}">${x.estado === 'ok' ? '✔' : x.estado === 'error' ? '✖' : '!'}</td><td>${esc(x.ref)}</td><td>${esc(x.titulo)}</td><td>${esc(x.detalle)}</td></tr>`).join('')}</table>`;
    h += sec(c);
    if (svgs[t]) h += fig(`${i + 2}.1 Plano — ${TIPOS_INSTALACION[t]}`, svgs[t]);
  });
  return `${h}</body></html>`;
}
