import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const nivel = (cond, mal) => (cond ? (mal ? 'mal' : 'aviso') : 'ok');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

export default function EsquemaFrio({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const par = (o) => m.paradas?.has(o);
  const marcha = m.marcha;
  const ctemp = m.tCam < -10 ? '#dbeafe' : m.tCam < 2 ? '#e0f2fe' : '#fef9c3';
  const nCond = act('presostato_alta') ? 'mal' : act('cond_alta') || act('vent_cond') ? 'aviso' : 'ok';
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  const abierta = ent.solenoide && !par('solenoide');
  const progreso = Math.min(1, (m.descDurada || 0) / 420);
  return (
    <svg viewBox="0 0 1240 810" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-frio" role="img" aria-label="Esquema de la cámara frigorífica" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema frigorífico con símbolos'} · {ent.gas}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      {/* Cámara */}
      <rect x="30" y="100" width="460" height="540" rx="12" fill={ctemp} stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="48" y="130" fontSize="15" fontWeight="800" fill="#0e7490">CÁMARA</text>
      <text x="48" y="166" fontSize="30" fontWeight="800" fill={act('camara_alta') || act('camara_baja') ? COL.mal : '#0f172a'}>{f1(m.tCam)} °C</text>
      <text x="48" y="188" fontSize="13" fill="#475569">consigna {ent.tConsigna} °C · dif. {ent.difTermostato} K</text>
      {m.hielo > 0.05 && <g><rect x="290" y="112" width="180" height="14" rx="7" fill="#fff" stroke="#94a3b8" /><rect x="290" y="112" width={180 * m.hielo} height="14" rx="7" fill="#7dd3fc" /><text x="290" y="146" fontSize="13" fill="#0369a1" fontWeight="700">Hielo en el evaporador {Math.round(m.hielo * 100)} %</text></g>}
      {m.desescarche && <g><rect x="48" y="580" width="424" height="40" rx="10" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" /><rect x="48" y="580" width={424 * progreso} height="40" rx="10" fill="#7dd3fc88" />
        <text x="260" y="605" fontSize="15" fontWeight="800" textAnchor="middle" fill="#075985">DESESCARCHE EN CURSO · {Math.floor((m.descDurada || 0) / 60)} min</text></g>}
      {/* Tuberías */}
      <Tub pts={[[330, 250], [560, 250], [560, 290], [735, 290]]} color="#2563eb" flujo={marcha} />
      <Tub pts={[[865, 275], [1035, 275]]} color="#dc2626" flujo={marcha} />
      <Tub pts={[[1100, 335], [1100, 420]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[1100, 525], [1100, 610], [1045, 610]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[965, 610], [905, 610]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[825, 610], [765, 610]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[685, 610], [625, 610]]} color="#ea580c" flujo={marcha && abierta} />
      <Tub pts={[[545, 610], [510, 610], [510, 310], [335, 310]]} color="#38bdf8" flujo={marcha && abierta} />
      {/* Evaporador y su entorno */}
      <Nodo {...N('evaporador')} x={270} y={250} simbolo="evaporador" imagen="evaporador" nombre="Evaporador" valor={`${f1(m.Te)} °C · SH ${f1(m.SH)} K`} estado={nivel(act('hielo') || act('golpe_liquido') || act('falta_gas'), false)} tamImg={90} dy={46} ancho={190} />
      <Nodo {...N('resistencias')} x={105} y={250} simbolo="resistencia" imagen="resistencia_desescarche" nombre="Resistencias" valor={m.desescarche && !par('resistencias') && ent.resistencias === 'ok' ? 'calentando' : ent.resistencias === 'ok' ? 'apagadas' : 'QUEMADAS'} estado={ent.resistencias !== 'ok' ? 'mal' : m.desescarche ? 'aviso' : 'ok'} tamImg={50} dy={36} ancho={120} />
      <Nodo {...N('sonda_desc')} x={105} y={360} simbolo="termometro" imagen="termometro_camara" nombre="Sonda desescarche" valor={ent.sondaDesc === 'ok' ? 'correcta' : 'AVERIADA'} estado={ent.sondaDesc === 'ok' ? 'ok' : 'mal'} props={{ t: '' }} tamImg={40} dy={34} ancho={140} />
      <Nodo {...N('vent_evap')} x={270} y={410} simbolo="ventilador" imagen="ventilador" nombre="Vent. evaporador" valor={m.evapFan === 'ok' && !par('vent_evap') && !m.desescarche ? 'en marcha' : m.evapFan === 'lento' ? 'lento' : 'parado'} parado={m.evapFan === 'parado' || par('vent_evap')} estado={act('vent_evap') ? 'mal' : 'ok'} props={{ marcha: m.evapFan !== 'parado' && marcha }} tamImg={64} dy={42} ancho={150} />
      <Nodo {...N('puerta')} x={420} y={410} simbolo="puerta" imagen="puerta_camara" nombre="Puerta" valor={ent.puerta ? 'ABIERTA' : 'cerrada'} estado={act('puerta') ? 'mal' : ent.puerta ? 'aviso' : 'ok'} props={{ abierta: ent.puerta }} tamImg={60} dy={44} ancho={100} />
      <Nodo {...N('sonda_camara')} x={105} y={490} simbolo="termometro" imagen="termometro_camara" nombre="Sonda cámara" valor={`${f1(m.tCam + (ent.sondaOffset || 0))} °C`} estado={ent.sondaOffset ? 'aviso' : 'ok'} props={{ t: '' }} tamImg={44} dy={36} ancho={130} />
      {/* Compresor y seguridades */}
      <Nodo {...N('presostato_ap')} x={640} y={80} simbolo="presostato" imagen="presostato_alta" nombre="Presostato AP" valor={`${f1(m.pAlta)} / ${ent.apCorte} bar`} props={{ txt: 'AP' }} estado={act('presostato_alta') ? 'mal' : m.pAlta > ent.apCorte * 0.9 ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={150} />
      <Nodo {...N('presostato_bp')} x={810} y={80} simbolo="presostato" imagen="presostato_baja" nombre="Presostato BP" valor={`${f1(m.pBaja)} / ${ent.bpCorte} bar`} props={{ txt: 'BP' }} estado={act('presostato_baja') ? 'mal' : m.pBaja < ent.bpCorte + 0.4 ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={150} />
      <Nodo {...N('presostato_aceite')} x={980} y={80} simbolo="presostato" imagen="presostato_aceite" nombre="Dif. aceite" valor={`${f1(m.difAceite)} bar`} props={{ txt: 'OIL' }} estado={act('presostato_aceite') ? 'mal' : m.difAceite < ent.aceiteMin + 0.3 && marcha ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={130} />
      <Nodo {...N('compresor')} x={800} y={285} simbolo="compresor" imagen="compresor" nombre="Compresor" valor={`${m.I.toFixed(1)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={act('fallo_motor') || act('termico_compresor') || act('descarga_alta') || act('presostato_aceite') ? 'mal' : 'ok'} tamImg={84} dy={48} ancho={190} />
      {/* Circuito */}
      <Nodo {...N('condensador')} x={1100} y={265} simbolo="condensador" imagen="condensadora_aire" nombre="Condensador" valor={`${f1(m.Tc)} °C · ${f1(m.pAlta)} bar`} estado={nCond} tamImg={82} dy={46} ancho={190} />
      <Nodo {...N('vent_cond')} x={1160} y={110} simbolo="ventilador" imagen="ventilador" nombre="Vent. cond." valor={m.condFan === 'ok' && !par('vent_cond') ? 'en marcha' : m.condFan === 'lento' ? 'lento' : 'parado'} parado={m.condFan === 'parado' || par('vent_cond')} estado={act('vent_cond') ? 'mal' : 'ok'} props={{ marcha: m.condFan !== 'parado' && marcha }} tamImg={56} dy={38} ancho={120} />
      <Nodo {...N('recibidor')} x={1100} y={470} simbolo="receptor" imagen="recibidor" nombre="Recibidor" valor={`SC ${f1(m.SC)} K`} estado={act('falta_gas') ? 'aviso' : 'ok'} tamImg={64} dy={40} ancho={120} />
      <Nodo {...N('filtro_sec')} x={1005} y={610} simbolo="filtro" imagen="filtro_deshidratador" nombre="Filtro secador" valor={ent.filtroSec ? `ΔT ${f1(m.dtFiltro)} K` : 'limpio'} estado={act('filtro_sec') ? 'aviso' : 'ok'} tamImg={50} dy={32} ancho={130} />
      <Nodo {...N('visor')} x={865} y={610} simbolo="visor" imagen="visor_liquido" nombre="Visor líquido" valor={m.SC < 1.5 && marcha ? 'burbujas' : marcha ? 'limpio' : '-'} estado={m.SC < 1.5 && marcha ? 'aviso' : 'ok'} tamImg={44} dy={32} ancho={120} />
      <Nodo {...N('solenoide')} x={725} y={610} simbolo="solenoide" imagen="valvula_solenoide" nombre="Solenoide" valor={abierta ? 'abierta' : 'CERRADA'} parado={!abierta} estado={!ent.solenoide || par('solenoide') ? 'mal' : 'ok'} tamImg={50} dy={36} ancho={120} />
      <Nodo {...N('txv')} x={585} y={610} simbolo="txv" imagen="valvula_expansion" nombre="Válv. expansión" valor={ent.obstruccionTXV ? `obstruida ${ent.obstruccionTXV} %` : `SH aj. ${ent.shAjuste} K`} estado={ent.obstruccionTXV > 30 ? 'aviso' : 'ok'} tamImg={50} dy={34} ancho={150} />
      {/* Valores en las líneas */}
      <Etiqueta x={520} y={330} ancho={165} lineas={['Aspiración', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`]} />
      <Etiqueta x={880} y={150} ancho={165} lineas={['Descarga', `${f1(m.pAlta)} bar · ${m.Td.toFixed(0)} °C`]} />
      <Etiqueta x={600} y={450} ancho={215} lineas={['Línea de líquido', `Q ${m.Q.toFixed(2)} kW · ΔP ${m.ratio.toFixed(1)}:1`]} />
      {/* Cuadro de maniobra */}
      <g data-prueba="cuadro-maniobra" onClick={(e) => { e.stopPropagation(); onSelect?.('cuadro'); }} style={{ cursor: 'pointer' }}>
        <rect x="30" y="680" width="1180" height="112" rx="12" fill="#f8fafc" stroke={seleccion === 'cuadro' ? '#0284c7' : '#94a3b8'} strokeWidth={seleccion === 'cuadro' ? 3 : 1} />
        <text x="48" y="706" fontSize="14" fontWeight="800" fill="#334155" {...HALO}>CUADRO DE MANIOBRA (pulsa para red, cables, seta y rearme)</text>
        <Lampara x={110} y={745} on={marcha} texto="Marcha" />
        <Lampara x={230} y={745} on={m.desescarche} color="#0ea5e9" texto="Desescarche" />
        <Lampara x={350} y={745} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
        <Lampara x={470} y={745} on={m.sirena} color="#dc2626" texto="Sirena" parpadea />
        <Lampara x={600} y={745} on={m.ventEmergencia} color="#f59e0b" texto="Ventil. emerg." parpadea />
        <Lampara x={730} y={745} on={ent.seta} color="#dc2626" texto="Seta" />
      </g>
      <Nodo {...N('detector')} x={1060} y={738} simbolo={ent.fugaPPM >= ent.fugaUmbral ? 'sirena' : 'detector'} props={{ activa: m.sirena }} nombre="" dy={0} escala={1.3} />
      <text x="1120" y="745" fontSize="14" fontWeight="700" fill="#334155" {...HALO}>Detector: {ent.fugaPPM} ppm</text>
    </svg>
  );
}
