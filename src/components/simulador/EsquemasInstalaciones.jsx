import React from 'react';
import { Nodo, Tub, EstiloFlujo, Etiqueta, Lampara, COL } from './piezas';

const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : '-');
const f0 = (n) => (Number.isFinite(n) ? Math.round(n) : '-');
const HALO = { paintOrder: 'stroke', stroke: '#fff', strokeWidth: 4, strokeLinejoin: 'round' };

function Marco({ id, titulo, props, lecturas, children }) {
  const { alarmas, onSelect } = props;
  return (
    <svg viewBox="0 0 1240 780" className="h-auto w-full rounded-xl border border-border bg-white" data-prueba={`esquema-${id}`} role="img" aria-label={titulo} onClick={() => onSelect?.(null)}>
      <EstiloFlujo />
      <text x="20" y="30" fontSize="18" fontWeight="800" fill="#0f172a">{titulo}</text>
      <text x="1220" y="30" fontSize="13" textAnchor="end" fill="#64748b">Pulsa cualquier elemento para ver sus opciones</text>
      {children}
      <rect x="30" y="670" width="1180" height="100" rx="12" fill="#f8fafc" stroke="#94a3b8" />
      {lecturas.map(([a, b], i) => (
        <g key={a} transform={`translate(${60 + i * 190} 700)`}><text fontSize="13" fill="#64748b">{a}</text><text y="26" fontSize="21" fontWeight="800" fill="#0f172a" {...HALO}>{b}</text></g>))}
      <Lampara x={1170} y={715} on={alarmas.some((a) => a.nivel !== 'info')} color={COL.mal} texto="Alarma" parpadea />
    </svg>
  );
}
const ayudas = (p) => {
  const { est, modo, onSelect, seleccion } = p;
  return { act: (id) => !!est.alarmas[id]?.activa, N: (id) => ({ id, onSelect, seleccionado: seleccion === id, modo }) };
};

