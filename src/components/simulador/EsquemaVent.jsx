import React from 'react';
import { Nodo, EstiloFlujo, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

export default function EsquemaVent({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const marcha = m.marcha && m.caudal > 0;
  const dur = Math.max(0.3, 2.4 - m.caudal / 1600);
  const cierra = ent.compuertaFuego === 'cerrada' || m.paradas?.has('compuerta');
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  return (
    <svg viewBox="0 0 1240 720" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-vent" role="img" aria-label="Esquema de ventilación" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema de ventilación con símbolos'}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      {/* Conducto */}
      <rect x="40" y="250" width="800" height="70" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      {marcha && <path d="M 50 285 L 830 285" stroke="#16a34a" strokeWidth="6" strokeDasharray="16 20" style={{ animation: `simflujo ${dur}s linear infinite` }} />}
      <text x="48" y="236" fontSize="14" fontWeight="700" fill="#475569" {...HALO}>Conducto Ø {ent.diametro} mm · {ent.longitud} m · {ent.codos} codos · {f1(m.velocidad)} m/s</text>
      <Nodo {...N('compuerta')} x={90} y={285} simbolo="compuerta" imagen="toma_aire_exterior" nombre="Toma exterior" valor={`${ent.tExt} °C`} props={{ apertura: ent.compuerta }} tamImg={60} dy={46} ancho={120} />
      <Nodo {...N('compuerta')} x={230} y={285} simbolo="compuerta" imagen="compuerta_motorizada" nombre="Compuerta reg." valor={`${ent.compuerta} %`} props={{ apertura: ent.compuerta }} estado={act('caudal_bajo') && ent.compuerta < 50 ? 'aviso' : 'ok'} tamImg={54} dy={46} ancho={120} />
      <Nodo {...N('filtro')} x={370} y={285} simbolo="filtroAire" imagen="filtro_bolsas" nombre="Filtro" valor={`ΔP ${m.dpFiltro.toFixed(0)} Pa`} estado={act('filtro') ? 'aviso' : 'ok'} tamImg={56} dy={46} ancho={120} />
      <Nodo {...N('ventilador')} x={520} y={285} simbolo="ventilador" imagen="ventilador_impulsion" nombre="Ventilador" valor={marcha ? `${m.caudal} m³/h · ${m.potencia.toFixed(0)} W` : ent.ventEstado === 'correa_rota' ? 'correa rota' : 'PARADO'} parado={!m.marcha} estado={act('fallo_motor') || act('termico') ? 'mal' : act('correa') || act('sobrecarga_pot') ? 'aviso' : 'ok'} props={{ marcha }} tamImg={72} dy={56} ancho={150} />
      <Nodo {...N('humo')} x={670} y={285} simbolo="humo" imagen="detector_humo_conducto" nombre="Detector humo" valor={ent.humo ? 'HUMO' : 'normal'} estado={ent.humo ? 'mal' : 'ok'} tamImg={44} dy={44} ancho={130} />
      <Nodo {...N('cortafuegos')} x={790} y={285} simbolo="compuerta" imagen="compuerta_cortafuego" nombre="Cortafuegos" valor={cierra ? 'CERRADA' : 'abierta'} props={{ apertura: cierra ? 0 : 100 }} parado={cierra} estado={cierra ? 'mal' : 'ok'} tamImg={54} dy={46} ancho={120} />
      {/* Local */}
      <g onClick={(e) => { e.stopPropagation(); onSelect?.('local'); }} style={{ cursor: 'pointer' }} data-prueba="elem-local">
        <rect x="880" y="110" width="330" height="360" rx="12" fill={m.co2 > 1200 ? '#fef2f2' : '#f0fdf4'} stroke={seleccion === 'local' ? '#0284c7' : '#047857'} strokeWidth="3" strokeDasharray="10 5" />
        <text x="898" y="140" fontSize="15" fontWeight="800" fill="#047857">LOCAL · {ent.volumen} m³</text>
        <text x="898" y="178" fontSize="28" fontWeight="800" fill={act('co2') ? COL.mal : '#0f172a'}>{m.co2} ppm CO₂</text>
        <text x="898" y="202" fontSize="13" fill="#475569">{ent.personas} personas · {m.ach.toFixed(1)} ren/h</text>
      </g>
      <Nodo x={960} y={360} modo={modo} simbolo="compuerta" imagen="difusor_circular" nombre="Difusor" valor={`${m.lsPersona > 900 ? '-' : m.lsPersona.toFixed(1)} L/s·pers.`} estado={act('rite') ? 'aviso' : 'ok'} tamImg={54} dy={40} ancho={130} />
      <Nodo x={1120} y={360} modo={modo} simbolo="detector" imagen="sensor_co2" nombre="Sensor CO₂" valor={`${m.co2} ppm`} estado={act('co2') ? 'aviso' : 'ok'} tamImg={44} dy={40} ancho={120} />
      {/* Lecturas */}
      <rect x="30" y="510" width="1180" height="190" rx="12" fill="#f8fafc" stroke="#94a3b8" />
      {[['Caudal', `${m.caudal} m³/h`], ['% del diseño', `${m.qPorcentaje} %`], ['Presión', `${m.presion.toFixed(0)} Pa`], ['Potencia', `${m.potencia.toFixed(0)} W`], ['Intensidad', `${m.I.toFixed(2)} A`], ['Velocidad', `${f1(m.velocidad)} m/s`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${60 + i * 190} 552)`}><text fontSize="13" fill="#64748b">{a}</text><text y="26" fontSize="24" fontWeight="800" fill="#0f172a">{b}</text></g>))}
      <Lampara x={90} y={650} on={m.marcha} texto="Marcha" />
      <Lampara x={230} y={650} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={370} y={650} on={ent.humo} color="#dc2626" texto="Humo" parpadea />
      <Lampara x={510} y={650} on={m.sirena} color="#dc2626" texto="Sirena" parpadea />
    </svg>
  );
}
