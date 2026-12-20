// Qué se puede tocar en cada simulador y qué averías rápidas se ofrecen.
import { ENTRADAS_FRIO, ALARMAS_FRIO, GASES_FRIO, nuevoEstadoFrio, pasoFrio, rearmarFrio, validarFrio } from './motorFrio.js';
import { ENTRADAS_CLIMA, ALARMAS_CLIMA, GASES_CLIMA_SIM, nuevoEstadoClima, pasoClima, rearmarClima, validarClima } from './motorClima.js';
import { ENTRADAS_VENT, ALARMAS_VENT, nuevoEstadoVent, pasoVent, rearmarVent, validarVent } from './motorVentilacion.js';
import { ENTRADAS_CHILLER, ALARMAS_CHILLER, GASES_CHILLER, nuevoEstadoChiller, pasoChiller, rearmarChiller, validarChiller } from './motorChiller.js';
import { ENTRADAS_UTA, ALARMAS_UTA, nuevoEstadoUTA, pasoUTA, rearmarUTA, validarUTA } from './motorUTA.js';
import { ENTRADAS_VRF, ALARMAS_VRF, GASES_VRF, ESTADOS_UNIDAD, NOMBRES_UNIDADES, nuevoEstadoVRF, pasoVRF, rearmarVRF, validarVRF } from './motorVRF.js';
import { ENTRADAS_CALEF, ALARMAS_CALEF, nuevoEstadoCalef, pasoCalef, rearmarCalef, validarCalef } from './motorCalefaccion.js';
import { ENTRADAS_GAS, ALARMAS_GAS, OPC_FUGA_GAS, nuevoEstadoGas, pasoGas, rearmarGas, validarGas } from './motorGas.js';
import { ENTRADAS_FONT, ALARMAS_FONT, OPC_FUGA_AGUA, nuevoEstadoFont, pasoFont, rearmarFont, validarFont } from './motorFontaneria.js';
import { ENTRADAS_FV, ALARMAS_FV, nuevoEstadoFV, pasoFV, rearmarFV, validarFV, ENTRADAS_ST, ALARMAS_ST, nuevoEstadoST, pasoST, rearmarST, validarST } from './motorSolar.js';
import { OBJETIVOS } from './alarmas.js';
import { OPC_ALIMENTACION, OPC_RED, OPC_MANDO, OPC_FUGA_LUGAR } from './electrico.js';

const num = (k, label, min, max, step, unit) => ({ k, tipo: 'num', label, min, max, step, unit });
const sel = (k, label, opciones) => ({ k, tipo: 'sel', label, opciones });
const sw = (k, label) => ({ k, tipo: 'sw', label });
const ESTADO_FAN = [['ok', 'Funciona'], ['lento', 'Lento (condensador flojo)'], ['parado', 'Parado (avería)']];
const ESTADO_COMP = [['ok', 'Normal'], ['gripado', 'Gripado'], ['motor_quemado', 'Motor quemado (sin corriente)'], ['falta_fase', 'Falta una fase']];

const ESTADO_BOMBA = [['ok', 'Funciona'], ['lento', 'Lenta (rodete gastado o variador)'], ['parado', 'Parada (avería)']];
const NUM_ELEC = (extra = []) => ({ id: 'elec', nombre: 'Alimentación y eléctrico', campos: [sel('alimentacion', 'Red del compresor', OPC_ALIMENTACION), num('tensionPct', 'Tensión de red', 60, 120, 1, '% de la nominal'), sel('redFallo', 'Fallo en la red', OPC_RED), sw('releFases', 'Relé de fases instalado'),
  sel('diferencial', 'Diferencial', [['ok', 'Correcto'], ['salta', 'Salta (derivación a tierra)']]), ...extra] });

