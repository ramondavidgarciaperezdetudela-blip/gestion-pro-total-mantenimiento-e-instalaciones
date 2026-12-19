import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');

export default function EsquemaClima({ m, ent, est, modo, alarmas }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const marcha = m.marcha; const calor = ent.modo === 'calor';
  const fi = m.ventInt !== 'parado' && marcha; const fe = m.ventExt !== 'parado' && marcha;
  const cGas = calor ? '#dc2626' : '#2563eb'; const cGasRet = calor ? '#2563eb' : '#dc2626';
  return (
    <svg viewBox="0 0 1000 560" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-clima" role="img" aria-label="Esquema de climatización">
      <EstiloFlujo />
      <text x="20" y="26" fontSize="15" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema de climatización con símbolos'} · {ent.gas} · {calor ? 'bomba de calor' : 'frío'}</text>
      <rect x="30" y="50" width="400" height="360" rx="10" fill={calor ? '#fff7ed' : '#ecfeff'} stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="44" y="74" fontSize="13" fontWeight="800" fill="#0e7490">LOCAL</text>
      <text x="44" y="102" fontSize="26" fontWeight="800" fill={act('no_llega') ? COL.mal : '#0f172a'}>{f1(m.tInt)} °C</text>
      <text x="44" y="120" fontSize="11" fill="#475569">consigna {ent.consigna} °C · HR {ent.hrInt} % · carga {ent.cargaLocal} kW</text>
      <rect x="500" y="50" width="470" height="360" rx="10" fill="#f8fafc" stroke="#64748b" strokeWidth="3" strokeDasharray="10 5" />
      <text x="514" y="74" fontSize="13" fontWeight="800" fill="#475569">EXTERIOR · {ent.tExt} °C</text>
      {/* Tuberías */}
      <Tub pts={[[270, 200], [470, 200], [470, 330], [620, 330]]} color={cGas} flujo={marcha} inversa={calor} />
      <Tub pts={[[700, 330], [820, 330], [820, 250]]} color={cGasRet} flujo={marcha} inversa={calor} />
      <Tub pts={[[270, 255], [440, 255], [440, 120], [560, 120], [560, 190], [772, 190]]} color="#ea580c" flujo={marcha} inversa={calor} />
      <Nodo x={190} y={200} modo={modo} simbolo="split" imagen={calor ? 'split_pared' : 'split_pared'} nombre="Unidad interior" valor={`impulsa ${f1(m.tImpulsion)} °C · ${m.caudal} m³/h`} estado={act('antihielo') || act('filtro') || act('vent_int') ? 'aviso' : 'ok'} tamImg={100} dy={50} ancho={180} />
      <Nodo x={190} y={320} modo={modo} simbolo="ventilador" imagen="ventilador" nombre="Vent. interior" valor={m.ventInt === 'ok' ? 'en marcha' : m.ventInt === 'lento' ? 'lento' : 'parado'} parado={m.ventInt === 'parado'} estado={act('vent_int') ? 'mal' : 'ok'} props={{ marcha: fi }} tamImg={52} dy={34} />
      <Nodo x={330} y={320} modo={modo} simbolo="filtroAire" imagen="filtro_aire" nombre="Filtro aire" valor={`${ent.filtroSucio} % sucio`} estado={act('filtro') ? 'aviso' : 'ok'} tamImg={50} dy={34} />
      <Nodo x={80} y={330} modo={modo} simbolo="bomba" imagen="bomba_condensados" nombre="Bomba cond." valor={ent.bombaCondensados === 'ok' ? `${m.condensados} L/h` : 'AVERIADA'} estado={act('condensados') ? 'mal' : 'ok'} tamImg={44} dy={34} ancho={100} />
      <Nodo x={380} y={120} modo={modo} simbolo="termometro" imagen="termostato_ambiente" nombre="Termostato" valor={`${f1(m.tInt)} °C`} props={{ t: '' }} tamImg={46} dy={34} />
      <Nodo x={660} y={330} modo={modo} simbolo="compresor" imagen="compresor_scroll" nombre="Compresor" valor={`${m.I.toFixed(1)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={act('fallo_motor') || act('termico_compresor') || act('descarga_alta') ? 'mal' : 'ok'} tamImg={80} dy={48} ancho={150} />
      <Nodo x={830} y={200} modo={modo} simbolo="condensador" imagen="exterior_clima" nombre={calor ? 'Exterior (evaporador)' : 'Exterior (condensador)'} valor={`${f1(calor ? m.Te : m.Tc)} °C · ${f1(calor ? m.pBaja : m.pAlta)} bar`} estado={act('presostato_alta') ? 'mal' : act('cond_sucia') || act('escarcha') || act('vent_ext') ? 'aviso' : 'ok'} tamImg={100} dy={52} ancho={190} />
      <Nodo x={930} y={330} modo={modo} simbolo="ventilador" imagen="ventilador" nombre="Vent. exterior" valor={m.ventExt === 'ok' ? 'en marcha' : m.ventExt === 'lento' ? 'lento' : 'parado'} parado={m.ventExt === 'parado'} estado={act('vent_ext') ? 'mal' : 'ok'} props={{ marcha: fe }} tamImg={52} dy={34} ancho={100} />
      <Nodo x={560} y={250} modo={modo} simbolo="txv" imagen="valvula_expansion_vrf" nombre="Expansión" valor={`SH ${f1(m.SH)} K`} estado={act('golpe_liquido') || act('falta_gas') ? 'aviso' : 'ok'} tamImg={44} dy={32} />
      <Etiqueta x={470} y={346} ancho={130} lineas={['Lado de baja', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`]} />
      <Etiqueta x={700} y={262} ancho={118} lineas={['Lado de alta', `${f1(m.pAlta)} bar · ${f1(m.Tc)} °C`]} />
      {/* Lecturas */}
      <rect x="30" y="430" width="940" height="120" rx="10" fill="#f8fafc" stroke="#94a3b8" />
      <text x="44" y="450" fontSize="12" fontWeight="800" fill="#334155">LECTURAS Y SEGURIDADES</text>
      {[['Potencia', `${m.Qutil.toFixed(2)} kW`], ['Consumo', `${m.W.toFixed(2)} kW`], ['EER/COP', m.eer ? m.eer.toFixed(2) : '-'], ['ΔT aire', `${f1(m.dtAire)} K`], ['Recalent.', `${f1(m.SH)} K`], ['Subenfr.', `${f1(m.SC)} K`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${50 + i * 150} 478)`}><text fontSize="11" fill="#64748b">{a}</text><text y="20" fontSize="17" fontWeight="800" fill="#0f172a">{b}</text></g>))}
      <Lampara x={70} y={528} on={marcha} texto="Marcha" />
      <Lampara x={150} y={528} on={m.desescarche} color="#0ea5e9" texto="Desescarche" />
      <Lampara x={230} y={528} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={310} y={528} on={act('antihielo')} color="#0ea5e9" texto="Antihielo" />
      <Lampara x={390} y={528} on={act('presostato_alta') || act('presostato_baja')} color="#dc2626" texto="Presostatos" />
    </svg>
  );
}