// ---------------- Calefacción ----------------
export function EsquemaCalefaccion(p) {
  const { m, ent } = p; const { act, N } = ayudas(p);
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const agua = m.caudalRel > 0.15;
  return (
    <Marco id="calefaccion" titulo="Calefacción: caldera de gas, circulador y radiadores" props={p} lecturas={[['Casa', `${f1(m.tLocal)} °C`], ['Consigna', `${ent.tConsigna} °C`], ['Caldera', `${f0(m.tCal)} °C`], ['Presión', `${m.presion.toFixed(2)} bar`], ['Quemador', m.quem ? `${f0(m.potencia)} kW` : 'apagado'], ['CO', `${f0(m.co)} ppm`]]}>
      <Tub pts={[[110, 190], [220, 190], [220, 280]]} color="#eab308" flujo={m.quem} grosor={5} />
      <Tub pts={[[220, 280], [220, 160]]} color="#94a3b8" flujo={m.quem} grosor={5} />
      <Tub pts={[[270, 320], [900, 320]]} color="#ef4444" flujo={agua} grosor={6} />
      <Tub pts={[[940, 320], [1010, 320], [1010, 430], [270, 430]]} color="#3b82f6" flujo={agua} grosor={6} />
      <Tub pts={[[400, 430], [400, 520]]} color="#3b82f6" flujo={false} grosor={4} />
      <Nodo {...N('gas')} x={70} y={190} simbolo="llave" nombre="Llave de gas" valor={ent.gas === 'ok' ? 'abierta' : 'CERRADA'} estado={niv('sin_gas')} dy={26} ancho={110} props={{ cerrada: ent.gas !== 'ok' }} />
      <Nodo {...N('humos')} x={220} y={110} simbolo="humo" nombre="Evacuación de humos" valor={ent.tiro === 'ok' ? 'libre' : 'OBSTRUIDA'} estado={niv('tiro', 'co')} dy={28} ancho={170} />
      <Nodo {...N('caldera')} x={220} y={355} simbolo="caldera" nombre="Caldera" valor={`${f0(m.tCal)} °C`} estado={niv('sobretemp', 'sin_llama', 'sin_gas', 'presion_baja')} props={{ llama: m.quem }} dy={44} ancho={120} />
      <Nodo {...N('quemador')} x={80} y={430} simbolo="resistencia" nombre="Quemador y electrodo" valor={m.quem ? `llama ${f0(m.potencia)} kW` : ent.ionizacion === 'fallo' ? 'sin señal' : 'apagado'} estado={niv('sin_llama', 'ionizacion_sucia', 'polaridad')} dy={26} ancho={170} />
      <Nodo {...N('sifon')} x={80} y={560} simbolo="filtro" nombre="Sifón de condensados" valor={ent.condensados === 'ok' ? 'libre' : 'TAPADO'} estado={niv('condensados')} dy={26} ancho={170} />
      <Nodo {...N('bomba')} x={420} y={320} simbolo="bomba" nombre="Circulador" valor={m.bomba === 'ok' ? 'en marcha' : m.bomba === 'lento' ? 'lento' : 'PARADO'} parado={m.bomba === 'parado'} estado={niv('bomba')} dy={30} ancho={120} />
      <Nodo {...N('sonda')} x={620} y={320} simbolo="termometro" nombre="Sonda de ida" valor={`${f0(m.tCal + ent.sondaIdaOffset)} °C`} dy={34} ancho={120} props={{ t: '' }} />
      <Nodo {...N('vaso')} x={400} y={540} simbolo="vaso" nombre="Vaso y presión" valor={`${m.presion.toFixed(2)} bar`} estado={niv('presion_baja', 'presion_alta', 'fuga_agua')} dy={36} ancho={140} />
      <Nodo {...N('radiadores')} x={920} y={375} simbolo="radiador" nombre="Radiadores" valor={`${f0(m.Qloop)} kW · ${f0(m.tRet)} °C ret.`} estado={niv('lodos', 'aire')} dy={34} ancho={190} />
      <Nodo {...N('termostato')} x={1110} y={250} simbolo="termometro" nombre="Termostato" valor={`${f1(m.tLocal)} °C`} estado={niv('termostato')} dy={34} ancho={130} props={{ t: '' }} />
      <Nodo {...N('cuadro')} x={620} y={540} simbolo="cuadro" nombre="Cuadro 230 V" valor={ent.redFallo === 'ok' ? 'con tensión' : ent.redFallo === 'sin_tension' ? 'SIN TENSIÓN' : 'polaridad mala'} estado={niv('sin_alimentacion', 'diferencial', 'seta')} dy={36} ancho={150} />
      <Etiqueta x={770} y={520} ancho={250} lineas={['Casa', `pérdidas ${m.perdidas.toFixed(1)} kW · ext. ${ent.tExt} °C`, `caudal ${f0(m.caudalRel * 100)} %`]} />
    </Marco>
  );
}

