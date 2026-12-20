import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

export default function EsquemaClima({ m, ent, est, modo, alarmas, onSelect, seleccion }) {
  const act = (id) => !!est.alarmas[id]?.activa;
  const marcha = m.marcha; const calor = ent.modo === 'calor';
  const cGas = calor ? '#dc2626' : '#2563eb'; const cGasRet = calor ? '#2563eb' : '#dc2626';
  const N = (id) => ({ id, onSelect, seleccionado: seleccion === id, modo });
  return (
    <svg viewBox="0 0 1240 800" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba="esquema-clima" role="img" aria-label="Esquema de climatización" onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{modo === 'imagen' ? 'Instalación con imágenes de los componentes' : 'Esquema de climatización con símbolos'} · {ent.gas} · {calor ? 'bomba de calor' : 'frío'}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      <rect x="30" y="90" width="540" height="520" rx="12" fill={calor ? '#fff7ed' : '#ecfeff'} stroke="#0e7490" strokeWidth="3" strokeDasharray="10 5" />
      <text x="48" y="120" fontSize="15" fontWeight="800" fill="#0e7490">LOCAL</text>
      <text x="48" y="158" fontSize="32" fontWeight="800" fill={act('no_llega') ? COL.mal : '#0f172a'}>{f1(m.tInt)} °C</text>
      <text x="48" y="182" fontSize="13" fill="#475569">consigna {ent.consigna} °C · HR {ent.hrInt} % · carga {ent.cargaLocal} kW</text>
      <rect x="620" y="90" width="590" height="520" rx="12" fill="#f8fafc" stroke="#64748b" strokeWidth="3" strokeDasharray="10 5" />
      <text x="638" y="120" fontSize="15" fontWeight="800" fill="#475569">EXTERIOR · {ent.tExt} °C</text>
      {m.desescarche && <g><rect x="638" y="136" width="300" height="34" rx="9" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" /><text x="788" y="159" fontSize="14" fontWeight="800" textAnchor="middle" fill="#075985">DESESCARCHE DE LA EXTERIOR</text></g>}
      {/* Tuberías */}
      <Tub pts={[[300, 275], [590, 275], [590, 480], [735, 480]]} color={cGas} flujo={marcha} inversa={calor} />
      <Tub pts={[[865, 480], [1030, 480], [1030, 310]]} color={cGasRet} flujo={marcha} inversa={calor} />
      <Tub pts={[[945, 240], [735, 240]]} color="#ea580c" flujo={marcha} inversa={calor} />
      <Tub pts={[[645, 240], [570, 240], [570, 210], [300, 210]]} color="#ea580c" flujo={marcha} inversa={calor} />
      <Nodo {...N('split')} x={240} y={250} simbolo="split" imagen="split_pared" nombre="Unidad interior" valor={`impulsa ${f1(m.tImpulsion)} °C · ${m.caudal} m³/h`} estado={act('placa') || act('comunicacion') ? 'mal' : act('antihielo') || act('filtro') || act('vent_int') ? 'aviso' : 'ok'} tamImg={100} dy={46} ancho={240} />
      <Nodo {...N('vent_int')} x={225} y={440} simbolo="ventilador" imagen="ventilador" nombre="Vent. interior" valor={m.ventInt === 'ok' ? 'en marcha' : m.ventInt === 'lento' ? 'lento' : 'parado'} parado={m.ventInt === 'parado'} estado={act('vent_int') ? 'mal' : 'ok'} props={{ marcha: m.ventInt !== 'parado' && marcha }} tamImg={60} dy={40} ancho={140} />
      <Nodo {...N('filtro')} x={360} y={440} simbolo="filtroAire" imagen="filtro_aire" nombre="Filtro de aire" valor={`${ent.filtroSucio} % sucio`} estado={act('filtro') ? 'aviso' : 'ok'} tamImg={50} dy={36} ancho={140} />
      <Nodo {...N('bomba')} x={90} y={440} simbolo="bomba" imagen="bomba_condensados" nombre="Bomba cond." valor={ent.bombaCondensados === 'ok' ? `${m.condensados} L/h` : 'AVERIADA'} estado={act('condensados') ? 'mal' : 'ok'} tamImg={46} dy={36} ancho={120} />
      <Nodo {...N('termostato')} x={500} y={440} simbolo="termometro" imagen="termostato_ambiente" nombre="Termostato" valor={`${f1(m.tInt + (ent.sondaOffset || 0))} °C`} estado={ent.sondaOffset ? 'aviso' : 'ok'} props={{ t: '' }} tamImg={46} dy={36} ancho={130} />
      <Nodo {...N('compresor')} x={800} y={480} simbolo="compresor" imagen="compresor_scroll" nombre="Compresor" valor={`${m.I.toFixed(1)} A · Td ${m.Td.toFixed(0)} °C`} parado={!marcha} estado={act('fallo_motor') || act('termico_compresor') || act('descarga_alta') || act('presostato_alta') || act('presostato_baja') ? 'mal' : 'ok'} tamImg={84} dy={48} ancho={190} />
      <Nodo {...N('exterior')} x={1010} y={250} simbolo="condensador" imagen="exterior_clima" nombre={calor ? 'Exterior (evaporador)' : 'Exterior (condensador)'} valor={`${f1(calor ? m.Te : m.Tc)} °C · ${f1(calor ? m.pBaja : m.pAlta)} bar`} estado={act('presostato_alta') ? 'mal' : act('cond_sucia') || act('escarcha') ? 'aviso' : 'ok'} tamImg={88} dy={46} ancho={200} />
      <Nodo {...N('vent_ext')} x={1150} y={440} simbolo="ventilador" imagen="ventilador" nombre="Vent. exterior" valor={m.ventExt === 'ok' ? 'en marcha' : m.ventExt === 'lento' ? 'lento' : 'parado'} parado={m.ventExt === 'parado'} estado={act('vent_ext') ? 'mal' : 'ok'} props={{ marcha: m.ventExt !== 'parado' && marcha }} tamImg={60} dy={40} ancho={130} />
      <Nodo {...N('expansion')} x={690} y={240} simbolo="txv" imagen="valvula_expansion_vrf" nombre="Expansión" valor={`SH ${f1(m.SH)} K`} estado={act('golpe_liquido') || act('falta_gas') || act('v4v') ? 'aviso' : 'ok'} tamImg={46} dy={36} ancho={110} />
      <Nodo {...N('gas')} x={1150} y={185} simbolo="receptor" imagen="recibidor" nombre="Carga de gas" valor={`${ent.carga} % · SC ${f1(m.SC)} K`} estado={act('falta_gas') ? 'aviso' : 'ok'} tamImg={50} dy={36} ancho={150} />
      <Etiqueta x={640} y={330} ancho={170} lineas={['Lado de baja', `${f1(m.pBaja)} bar · ${f1(m.Te)} °C`]} />
      <Etiqueta x={850} y={560} ancho={170} lineas={['Lado de alta', `${f1(m.pAlta)} bar · ${f1(m.Tc)} °C`]} />
      {/* Lecturas */}
      <rect x="30" y="640" width="1180" height="150" rx="12" fill="#f8fafc" stroke="#94a3b8" />
      <text x="48" y="666" fontSize="14" fontWeight="800" fill="#334155">LECTURAS Y SEGURIDADES</text>
      {[['Potencia', `${m.Qutil.toFixed(2)} kW`], ['Consumo', `${m.W.toFixed(2)} kW`], ['EER/COP', m.eer ? m.eer.toFixed(2) : '-'], ['ΔT aire', `${f1(m.dtAire)} K`], ['Recalent.', `${f1(m.SH)} K`], ['Subenfr.', `${f1(m.SC)} K`]].map(([a, b], i) => (
        <g key={a} transform={`translate(${60 + i * 190} 700)`}><text fontSize="13" fill="#64748b">{a}</text><text y="24" fontSize="22" fontWeight="800" fill="#0f172a">{b}</text></g>))}
      <Lampara x={90} y={756} on={marcha} texto="Marcha" />
      <Lampara x={230} y={756} on={m.desescarche} color="#0ea5e9" texto="Desescarche" />
      <Lampara x={370} y={756} on={alarmas.some((a) => a.nivel !== 'info')} color="#dc2626" texto="Alarma" parpadea />
      <Lampara x={510} y={756} on={act('antihielo')} color="#0ea5e9" texto="Antihielo" />
      <Lampara x={650} y={756} on={act('presostato_alta') || act('presostato_baja')} color="#dc2626" texto="Presostatos" />
    </svg>
  );
}
