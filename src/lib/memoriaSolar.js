// Memoria imprimible: datos, plano de situación, esquema de conexionado, cuadro, sombras, producción y revisión de normativa.
import { svgCuadro, svgEsquemaSolar, rumbo } from './cuadroElectrico.js';
import { revisarNormativa, dimensionadoSolar } from './normativa.js';
import { evaluarInstante, sombrasSuelo, normalizarSim, fechaDeDia, fmtHora, MESES } from './solarSim.js';
import { svgPlano } from './solarPlano.js';
import { svgUnifilar } from './unifilar.js';

const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const f0 = (x) => Math.round(x).toLocaleString('es-ES');
const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-ES');
const SIMB = { ok: '✔', aviso: '⚠', error: '✖', info: 'ℹ' };

export function memoriaHtml(cuadro) {
  const r = revisarNormativa(cuadro); const solar = cuadro.solar; const hoy = new Date().toLocaleDateString('es-ES');
  let h = `<!doctype html><html><head><meta charset="utf-8"><title>Memoria — ${esc(cuadro.nombre)}</title><style>
  @page{size:A4 landscape;margin:10mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;font-size:12px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;border-bottom:2px solid #0b4a99;padding-bottom:3px;margin:18px 0 8px;page-break-after:avoid}
  table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:3px 6px;text-align:left;font-size:11px}svg{max-width:100%;height:auto}.salto{page-break-before:always}.e-error{color:#b00020}.e-aviso{color:#a15c00}.e-ok{color:#1b7a2e}.peq{font-size:10px;color:#555}.dos{display:flex;gap:12px;align-items:flex-start}.dos>*{flex:1;min-width:0}</style></head><body>`;
  h += `<h1>${esc(cuadro.nombre)}</h1><div class="peq">Memoria técnica orientativa · ${hoy}</div>`;
  h += `<h2>1. Resumen de la revisión de normativa</h2><p><b>${r.cumple ? 'Sin incumplimientos detectados' : r.cuenta.error + ' incumplimiento(s) a corregir'}</b> — ${r.cuenta.ok} correctos, ${r.cuenta.aviso} avisos, ${r.cuenta.error} errores.</p><p class="peq">${esc(r.aviso)}</p>`;
  if (solar) {
    const sim = normalizarSim(solar.sim); const d = dimensionadoSolar(solar, sim); const an = r.solar.anual;
    h += `<h2>2. Datos de la instalación solar</h2><table><tr><td>Generador</td><td>${d.N} placas · ${f1(d.kwp)} kWp (${d.nStr} cadenas de ${d.porStr})</td><td>Inversor</td><td>${d.kw} kW ${d.tri ? 'trifásico' : 'monofásico'}</td></tr>
    <tr><td>Orientación</td><td>${rumbo(sim.azimut)} (${Math.round(sim.azimut)}°), inclinación ${sim.inclinacion}°, ${sim.montaje === 'suelo' ? 'en suelo' : 'en tejado'}</td><td>Ubicación</td><td>Lat ${sim.lat}°, lon ${sim.lon}°</td></tr>
    <tr><td>Producción estimada</td><td>${f0(an.kwh)} kWh/año (${f0(an.kwhPorKwp)} kWh/kWp)</td><td>Pérdidas por sombras</td><td>${f1(an.perdidaSombrasPct)} %</td></tr></table>`;
    h += `<h2>3. Plano de situación</h2>`;
    h += sim.mapa.img ? `<img src="${sim.mapa.img}" style="max-width:100%;max-height:150mm;border:1px solid #999"/>` : '<p class="e-aviso">⚠ Falta adjuntar el plano de situación (imagen del mapa con la parcela marcada).</p>';
    h += `<table style="margin-top:6px"><tr><td>Referencia catastral</td><td>${esc(sim.mapa.ref) || '—'}</td><td>Coordenadas / dirección</td><td>${esc(sim.mapa.coord) || '—'}</td></tr>${sim.mapa.nota ? `<tr><td>Notas</td><td colspan="3">${esc(sim.mapa.nota)}</td></tr>` : ''}</table>`;
    h += `<div class="salto"></div><h2>4. Esquema de conexionado</h2>${svgEsquemaSolar({ cadenas: solar.cadenas, inversorKw: solar.inversorKw, trifasico: solar.trifasico, bateria: solar.bateria, nombre: cuadro.nombre, sim, dim: d })}`;
    h += `<div class="salto"></div><h2>5. Estudio de sombras</h2><div class="dos">`;
    for (const [dia, hora] of [[355, 10], [355, 14], [172, 12]]) {
      const ev = evaluarInstante(sim, solar.cadenas.length, Number(solar.cadenas[0]?.paneles) || 1, solar.inversorKw, dia, hora);
      const sb = sombrasSuelo(sim, solar.cadenas.length, Number(solar.cadenas[0]?.paneles) || 1, ev.az, ev.el);
      h += `<div><b>${fechaDeDia(dia)}, ${fmtHora(hora)} (hora solar)</b><br/>${svgPlano(sim, ev, sb, { ancho: 460, alto: 360, conSol: false })}<div class="peq">${f0(ev.acW)} W (${f0(ev.acSinSombrasW)} W sin sombras)</div></div>`;
    }
    h += '</div>';
    h += `<h2>6. Producción mensual</h2><table><tr><th>Mes</th>${MESES.map((m) => `<th>${m}</th>`).join('')}<th>Año</th></tr><tr><td>Con sombras (kWh)</td>${an.meses.map((m) => `<td>${f0(m.kwh)}</td>`).join('')}<td><b>${f0(an.kwh)}</b></td></tr><tr><td>Sin sombras (kWh)</td>${an.meses.map((m) => `<td>${f0(m.kwhSinSombras)}</td>`).join('')}<td>${f0(an.kwhSinSombras)}</td></tr></table>`;
    h += `<table style="margin-top:8px;width:60%">${an.desglose.map((x) => `<tr><td>${esc(x.t)}</td><td style="text-align:right">${f0(x.kwh)} kWh</td></tr>`).join('')}</table>`;
  }
  h += `<div class="salto"></div><h2>${solar ? '7' : '2'}. Esquema unifilar</h2>${svgUnifilar(cuadro)}`;
  h += `<div class="salto"></div><h2>${solar ? '8' : '3'}. Cuadro eléctrico</h2>${svgCuadro(cuadro)}`;
  h += `<div class="salto"></div><h2>${solar ? '9' : '4'}. Revisión de normativa</h2><table><tr><th></th><th>Punto</th><th>Norma</th><th>Detalle</th></tr>`;
  for (const i of [...r.items].sort((a, b) => ({ error: 0, aviso: 1, ok: 2, info: 3 }[a.estado] - { error: 0, aviso: 1, ok: 2, info: 3 }[b.estado]))) h += `<tr><td class="e-${i.estado}">${SIMB[i.estado]}</td><td>${esc(i.titulo)}</td><td>${esc(i.ref)}</td><td>${esc(i.detalle)}</td></tr>`;
  return h + `</table><p class="peq">${esc(r.aviso)}</p></body></html>`;
}