// ---------------- Gas ----------------
export function EsquemaGas(p) {
  const { m, ent } = p; const { act, N } = ayudas(p);
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const flujo = !m.tapada && m.presionApar > 4;
  return (
    <Marco id="gas" titulo="Instalación de gas natural: regulador, contador, corte y aparatos" props={p} lecturas={[['Gas (detector)', `${f1(m.lie)} % LIE`], ['CO', `${f0(m.co)} ppm`], ['Presión aparatos', `${f1(m.presionApar)} mbar`], ['Consumo', `${f0(m.consumoKW)} kW`], ['Prueba estanq.', `${f1(m.caidaPrueba)} mbar`], ['Corte', m.cierre ? 'CERRADO' : 'abierto']]}>
      <Tub pts={[[30, 300], [840, 300]]} color="#eab308" flujo={flujo} grosor={7} />
      <Tub pts={[[700, 300], [700, 170], [850, 170]]} color="#eab308" flujo={flujo && ent.cocina} grosor={5} />
      <Tub pts={[[700, 300], [700, 450], [850, 450]]} color="#eab308" flujo={flujo && ent.calentador} grosor={5} />
      <Nodo {...N('llave')} x={130} y={300} simbolo="llave" nombre="Llave general" valor={ent.llaveGeneral === 'abierta' ? 'abierta' : 'CERRADA'} estado={niv('sin_gas')} dy={26} ancho={130} props={{ cerrada: ent.llaveGeneral === 'cerrada' }} />
      <Nodo {...N('regulador')} x={270} y={300} simbolo="regulador" nombre="Regulador" valor={`${f0(m.preReg)} mbar`} estado={niv('presion_alta', 'presion_baja')} dy={28} ancho={120} />
      <Nodo {...N('contador')} x={410} y={300} simbolo="contador" nombre="Contador" valor={`${f0(m.consumoKW)} kW`} dy={34} ancho={110} props={{ txt: 'm³' }} />
      <Nodo {...N('electrovalvula')} x={550} y={300} simbolo="solenoide" nombre="Electroválvula" valor={m.cierre ? 'CERRADA' : 'abierta'} estado={niv('electrovalvula_no_cierra', 'gas_corte')} dy={34} ancho={130} />
      <Nodo {...N('tuberia')} x={700} y={240} simbolo="filtro" nombre="Tubería y uniones" valor={ent.fugaLh > 0 ? `fuga ${f0(ent.fugaLh)} L/h` : 'estanca'} estado={ent.fugaLh > 0 ? 'aviso' : 'ok'} dy={30} ancho={150} />
      <Nodo {...N('cocina')} x={920} y={170} simbolo="cocina" nombre="Cocina" valor={ent.cocina ? 'encendida' : 'apagada'} estado={niv('termopar')} dy={30} ancho={110} props={{ on: ent.cocina }} />
      <Nodo {...N('caldera')} x={920} y={330} simbolo="caldera" nombre="Caldera" valor={ent.caldera ? '24 kW' : 'apagada'} estado={niv('tiro')} props={{ llama: ent.caldera && flujo }} dy={44} ancho={110} />
      <Nodo {...N('calentador')} x={920} y={500} simbolo="caldera" nombre="Calentador" valor={ent.calentador ? '20 kW' : 'apagado'} estado={niv('tiro')} props={{ llama: ent.calentador && flujo }} dy={44} ancho={110} />
      <Nodo {...N('detector')} x={1110} y={150} simbolo="detectorGas" nombre="Detector de gas" valor={`${f1(m.lie)} % LIE`} estado={niv('gas_aviso', 'gas_corte', 'detector_averiado')} dy={30} ancho={140} props={{ alarma: m.lie > 10 }} />
      <Nodo {...N('ventilacion')} x={1110} y={340} simbolo="compuerta" nombre="Rejillas de ventilación" valor={`${ent.ventilacionPct} %`} dy={36} ancho={170} props={{ apertura: ent.ventilacionPct }} />
      <Nodo {...N('cuadro')} x={550} y={500} simbolo="cuadro" nombre="Cuadro y detector" valor={ent.redFallo === 'ok' ? 'con tensión' : 'SIN TENSIÓN'} estado={niv('sin_alimentacion', 'diferencial', 'seta')} dy={36} ancho={150} />
      <Etiqueta x={1020} y={430} ancho={190} lineas={['Aire del local', `CO ${f0(m.co)} ppm`, `${f1(m.ach)} renov./h`]} />
    </Marco>
  );
}

