import React from 'react';
import { Nodo, EstiloFlujo, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');

export default function EsquemaVent({ m, ent, est, modo, alarmas }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const marcha = m.marcha && m.caudal > 0;
  const dur = Math.max(0.3, 2.4 - m.caudal / 1600);
  const cierra = ent.compuertaFuego === 'cerrada' || m.paradas?.has('compuerta');
  return (
    <svg viewBox="0 0 1000 520" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-vent" role="img" aria-label="Esquema de ventilación">
      <EstiloFlujo />
      <text x="20" y="26" fontSize="15" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema de ventilación con símbolos'}</text>
      {/* Conducto */}
      <rect x="60" y="196" width="640" height="54" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      {marcha && <path d="M 70 223 L 690 223" stroke="#16a34a" strokeWidth="5" strokeDasharray="14 18" style={{ animation: `simflujo ${dur}s linear infinite` }} />}
      <text x="70" y="188" fontSize="11" fill="#475569">Conducto Ø {ent.diametro} mm · {ent.longitud} m · {ent.codos} codos · {f1(m.velocidad)} m/s</text>
      <Nodo x={40} y={223} modo={modo} simbolo="compuerta" imagen="toma_aire_exterior" nombre="Toma exterior" valor={`${ent.tExt} °C`} props={{ apertura: ent.compuerta }} tamImg={60} dy={46} ancho={90} />
      <Nodo x={150} y={223} modo={modo} simbolo="compuerta" imagen="compuerta_motorizada" nombre="Compuerta reg." valor={`${ent.compuerta} %`} props={{ apertura: ent.compuerta }} estado={act('caudal_bajo') && ent.compuerta < 50 ? 'aviso' : 'ok'} tamImg={54} dy={46} ancho={90} />
      <Nodo x={260} y={223} modo={modo} simbolo="filtroAire" imagen="filtro_bolsas" nombre="Filtro" valor={`ΔP ${m.dpFiltro.toFixed(0)} Pa`} estado={act('filtro') ? 'aviso' : 'ok'} tamImg={56} dy={46} ancho={90} />
      <Nodo x={400} y={223} modo={modo} simbolo="ventilador" imagen="ventilador_impulsion" nombre="Ventilador" valor={marcha ? `${m.caudal} m³/h · ${m.potencia.toFixed(0)} W` : ent.ventEstado === 'correa_rota' ? 'correa rota' : 'PARADO'} parado={!m.marcha} estado={act('fallo_motor') || act('termico') ? 'mal' : act('correa') || act('sobrecarga_pot') ? 'aviso' : 'ok'} props={{ marcha }} tamImg={72} dy={56} ancho={150} />
      <Nodo x={520} y={223} modo={modo} simbolo="humo" imagen="detector_humo_conducto" nombre="Detector humo" valor={ent.humo ? 'HUMO' : 'normal'} estado={ent.humo ? 'mal' : 'ok'} tamImg={44} dy={44} ancho={90} />
      <Nodo x={620} y={223} modo={modo} simbolo="compuerta" imagen="compuerta_cortafuego" nombre="Cortafuegos" valor={cierra ? 'CERRADA' : 'abierta'} props={{ apertura: cierra ? 0 : 100 }} parado={cierra} estado={cierra ? 'mal' : 'ok'} tamImg={54} dy={46} ancho={90} />
      {/* Local */}
      <rect x="720" y="110" width="250" height="260" rx="10" fill={m.co2 > 1200 ? '#fef2f2' : '#f0fdf4'} stroke="#047857" strokeWidth="3" strokeDasharray="10 5" />
      <text x="734" y="134" fontSize="13" fontWeight="800" fill="#047857">LOCAL · {ent.volumen} m³</text>
      <text x="734" y="162" fontSize="24" fontWeight="800" fill={act('co2') ? COL.mal : '#0f172a'}>{m.co2} ppm CO₂</text>
      <text x="734" y="182" fontSize="11" fill="#475569">{ent.personas} personas · {m.ach.toFixed(1)} ren/h</text>
      <Nodo x={800} y={300} modo={modo} simbolo="compuerta" imagen="difusor_circular" nombre="Difusor" valor={`${m.lsPersona > 900 ? '-' : m.lsPersona.toFixed(1)} L/s·pers.`} estado={act('rite') ? 'aviso' : 'ok'} tamImg={54} dy={40} ancho={110} />
      <Nodo x={910} y={300} modo={modo} simbolo="detector" imagen="sensor_co2" nombre="Sensor CO₂" valor={`${m.co2} ppm`} estado={act('co2') ? 'aviso' : 'ok'} tamImg={44} dy={40} ancho={90} />
      {/* Lecturas */}
      <rect x="30" y="400" width="940" height="106" rx="10" fill="#f8fafc" stroke="#94a3b8" />
      {[['Caudal', `${m.caudal} m³/h`], ['% del diseño', `${m.qPorcentaje} %`], ['Presión', `${m.presion.toFixed(0)} Pa`], ['Potencia', `${m.potencia.toFixed(0)} W`], ['Intensidad', `${m.I.toFixed(2)} A`], ['Velocidad', `${f1(m.velocidad)} m/s`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${50 + i * 150} 432)`}><text fontSize="11" fill="#64748b">{a}</text><text y="20" fontSize="17" fontWeight="800" fill="#0f172a">{b}</text></g>))}
      <Lampara x={70} y={486} on={m.marcha} texto="Marcha" />
      <Lampara x={150} y={486} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={230} y={486} on={ent.humo} color="#dc2626" texto="Humo" parpadea />
      <Lampara x={310} y={486} on={m.sirena} color="#dc2626" texto="Sirena" parpadea />
    </svg>
  );
}