function chillerCfg(tipo) {
  const agua = tipo === 'agua';
  return {
    id: agua ? 'chiller_agua' : 'chiller', nombre: agua ? 'Enfriadora por agua + torre' : 'Enfriadora por aire',
    entradas: { ...ENTRADAS_CHILLER, tipoCond: tipo, incond: 0, ...(agua ? { qRef: 100 } : {}) }, defs: ALARMAS_CHILLER, nuevo: nuevoEstadoChiller, paso: pasoChiller, rearmar: rearmarChiller, validar: validarChiller,
    objetivos: agua ? ['compresor', 'bomba_evap', 'bomba_cond', 'torre'] : ['compresor', 'bomba_evap', 'vent_cond'], unidadTemp: 'Agua de salida',
    grupos: [
      { id: 'app', nombre: 'Carga y consigna', campos: [num('tConsigna', 'Consigna del agua de salida', -5, 18, 0.5, '°C'), num('difTermostato', 'Diferencial', 0.5, 4, 0.5, 'K'), num('tRetIni', 'Agua de retorno inicial', 5, 25, 0.5, '°C'),
        num('cargaKW', 'Carga del edificio', 5, 150, 1, 'kW'), num('capAgua', 'Inercia del circuito de agua', 1000, 20000, 250, 'kJ/K'), num('glicol', 'Glicol en el agua', 0, 40, 1, '%'),
        ...(agua ? [num('tBH', 'Temperatura de bulbo húmedo', 8, 32, 1, '°C')] : [num('tAmb', 'Temperatura ambiente', 10, 48, 1, '°C')])] },
      { id: 'agua', nombre: 'Circuito de agua fría', campos: [num('caudalAgua', 'Caudal nominal', 3, 60, 0.5, 'm³/h'), sel('bombaEvap', 'Bomba de agua fría', ESTADO_BOMBA), num('filtroAgua', 'Filtro Y obstruido', 0, 100, 1, '%'), num('antihieloT', 'Antihielo: temperatura de corte', 1, 6, 0.5, '°C')] },
      { id: 'comp', nombre: 'Compresor', campos: [num('qRef', 'Potencia frigorífica nominal', 20, 200, 1, 'kW'), num('wRef', 'Potencia eléctrica nominal', 5, 80, 0.5, 'kW'), num('inom', 'Intensidad nominal', 10, 120, 1, 'A'), num('ith', 'Térmico del compresor', 10, 150, 1, 'A'),
        sel('compEstado', 'Estado del motor', ESTADO_COMP), sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['pegado', 'Pegado (no para)'], ['abierto', 'No cierra (no arranca)']]), num('rendimiento', 'Rendimiento (desgaste)', 30, 105, 1, '%'), num('aceite', 'Nivel de aceite', 0, 100, 1, '%')] },
      agua ? { id: 'cond', nombre: 'Condensación por agua y torre', campos: [sel('bombaCond', 'Bomba de condensación', ESTADO_BOMBA), sel('fanTorre', 'Ventilador de la torre', ESTADO_FAN), num('incrustacion', 'Incrustación del condensador', 0, 100, 1, '%'), num('nivelTorre', 'Nivel de la balsa de la torre', 0, 100, 1, '%'), num('incond', 'Aire en el circuito (incondensables)', 0, 5, 0.1, 'bar')] }
        : { id: 'cond', nombre: 'Condensador de aire', campos: [sel('condFan', 'Ventiladores', ESTADO_FAN), num('suciedad', 'Suciedad de la batería', 0, 100, 1, '%'), num('incond', 'Aire en el circuito (incondensables)', 0, 5, 0.1, 'bar')] },
      { id: 'circ', nombre: 'Circuito frigorífico', campos: [sel('gas', 'Refrigerante', GASES_CHILLER), num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento ajustado', 2, 15, 0.5, 'K'), num('aperturaTXV', 'Apertura de la válvula de expansión', 10, 160, 5, '%'),
        num('obstruccionTXV', 'Válvula de expansión obstruida', 0, 100, 1, '%'), num('filtroSec', 'Filtro secador obstruido', 0, 100, 1, '%'), num('fugaCircuito', 'Fuga de refrigerante (pérdida de carga)', 0, 60, 0.5, '%/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_LUGAR)] },
      NUM_ELEC(),
      { id: 'seg', nombre: 'Seguridades', campos: [num('apCorte', 'Presostato de alta: corte', 10, 45, 0.5, 'bar'), num('bpCorte', 'Presostato de baja: corte', 0, 5, 0.1, 'bar'), num('tDescargaMax', 'Descarga máxima', 90, 150, 1, '°C'), num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm'), sw('seta', 'Seta de emergencia pulsada')] },
    ],
    averias: [
      ['Bomba de agua fría parada', { bombaEvap: 'parado' }], ['Bomba de agua fría lenta', { bombaEvap: 'lento' }], ['Filtro Y obstruido (80 %)', { filtroAgua: 80 }], ['Sin glicol y agua a 3 °C', { glicol: 0, tConsigna: 3 }],
      ...(agua ? [['Bomba de condensación parada', { bombaCond: 'parado' }], ['Ventilador de la torre parado', { fanTorre: 'parado' }], ['Condensador incrustado (70 %)', { incrustacion: 70 }], ['Torre sin nivel de agua', { nivelTorre: 10 }], ['Día muy húmedo (bulbo húmedo 29 °C)', { tBH: 29 }]]
        : [['Ventiladores del condensador parados', { condFan: 'parado' }], ['Condensador muy sucio', { suciedad: 75 }], ['Calor extremo (46 °C)', { tAmb: 46 }]]),
      ['Falta de gas (55 %)', { carga: 55 }], ['Compresor gripado', { compEstado: 'gripado' }], ['Motor quemado', { compEstado: 'motor_quemado' }], ['Aire en el circuito', { incond: 3 }], ['Válvula de expansión casi cerrada (30 %)', { aperturaTXV: 30 }], ['Válvula de expansión muy abierta (150 %)', { aperturaTXV: 150 }],
      ['Fuga lenta de refrigerante', { fugaCircuito: 4, fugaLugar: 'soldadura' }], ['Falta la fase S', { redFallo: 'falta_S' }], ['Secuencia de fases invertida', { redFallo: 'secuencia' }], ['Tensión baja (80 %)', { tensionPct: 80 }], ['Sin tensión', { redFallo: 'sin_tension' }], ['Diferencial disparado', { diferencial: 'salta' }],
      ['Contactor pegado', { contactor: 'pegado' }], ['Contactor que no cierra', { contactor: 'abierto' }], ['Carga muy alta (95 kW)', { cargaKW: 95 }],
    ],
    lecturas: (m, ent) => [
      ['Agua de salida', `${m.tSal.toFixed(1)} °C`], ['Agua de retorno', `${m.tRet.toFixed(1)} °C`], ['Salto de agua', `${m.dtAgua.toFixed(1)} K`], ['Caudal', `${m.caudal} m³/h`], ['Evaporación (Te)', `${m.Te.toFixed(1)} °C`], ['Presión de baja', `${m.pBaja.toFixed(2)} bar`],
      ['Condensación (Tc)', `${m.Tc.toFixed(1)} °C`], ['Presión de alta', `${m.pAlta.toFixed(2)} bar`], ['Recalentamiento', `${m.SH.toFixed(1)} K`], ['Subenfriamiento', `${m.SC.toFixed(1)} K`], ['Temperatura de descarga', `${m.Td.toFixed(0)} °C`],
      ['Potencia frigorífica', `${m.Q.toFixed(1)} kW`], ['Consumo', `${m.W.toFixed(1)} kW`], ['Intensidad', `${m.I.toFixed(1)} A`], ...(ent.tipoCond === 'agua' ? [['Agua de la torre', `${m.tTorre.toFixed(1)} °C`], ['Acercamiento condensador', `${m.approachCond.toFixed(1)} K`]] : []),
    ],
  };
}

export const SISTEMAS = {
  frio: {
    id: 'frio', nombre: 'Cámara frigorífica', entradas: ENTRADAS_FRIO, defs: ALARMAS_FRIO, nuevo: nuevoEstadoFrio, paso: pasoFrio, rearmar: rearmarFrio, validar: validarFrio,
    objetivos: ['compresor', 'vent_cond', 'vent_evap', 'solenoide', 'resistencias'], tieneDesescarche: true, unidadTemp: 'Cámara',
    grupos: [
      { id: 'app', nombre: 'Aplicación y ambiente', campos: [sel('gas', 'Refrigerante', GASES_FRIO), num('tConsigna', 'Consigna de la cámara', -40, 15, 1, '°C'), num('difTermostato', 'Diferencial del termostato', 0.5, 6, 0.5, 'K'),
        num('tAmb', 'Temperatura ambiente (condensador)', 10, 48, 1, '°C'), num('cargaTermica', 'Carga térmica de la cámara', 0.1, 14, 0.1, 'kW'), num('capTermica', 'Inercia térmica', 100, 12000, 50, 'kJ/K'),
        sw('puerta', 'Puerta abierta'), num('descarcheCadaH', 'Desescarche cada', 1, 36, 1, 'h')] },
      { id: 'comp', nombre: 'Compresor', campos: [num('qRef', 'Potencia frigorífica de referencia', 0.5, 40, 0.1, 'kW'), num('wRef', 'Potencia eléctrica de referencia', 0.3, 20, 0.1, 'kW'), num('inom', 'Intensidad nominal', 1, 50, 0.1, 'A'),
        num('rendimiento', 'Rendimiento (desgaste de válvulas)', 30, 105, 1, '%'), num('aceite', 'Nivel de aceite', 0, 100, 1, '%'), sel('compEstado', 'Estado del motor', ESTADO_COMP), sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['pegado', 'Pegado (no para)'], ['abierto', 'No cierra (no arranca)']])] },
      { id: 'cond', nombre: 'Condensador', campos: [sel('condFan', 'Ventilador', ESTADO_FAN), num('suciedad', 'Suciedad de la batería', 0, 100, 1, '%'), num('incond', 'Aire en el circuito (incondensables)', 0, 5, 0.1, 'bar')] },
      { id: 'evap', nombre: 'Evaporador y desescarche', campos: [sel('evapFan', 'Ventiladores', ESTADO_FAN), sel('resistencias', 'Resistencias de desescarche', [['ok', 'Funcionan'], ['quemadas', 'Quemadas (no calientan)']]), sel('sondaDesc', 'Sonda de fin de desescarche', [['ok', 'Correcta'], ['fallo', 'Averiada (termina por tiempo)']]), num('sondaOffset', 'Error de la sonda de la cámara', -8, 8, 0.5, 'K')] },
      { id: 'circ', nombre: 'Circuito frigorífico', campos: [num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento ajustado', 2, 15, 0.5, 'K'), num('obstruccionTXV', 'Válvula de expansión obstruida', 0, 100, 1, '%'),
        num('filtroSec', 'Filtro secador obstruido', 0, 100, 1, '%'), sw('solenoide', 'Solenoide de líquido abierta'),
        num('aperturaTXV', 'Apertura de la válvula de expansión', 10, 160, 5, '%'), num('fugaCircuito', 'Fuga de refrigerante (pérdida de carga)', 0, 60, 0.5, '%/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_LUGAR)] },
      { id: 'elec', nombre: 'Alimentación y eléctrico', campos: [sel('alimentacion', 'Red de la condensadora', OPC_ALIMENTACION), num('tensionPct', 'Tensión de red', 60, 120, 1, '% de la nominal'), sel('redFallo', 'Fallo en la red', OPC_RED), sw('releFases', 'Relé de fases instalado'),
        sel('diferencial', 'Diferencial', [['ok', 'Correcto'], ['salta', 'Salta (derivación a tierra)']]), sel('cableMando', 'Cable de mando entre unidades', OPC_MANDO), sel('cableVentEvap', 'Alimentación de los ventiladores del evaporador', [['ok', 'Correcta'], ['cortado', 'Cable cortado']])] },
      { id: 'seg', nombre: 'Seguridades y alarmas', campos: [num('apCorte', 'Presostato de alta: corte', 8, 32, 0.5, 'bar'), num('bpCorte', 'Presostato de baja: corte', -0.5, 3, 0.1, 'bar'), num('bpDif', 'Presostato de baja: diferencial', 0.2, 2, 0.1, 'bar'),
        num('aceiteMin', 'Dif. de aceite mínima', 0.3, 1.5, 0.05, 'bar'), num('ith', 'Térmico del compresor', 1, 60, 0.1, 'A'), num('tDescargaMax', 'Descarga máxima', 90, 160, 1, '°C'),
        num('alarmaAlta', 'Alarma de temperatura alta: sobre consigna', 2, 15, 1, 'K'), num('alarmaBaja', 'Alarma de temperatura baja: bajo consigna', 2, 15, 1, 'K'), num('alarmaPuertaMin', 'Alarma de puerta abierta', 1, 20, 1, 'min'),
        num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm'), sw('seta', 'Seta de emergencia pulsada')] },
    ],
    averias: [
      ['Ventilador del condensador parado', { condFan: 'parado' }], ['Condensador muy sucio', { suciedad: 75 }], ['Falta de gas (55 %)', { carga: 55 }], ['Exceso de gas (140 %)', { carga: 140 }],
      ['Compresor gripado', { compEstado: 'gripado' }], ['Motor del compresor quemado', { compEstado: 'motor_quemado' }], ['Falta de fase', { compEstado: 'falta_fase' }], ['Poco aceite', { aceite: 25 }],
      ['Fuga de gas en sala', { fugaPPM: 900 }], ['Puerta abierta', { puerta: true }], ['Ventiladores del evaporador parados', { evapFan: 'parado' }], ['Filtro secador obstruido', { filtroSec: 80 }],
      ['Válvula de expansión obstruida', { obstruccionTXV: 70 }], ['Aire en el circuito', { incond: 3 }], ['Solenoide cerrada', { solenoide: false }], ['Pulsar la seta', { seta: true }],
      ['Resistencias de desescarche quemadas', { resistencias: 'quemadas' }],
      ['Válvula de expansión casi cerrada (30 %)', { aperturaTXV: 30 }], ['Válvula de expansión muy abierta (150 %)', { aperturaTXV: 150 }], ['Fuga lenta en el evaporador', { fugaCircuito: 4, fugaLugar: 'evaporador' }], ['Fuga rápida en una soldadura', { fugaCircuito: 25, fugaLugar: 'soldadura' }],
      ['Falta la fase S', { redFallo: 'falta_S' }], ['Secuencia de fases invertida', { redFallo: 'secuencia' }], ['Tensión baja (80 %)', { tensionPct: 80 }], ['Sin tensión en la condensadora', { redFallo: 'sin_tension' }], ['Diferencial disparado', { diferencial: 'salta' }],
      ['Cable de mando cortado', { cableMando: 'cortado' }], ['Cable de mando en cortocircuito', { cableMando: 'cortocircuito' }], ['Ventiladores del evaporador sin alimentación', { cableVentEvap: 'cortado' }], ['Sonda de fin de desescarche averiada', { sondaDesc: 'fallo' }], ['Sonda de la cámara marca 4 K de menos', { sondaOffset: -4 }], ['Sonda de la cámara marca 4 K de más', { sondaOffset: 4 }], ['Contactor del compresor pegado', { contactor: 'pegado' }], ['Contactor que no cierra', { contactor: 'abierto' }], ['Condensador sucio y ventilador lento', { suciedad: 60, condFan: 'lento' }], ['Evaporador helado (ventilador parado y puerta abierta)', { evapFan: 'parado', puerta: true }], ['Filtro secador y válvula obstruidos', { filtroSec: 70, obstruccionTXV: 50 }], ['Ventilador del condensador lento', { condFan: 'lento' }], ['Ventiladores del evaporador lentos', { evapFan: 'lento' }], ['Compresor desgastado (rendimiento 55 %)', { rendimiento: 55 }], ['Aceite bajo (20 %)', { aceite: 20 }], ['Carga térmica excesiva (3,5 kW)', { cargaTermica: 3.5 }], ['Calor extremo (46 °C)', { tAmb: 46 }], ['Presostato de alta mal tarado (12 bar)', { apCorte: 12 }], ['Presostato de baja corta en vacío', { bpCorte: -0.3 }], ['Térmico mal ajustado (3 A)', { ith: 3 }], ['Diferencial muy corto (ciclos cortos)', { difTermostato: 0.5 }], ['Desescarche muy espaciado (36 h)', { descarcheCadaH: 36 }], ['Fuga lenta de gas (carga 75 %)', { carga: 75 }], ['Termostato descalibrado (consigna -5 °C)', { tConsigna: -5 }],
    ],
    lecturas: (m, ent) => [
      ['Temperatura de la cámara', `${m.tCam.toFixed(1)} °C`], ['Evaporación (Te)', `${m.Te.toFixed(1)} °C`], ['Presión de baja', `${m.pBaja.toFixed(2)} bar`], ['Condensación (Tc)', `${m.Tc.toFixed(1)} °C`], ['Presión de alta', `${m.pAlta.toFixed(2)} bar`],
      ['Recalentamiento', `${m.SH.toFixed(1)} K`], ['Subenfriamiento', `${m.SC.toFixed(1)} K`], ['Temperatura de descarga', `${m.Td.toFixed(0)} °C`], ['Relación de compresión', m.ratio.toFixed(1)], ['Potencia frigorífica', `${m.Q.toFixed(2)} kW`],
      ['Consumo del compresor', `${m.W.toFixed(2)} kW`], ['Intensidad', `${m.I.toFixed(2)} A`], ['Dif. presión de aceite', `${m.difAceite.toFixed(1)} bar`], ['Hielo en evaporador', `${Math.round(m.hielo * 100)} %`],
    ],
  },
  clima: {
    id: 'clima', nombre: 'Climatización', entradas: ENTRADAS_CLIMA, defs: ALARMAS_CLIMA, nuevo: nuevoEstadoClima, paso: pasoClima, rearmar: rearmarClima, validar: validarClima,
    objetivos: ['compresor', 'vent_cond', 'vent_evap'], unidadTemp: 'Local',
    grupos: [
      { id: 'app', nombre: 'Local y ambiente', campos: [sel('modo', 'Modo', [['frio', 'Frío'], ['calor', 'Bomba de calor']]), sel('gas', 'Refrigerante', GASES_CLIMA_SIM), num('tInt', 'Temperatura inicial del local', 5, 40, 0.5, '°C'), num('consigna', 'Consigna', 16, 30, 0.5, '°C'),
        num('hrInt', 'Humedad relativa', 20, 90, 1, '%'), num('tExt', 'Temperatura exterior', -15, 48, 1, '°C'), num('cargaLocal', 'Carga térmica del local', 0.3, 8, 0.1, 'kW'), num('capTermica', 'Inercia térmica del local', 50, 1500, 10, 'kJ/K')] },
      { id: 'comp', nombre: 'Compresor y equipo', campos: [num('qNom', 'Potencia nominal', 1, 12, 0.1, 'kW'), num('wNom', 'Consumo nominal', 0.3, 4, 0.05, 'kW'), num('inom', 'Intensidad nominal', 1, 15, 0.1, 'A'), num('rendimiento', 'Rendimiento del compresor', 30, 105, 1, '%'), sel('compEstado', 'Estado del motor', ESTADO_COMP)] },
      { id: 'aire', nombre: 'Aire interior y exterior', campos: [sel('ventInt', 'Ventilador interior', ESTADO_FAN), num('velocidadInt', 'Velocidad del ventilador interior', 30, 100, 5, '%'), num('filtroSucio', 'Suciedad del filtro de aire', 0, 100, 1, '%'), num('caudalNom', 'Caudal nominal', 300, 1800, 10, 'm³/h'),
        sel('ventExt', 'Ventilador exterior', ESTADO_FAN), num('suciedadExt', 'Suciedad de la batería exterior', 0, 100, 1, '%')] },
      { id: 'circ', nombre: 'Circuito frigorífico', campos: [num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento', 2, 15, 0.5, 'K'), num('obstruccion', 'Obstrucción del circuito', 0, 100, 1, '%'), sel('bombaCondensados', 'Bomba de condensados', [['ok', 'Funciona'], ['fallo', 'Averiada']]), sel('comunicacion', 'Comunicación interior-exterior', [['ok', 'Correcta'], ['error', 'Error general'], ['cortado', 'Cable cortado'], ['fase_neutro', 'Fase y neutro cruzados']]),
        num('aperturaTXV', 'Apertura de la válvula de expansión', 10, 160, 5, '%'), num('fugaCircuito', 'Fuga de refrigerante (pérdida de carga)', 0, 60, 0.5, '%/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_LUGAR)] },
      { id: 'elec', nombre: 'Alimentación y eléctrico', campos: [sel('alimentacion', 'Red de la condensadora', OPC_ALIMENTACION), num('tensionPct', 'Tensión de red', 60, 120, 1, '% de la nominal'), sel('redFallo', 'Fallo en la red', OPC_RED), sw('releFases', 'Relé de fases instalado'),
        sel('diferencial', 'Diferencial', [['ok', 'Correcto'], ['salta', 'Salta (derivación a tierra)']])] },
      { id: 'seg', nombre: 'Seguridades', campos: [sel('placa', 'Placa electrónica', [['ok', 'Correcta'], ['fallo', 'Averiada']]), sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['pegado', 'Pegado (no para)'], ['abierto', 'No cierra (no arranca)']]), sel('valvula4v', 'Válvula de 4 vías', [['ok', 'Correcta'], ['atascada', 'Atascada (no invierte)']]), num('sondaOffset', 'Error de la sonda ambiente', -8, 8, 0.5, 'K'), num('apCorte', 'Alta presión: corte', 20, 48, 0.5, 'bar'), num('bpCorte', 'Baja presión: corte', 0, 6, 0.1, 'bar'), num('ith', 'Térmico del compresor', 1, 20, 0.1, 'A'), num('tDescargaMax', 'Descarga máxima', 90, 140, 1, '°C'), num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm')] },
    ],
    averias: [
      ['Filtro de aire muy sucio', { filtroSucio: 90 }], ['Ventilador interior lento', { ventInt: 'lento' }], ['Ventilador interior parado', { ventInt: 'parado' }], ['Ventilador exterior parado', { ventExt: 'parado' }], ['Batería exterior sucia', { suciedadExt: 80 }],
      ['Falta de gas (55 %)', { carga: 55 }], ['Compresor gripado', { compEstado: 'gripado' }], ['Motor quemado', { compEstado: 'motor_quemado' }], ['Bomba de condensados averiada', { bombaCondensados: 'fallo' }],
      ['Error de comunicación', { comunicacion: 'error' }], ['Cable de comunicación cortado', { comunicacion: 'cortado' }], ['Fase y neutro cruzados en la comunicación', { comunicacion: 'fase_neutro' }],
      ['Válvula de expansión casi cerrada (30 %)', { aperturaTXV: 30 }], ['Válvula de expansión muy abierta (150 %)', { aperturaTXV: 150 }], ['Fuga lenta en la unidad interior', { fugaCircuito: 4, fugaLugar: 'evaporador' }], ['Fuga rápida en una unión abocardada', { fugaCircuito: 25, fugaLugar: 'soldadura' }],
      ['Sin tensión en la exterior', { redFallo: 'sin_tension' }], ['Tensión baja (80 %)', { tensionPct: 80 }], ['Diferencial disparado', { diferencial: 'salta' }], ['Compresor trifásico con falta de fase', { alimentacion: 'trifasica', redFallo: 'falta_S' }], ['Fuga de gas R-32', { gas: 'R-32', fugaPPM: 900 }], ['Calor con 3 °C exterior', { modo: 'calor', tExt: 3, tInt: 15, consigna: 21, cargaLocal: 2.5 }],
      ['Placa electrónica averiada', { placa: 'fallo' }], ['Contactor pegado', { contactor: 'pegado' }], ['Contactor que no cierra', { contactor: 'abierto' }], ['Válvula de 4 vías atascada', { valvula4v: 'atascada' }], ['Sonda ambiente marca 4 K de menos', { sondaOffset: -4 }], ['Bomba de condensados averiada', { bombaCondensados: 'fallo' }], ['Exterior sucia y ventilador lento', { suciedadExt: 60, ventExt: 'lento' }], ['Filtro sucio y ventilador interior lento', { filtroSucio: 80, ventInt: 'lento' }], ['Unidad exterior muy sucia (80 %)', { suciedadExt: 80 }], ['Compresor desgastado (rendimiento 55 %)', { rendimiento: 55 }], ['Aceite bajo (20 %)', { aceite: 20 }], ['Expansión o filtro obstruidos (50 %)', { obstruccion: 50 }], ['Calor extremo exterior (46 °C)', { tExt: 46 }], ['Presostato de baja mal tarado', { bpCorte: 4.5 }], ['Térmico mal ajustado (3 A)', { ith: 3 }], ['Consigna imposible (16 °C con 40 °C fuera)', { consigna: 16, tExt: 40 }], ['Fuga lenta de gas (carga 75 %)', { carga: 75 }],
    ],
    lecturas: (m) => [
      ['Temperatura del local', `${m.tInt.toFixed(1)} °C`], ['Impulsión', `${m.tImpulsion.toFixed(1)} °C`], ['Evaporación', `${m.Te.toFixed(1)} °C`], ['Presión de baja', `${m.pBaja.toFixed(2)} bar`], ['Condensación', `${m.Tc.toFixed(1)} °C`], ['Presión de alta', `${m.pAlta.toFixed(2)} bar`],
      ['Recalentamiento', `${m.SH.toFixed(1)} K`], ['Subenfriamiento', `${m.SC.toFixed(1)} K`], ['Temperatura de descarga', `${m.Td.toFixed(0)} °C`], ['Potencia útil', `${m.Qutil.toFixed(2)} kW`], ['Consumo', `${m.W.toFixed(2)} kW`], ['EER / COP', m.eer ? m.eer.toFixed(2) : '-'], ['Intensidad', `${m.I.toFixed(2)} A`], ['Caudal de aire', `${m.caudal} m³/h`],
    ],
  },
  vent: {
    id: 'vent', nombre: 'Ventilación', entradas: ENTRADAS_VENT, defs: ALARMAS_VENT, nuevo: nuevoEstadoVent, paso: pasoVent, rearmar: rearmarVent, validar: validarVent,
    objetivos: ['ventilador', 'compuerta'], unidadTemp: 'CO₂',
    grupos: [
      { id: 'vent', nombre: 'Ventilador', campos: [num('qMax', 'Caudal máximo (curva)', 500, 12000, 100, 'm³/h'), num('pMax', 'Presión máxima (curva)', 100, 1200, 10, 'Pa'), num('rpm', 'Velocidad', 20, 120, 1, '%'), num('potenciaNom', 'Potencia del motor', 0.1, 7.5, 0.05, 'kW'), num('inom', 'Intensidad nominal', 0.3, 15, 0.1, 'A'),
        num('rendimientoVent', 'Rendimiento total', 20, 80, 1, '%'), sel('ventEstado', 'Estado', [['ok', 'Normal'], ['motor_quemado', 'Motor quemado'], ['bloqueado', 'Turbina bloqueada'], ['correa_rota', 'Correa rota']])] },
      { id: 'red', nombre: 'Red de conductos', campos: [num('filtroSucio', 'Suciedad del filtro', 0, 100, 1, '%'), num('compuerta', 'Apertura de la compuerta', 5, 100, 1, '%'), sel('compuertaFuego', 'Compuerta cortafuegos', [['abierta', 'Abierta'], ['cerrada', 'Cerrada']]),
        num('longitud', 'Longitud', 2, 150, 1, 'm'), num('diametro', 'Diámetro', 100, 900, 10, 'mm'), num('codos', 'Codos', 0, 20, 1, ''), num('perdidasTerminales', 'Pérdida en rejillas y difusores a caudal de diseño', 0, 200, 5, 'Pa')] },
      { id: 'loc', nombre: 'Local y aire', campos: [num('volumen', 'Volumen', 20, 3000, 10, 'm³'), num('personas', 'Personas', 0, 200, 1, ''), num('qDiseno', 'Caudal de diseño', 200, 10000, 50, 'm³/h'), num('normaLs', 'Exigencia por persona', 5, 25, 0.5, 'L/s'), num('tExt', 'Temperatura exterior', -10, 45, 1, '°C'), num('co2Ext', 'CO₂ exterior', 380, 500, 5, 'ppm'), sw('humo', 'Humo en el conducto')] },
      { id: 'seg', nombre: 'Protecciones', campos: [num('ith', 'Térmico del ventilador', 0.3, 15, 0.1, 'A')] },
    ],
    averias: [['Filtro colmatado', { filtroSucio: 100 }], ['Compuerta casi cerrada', { compuerta: 20 }], ['Humo en el conducto', { humo: true }], ['Cortafuegos cerrada', { compuertaFuego: 'cerrada' }], ['Motor quemado', { ventEstado: 'motor_quemado' }],
      ['Turbina bloqueada', { ventEstado: 'bloqueado' }], ['Correa rota', { ventEstado: 'correa_rota' }], ['Sala llena (60 personas)', { personas: 60 }], ['Conducto muy pequeño', { diametro: 200 }], ['Ventilador desgastado (curva muy baja)', { qMax: 1800 }], ['Térmico mal ajustado (1 A)', { ith: 1 }], ['Red larga y con muchos codos', { longitud: 120, codos: 15 }], ['CO₂ exterior alto (900 ppm)', { co2Ext: 900 }], ['Aire de diseño insuficiente (sala llena y compuerta al 40 %)', { personas: 80, compuerta: 40 }]],
    lecturas: (m) => [['Caudal', `${m.caudal} m³/h`], ['Respecto al diseño', `${m.qPorcentaje} %`], ['Presión', `${m.presion.toFixed(0)} Pa`], ['Pérdida en el filtro', `${m.dpFiltro.toFixed(0)} Pa`], ['Velocidad en el conducto', `${m.velocidad.toFixed(1)} m/s`],
      ['Renovaciones', `${m.ach.toFixed(1)} /h`], ['Aire por persona', `${m.lsPersona > 900 ? '-' : m.lsPersona.toFixed(1)} L/s`], ['CO₂ del local', `${m.co2} ppm`], ['Potencia absorbida', `${m.potencia.toFixed(0)} W`], ['Intensidad', `${m.I.toFixed(2)} A`]],
  },
  uta: {
    id: 'uta', nombre: 'UTA (climatizadora)', entradas: ENTRADAS_UTA, defs: ALARMAS_UTA, nuevo: nuevoEstadoUTA, paso: pasoUTA, rearmar: rearmarUTA, validar: validarUTA,
    objetivos: ['ventilador', 'bomba_evap'], unidadTemp: 'Local',
    grupos: [
      { id: 'app', nombre: 'Local y aire exterior', campos: [num('tExt', 'Temperatura exterior', 0, 45, 1, '°C'), num('tConsigna', 'Consigna del local', 18, 28, 0.5, '°C'), num('tLocalIni', 'Temperatura inicial del local', 15, 38, 0.5, '°C'), num('cargaLocal', 'Carga térmica del local', 1, 40, 0.5, 'kW'),
        num('capLocal', 'Inercia del local', 300, 6000, 50, 'kJ/K'), num('renovacionPct', 'Aire exterior (renovación)', 0, 100, 5, '%'), num('compuertaExt', 'Compuerta de aire exterior', 0, 100, 5, '%'), num('compuertaRet', 'Compuerta de retorno', 0, 100, 5, '%')] },
      { id: 'aire', nombre: 'Ventilador y filtros', campos: [num('caudalNom', 'Caudal nominal', 2000, 20000, 100, 'm³/h'), sel('ventEstado', 'Estado del ventilador', [['ok', 'Funciona'], ['lento', 'Lento (variador)'], ['parado', 'Parado'], ['correa_rota', 'Correa rota o patinando'], ['bloqueado', 'Turbina bloqueada'], ['motor_quemado', 'Motor quemado']]),
        num('inom', 'Intensidad nominal', 2, 40, 0.1, 'A'), num('ith', 'Térmico', 2, 50, 0.1, 'A'), num('filtroSucio', 'Prefiltro sucio', 0, 100, 1, '%'), num('filtroFino', 'Filtro fino sucio', 0, 100, 1, '%')] },
      { id: 'agua', nombre: 'Batería de agua fría', campos: [num('tAguaEnt', 'Agua fría de entrada', 4, 14, 0.5, '°C'), sel('bombaAgua', 'Bomba de agua fría', ESTADO_BOMBA), sel('valvulaEstado', 'Válvula de 3 vías', [['ok', 'Regula bien'], ['atascada_cerrada', 'Atascada cerrada'], ['atascada_abierta', 'Atascada abierta'], ['actuador_fallo', 'Actuador sin respuesta (queda donde está)']]),
        num('bateriaSucia', 'Aletas de la batería sucias', 0, 100, 1, '%'), num('aireBateria', 'Aire en la batería', 0, 100, 1, '%'), num('sondaOffset', 'Error de la sonda del local', -8, 8, 0.5, 'K')] },
      NUM_ELEC(),
      { id: 'seg', nombre: 'Seguridades', campos: [sw('humo', 'Humo en el conducto'), sw('seta', 'Seta de emergencia pulsada')] },
    ],
    averias: [
      ['Prefiltro muy sucio (90 %)', { filtroSucio: 90 }], ['Filtro fino colmatado', { filtroFino: 100 }], ['Correa del ventilador rota', { ventEstado: 'correa_rota' }], ['Turbina bloqueada', { ventEstado: 'bloqueado' }], ['Motor del ventilador quemado', { ventEstado: 'motor_quemado' }],
      ['Bomba de agua fría parada', { bombaAgua: 'parado' }], ['Válvula atascada cerrada', { valvulaEstado: 'atascada_cerrada' }], ['Válvula atascada abierta', { valvulaEstado: 'atascada_abierta' }], ['Actuador de la válvula sin respuesta', { valvulaEstado: 'actuador_fallo' }],
      ['Batería sucia (70 %)', { bateriaSucia: 70 }], ['Aire en la batería (60 %)', { aireBateria: 60 }], ['Sonda del local descalibrada (-4 K)', { sondaOffset: -4 }], ['Compuerta de exterior cerrada', { compuertaExt: 0 }], ['Calor extremo (42 °C)', { tExt: 42, renovacionPct: 40 }], ['Humo en el conducto', { humo: true }],
      ['Falta la fase S', { redFallo: 'falta_S' }], ['Sin tensión', { redFallo: 'sin_tension' }], ['Tensión baja (80 %)', { tensionPct: 80 }], ['Diferencial disparado', { diferencial: 'salta' }],
    ],
    lecturas: (m) => [
      ['Temperatura del local', `${m.tLocal.toFixed(1)} °C`], ['Impulsión', `${m.tImp.toFixed(1)} °C`], ['Mezcla (entrada a batería)', `${m.tMezcla.toFixed(1)} °C`], ['Caudal de aire', `${m.caudal} m³/h`], ['Pérdida en filtros', `${m.dpFiltros.toFixed(0)} Pa`],
      ['Apertura de la válvula', `${Math.round(m.valv * 100)} %`], ['Potencia de frío', `${m.Qfrio.toFixed(1)} kW`], ['Agua de salida', `${m.tAguaSal.toFixed(1)} °C`], ['Intensidad del ventilador', `${m.I.toFixed(1)} A`],
    ],
  },
  vrf: {
    id: 'vrf', nombre: 'VRV / VRF', entradas: ENTRADAS_VRF, defs: ALARMAS_VRF, nuevo: nuevoEstadoVRF, paso: pasoVRF, rearmar: rearmarVRF, validar: validarVRF,
    objetivos: ['compresor', 'vent_cond'], unidadTemp: 'Salón',
    grupos: [
      { id: 'app', nombre: 'Ambiente y sistema', campos: [num('tExt', 'Temperatura exterior', 5, 48, 1, '°C'), num('capTermica', 'Inercia de cada local', 150, 1500, 10, 'kJ/K'), num('capUnidad', 'Potencia de cada interior', 2, 12, 0.5, 'kW'), num('difTermostato', 'Diferencial de las interiores', 0.5, 3, 0.5, 'K')] },
      ...[1, 2, 3, 4].map((i) => ({ id: `u${i}`, nombre: `Interior ${i}: ${NOMBRES_UNIDADES[i - 1]}`, campos: [sw(`u${i}On`, 'Encendida'), num(`u${i}Consigna`, 'Consigna', 18, 28, 0.5, '°C'), num(`u${i}Carga`, 'Carga del local', 0.5, 8, 0.1, 'kW'), sel(`u${i}Estado`, 'Estado de la unidad', ESTADOS_UNIDAD), num(`u${i}Tini`, 'Temperatura inicial', 15, 38, 0.5, '°C'), num(`u${i}Dir`, 'Dirección en el bus', 1, 8, 1, '')] })),
      { id: 'ext', nombre: 'Unidad exterior', campos: [num('qNom', 'Potencia nominal', 8, 56, 1, 'kW'), num('wNom', 'Consumo nominal', 2, 20, 0.1, 'kW'), num('inom', 'Intensidad nominal', 3, 40, 0.1, 'A'), num('ith', 'Térmico', 3, 50, 0.1, 'A'), sel('compEstado', 'Estado del compresor', ESTADO_COMP),
        sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['abierto', 'No cierra (no arranca)']]), num('rendimiento', 'Rendimiento (desgaste)', 30, 105, 1, '%'), sel('ventExt', 'Ventilador exterior', ESTADO_FAN), num('suciedadExt', 'Suciedad de la batería', 0, 100, 1, '%'), sel('placaExt', 'Placa del inverter', [['ok', 'Correcta'], ['fallo', 'Averiada']])] },
      { id: 'circ', nombre: 'Circuito y comunicación', campos: [sel('gas', 'Refrigerante', GASES_VRF), num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento', 2, 15, 0.5, 'K'), num('fugaCircuito', 'Fuga de refrigerante (pérdida de carga)', 0, 60, 0.5, '%/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_LUGAR),
        sel('bus', 'Bus de comunicación F1-F2', [['ok', 'Correcto'], ['cortado', 'Cortado'], ['cruzado', 'Polaridad invertida']])] },
      NUM_ELEC(),
      { id: 'seg', nombre: 'Seguridades', campos: [num('apCorte', 'Alta presión: corte', 20, 48, 0.5, 'bar'), num('bpCorte', 'Baja presión: corte', 0, 6, 0.1, 'bar'), num('tDescargaMax', 'Descarga máxima', 90, 140, 1, '°C'), num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm')] },
    ],
    averias: [
      ['Bus de comunicación cortado', { bus: 'cortado' }], ['Bus con polaridad invertida', { bus: 'cruzado' }], ['Dos interiores con la misma dirección', { u2Dir: 1 }], ['Interior 1: EEV atascada cerrada', { u1Estado: 'eev_cerrada' }], ['Interior 2: EEV atascada abierta', { u2Estado: 'eev_abierta' }],
      ['Interior 3: sin comunicación', { u3Estado: 'sin_comunicacion' }], ['Interior 4: sin alimentación', { u4Estado: 'sin_alimentacion' }], ['Interior 1: filtro muy sucio', { u1Estado: 'filtro_sucio' }], ['Interior 3: ventilador parado', { u3Estado: 'ventilador_parado' }],
      ['Placa del inverter averiada', { placaExt: 'fallo' }], ['Ventilador exterior parado', { ventExt: 'parado' }], ['Batería exterior sucia (75 %)', { suciedadExt: 75 }], ['Falta de gas (55 %)', { carga: 55 }], ['Fuga lenta en una unión', { fugaCircuito: 3, fugaLugar: 'soldadura' }],
      ['Compresor gripado', { compEstado: 'gripado' }], ['Motor quemado', { compEstado: 'motor_quemado' }], ['Falta la fase S', { redFallo: 'falta_S' }], ['Secuencia de fases invertida', { redFallo: 'secuencia' }], ['Sin tensión en la exterior', { redFallo: 'sin_tension' }],
      ['Tensión baja (80 %)', { tensionPct: 80 }], ['Diferencial disparado', { diferencial: 'salta' }], ['Calor extremo (46 °C)', { tExt: 46 }],
    ],
    lecturas: (m) => [
      ['Frecuencia del compresor', `${Math.round(m.freq * 100)} %`], ['Presión de baja', `${m.pBaja.toFixed(2)} bar`], ['Presión de alta', `${m.pAlta.toFixed(2)} bar`], ['Recalentamiento', `${m.SH.toFixed(1)} K`], ['Subenfriamiento', `${m.SC.toFixed(1)} K`], ['Temperatura de descarga', `${m.Td.toFixed(0)} °C`],
      ['Potencia frigorífica', `${m.Q.toFixed(1)} kW`], ['Consumo', `${m.W.toFixed(2)} kW`], ['Intensidad', `${m.I.toFixed(1)} A`], ...m.unidades.map((x) => [`PC: ${x.nombre} (dir. ${x.dir})`, `${x.vivo ? `${x.t.toFixed(1)} °C · ${x.q.toFixed(1)} kW` : 'sin respuesta'}`]),
    ],
  },
  chiller: chillerCfg('aire'),
  chiller_agua: chillerCfg('agua'),
};
SISTEMAS.grupo = { ...SISTEMAS.frio, id: 'grupo', familia: 'frio', nombre: 'Grupo de frío (central)',
    entradas: { ...ENTRADAS_FRIO, gas: 'R-449A', qRef: 14, wRef: 6.4, inom: 13.6, ith: 16.8, cargaTermica: 4, capTermica: 3200, tConsigna: -18, tIni: -10, tAmb: 34, descarcheCadaH: 6, alimentacion: 'trifasica' } };
SISTEMAS.conducto = { ...SISTEMAS.clima, id: 'conducto', familia: 'clima', nombre: 'Climatización por conductos',
    entradas: { ...ENTRADAS_CLIMA, gas: 'R-410A', qNom: 10, wNom: 3.3, inom: 7.2, ith: 9, caudalNom: 1800, cargaLocal: 7, capTermica: 900, tInt: 29, consigna: 24, alimentacion: 'trifasica' } };

// ---- Calefacción, gas, fontanería y solar
const RED_SIMPLE = [['ok', 'Correcta'], ['sin_tension', 'Sin tensión']];
const DIF = sel('diferencial', 'Diferencial', [['ok', 'Correcto'], ['salta', 'Salta (derivación a tierra)']]);
SISTEMAS.calefaccion = {
  id: 'calefaccion', nombre: 'Calefacción (caldera de gas)', entradas: ENTRADAS_CALEF, defs: ALARMAS_CALEF, nuevo: nuevoEstadoCalef, paso: pasoCalef, rearmar: rearmarCalef, validar: validarCalef,
  objetivos: ['quemador', 'bomba_circ'], unidadTemp: 'Local',
  grupos: [
    { id: 'casa', nombre: 'Vivienda', campos: [num('tExt', 'Temperatura exterior', -10, 20, 1, '°C'), num('tConsigna', 'Consigna del termostato', 15, 25, 0.5, '°C'), num('tLocalIni', 'Temperatura inicial', 5, 25, 0.5, '°C'), num('uaCasa', 'Pérdidas de la casa', 0.15, 1.2, 0.05, 'kW/K'), num('capLocal', 'Inercia de la casa', 3000, 30000, 500, 'kJ/K')] },
    { id: 'cal', nombre: 'Caldera y circuito', campos: [num('potKW', 'Potencia de la caldera', 8, 45, 1, 'kW'), num('tIda', 'Temperatura de ida', 35, 85, 1, '°C'), sel('bombaEstado', 'Circulador', ESTADO_BOMBA), num('llavesCerradas', 'Llaves de radiador cerradas', 0, 100, 5, '%'), num('lodos', 'Lodos en el circuito', 0, 100, 1, '%'), num('aireCircuito', 'Aire en radiadores', 0, 100, 1, '%')] },
    { id: 'pres', nombre: 'Presión y vaso', campos: [num('presionFria', 'Presión en frío', 0.3, 3, 0.1, 'bar'), sel('vaso', 'Vaso de expansión', [['ok', 'Con su precarga'], ['perdido', 'Sin precarga (membrana rota)']]), num('fugaAgua', 'Fuga de agua del circuito', 0, 20, 0.5, 'L/h')] },
    { id: 'comb', nombre: 'Combustión y gas', campos: [sel('gas', 'Gas', [['ok', 'Llega a la caldera'], ['cerrado', 'Llave cerrada'], ['bajo', 'Presión muy baja']]), sel('ionizacion', 'Electrodo de ionización', [['ok', 'Correcto'], ['sucia', 'Sucio (llama inestable)'], ['fallo', 'Sin señal']]), sel('tiro', 'Evacuación de humos', [['ok', 'Libre'], ['obstruido', 'Obstruida']]), sel('condensados', 'Sifón de condensados', [['ok', 'Libre'], ['obstruido', 'Obstruido']])] },
    { id: 'reg', nombre: 'Regulación y eléctrico', campos: [sel('termostato', 'Termostato ambiente', [['ok', 'Correcto'], ['abierto', 'Sin orden (abierto)'], ['cortocircuito', 'Siempre pide calor']]), num('sondaIdaOffset', 'Error de la sonda de ida', -20, 20, 1, 'K'), sel('redFallo', 'Alimentación 230 V', [['ok', 'Correcta'], ['sin_tension', 'Sin tensión'], ['fase_neutro', 'Fase y neutro invertidos']]), DIF, sw('seta', 'Paro de emergencia')] },
  ],
  averias: [['Circulador parado', { bombaEstado: 'parado' }], ['Circulador lento', { bombaEstado: 'lento' }], ['Electrodo sin señal', { ionizacion: 'fallo' }], ['Electrodo sucio', { ionizacion: 'sucia' }], ['Sin gas', { gas: 'cerrado' }], ['Humos obstruidos', { tiro: 'obstruido' }], ['Sifón de condensados tapado', { condensados: 'obstruido' }],
    ['Vaso sin precarga', { vaso: 'perdido' }], ['Fuga en un radiador (3 L/h)', { fugaAgua: 3 }], ['Presión de llenado baja (0,5 bar)', { presionFria: 0.5 }], ['Lodos (80 %)', { lodos: 80 }], ['Aire en radiadores', { aireCircuito: 70 }], ['Termostato sin orden', { termostato: 'abierto' }], ['Termostato siempre pide calor', { termostato: 'cortocircuito' }],
    ['Sonda de ida marca 20 K de menos', { sondaIdaOffset: -20, bombaEstado: 'parado' }], ['Fase y neutro invertidos', { redFallo: 'fase_neutro' }], ['Sin tensión', { redFallo: 'sin_tension' }], ['Diferencial disparado', { diferencial: 'salta' }], ['Frío extremo (-8 °C)', { tExt: -8 }]],
  lecturas: (m) => [['Temperatura de la casa', `${m.tLocal.toFixed(1)} °C`], ['Agua de la caldera', `${m.tCal.toFixed(0)} °C`], ['Retorno', `${m.tRet.toFixed(0)} °C`], ['Presión del circuito', `${m.presion.toFixed(2)} bar`], ['Quemador', m.quem ? `${m.potencia.toFixed(0)} kW` : 'apagado'], ['CO en el local', `${m.co.toFixed(0)} ppm`], ['Caudal relativo', `${Math.round(m.caudalRel * 100)} %`]],
};
SISTEMAS.gas = {
  id: 'gas', nombre: 'Instalación de gas natural', entradas: ENTRADAS_GAS, defs: ALARMAS_GAS, nuevo: nuevoEstadoGas, paso: pasoGas, rearmar: rearmarGas, validar: validarGas,
  objetivos: ['electrovalvula'], unidadTemp: 'Gas en el local',
  grupos: [
    { id: 'red', nombre: 'Red y regulador', campos: [num('presionRed', 'Presión de red', 5, 50, 1, 'mbar'), sel('regulador', 'Regulador', [['ok', 'Correcto'], ['bloqueado_alto', 'Bloqueado: presión alta'], ['baja', 'Presión baja']]), sel('llaveGeneral', 'Llave general', [['abierta', 'Abierta'], ['cerrada', 'Cerrada']]), num('diametro', 'Diámetro de la tubería', 20, 150, 5, '%')] },
    { id: 'local', nombre: 'Local y ventilación', campos: [num('volumen', 'Volumen del local', 10, 150, 5, 'm³'), num('ventilacionPct', 'Ventilación (rejillas)', 0, 100, 5, '%')] },
    { id: 'apar', nombre: 'Aparatos', campos: [sw('cocina', 'Cocina'), sw('caldera', 'Caldera'), sw('calentador', 'Calentador'), sel('tiroCaldera', 'Evacuación de humos', [['ok', 'Libre'], ['obstruido', 'Obstruida']]), sel('termopar', 'Seguridad de llama de la cocina', [['ok', 'Correcta'], ['fallo', 'Termopar fallando']])] },
    { id: 'fuga', nombre: 'Fuga de gas', campos: [num('fugaLh', 'Caudal de la fuga', 0, 1500, 10, 'L/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_GAS)] },
    { id: 'seg', nombre: 'Seguridades', campos: [sel('detector', 'Detector de gas', [['ok', 'Correcto'], ['averiado', 'Averiado']]), sel('electrovalvula', 'Electroválvula de corte', [['ok', 'Correcta'], ['no_cierra', 'No cierra'], ['no_abre', 'No abre']]), sel('redFallo', 'Alimentación', RED_SIMPLE), DIF, sw('seta', 'Paro de emergencia')] },
  ],
  averias: [['Fuga pequeña en el enlace (150 L/h)', { fugaLh: 150, fugaLugar: 'enlace', ventilacionPct: 30 }], ['Fuga grande (800 L/h)', { fugaLh: 800, fugaLugar: 'contador' }], ['Fuga con el detector averiado', { fugaLh: 600, ventilacionPct: 10, detector: 'averiado' }], ['Fuga y la electroválvula no cierra', { fugaLh: 800, electrovalvula: 'no_cierra', ventilacionPct: 20 }],
    ['Sin ventilación', { ventilacionPct: 0 }], ['Calentador con humos obstruidos', { calentador: true, tiroCaldera: 'obstruido', ventilacionPct: 20 }], ['Regulador bloqueado (presión alta)', { regulador: 'bloqueado_alto' }], ['Regulador con poca presión', { regulador: 'baja' }], ['Tubería de poco diámetro', { diametro: 45, calentador: true }],
    ['Llave general cerrada', { llaveGeneral: 'cerrada' }], ['Termopar de la cocina fallando', { termopar: 'fallo' }], ['Detector averiado', { detector: 'averiado' }], ['Sin tensión', { redFallo: 'sin_tension' }]],
  lecturas: (m) => [['Gas en el local (detector)', `${m.lie.toFixed(1)} % LIE`], ['Gas real', `${(m.lieReal ?? 0).toFixed(1)} % LIE`], ['CO', `${m.co.toFixed(0)} ppm`], ['Presión en aparatos', `${m.presionApar.toFixed(1)} mbar`], ['Caída en prueba de estanqueidad', `${m.caidaPrueba.toFixed(1)} mbar/10 min`], ['Renovaciones de aire', `${m.ach.toFixed(1)} /h`], ['Electroválvula', m.cierre ? 'CERRADA' : 'abierta']],
};
SISTEMAS.fontaneria = {
  id: 'fontaneria', nombre: 'Fontanería (grupo de presión y ACS)', entradas: ENTRADAS_FONT, defs: ALARMAS_FONT, nuevo: nuevoEstadoFont, paso: pasoFont, rearmar: rearmarFont, validar: validarFont,
  objetivos: ['bomba_pres', 'resistencia'], unidadTemp: 'Presión de red',
  grupos: [
    { id: 'acom', nombre: 'Acometida y depósito', campos: [num('presionRed', 'Presión de acometida', 0.5, 6, 0.1, 'bar'), sel('llaveGeneral', 'Llave general', [['abierta', 'Abierta'], ['cerrada', 'Cerrada']]), num('filtroSucio', 'Filtro obstruido', 0, 100, 1, '%'), num('deposito0', 'Nivel inicial del depósito', 0, 100, 5, '%'), sel('flotador', 'Flotador del depósito', [['ok', 'Correcto'], ['no_cierra', 'No cierra (rebosa)']])] },
    { id: 'gp', nombre: 'Grupo de presión', campos: [sel('bombaEstado', 'Bomba', [['ok', 'Funciona'], ['lento', 'Lenta (desgaste)'], ['parado', 'Parada'], ['gripada', 'Gripada']]), num('pArranque', 'Presión de arranque', 1, 4, 0.1, 'bar'), num('pParo', 'Presión de paro', 2, 6, 0.1, 'bar'), sel('presostato', 'Presostato', [['ok', 'Correcto'], ['pegado', 'Pegado (no para)'], ['abierto', 'Abierto (no arranca)']]), sel('vaso', 'Vaso de expansión', [['ok', 'Con su precarga'], ['perdido', 'Sin aire (membrana rota)']])] },
    { id: 'uso', nombre: 'Consumo y fugas', campos: [num('consumoLmin', 'Consumo de agua fría', 0, 60, 1, 'L/min'), num('consumoAcs', 'Consumo de agua caliente', 0, 20, 0.1, 'L/min'), num('fugaLh', 'Fuga', 0, 200, 1, 'L/h'), sel('fugaLugar', 'Dónde está la fuga', OPC_FUGA_AGUA)] },
    { id: 'acs', nombre: 'Agua caliente sanitaria', campos: [num('tAcsCons', 'Consigna del termo', 35, 75, 1, '°C'), num('tFria', 'Agua fría de entrada', 4, 25, 1, '°C'), num('acumuladoL', 'Volumen del acumulador', 50, 1000, 10, 'L'), sel('resistencia', 'Resistencia', [['ok', 'Correcta'], ['quemada', 'Quemada']]), sel('termostatoAcs', 'Termostato del termo', [['ok', 'Correcto'], ['pegado', 'Pegado (calienta sin parar)']]), sel('recirculacion', 'Retorno de ACS', [['ok', 'Funciona'], ['parado', 'Parado']])] },
    { id: 'elec', nombre: 'Eléctrico', campos: [sel('redFallo', 'Alimentación', RED_SIMPLE), DIF, sw('seta', 'Paro de emergencia')] },
  ],
  averias: [['Vaso de expansión sin aire', { vaso: 'perdido' }], ['Bomba parada', { bombaEstado: 'parado' }], ['Bomba gripada', { bombaEstado: 'gripada' }], ['Presostato pegado', { presostato: 'pegado' }], ['Presostato abierto', { presostato: 'abierto' }], ['Filtro de entrada obstruido', { filtroSucio: 90 }], ['Llave general cerrada', { llaveGeneral: 'cerrada' }],
    ['Fuga en tubería empotrada (30 L/h)', { fugaLh: 30, fugaLugar: 'empotrada' }], ['Grifo que gotea (4 L/h)', { fugaLh: 4, fugaLugar: 'grifo' }], ['Flotador que no cierra', { flotador: 'no_cierra' }], ['Resistencia del termo quemada', { resistencia: 'quemada' }], ['Termostato del termo pegado', { termostatoAcs: 'pegado' }], ['Retorno de ACS parado y termo a 48 °C', { recirculacion: 'parado', tAcsCons: 48 }], ['Consumo muy alto (45 L/min)', { consumoLmin: 45 }], ['Sin tensión', { redFallo: 'sin_tension' }], ['Diferencial disparado', { diferencial: 'salta' }]],
  lecturas: (m) => [['Presión de la red', `${m.presion.toFixed(2)} bar`], ['Presión en acometida', `${m.presionRedEf.toFixed(2)} bar`], ['Nivel del depósito', `${m.deposito.toFixed(0)} %`], ['Bomba', m.bomba], ['Arranques por hora', `${m.ciclosH.toFixed(0)}`], ['Consumo total', `${m.consTot.toFixed(1)} L/min`], ['Agua caliente', `${m.tAcs.toFixed(0)} °C`], ['Volumen contado', `${m.volCont.toFixed(0)} L`]],
};
SISTEMAS.fv = {
  id: 'fv', nombre: 'Solar fotovoltaica', entradas: ENTRADAS_FV, defs: ALARMAS_FV, nuevo: nuevoEstadoFV, paso: pasoFV, rearmar: rearmarFV, validar: validarFV,
  objetivos: ['inversor'], unidadTemp: 'Potencia AC',
  grupos: [
    { id: 'sol', nombre: 'Sol y generador', campos: [num('irradiancia', 'Irradiancia', 0, 1100, 10, 'W/m²'), num('tAmb', 'Temperatura ambiente', -5, 45, 1, '°C'), num('modulos', 'Módulos por cadena', 4, 18, 1, 'ud'), num('wp', 'Potencia por módulo', 250, 600, 10, 'Wp'), num('suciedad', 'Suciedad de los módulos', 0, 100, 1, '%'), num('pid', 'Degradación PID', 0, 50, 1, '%')] },
    { id: 'cad', nombre: 'Cadenas', campos: [num('sombra1', 'Sombra en la cadena 1', 0, 100, 5, '%'), num('sombra2', 'Sombra en la cadena 2', 0, 100, 5, '%'), sel('string1', 'Cadena 1', [['ok', 'Conectada'], ['cortado', 'Cortada (fusible o MC4)']]), sel('string2', 'Cadena 2', [['ok', 'Conectada'], ['cortado', 'Cortada (fusible o MC4)']]), sel('diodo2', 'Diodo de paso de la cadena 2', [['ok', 'Correcto'], ['cortocircuito', 'En cortocircuito']]), sel('aislamiento', 'Aislamiento a tierra', [['ok', 'Correcto'], ['derivacion', 'Fallo de aislamiento']]), sel('seccionadorCC', 'Seccionador de CC', [['cerrado', 'Cerrado'], ['abierto', 'Abierto']])] },
    { id: 'inv', nombre: 'Inversor y red', campos: [num('pInv', 'Potencia del inversor', 3, 20, 0.5, 'kW'), sel('inversor', 'Inversor', [['ok', 'Correcto'], ['averia', 'Averiado']]), num('tensionRed', 'Tensión de red', 80, 125, 1, '%'), sel('red', 'Red de CA', [['ok', 'Presente'], ['sin_red', 'Sin red']]), num('consumoCasa', 'Consumo de la casa', 0, 10, 0.1, 'kW'), DIF, sw('seta', 'Paro de emergencia')] },
  ],
  averias: [['Cadena 2 cortada', { string2: 'cortado' }], ['Sombra de chimenea (60 % cadena 1)', { sombra1: 60 }], ['Fallo de aislamiento', { aislamiento: 'derivacion' }], ['Diodo de paso en cortocircuito', { diodo2: 'cortocircuito', sombra2: 30 }], ['Sin red', { red: 'sin_red' }], ['Tensión de red alta (115 %)', { tensionRed: 115 }], ['Degradación PID (25 %)', { pid: 25 }], ['Módulos muy sucios (70 %)', { suciedad: 70 }],
    ['Calor extremo con inversor al sol', { tAmb: 45, irradiancia: 1000 }], ['Seccionador de CC abierto', { seccionadorCC: 'abierto' }], ['Inversor averiado', { inversor: 'averia' }], ['Diferencial disparado', { diferencial: 'salta' }], ['Día nublado (200 W/m²)', { irradiancia: 200 }], ['Demasiados módulos (voltaje excesivo)', { modulos: 17 }]],
  lecturas: (m) => [['Potencia AC', `${m.pac.toFixed(2)} kW`], ['Potencia DC', `${m.pdc.toFixed(2)} kW`], ['Cadena 1', `${m.v1.toFixed(0)} V · ${m.i1.toFixed(1)} A`], ['Cadena 2', `${m.v2.toFixed(0)} V · ${m.i2.toFixed(1)} A`], ['Tensión en vacío cadena', `${m.voc1.toFixed(0)} V`], ['Rendimiento (PR)', `${Math.round(m.pr * 100)} %`], ['Temperatura del inversor', `${m.tInv.toFixed(0)} °C`], ['Energía producida', `${m.kWh.toFixed(2)} kWh`], ['Excedente a la red', `${m.kWhRed.toFixed(2)} kWh`]],
};
SISTEMAS.solar_termica = {
  id: 'solar_termica', nombre: 'Solar térmica (ACS)', entradas: ENTRADAS_ST, defs: ALARMAS_ST, nuevo: nuevoEstadoST, paso: pasoST, rearmar: rearmarST, validar: validarST,
  objetivos: ['bomba_solar', 'apoyo'], unidadTemp: 'Acumulador',
  grupos: [
    { id: 'sol', nombre: 'Sol y consumo', campos: [num('irradiancia', 'Irradiancia', 0, 1100, 10, 'W/m²'), num('tAmb', 'Temperatura ambiente', -5, 40, 1, '°C'), num('tFria', 'Agua fría de red', 4, 25, 1, '°C'), num('consumoLmin', 'Consumo de agua caliente', 0, 15, 0.5, 'L/min'), num('tIniAcum', 'Temperatura inicial del acumulador', 10, 80, 1, '°C')] },
    { id: 'cap', nombre: 'Captadores y acumulador', campos: [num('areaM2', 'Superficie de captadores', 2, 20, 1, 'm²'), num('acumuladoL', 'Volumen del acumulador', 100, 1000, 25, 'L'), num('suciedad', 'Vidrio sucio', 0, 100, 1, '%'), num('aislamientoTub', 'Aislamiento de las tuberías', 0, 100, 5, '%')] },
    { id: 'hid', nombre: 'Circuito solar', campos: [sel('bomba', 'Bomba solar', ESTADO_BOMBA), sel('centralita', 'Centralita', [['ok', 'Automático'], ['off', 'Apagada']]), sel('antirretorno', 'Válvula antirretorno', [['ok', 'Correcta'], ['bloqueada', 'No cierra (circulación inversa)']]), num('presion', 'Presión de llenado', 0.3, 4, 0.1, 'bar'), sel('vaso', 'Vaso de expansión', [['ok', 'Con su precarga'], ['perdido', 'Sin precarga']]), num('glicol', 'Calidad del glicol', 0, 100, 5, '%'), num('aire', 'Aire en el circuito', 0, 100, 1, '%'), num('fuga', 'Fuga de glicol', 0, 10, 0.5, 'L/h')] },
    { id: 'reg', nombre: 'Sondas y apoyo', campos: [num('sondaCaptOffset', 'Error de la sonda del captador', -20, 20, 1, 'K'), num('sondaAcumOffset', 'Error de la sonda del acumulador', -20, 20, 1, 'K'), sel('apoyo', 'Apoyo eléctrico', [['ok', 'Correcto'], ['averia', 'Averiado']]), num('tConsApoyo', 'Consigna del apoyo', 30, 65, 1, '°C'), sel('redFallo', 'Alimentación', RED_SIMPLE), DIF, sw('seta', 'Paro de emergencia')] },
  ],
  averias: [['Bomba solar parada (estancamiento)', { bomba: 'parado' }], ['Centralita apagada', { centralita: 'off' }], ['Sonda del captador descalibrada (-10 K)', { sondaCaptOffset: -10 }], ['Aire en el circuito', { aire: 70 }], ['Fuga de glicol', { fuga: 2 }], ['Vaso de expansión sin precarga', { vaso: 'perdido' }], ['Glicol degradado', { glicol: 40 }], ['Vidrio sucio (80 %)', { suciedad: 80 }],
    ['Antirretorno que no cierra (de noche)', { antirretorno: 'bloqueada', irradiancia: 0 }], ['Tuberías sin aislar', { aislamientoTub: 30 }], ['Acumulador pequeño y sin consumo', { acumuladoL: 100, consumoLmin: 0, areaM2: 12 }], ['Apoyo eléctrico averiado', { apoyo: 'averia', irradiancia: 100 }], ['Sin tensión', { redFallo: 'sin_tension' }]],
  lecturas: (m) => [['Captador', `${m.tCapt.toFixed(0)} °C`], ['Acumulador', `${m.tAcum.toFixed(0)} °C`], ['Bomba', m.bomba], ['Potencia útil', `${m.qUtil.toFixed(2)} kW`], ['Rendimiento del captador', `${Math.round(m.eta * 100)} %`], ['Presión del circuito', `${m.presion.toFixed(2)} bar`], ['Energía aportada', `${m.kWh.toFixed(2)} kWh`]],
};
export const NOMBRE_OBJETIVO = OBJETIVOS;