// ---------------- Fontanería ----------------
export function EsquemaFontaneria(p) {
  const { m, ent } = p; const { act, N } = ayudas(p);
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const entra = ent.llaveGeneral === 'abierta' && m.presionRedEf > 0.2; const bomba = m.bomba === 'marcha';
  return (
    <Marco id="fontaneria" titulo="Fontanería: acometida, depósito, grupo de presión y agua caliente" props={p} lecturas={[['Presión red', `${m.presion.toFixed(2)} bar`], ['Acometida', `${m.presionRedEf.toFixed(1)} bar`], ['Depósito', `${f0(m.deposito)} %`], ['Arranques/h', `${f0(m.ciclosH)}`], ['Consumo', `${f1(m.consTot)} L/min`], ['Agua caliente', `${f0(m.tAcs)} °C`]]}>
      <Tub pts={[[30, 280], [420, 280]]} color="#2563eb" flujo={entra} grosor={7} />
      <Tub pts={[[560, 280], [610, 280], [610, 420], [630, 420]]} color="#2563eb" flujo={entra && m.deposito > 3} grosor={7} />
      <Tub pts={[[650, 420], [780, 420], [780, 330], [820, 330]]} color="#2563eb" flujo={bomba} grosor={7} />
      <Tub pts={[[780, 420], [780, 480]]} color="#93c5fd" flujo={false} grosor={4} />
      <Tub pts={[[820, 330], [1000, 330]]} color="#2563eb" flujo={m.presion > 0.3 && m.consTot > 0} grosor={7} />
      <Tub pts={[[880, 330], [880, 500], [1000, 500]]} color="#2563eb" flujo={m.presion > 0.3} grosor={5} />
      <Tub pts={[[1090, 500], [1090, 360]]} color="#ef4444" flujo={m.presion > 0.3 && m.tAcs > 30} grosor={5} />
      <Nodo {...N('llave')} x={110} y={280} simbolo="llave" nombre="Llave general" valor={ent.llaveGeneral === 'abierta' ? 'abierta' : 'CERRADA'} estado={niv('sin_agua_red')} dy={26} ancho={130} props={{ cerrada: ent.llaveGeneral === 'cerrada' }} />
      <Nodo {...N('contador')} x={230} y={280} simbolo="contador" nombre="Contador" valor={`${f0(m.volCont)} L`} estado={niv('fuga')} dy={34} ancho={110} props={{ txt: 'L' }} />
      <Nodo {...N('filtro')} x={340} y={280} simbolo="filtroAire" nombre="Filtro" valor={`${ent.filtroSucio} % sucio`} estado={niv('filtro')} dy={36} ancho={110} />
      <Nodo {...N('deposito')} x={490} y={280} simbolo="deposito" nombre="Depósito" valor={`${f0(m.deposito)} %`} estado={niv('deposito_vacio', 'rebose')} dy={40} ancho={120} props={{ nivel: m.deposito }} />
      <Nodo {...N('bomba')} x={640} y={420} simbolo="bomba" nombre="Bomba" valor={bomba ? 'en marcha' : 'parada'} parado={ent.bombaEstado === 'parado'} estado={niv('termico_bomba')} dy={30} ancho={120} />
      <Nodo {...N('presostato')} x={780} y={230} simbolo="presostatoAgua" nombre="Presostato" valor={`${ent.pArranque}-${ent.pParo} bar`} dy={30} ancho={130} />
      <Nodo {...N('vaso')} x={780} y={520} simbolo="vaso" nombre="Vaso de expansión" valor={ent.vaso === 'ok' ? 'con aire' : 'SIN AIRE'} estado={niv('ciclos_cortos')} dy={36} ancho={150} />
      <Nodo {...N('red')} x={1090} y={250} simbolo="grifo" nombre="Red y grifos" valor={ent.fugaLh > 0 ? `fuga ${f1(ent.fugaLh)} L/h` : `${f1(ent.consumoLmin)} L/min`} estado={niv('presion_baja', 'presion_alta', 'fuga')} dy={32} ancho={170} />
      <Nodo {...N('acumulador')} x={1090} y={470} simbolo="acumulador" nombre="Termo / acumulador" valor={`${f0(m.tAcs)} °C`} estado={niv('acs_fria', 'legionela', 'sobretemp_acs')} dy={50} ancho={150} props={{ t: m.tAcs }} />
      <Nodo {...N('cuadro')} x={350} y={520} simbolo="cuadro" nombre="Cuadro eléctrico" valor={ent.redFallo === 'ok' ? 'con tensión' : 'SIN TENSIÓN'} estado={niv('sin_alimentacion', 'diferencial', 'seta')} dy={36} ancho={150} />
      <Etiqueta x={880} y={570} ancho={180} lineas={['Red de agua', `${m.presion.toFixed(2)} bar`, m.resOn ? 'resistencia ON' : 'resistencia OFF']} />
    </Marco>
  );
}

