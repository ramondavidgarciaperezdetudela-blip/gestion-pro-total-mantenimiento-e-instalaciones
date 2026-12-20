import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };
const POS = [[760, 150], [760, 300], [760, 450], [760, 600]];

export default function EsquemaVRF({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const marcha = m.marcha;
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const busOk = ent.bus === 'ok';
  return (
    <svg viewBox="0 0 1240 810" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-vrf" role="img" aria-label="Esquema VRV/VRF" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Sistema VRV/VRF'} · {ent.gas} · {Math.round(m.freq * 100)} % de frecuencia</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      <rect x="30" y="80" width="300" height="560" rx="12" fill="#f8fafc" stroke="#64748b" strokeWidth="3" strokeDasharray="10 5" />
      <text x="48" y="108" fontSize="15" fontWeight="800" fill="#475569">EXTERIOR · {ent.tExt} °C</text>
      <rect x="380" y="80" width="820" height="620" rx="12" fill="#ecfeff" stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="398" y="108" fontSize="15" fontWeight="800" fill="#0e7490">INTERIORES</text>
      {/* Tuberías: gas (rojo) y líquido (naranja) desde la exterior hasta la derivación y las interiores */}
      <Tub pts={[[330, 330], [470, 330], [470, 170], [680, 170]]} color="#dc2626" flujo={marcha} grosor={5} />
      <Tub pts={[[470, 330], [470, 620], [680, 620]]} color="#dc2626" flujo={marcha} grosor={5} />
      <Tub pts={[[470, 330], [680, 330]]} color="#dc2626" flujo={marcha} grosor={5} />
      <Tub pts={[[470, 330], [470, 470], [680, 470]]} color="#dc2626" flujo={marcha} grosor={5} />
      <Tub pts={[[330, 400], [520, 400], [520, 200], [680, 200]]} color="#ea580c" flujo={marcha} grosor={3} />
      <Tub pts={[[520, 400], [520, 650], [680, 650]]} color="#ea580c" flujo={marcha} grosor={3} />
      <Tub pts={[[520, 400], [520, 360], [680, 360]]} color="#ea580c" flujo={marcha} grosor={3} />
      <Tub pts={[[520, 400], [520, 500], [680, 500]]} color="#ea580c" flujo={marcha} grosor={3} />
      {/* Bus de comunicación */}
      <path d="M 210 700 L 210 740 L 1130 740 L 1130 150 L 1000 150 M 1130 300 L 1000 300 M 1130 450 L 1000 450 M 1130 600 L 1000 600" fill="none" stroke={busOk ? '#7c3aed' : '#dc2626'} strokeWidth="3" strokeDasharray="8 6" />
      <text x="640" y="732" fontSize="14" fontWeight="800" fill={busOk ? '#6d28d9' : COL.mal} {...HALO}>BUS F1-F2 {busOk ? '' : `(${ent.bus === 'cortado' ? 'CORTADO' : 'INVERTIDO'})`}</text>
      <Nodo {...N('exterior')} x={180} y={200} simbolo="condensador" imagen="vrf_exterior" nombre="Exterior VRV" valor={`${f1(m.Tc)} °C · ${f1(m.pAlta)} bar`} estado={niv('presostato_alta', 'cond_alta', 'placa_ext')} tamImg={90} dy={50} ancho={220} />
      <Nodo {...N('compresor')} x={110} y={420} simbolo="compresor" imagen="compresor_scroll" nombre="Compresor inverter" valor={`${m.I.toFixed(1)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={niv('presostato_baja', 'termico_compresor', 'fallo_motor', 'descarga_alta', 'falta_fase')} tamImg={60} dy={40} ancho={190} />
      <Nodo {...N('vent_ext')} x={250} y={540} simbolo="ventilador" imagen="ventilador" nombre="Vent. exterior" valor={m.ventExt === 'ok' ? 'en marcha' : m.ventExt} parado={m.ventExt === 'parado'} estado={niv('vent_ext')} props={{ marcha: m.ventExt !== 'parado' && marcha }} tamImg={50} dy={34} ancho={140} />
      <Nodo {...N('refnet')} x={470} y={560} simbolo="receptor" imagen="caja_vrf" nombre="Gas y derivaciones" valor={`${m.cargaEf.toFixed(0)} % · SC ${f1(m.SC)} K`} estado={niv('falta_gas', 'golpe_liquido')} tamImg={46} dy={34} ancho={160} />
      <Nodo {...N('cuadro')} x={100} y={600} simbolo="cuadro" nombre="Cuadro y red" valor={`${m.I.toFixed(1)} A`} estado={niv('diferencial', 'sin_alimentacion', 'falta_fase')} tamImg={44} dy={34} ancho={130} />
      {m.unidades.map((x, k) => (
        <Nodo key={x.i} {...N(`u${x.i}`)} x={POS[k][0] + 100} y={POS[k][1]} simbolo="split" imagen="cassette" nombre={`${x.i}. ${x.nombre}`} valor={x.vivo ? `${f1(x.t)} °C · ${f1(x.q)} kW` : 'SIN RESPUESTA'} parado={!x.vivo}
          estado={niv(`u${x.i}_eev`, `u${x.i}_com`, `u${x.i}_alim`) === 'mal' ? 'mal' : (act(`u${x.i}_filtro`) || act(`u${x.i}_vent`) || act(`u${x.i}_no_llega`) ? 'aviso' : 'ok')} tamImg={70} dy={42} ancho={250} />
      ))}
      {m.unidades.map((x, k) => (<Nodo key={`e${x.i}`} {...N(`eev${x.i}`)} x={680} y={POS[k][1] + 8} simbolo="txv" imagen="valvula_expansion_electronica" nombre="EEV" valor={ent[`u${x.i}Estado`].startsWith('eev') ? 'ATASCADA' : ''} estado={act(`u${x.i}_eev`) ? 'mal' : 'ok'} tamImg={34} dy={26} ancho={80} escala={0.9} />))}
      <Nodo {...N('pc')} x={1130} y={400} simbolo="termometro" imagen="termostato_ambiente" nombre="PC de servicio" valor="direcciones y estados" tamImg={44} dy={34} ancho={160} props={{ t: '' }} />
      <Etiqueta x={40} y={690} ancho={270} lineas={['Lado de baja', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`, `SH ${f1(m.SH)} K`]} />
      <rect x="30" y="760" width="1180" height="44" rx="10" fill="#f8fafc" stroke="#94a3b8" />
      {[['Potencia', `${f1(m.Q)} kW`], ['Consumo', `${m.W.toFixed(1)} kW`], ['EER', m.eer ? m.eer.toFixed(2) : '-'], ['Frecuencia', `${Math.round(m.freq * 100)} %`]].map(([a, b], i) => (
        <text key={a} x={60 + i * 280} y={788} fontSize="15" fontWeight="800" fill="#0f172a">{a}: <tspan fill="#0284c7">{b}</tspan></text>))}
      <Lampara x={1170} y={782} on={alarmas.some((a) => a.nivel !== 'info')} color={COL.mal} texto="" parpadea />
    </svg>
  );
}
