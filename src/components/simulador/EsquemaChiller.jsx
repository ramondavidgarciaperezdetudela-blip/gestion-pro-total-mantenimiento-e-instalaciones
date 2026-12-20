import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

export default function EsquemaChiller({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const agua = ent.tipoCond === 'agua';
  const marcha = m.marcha; const bombaOn = m.bomba !== 'parado';
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  const nivel = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  return (
    <svg viewBox="0 0 1240 810" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-chiller" role="img" aria-label="Esquema de la enfriadora de agua" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Enfriadora de agua'} · {ent.gas} · condensada por {agua ? 'agua con torre' : 'aire'}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      <rect x="30" y="80" width="330" height="330" rx="12" fill="#ecfeff" stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="48" y="108" fontSize="15" fontWeight="800" fill="#0e7490">EDIFICIO (consumo)</text>
      <text x="48" y="146" fontSize="26" fontWeight="800" fill={act('no_llega') ? COL.mal : '#0f172a'}>Ret. {f1(m.tRet)} °C</text>
      <text x="48" y="170" fontSize="13" fill="#475569">carga {ent.cargaKW} kW · consigna {ent.tConsigna} °C</text>
      {/* Agua fría: retorno abajo, impulsión arriba */}
      <Tub pts={[[195, 300], [195, 380], [420, 380], [520, 380], [520, 330]]} color="#0ea5e9" flujo={bombaOn && m.flujoRel > 0.05} grosor={5} />
      <Tub pts={[[640, 250], [640, 170], [195, 170], [195, 200]]} color="#1d4ed8" flujo={bombaOn && m.flujoRel > 0.05} grosor={5} />
      <Tub pts={[[560, 300], [640, 300], [640, 330]]} color="#0ea5e9" flujo={bombaOn && m.flujoRel > 0.05} grosor={5} />
      {/* Circuito frigorífico */}
      <Tub pts={[[700, 300], [770, 300], [770, 480], [830, 480]]} color="#2563eb" flujo={marcha} />
      <Tub pts={[[950, 480], [1010, 480], [1010, 300], [920, 300]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[860, 300], [700, 300]]} color="#ea580c" flujo={marcha} />
      <Nodo {...N('edificio')} x={195} y={250} simbolo="edificio" imagen="fancoil" nombre="Consumo" valor={`${f1(ent.cargaKW)} kW`} estado={act('no_llega') ? 'aviso' : 'ok'} tamImg={70} dy={44} ancho={150} />
      <Nodo {...N('filtro_y')} x={380} y={380} simbolo="filtroAire" imagen="filtro_y" nombre="Filtro Y" valor={`${ent.filtroAgua} % sucio`} estado={ent.filtroAgua >= 60 ? 'aviso' : 'ok'} tamImg={50} dy={34} ancho={110} />
      <Nodo {...N('bomba_evap')} x={520} y={290} simbolo="bomba" imagen="bomba_doble" nombre="Bomba agua fría" valor={m.bomba === 'ok' ? `${m.caudal} m³/h` : m.bomba === 'lento' ? `lenta ${m.caudal} m³/h` : 'PARADA'} parado={m.bomba === 'parado'} estado={nivel('flujostato')} tamImg={56} dy={36} ancho={150} />
      <Nodo {...N('evaporador')} x={670} y={290} simbolo="evaporador" imagen="evaporador" nombre="Evaporador" valor={`${f1(m.Te)} °C · ${f1(m.pBaja)} bar`} estado={nivel('antihielo')} tamImg={60} dy={40} ancho={140} />
      <Nodo {...N('flujostato')} x={640} y={200} simbolo="flujostato" imagen="flujostato" nombre="Flujostato" valor={m.flujoRel < 0.3 ? 'SIN FLUJO' : 'con caudal'} estado={act('flujostato') ? 'mal' : 'ok'} tamImg={40} dy={26} ancho={110} />
      <Nodo {...N('txv')} x={890} y={300} simbolo="txv" imagen="valvula_expansion" nombre="Expansión" valor={`SH ${f1(m.SH)} K`} estado={act('golpe_liquido') || act('falta_gas') ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={110} />
      <Nodo {...N('compresor')} x={770} y={500} simbolo="compresor" imagen="compresor" nombre="Compresor" valor={`${m.I.toFixed(0)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={nivel('presostato_alta', 'presostato_baja', 'termico_compresor', 'fallo_motor', 'descarga_alta', 'falta_fase', 'secuencia_fases')} tamImg={64} dy={42} ancho={160} />
      <Nodo {...N('condensador')} x={890} y={500} simbolo="condensador" imagen={agua ? 'condensadora_agua' : 'condensadora_aire'} nombre={agua ? 'Condensador de agua' : 'Condensador de aire'} valor={`${f1(m.Tc)} °C · ${f1(m.pAlta)} bar`} estado={nivel('presostato_alta', 'incrustacion', 'cond_alta')} tamImg={60} dy={40} ancho={170} />
      <Nodo {...N('cuadro')} x={110} y={560} simbolo="cuadro" nombre="Cuadro y red" valor={`${m.I.toFixed(0)} A`} estado={nivel('diferencial', 'sin_alimentacion', 'seta', 'falta_fase', 'secuencia_fases')} tamImg={46} dy={36} ancho={130} />
      {agua ? (
        <g>
          <Tub pts={[[950, 530], [1010, 530], [1010, 585], [1060, 585]]} color="#f97316" flujo={m.flujoCond > 0.05 && marcha} grosor={5} />
          <Tub pts={[[1120, 585], [1120, 360], [1100, 360]]} color="#f97316" flujo={m.flujoCond > 0.05 && marcha} grosor={5} />
          <Nodo {...N('bomba_cond')} x={1010} y={585} simbolo="bomba" imagen="bomba_doble" nombre="Bomba condensación" valor={ent.bombaCond === 'ok' ? 'en marcha' : ent.bombaCond === 'lento' ? 'lenta' : 'PARADA'} parado={ent.bombaCond === 'parado'} estado={nivel('flujostato_cond')} tamImg={52} dy={34} ancho={170} />
          <Nodo {...N('torre')} x={1120} y={240} simbolo="torre" imagen="torre_refrigeracion" nombre="Torre de refrigeración" valor={`agua a ${f1(m.tTorre)} °C · nivel ${ent.nivelTorre} %`} estado={nivel('nivel_torre', 'fan_torre')} props={{ marcha: m.fanTorre > 0.5 }} tamImg={80} dy={50} ancho={220} />
          <Etiqueta x={1040} y={420} ancho={170} lineas={['Agua de torre', `bulbo húmedo ${ent.tBH} °C`, `acercamiento ${f1(m.tTorre - ent.tBH)} K`]} />
        </g>
      ) : (
        <Nodo {...N('vent_cond')} x={1100} y={500} simbolo="ventilador" imagen="ventilador" nombre="Ventiladores condensador" valor={m.condFan === 'ok' ? 'en marcha' : m.condFan === 'lento' ? 'lentos' : 'parados'} parado={m.condFan === 'parado'} estado={nivel('vent_cond')} props={{ marcha: m.condFan !== 'parado' && marcha }} tamImg={56} dy={36} ancho={190} />
      )}
      <Etiqueta x={440} y={455} ancho={210} lineas={['Agua fría', `salida ${f1(m.tSal)} °C · retorno ${f1(m.tRet)} °C`, `ΔT ${f1(m.dtAgua)} K · ${m.caudal} m³/h`]} />
      <Etiqueta x={560} y={60} ancho={170} lineas={['Lado de baja', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`]} />
      <rect x="30" y="660" width="1180" height="140" rx="12" fill="#f8fafc" stroke="#94a3b8" />
      <text x="48" y="686" fontSize="14" fontWeight="800" fill="#334155">LECTURAS Y SEGURIDADES</text>
      {[['Potencia frigor.', `${m.Q.toFixed(1)} kW`], ['Consumo', `${m.W.toFixed(1)} kW`], ['EER', m.eer ? m.eer.toFixed(2) : '-'], ['Recalent.', `${f1(m.SH)} K`], ['Subenfr.', `${f1(m.SC)} K`], ['Alta', `${f1(m.pAlta)} bar`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${60 + i * 190} 718)`}><text fontSize="13" fill="#64748b">{a}</text><text y="24" fontSize="22" fontWeight="800" fill="#0f172a" {...HALO}>{b}</text></g>))}
      <Lampara x={90} y={776} on={marcha} texto="Compresor" />
      <Lampara x={230} y={776} on={bombaOn} color="#0ea5e9" texto="Bomba agua" />
      <Lampara x={370} y={776} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={510} y={776} on={act('flujostato') || act('flujostato_cond')} color="#dc2626" texto="Flujostato" />
      <Lampara x={650} y={776} on={act('antihielo')} color="#0ea5e9" texto="Antihielo" />
    </svg>
  );
}