// ---------------- Solar fotovoltaica ----------------
export function EsquemaFV(p) {
  const { m, ent } = p; const { act, N } = ayudas(p);
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const cc = m.pdc > 0.05;
  return (
    <Marco id="fv" titulo="Solar fotovoltaica: cadenas, inversor y conexión a la red" props={p} lecturas={[['Producción AC', `${m.pac.toFixed(2)} kW`], ['Generador DC', `${m.pdc.toFixed(2)} kW`], ['Cadena 1', `${f0(m.v1)} V · ${f1(m.i1)} A`], ['Cadena 2', `${f0(m.v2)} V · ${f1(m.i2)} A`], ['Rendimiento', `${f0(m.pr * 100)} %`], ['Energía hoy', `${m.kWh.toFixed(2)} kWh`]]}>
      <Nodo {...N('sol')} x={120} y={110} simbolo="sol" nombre="Sol" valor={`${ent.irradiancia} W/m²`} dy={30} ancho={120} />
      <Tub pts={[[260, 260], [380, 260], [380, 340], [470, 340]]} color="#2563eb" flujo={m.i1 > 0.1} grosor={6} />
      <Tub pts={[[260, 450], [380, 450], [380, 380], [470, 380]]} color="#2563eb" flujo={m.i2 > 0.1} grosor={6} />
      <Tub pts={[[530, 360], [700, 360]]} color="#2563eb" flujo={cc} grosor={7} />
      <Tub pts={[[780, 360], [920, 360]]} color="#f97316" flujo={m.pac > 0.05} grosor={7} />
      <Tub pts={[[1000, 360], [1100, 360]]} color="#f97316" flujo={m.pac > 0.05 || ent.consumoCasa > 0} grosor={7} />
      <Nodo {...N('cadena1')} x={190} y={260} simbolo="panelSolar" nombre="Cadena 1" valor={`${f0(m.mod1)} W/módulo`} estado={niv('string_cortado', 'sombra', 'suciedad', 'pid')} props={{ sombra: ent.sombra1 }} dy={36} ancho={150} />
      <Nodo {...N('cadena2')} x={190} y={450} simbolo="panelSolar" nombre="Cadena 2" valor={`${f0(m.mod2)} W/módulo`} estado={niv('string_cortado', 'sombra', 'diodo')} props={{ sombra: ent.sombra2 }} dy={36} ancho={150} />
      <Nodo {...N('seccionador')} x={500} y={360} simbolo="llave" nombre="Seccionador CC" valor={ent.seccionadorCC === 'cerrado' ? 'cerrado' : 'ABIERTO'} estado={niv('seccionador')} dy={28} ancho={140} props={{ cerrada: ent.seccionadorCC === 'abierto' }} />
      <Nodo {...N('inversor')} x={740} y={360} simbolo="inversor" nombre="Inversor" valor={`${m.pac.toFixed(2)} kW · ${f0(m.tInv)} °C`} estado={niv('aislamiento', 'inversor_averia', 'derating', 'sin_red', 'tension_alta')} props={{ on: m.invOn }} dy={44} ancho={190} />
      <Nodo {...N('cuadro')} x={960} y={360} simbolo="cuadro" nombre="Cuadro de CA" valor={ent.diferencial === 'ok' ? 'correcto' : 'DIFERENCIAL'} estado={niv('diferencial', 'seta')} dy={36} ancho={130} />
      <Nodo {...N('red')} x={1100} y={250} simbolo="edificio" nombre="Red eléctrica" valor={ent.red === 'ok' ? `${ent.tensionRed} % tensión` : 'SIN RED'} estado={niv('sin_red', 'tension_alta')} dy={40} ancho={150} />
      <Nodo {...N('casa')} x={1100} y={480} simbolo="edificio" nombre="Consumo de la casa" valor={`${ent.consumoCasa} kW`} dy={40} ancho={160} />
      <Etiqueta x={540} y={520} ancho={330} lineas={['Balance', `casa ${f1(m.aCasa)} kW · red ${m.redKW >= 0 ? 'exporta' : 'importa'} ${f1(Math.abs(m.redKW))} kW`, `tensión de entrada MPPT ${f0(m.tensionMppt)} V`]} />
    </Marco>
  );
}

