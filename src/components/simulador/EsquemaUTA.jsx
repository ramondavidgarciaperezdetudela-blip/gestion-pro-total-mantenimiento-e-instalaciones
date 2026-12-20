import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

export default function EsquemaUTA({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const aire = m.caudal > 200; const aguaOn = m.bomba !== 'parado';
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  return (
    <svg viewBox="0 0 1240 780" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-uta" role="img" aria-label="Esquema de la UTA" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'UTA con batería de agua fría'}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      <rect x="170" y="150" width="830" height="190" rx="12" fill="#f1f5f9" stroke="#64748b" strokeWidth="3" />
      <text x="188" y="176" fontSize="15" fontWeight="800" fill="#475569">UNIDAD DE TRATAMIENTO DE AIRE</text>
      {/* Aire: exterior -> mezcla -> filtros -> batería -> ventilador -> local; retorno por debajo */}
      <Tub pts={[[40, 250], [210, 250]]} color="#0ea5e9" flujo={aire} grosor={7} />
      <Tub pts={[[260, 250], [1000, 250], [1120, 250], [1120, 460]]} color="#38bdf8" flujo={aire} grosor={7} />
      <Tub pts={[[1000, 480], [140, 480], [140, 375], [210, 375]]} color="#94a3b8" flujo={aire} grosor={6} />
      <Tub pts={[[620, 300], [620, 560], [800, 560]]} color="#2563eb" flujo={aguaOn && m.Qfrio > 0.1} grosor={5} />
      <Tub pts={[[680, 300], [680, 520], [900, 520], [900, 600]]} color="#2563eb" flujo={aguaOn && m.Qfrio > 0.1} grosor={5} />
      <text x="40" y="236" fontSize="14" fontWeight="700" fill="#0369a1" {...HALO}>Exterior {ent.tExt} °C</text>
      <Nodo {...N('compuerta_ext')} x={235} y={250} simbolo="compuerta" imagen="compuerta_motorizada" nombre="Comp. exterior" valor={`${ent.compuertaExt} %`} tamImg={50} dy={36} ancho={130} props={{ apertura: ent.compuertaExt }} />
      <Nodo {...N('compuerta_ret')} x={235} y={375} simbolo="compuerta" imagen="compuerta_motorizada" nombre="Comp. retorno" valor={`${ent.compuertaRet} %`} tamImg={50} dy={36} ancho={130} props={{ apertura: ent.compuertaRet }} />
      <Nodo {...N('filtros')} x={410} y={250} simbolo="filtroAire" imagen="filtro_bolsas" nombre="Filtros" valor={`${m.dpFiltros.toFixed(0)} Pa`} estado={niv('filtro')} tamImg={54} dy={40} ancho={120} />
      <Nodo {...N('bateria')} x={560} y={250} simbolo="bateria" imagen="bateria_frio" nombre="Batería de frío" valor={`${m.Qfrio.toFixed(1)} kW`} estado={niv('bateria_sucia', 'aire_bateria')} tamImg={60} dy={40} ancho={140} />
      <Nodo {...N('ventilador')} x={780} y={250} simbolo="ventilador" imagen="ventilador_centrifugo" nombre="Ventilador" valor={`${m.caudal} m³/h · ${m.I.toFixed(1)} A`} parado={!m.ventOn || m.caudal < 100} estado={niv('termico_vent', 'fallo_motor', 'correa', 'falta_fase')} props={{ marcha: m.caudal > 200 }} tamImg={60} dy={40} ancho={190} />
      <Nodo {...N('sonda')} x={940} y={250} simbolo="termometro" imagen="termostato_ambiente" nombre="Impulsión" valor={`${f1(m.tImp)} °C`} tamImg={44} dy={34} ancho={110} props={{ t: '' }} />
      <Nodo {...N('local')} x={1120} y={540} simbolo="edificio" imagen="fancoil" nombre="Local" valor={`${f1(m.tLocal)} °C`} estado={act('no_llega') ? 'aviso' : 'ok'} tamImg={70} dy={50} ancho={150} />
      <Nodo {...N('valvula')} x={680} y={420} simbolo="valvula3v" imagen="valvula_mezcladora" nombre="Válvula 3 vías" valor={`${Math.round(m.valv * 100)} %`} estado={niv('valvula')} tamImg={46} dy={34} ancho={130} props={{ apertura: Math.round(m.valv * 100) }} />
      <Nodo {...N('bomba')} x={870} y={600} simbolo="bomba" imagen="bomba_doble" nombre="Bomba agua fría" valor={m.bomba === 'ok' ? 'en marcha' : m.bomba === 'lento' ? 'lenta' : 'PARADA'} parado={m.bomba === 'parado'} estado={niv('bomba_agua')} tamImg={52} dy={36} ancho={150} />
      <Nodo {...N('humo')} x={1090} y={300} simbolo="humo" imagen="detector_humo" nombre="Detector de humo" valor={ent.humo ? 'HUMO' : 'normal'} estado={act('humo') ? 'mal' : 'ok'} tamImg={36} dy={30} ancho={140} />
      <Nodo {...N('cuadro')} x={110} y={600} simbolo="cuadro" nombre="Cuadro y red" valor={`${m.I.toFixed(1)} A`} estado={niv('diferencial', 'sin_alimentacion', 'seta', 'falta_fase')} tamImg={46} dy={36} ancho={130} />
      <Etiqueta x={300} y={410} ancho={230} lineas={['Aire', `mezcla ${f1(m.tMezcla)} °C → impulsión ${f1(m.tImp)} °C`, `retorno ${f1(m.tLocal)} °C`]} />
      <Etiqueta x={930} y={700} ancho={250} lineas={['Agua fría', `entra ${f1(ent.tAguaEnt)} °C · sale ${f1(m.tAguaSal)} °C`]} />
      <rect x="30" y="670" width="1180" height="100" rx="12" fill="#f8fafc" stroke="#94a3b8" />
      {[['Local', `${f1(m.tLocal)} °C`], ['Consigna', `${ent.tConsigna} °C`], ['Impulsión', `${f1(m.tImp)} °C`], ['Caudal', `${m.caudal} m³/h`], ['Válvula', `${Math.round(m.valv * 100)} %`], ['Frío', `${m.Qfrio.toFixed(1)} kW`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${60 + i * 190} 700)`}><text fontSize="13" fill="#64748b">{a}</text><text y="26" fontSize="22" fontWeight="800" fill="#0f172a" {...HALO}>{b}</text></g>))}
      <Lampara x={1130} y={715} on={alarmas.some((a) => a.nivel !== 'info')} color={COL.mal} texto="Alarma" parpadea />
    </svg>
  );
}
