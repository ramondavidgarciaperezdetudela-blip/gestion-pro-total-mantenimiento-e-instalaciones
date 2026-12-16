/**
 * informeCamara.js — El informe COMPLETO del cálculo de cámara frigorífica,
 * hoja a hoja (A4): datos del cliente, parámetros y cargas, plano de la
 * cámara, ciclo frigorífico, equipos recomendados con su evaporador,
 * materiales y esquema/componentes eléctricos.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import ColdRoomCycleDiagram from '@/components/ColdRoomCycleDiagram';
import { svgPlanoCamara, SITUACION_DEF } from '@/lib/planoCamara';
import { htmlDatosCliente } from '@/lib/datosCliente';
import { elegirEvaporador } from '@/lib/evaporadorCamara';

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function barrasCarga(bd) {
  const datos = [
    ['Transmisión', Math.round(bd.transmissionLoad || 0), '#3b82f6'],
    ['Producto', Math.round(bd.productLoad || 0), '#06b6d4'],
    ['Ventilación', Math.round(bd.ventLoad || 0), '#10b981'],
  ];
  const max = Math.max(...datos.map((d) => d[1]), 1);
  const filas = datos.map(([n, v, c], i) => {
    const w = Math.round((v / max) * 380);
    const y = 14 + i * 34;
    return `<text x="0" y="${y + 15}" font-size="12" fill="#334155">${n}</text>
      <rect x="95" y="${y}" width="${Math.max(w, 2)}" height="22" rx="3" fill="${c}"/>
      <text x="${100 + w}" y="${y + 16}" font-size="12" font-weight="700" fill="#0f172a">${v} W</text>`;
  }).join('');
  return `<svg viewBox="0 0 560 120" style="width:100%;max-width:560px;height:auto">${filas}</svg>`;
}

export function htmlInformeCamara({ form, result, bd, cs = {}, cliente = null, esquemaCuadro = '', datosElectricos }) {
  const fecha = new Date().toLocaleDateString('es-ES');
  const d = datosElectricos;
  const tCam = parseFloat(form.cold_room_temp);
  const ev = (eq) => elegirEvaporador({ equipo: eq, cargaW: result.loadW, tCamara: tCam, largo: parseFloat(form.length) || 0, alto: parseFloat(form.height) || 0 });
  const planoSvg = svgPlanoCamara({
    largo: parseFloat(form.length) || 3, ancho: parseFloat(form.width) || 2.5, alto: parseFloat(form.height) || 2.4,
    espesor: form.panel_thickness, tCamara: tCam || 0, tipo: d.esNegativa ? 'negativa' : 'positiva', gas: form.refrigerant_type,
    tuberia: parseFloat(form.pipe_distance) || 0, cargaW: result.loadW, equipoKw: result.equip?.power_kw || 0,
    ...SITUACION_DEF, nombre: form.contact_name || '',
  }).replace(/ width="\d+" height="\d+"/, ' style="width:100%;height:auto;display:block"');
  const ciclo = renderToStaticMarkup(React.createElement(ColdRoomCycleDiagram, {
    loadW: result.loadW, evapPressure: result.evapPressure, condPressure: result.condPressure, refCharge: result.refCharge,
    refrigerant: form.refrigerant_type, evapTemp: (tCam || 0) - 8, condTemp: (parseFloat(form.exterior_temp) || 0) + 15,
    equipPowerKW: result.equip?.power_kw, extraGrams: result.extraGrams || 0,
  }));

  const cabecera = (titulo) => `<div class="header">
    ${cs.logo_url ? `<img src="${esc(cs.logo_url)}" style="height:46px;object-fit:contain" alt="logo"/>` : ''}
    <div><div style="font-size:16px;font-weight:700;color:#1e3a5f">${esc(cs.company_name || 'Empresa')}</div>
    <div style="font-size:9.5px;color:#6b7280">${esc([cs.nif && `NIF ${cs.nif}`, cs.address, cs.city, cs.phone].filter(Boolean).join(' · '))}</div></div>
    <div style="margin-left:auto;text-align:right"><div style="font-size:14px;font-weight:700;color:#2563eb">${esc(titulo)}</div>
    <div style="font-size:10px;color:#6b7280">${fecha}</div></div></div>`;

  const equipos = result.alternatives.map((eq, i) => {
    const e = ev(eq);
    return `<div class="bloque" style="background:${i === 0 ? '#eff6ff' : '#f9fafb'};border:1px solid ${i === 0 ? '#93c5fd' : '#e5e7eb'};border-radius:6px;padding:8px;margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span style="font-weight:700;color:${i === 0 ? '#2563eb' : '#475569'}">${i === 0 ? '★ Opción principal' : `Opción ${i + 1}`}</span><span style="font-weight:700;color:#2563eb">${eq.power_kw} kW</span></div>
      <div class="grid2"><div>Marca: <b>${esc(eq.brand)}</b></div><div>Modelo: <b>${esc(eq.model)}</b></div>
      <div>Gas: ${esc(eq.gas)}</div><div>Rango: ${esc(eq.temp_range)}</div><div>Tipo: ${esc(eq.type)}</div><div>Dist. máx.: ${eq.max_pipe_m} m</div></div>
      ${eq.aviso ? `<div style="margin-top:4px;color:#c2410c;font-size:10px">⚠ ${esc(eq.aviso)}</div>` : ''}
      <div style="margin-top:5px;padding:5px 7px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:4px;font-size:10px"><b>Evaporador:</b> ${esc(e.resumen)}</div></div>`;
  }).join('');

  return `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Cálculo de cámara frigorífica</title><style>
    @page{size:A4;margin:0} *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{font-family:Arial,sans-serif;margin:0;font-size:11px;line-height:16px;color:#111;background:#fff}
    [data-pagina]{width:210mm;min-height:296mm;padding:10mm 12mm;page-break-after:always;background:#fff}
    .header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #1e3a5f;padding-bottom:8px;margin-bottom:12px}
    .section{margin-top:12px;padding:10px;background:#f8fafc;border-left:4px solid #2563eb;border-radius:4px}
    .section-title{font-weight:700;font-size:12px;color:#2563eb;margin-bottom:6px}
    .grid2{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px}
    .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
    .kpi{background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:8px;text-align:center}.kpi-val{font-size:19px;font-weight:700}
    table{width:100%;border-collapse:collapse;font-size:10px}td,th{border:1px solid #e5e7eb;padding:4px 6px 6px;vertical-align:top;line-height:14px}th{background:#f3f4f6;text-align:left}
    svg{max-width:100%;height:auto}h2{font-size:14px;color:#1e3a5f;margin:0 0 8px}
    .pie{margin-top:14px;padding-top:6px;border-top:1px solid #e5e7eb;font-size:8px;color:#9ca3af;text-align:center}
    body{background:#e5e7eb} [data-pagina]{margin:0 auto 8px;box-shadow:0 1px 4px rgba(0,0,0,.2)}
    @media print{body{background:#fff}[data-pagina]{margin:0;box-shadow:none}}
  </style></head><body>

  <div data-pagina>${cabecera('Informe de cálculo · Cámara frigorífica')}
    ${htmlDatosCliente(cliente)}
    <div class="section bloque"><div class="section-title">Parámetros</div><div class="grid2">
      <div>Dimensiones: <b>${form.length}×${form.width}×${form.height} m</b></div><div>Tipo de cámara: ${d.esNegativa ? 'negativa' : 'positiva'}</div>
      <div>T. cámara: ${form.cold_room_temp} °C</div><div>T. exterior: ${form.exterior_temp} °C</div>
      <div>Panel: ${esc(form.panel_thickness)}</div><div>Producto: ${form.product_kg} kg</div>
      <div>Gas: ${esc(form.refrigerant_type)}</div><div>Tubería: ${form.pipe_distance} m</div></div></div>
    <div class="kpis bloque">
      <div class="kpi"><div class="kpi-val" style="color:#2563eb">${result.loadW} W</div>Carga total</div>
      <div class="kpi"><div class="kpi-val" style="color:#06b6d4">${Math.round(result.loadW * 0.86)}</div>Frig/hora</div>
      <div class="kpi"><div class="kpi-val" style="color:#4f46e5">${result.panelArea} m²</div>Panel frigorífico</div>
      <div class="kpi"><div class="kpi-val" style="color:#16a34a">${result.equip.power_kw} kW</div>Equipo sugerido</div></div>
    <div class="section bloque" style="border-left-color:#f97316"><div class="section-title" style="color:#f97316">Desglose de cargas (incluye +25 % de seguridad en el total)</div>${barrasCarga(bd)}</div>
  </div>

  <div data-pagina>${cabecera('Plano de la cámara y su situación')}${htmlDatosCliente(cliente)}
    <div class="bloque" style="border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;margin-top:10px">${planoSvg}</div>
    <p style="font-size:9px;color:#64748b">Plano de planta a escala con la situación de puerta, evaporador y unidad condensadora. Colocación orientativa: ajustar en obra.</p>
  </div>

  <div data-pagina>${cabecera('Ciclo frigorífico y esquema de control')}
    <div class="bloque">${ciclo}</div>
    <div class="section bloque" style="border-left-color:#2563eb"><div class="section-title">Presiones ${esc(form.refrigerant_type)}</div><div class="grid2">
      <div>P. evaporación: <b>${result.evapPressure} bar</b></div><div>P. condensación: <b>${result.condPressure} bar</b></div>
      <div>T. evap. aprox.: <b>${tCam - 8} °C</b></div><div>Carga de refrigerante: <b>${result.refCharge} kg</b></div></div>
      ${result.extraGrams > 0 ? `<p style="background:#fef9c3;padding:4px 6px;border-radius:4px">⚠ Añadir <b>${result.extraGrams} g</b> extra de ${esc(form.refrigerant_type)}</p>` : ''}</div>

    <div class="bloque" style="margin-top:12px;border:1px solid #e5e7eb;border-radius:6px;padding:8px"><b>Esquema del cuadro de control</b>${esquemaCuadro}</div>
  </div>

  <div data-pagina>${cabecera('Equipos recomendados y evaporador')}
    <p style="color:#475569;margin:0 0 8px">Los ${result.alternatives.length} equipos que mejor encajan con la carga y la temperatura. Cada uno lleva su evaporador: en un monobloc va incluido (todo junto).</p>
    ${equipos}
  </div>

  <div data-pagina>${cabecera('Material necesario')}
    <table><thead><tr><th>Material</th><th style="width:60px">Cantidad</th><th style="width:50px">Unidad</th><th style="width:70px">P. ud. €</th><th style="width:70px">Total €</th></tr></thead><tbody>
    ${result.materials.map((m) => `<tr><td>${esc(m.material)}${m.nota ? ` <i style="color:#2563eb">(${esc(m.nota)})</i>` : ''}</td><td style="text-align:right">${m.quantity}</td><td>${esc(m.unit)}</td><td style="text-align:right">${m.precio_ud != null ? m.precio_ud.toFixed(2) : '—'}</td><td style="text-align:right">${m.precio_ud != null ? (m.precio_ud * parseFloat(m.quantity)).toFixed(2) : '—'}</td></tr>`).join('')}
    <tr style="font-weight:700;background:#eff6ff"><td colspan="4" style="text-align:right">Total materiales estimado</td><td style="text-align:right">${result.totalMateriales ? result.totalMateriales.toFixed(2) : '—'} €</td></tr></tbody></table>
    <p style="font-size:9px;color:#92400e;background:#fffbeb;padding:5px;border-radius:4px">Precios orientativos. Evaporador, condensadora y puerta frigorífica requieren cotización específica. Orificio de la válvula de expansión: <b>${esc(result.vetOrificio || '—')}</b></p>
  </div>

  <div data-pagina>${cabecera('Componentes eléctricos y de control')}
    <p style="color:#475569">Instalación ${d.esNegativa ? 'negativa' : 'positiva'} · alimentación <b>${esc(d.phase.label)}</b>. ${esc(d.phase.nota)}</p>
    <p style="font-weight:700;color:#c2410c;margin:8px 0 2px">1 · Desescarche — ${esc(d.defrost.modo)}</p><div>${esc(d.defrost.detalle)}</div>
    <p style="font-weight:700;color:#0e7490;margin:10px 0 2px">2 · Sondas de temperatura</p>
    <table><thead><tr><th>Sonda</th><th>Dónde se coloca</th><th>Función</th></tr></thead><tbody>${d.sensors.map((s) => `<tr><td><b>${esc(s.nombre)}</b></td><td>${esc(s.donde)}</td><td>${esc(s.conecta)}</td></tr>`).join('')}</tbody></table>
    <p style="font-weight:700;color:#1d4ed8;margin:10px 0 2px">3 · Control eléctrico del cuadro</p>
    <table><thead><tr><th style="width:32%">Componente</th><th>Dónde conecta</th></tr></thead><tbody>${d.panel.map((p) => `<tr><td><b>${esc(p.comp)}</b></td><td>${esc(p.conecta)}</td></tr>`).join('')}</tbody></table>
    <p style="font-size:9px;color:#6b7280">Protección de cabecera: <b>${esc(d.phase.magneto)}</b> y <b>${esc(d.phase.dif)}</b>.</p>
    <div class="pie">Informe generado el ${fecha} — ${esc(cs.company_name || '')} · Valores orientativos</div>
  </div>
  </body></html>`;
}