// ---------------- Solar térmica ----------------
export function EsquemaSolarTermica(p) {
  const { m, ent } = p; const { act, N } = ayudas(p);
  const niv = (...ids) => (ids.some((i) => act(i)) ? 'mal' : 'ok');
  const circ = m.bombaOn || m.inversa > 0.1;
  return (
    <Marco id="solar_termica" titulo="Solar térmica: captadores, bomba, acumulador y apoyo" props={p} lecturas={[['Captador', `${f0(m.tCapt)} °C`], ['Acumulador', `${f0(m.tAcum)} °C`], ['Bomba', m.bomba], ['Potencia útil', `${m.qUtil.toFixed(2)} kW`], ['Rendimiento', `${f0(m.eta * 100)} %`], ['Presión', `${m.presion.toFixed(2)} bar`]]}>
      <Nodo {...N('sol')} x={110} y={110} simbolo="sol" nombre="Sol" valor={`${ent.irradiancia} W/m²`} dy={30} ancho={120} />
      <Tub pts={[[250, 330], [330, 330], [330, 430], [800, 430]]} color="#ef4444" flujo={circ} grosor={6} />
      <Tub pts={[[250, 350], [290, 350], [290, 560], [800, 560], [800, 520]]} color="#3b82f6" flujo={circ} grosor={6} inversa />
      <Nodo {...N('captador')} x={190} y={330} simbolo="captador" nombre="Captadores" valor={`${f0(m.tCapt)} °C`} estado={niv('estancamiento', 'poca_prod', 'presion_alta')} dy={36} ancho={140} />
      <Nodo {...N('purgador')} x={190} y={190} simbolo="llave" nombre="Purgador" valor={ent.aire >= 40 ? 'AIRE' : 'sin aire'} estado={niv('aire')} dy={26} ancho={120} props={{ cerrada: false }} />
      <Nodo {...N('sonda_capt')} x={380} y={330} simbolo="termometro" nombre="Sonda captador" valor={`${f0(m.lect)} °C`} dy={34} ancho={140} props={{ t: '' }} />
      <Nodo {...N('bomba')} x={490} y={430} simbolo="bomba" nombre="Bomba solar" valor={m.bombaOn ? 'en marcha' : 'parada'} parado={!m.bombaOn} estado={niv('bomba_parada_sol')} dy={30} ancho={120} />
      <Nodo {...N('antirretorno')} x={600} y={430} simbolo="llave" nombre="Antirretorno" valor={ent.antirretorno === 'ok' ? 'correcta' : 'NO CIERRA'} estado={niv('circulacion_inversa')} dy={26} ancho={130} props={{ cerrada: false }} />
      <Nodo {...N('vaso')} x={490} y={580} simbolo="vaso" nombre="Vaso y presión" valor={`${m.presion.toFixed(2)} bar`} estado={niv('presion_baja', 'presion_alta', 'glicol')} dy={30} ancho={140} />
      <Nodo {...N('acumulador')} x={800} y={470} simbolo="acumulador" nombre="Acumulador" valor={`${f0(m.tAcum)} °C`} estado={niv('sobretemp_acum')} props={{ t: m.tAcum }} dy={52} ancho={140} />
      <Nodo {...N('sonda_acum')} x={920} y={380} simbolo="termometro" nombre="Sonda acumulador" valor={`${f0(m.lectA)} °C`} dy={34} ancho={150} props={{ t: '' }} />
      <Nodo {...N('apoyo')} x={900} y={540} simbolo="resistencia" nombre="Apoyo eléctrico" valor={ent.apoyo === 'ok' ? `consigna ${ent.tConsApoyo} °C` : 'AVERIADO'} dy={26} ancho={190} />
      <Nodo {...N('consumo')} x={1100} y={300} simbolo="grifo" nombre="Agua caliente" valor={`${ent.consumoLmin} L/min`} dy={32} ancho={130} />
      <Nodo {...N('centralita')} x={800} y={250} simbolo="cuadro" nombre="Centralita" valor={ent.centralita === 'ok' ? `ΔT ${f0(m.dTs)} K` : 'APAGADA'} estado={niv('sonda', 'sin_alimentacion', 'seta')} dy={36} ancho={140} />
      <Etiqueta x={950} y={170} ancho={270} lineas={['Circuito solar', 'arranca ΔT > 7 K · para ΔT < 3 K', `${f1(ent.areaM2)} m² · glicol ${ent.glicol} %`]} />
    </Marco>
  );
}
