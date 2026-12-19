import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const nivel = (cond, mal) => (cond ? (mal ? 'mal' : 'aviso') : 'ok');

export default function EsquemaFrio({ m, ent, est, modo, alarmas }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const par = (o) => m.paradas?.has(o);
  const marcha = m.marcha;
  const ctemp = m.tCam < -10 ? '#dbeafe' : m.tCam < 2 ? '#e0f2fe' : '#fef9c3';
  const evFan = m.evapFan !== 'parado' && marcha;
  const cdFan = m.condFan !== 'parado' && marcha;
  const nCond = act('presostato_alta') ? 'mal' : act('cond_alta') || act('vent_cond') ? 'aviso' : 'ok';
  return (
    <svg viewBox="0 0 1000 570" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-frio" role="img" aria-label="Esquema de la cámara frigorífica">
      <EstiloFlujo />
      <text x="20" y="26" fontSize="15" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema frigorífico con símbolos'} · {ent.gas}</text>
      {/* Cámara */}
      <rect x="30" y="140" width="400" height="390" rx="10" fill={ctemp} stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="44" y="164" fontSize="13" fontWeight="800" fill="#0e7490">CÁMARA</text>
      <text x="44" y="186" fontSize="24" fontWeight="800" fill={act('camara_alta') || act('camara_baja') ? COL.mal : '#0f172a'}>{f1(m.tCam)} °C</text>
      <text x="44" y="204" fontSize="11" fill="#475569">consigna {ent.tConsigna} °C · dif. {ent.difTermostato} K</text>
      {m.hielo > 0.05 && <g><rect x="250" y="150" width="160" height="12" rx="6" fill="#fff" stroke="#94a3b8" /><rect x="250" y="150" width={160 * m.hielo} height="12" rx="6" fill="#7dd3fc" /><text x="250" y="178" fontSize="11" fill="#0369a1">Hielo en evaporador {Math.round(m.hielo * 100)} %</text></g>}
      {/* Tuberías */}
      <Tub pts={[[270, 222], [500, 222], [500, 170], [612, 170]]} color="#2563eb" flujo={marcha} />
      <Tub pts={[[668, 150], [740, 150], [818, 150]]} color="#dc2626" flujo={marcha} />
      <Tub pts={[[880, 185], [880, 280]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[880, 352], [880, 400], [812, 400]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[756, 400], [728, 400]]} color="#ea580c" flujo={marcha} />
      <Tub pts={[[696, 400], [660, 400]]} color="#ea580c" flujo={marcha && !par('solenoide') && ent.solenoide} />
      <Tub pts={[[626, 400], [582, 400]]} color="#ea580c" flujo={marcha && !par('solenoide') && ent.solenoide} />
      <Tub pts={[[540, 400], [480, 400], [480, 262], [272, 262]]} color="#38bdf8" flujo={marcha && !par('solenoide') && ent.solenoide} />
      {/* Evaporador */}
      <Nodo x={190} y={242} modo={modo} simbolo="evaporador" imagen="evaporador" nombre="Evaporador" valor={`${f1(m.Te)} °C · SH ${f1(m.SH)} K`} estado={nivel(act('hielo') || act('golpe_liquido') || act('falta_gas'), false)} tamImg={90} dy={46} ancho={170} />
      <Nodo x={190} y={352} modo={modo} simbolo="ventilador" imagen="ventilador" nombre="Vent. evaporador" valor={m.evapFan === 'ok' && !par('vent_evap') ? 'en marcha' : m.evapFan === 'lento' ? 'lento' : 'parado'} parado={m.evapFan === 'parado' || par('vent_evap')} estado={act('vent_evap') ? 'mal' : 'ok'} props={{ marcha: evFan }} tamImg={56} />
      <Nodo x={80} y={252} modo={modo} simbolo="resistencia" imagen="resistencia_desescarche" nombre="Resistencias" valor={m.desescarche && !par('resistencias') ? 'desescarche' : 'apagadas'} estado={m.desescarche ? 'aviso' : 'ok'} tamImg={50} dy={36} />
      <Nodo x={330} y={352} modo={modo} simbolo="puerta" imagen="puerta_camara" nombre="Puerta" valor={ent.puerta ? 'ABIERTA' : 'cerrada'} estado={act('puerta') ? 'mal' : ent.puerta ? 'aviso' : 'ok'} props={{ abierta: ent.puerta }} tamImg={60} dy={44} />
      <Nodo x={80} y={420} modo={modo} simbolo="termometro" imagen="termometro_camara" nombre="Termómetro" valor={`${f1(m.tCam)} °C`} props={{ t: '' }} tamImg={44} dy={36} />
      {/* Compresor y cuadro de seguridades */}
      <Nodo x={640} y={170} modo={modo} simbolo="compresor" imagen="compresor" nombre="Compresor" valor={`${m.I.toFixed(1)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={act('fallo_motor') || act('termico_compresor') || act('descarga_alta') || act('presostato_aceite') ? 'mal' : act('golpe_liquido') ? 'aviso' : 'ok'} tamImg={84} dy={50} ancho={150} />
      <Nodo x={570} y={78} modo={modo} simbolo="presostato" imagen="presostato_alta" nombre="Presostato AP" valor={`${f1(m.pAlta)} / ${ent.apCorte} bar`} props={{ txt: 'AP' }} estado={act('presostato_alta') ? 'mal' : m.pAlta > ent.apCorte * 0.9 ? 'aviso' : 'ok'} tamImg={48} dy={36} ancho={110} />
      <Nodo x={685} y={78} modo={modo} simbolo="presostato" imagen="presostato_baja" nombre="Presostato BP" valor={`${f1(m.pBaja)} / ${ent.bpCorte} bar`} props={{ txt: 'BP' }} estado={act('presostato_baja') ? 'mal' : m.pBaja < ent.bpCorte + 0.4 ? 'aviso' : 'ok'} tamImg={48} dy={36} ancho={110} />
      <Nodo x={800} y={78} modo={modo} simbolo="presostato" imagen="presostato_aceite" nombre="Dif. aceite" valor={`${f1(m.difAceite)} bar`} props={{ txt: 'OIL' }} estado={act('presostato_aceite') ? 'mal' : m.difAceite < ent.aceiteMin + 0.3 && marcha ? 'aviso' : 'ok'} tamImg={48} dy={36} ancho={110} />
      {/* Circuito */}
      <Nodo x={860} y={160} modo={modo} simbolo="condensador" imagen="condensadora_aire" nombre="Condensador" valor={`${f1(m.Tc)} °C · ${f1(m.pAlta)} bar`} estado={nCond} tamImg={88} dy={48} ancho={170} />
      <Nodo x={950} y={246} modo={modo} simbolo="ventilador" imagen="ventilador" nombre="Vent. cond." valor={m.condFan === 'ok' && !par('vent_cond') ? 'en marcha' : m.condFan === 'lento' ? 'lento' : 'parado'} parado={m.condFan === 'parado' || par('vent_cond')} estado={act('vent_cond') ? 'mal' : 'ok'} props={{ marcha: cdFan }} tamImg={50} dy={36} ancho={90} />
      <Nodo x={880} y={316} modo={modo} simbolo="receptor" imagen="recibidor" nombre="Recibidor" valor={`SC ${f1(m.SC)} K`} estado={act('falta_gas') ? 'aviso' : 'ok'} tamImg={64} dy={40} />
      <Nodo x={784} y={400} modo={modo} simbolo="filtro" imagen="filtro_deshidratador" nombre="Filtro secador" valor={ent.filtroSec ? `ΔT ${f1(m.dtFiltro)} K` : 'limpio'} estado={act('filtro_sec') ? 'aviso' : 'ok'} tamImg={50} dy={32} ancho={100} />
      <Nodo x={712} y={400} modo={modo} simbolo="visor" imagen="visor_liquido" nombre="Visor líquido" valor={m.SC < 1.5 && marcha ? 'burbujas' : marcha ? 'limpio' : '-'} estado={m.SC < 1.5 && marcha ? 'aviso' : 'ok'} tamImg={44} dy={32} ancho={90} />
      <Nodo x={642} y={400} modo={modo} simbolo="solenoide" imagen="valvula_solenoide" nombre="Solenoide" valor={ent.solenoide && !par('solenoide') ? 'abierta' : 'CERRADA'} parado={!ent.solenoide || par('solenoide')} estado={!ent.solenoide || par('solenoide') ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={90} />
      <Nodo x={560} y={400} modo={modo} simbolo="txv" imagen="valvula_expansion" nombre="Válv. expansión" valor={ent.obstruccionTXV ? `obstruida ${ent.obstruccionTXV} %` : `SH aj. ${ent.shAjuste} K`} estado={ent.obstruccionTXV > 30 ? 'aviso' : 'ok'} tamImg={46} dy={34} ancho={110} />
      {/* Valores en las líneas */}
      <Etiqueta x={430} y={188} ancho={120} lineas={['Aspiración', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`]} />
      <Etiqueta x={690} y={118} ancho={118} lineas={['Descarga', `${f1(m.pAlta)} bar · ${m.Td.toFixed(0)} °C`]} />
      <Etiqueta x={436} y={430} ancho={150} lineas={['Línea de líquido', `Q ${m.Q.toFixed(2)} kW · ΔP ${m.ratio.toFixed(1)}:1`]} />
      {/* Cuadro de maniobra */}
      <rect x="470" y="470" width="510" height="84" rx="10" fill="#f8fafc" stroke="#94a3b8" />
      <text x="484" y="488" fontSize="12" fontWeight="800" fill="#334155">CUADRO DE MANIOBRA</text>
      <Lampara x={510} y={516} on={marcha} texto="Marcha" />
      <Lampara x={575} y={516} on={m.desescarche} color="#0ea5e9" texto="Desescarche" />
      <Lampara x={650} y={516} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={715} y={516} on={m.sirena} color="#dc2626" texto="Sirena" parpadea />
      <Lampara x={790} y={516} on={m.ventEmergencia} color="#f59e0b" texto="Ventil. emerg." parpadea />
      <Lampara x={870} y={516} on={ent.seta} color="#dc2626" texto="Seta" />
      <Nodo x={935} y={516} modo="simbolo" simbolo={ent.fugaPPM >= ent.fugaUmbral ? 'sirena' : 'detector'} props={{ activa: m.sirena }} nombre="" dy={0} />
      <text x="935" y="546" fontSize="10" textAnchor="middle" fill="#334155" fontWeight="600">{ent.fugaPPM} ppm</text>
    </svg>
  );
}
