// Qué se puede tocar en cada simulador y qué averías rápidas se ofrecen.
import { ENTRADAS_FRIO, ALARMAS_FRIO, GASES_FRIO, nuevoEstadoFrio, pasoFrio, rearmarFrio, validarFrio } from './motorFrio.js';
import { ENTRADAS_CLIMA, ALARMAS_CLIMA, GASES_CLIMA_SIM, nuevoEstadoClima, pasoClima, rearmarClima, validarClima } from './motorClima.js';
import { ENTRADAS_VENT, ALARMAS_VENT, nuevoEstadoVent, pasoVent, rearmarVent, validarVent } from './motorVentilacion.js';
import { OBJETIVOS } from './alarmas.js';

const num = (k, label, min, max, step, unit) => ({ k, tipo: 'num', label, min, max, step, unit });
const sel = (k, label, opciones) => ({ k, tipo: 'sel', label, opciones });
const sw = (k, label) => ({ k, tipo: 'sw', label });
const ESTADO_FAN = [['ok', 'Funciona'], ['lento', 'Lento (condensador flojo)'], ['parado', 'Parado (avería)']];
const ESTADO_COMP = [['ok', 'Normal'], ['gripado', 'Gripado'], ['motor_quemado', 'Motor quemado (sin corriente)'], ['falta_fase', 'Falta una fase']];

export const SISTEMAS = {
  frio: {
    id: 'frio', nombre: 'Cámara frigorífica', entradas: ENTRADAS_FRIO, defs: ALARMAS_FRIO, nuevo: nuevoEstadoFrio, paso: pasoFrio, rearmar: rearmarFrio, validar: validarFrio,
    objetivos: ['compresor', 'vent_cond', 'vent_evap', 'solenoide', 'resistencias'], tieneDesescarche: true, unidadTemp: 'Cámara',
    grupos: [
      { id: 'app', nombre: 'Aplicación y ambiente', campos: [sel('gas', 'Refrigerante', GASES_FRIO), num('tConsigna', 'Consigna de la cámara', -40, 15, 1, '°C'), num('difTermostato', 'Diferencial del termostato', 0.5, 6, 0.5, 'K'),
        num('tAmb', 'Temperatura ambiente (condensador)', 10, 48, 1, '°C'), num('cargaTermica', 'Carga térmica de la cámara', 0.1, 4, 0.1, 'kW'), num('capTermica', 'Inercia térmica', 100, 4000, 50, 'kJ/K'),
        sw('puerta', 'Puerta abierta'), num('descarcheCadaH', 'Desescarche cada', 1, 36, 1, 'h')] },
      { id: 'comp', nombre: 'Compresor', campos: [num('qRef', 'Potencia frigorífica de referencia', 0.5, 12, 0.1, 'kW'), num('wRef', 'Potencia eléctrica de referencia', 0.3, 6, 0.1, 'kW'), num('inom', 'Intensidad nominal', 1, 20, 0.1, 'A'),
        num('rendimiento', 'Rendimiento (desgaste de válvulas)', 30, 105, 1, '%'), num('aceite', 'Nivel de aceite', 0, 100, 1, '%'), sel('compEstado', 'Estado del motor', ESTADO_COMP), sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['pegado', 'Pegado (no para)'], ['abierto', 'No cierra (no arranca)']])] },
      { id: 'cond', nombre: 'Condensador', campos: [sel('condFan', 'Ventilador', ESTADO_FAN), num('suciedad', 'Suciedad de la batería', 0, 100, 1, '%'), num('incond', 'Aire en el circuito (incondensables)', 0, 5, 0.1, 'bar')] },
      { id: 'evap', nombre: 'Evaporador y desescarche', campos: [sel('evapFan', 'Ventiladores', ESTADO_FAN), sel('resistencias', 'Resistencias de desescarche', [['ok', 'Funcionan'], ['quemadas', 'Quemadas (no calientan)']]), sel('sondaDesc', 'Sonda de fin de desescarche', [['ok', 'Correcta'], ['fallo', 'Averiada (termina por tiempo)']]), num('sondaOffset', 'Error de la sonda de la cámara', -8, 8, 0.5, 'K')] },
      { id: 'circ', nombre: 'Circuito frigorífico', campos: [num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento ajustado', 2, 15, 0.5, 'K'), num('obstruccionTXV', 'Válvula de expansión obstruida', 0, 100, 1, '%'),
        num('filtroSec', 'Filtro secador obstruido', 0, 100, 1, '%'), sw('solenoide', 'Solenoide de líquido abierta')] },
      { id: 'seg', nombre: 'Seguridades y alarmas', campos: [num('apCorte', 'Presostato de alta: corte', 8, 32, 0.5, 'bar'), num('bpCorte', 'Presostato de baja: corte', -0.5, 3, 0.1, 'bar'), num('bpDif', 'Presostato de baja: diferencial', 0.2, 2, 0.1, 'bar'),
        num('aceiteMin', 'Dif. de aceite mínima', 0.3, 1.5, 0.05, 'bar'), num('ith', 'Térmico del compresor', 1, 25, 0.1, 'A'), num('tDescargaMax', 'Descarga máxima', 90, 160, 1, '°C'),
        num('alarmaAlta', 'Alarma de temperatura alta: sobre consigna', 2, 15, 1, 'K'), num('alarmaBaja', 'Alarma de temperatura baja: bajo consigna', 2, 15, 1, 'K'), num('alarmaPuertaMin', 'Alarma de puerta abierta', 1, 20, 1, 'min'),
        num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm'), sw('seta', 'Seta de emergencia pulsada')] },
    ],
    averias: [
      ['Ventilador del condensador parado', { condFan: 'parado' }], ['Condensador muy sucio', { suciedad: 75 }], ['Falta de gas (55 %)', { carga: 55 }], ['Exceso de gas (140 %)', { carga: 140 }],
      ['Compresor gripado', { compEstado: 'gripado' }], ['Motor del compresor quemado', { compEstado: 'motor_quemado' }], ['Falta de fase', { compEstado: 'falta_fase' }], ['Poco aceite', { aceite: 25 }],
      ['Fuga de gas en sala', { fugaPPM: 900 }], ['Puerta abierta', { puerta: true }], ['Ventiladores del evaporador parados', { evapFan: 'parado' }], ['Filtro secador obstruido', { filtroSec: 80 }],
      ['Válvula de expansión obstruida', { obstruccionTXV: 70 }], ['Aire en el circuito', { incond: 3 }], ['Solenoide cerrada', { solenoide: false }], ['Pulsar la seta', { seta: true }],
      ['Resistencias de desescarche quemadas', { resistencias: 'quemadas' }], ['Sonda de fin de desescarche averiada', { sondaDesc: 'fallo' }], ['Sonda de la cámara marca 4 K de menos', { sondaOffset: -4 }], ['Sonda de la cámara marca 4 K de más', { sondaOffset: 4 }], ['Contactor del compresor pegado', { contactor: 'pegado' }], ['Contactor que no cierra', { contactor: 'abierto' }], ['Condensador sucio y ventilador lento', { suciedad: 60, condFan: 'lento' }], ['Evaporador helado (ventilador parado y puerta abierta)', { evapFan: 'parado', puerta: true }], ['Filtro secador y válvula obstruidos', { filtroSec: 70, obstruccionTXV: 50 }], ['Ventilador del condensador lento', { condFan: 'lento' }], ['Ventiladores del evaporador lentos', { evapFan: 'lento' }], ['Compresor desgastado (rendimiento 55 %)', { rendimiento: 55 }], ['Aceite bajo (20 %)', { aceite: 20 }], ['Carga térmica excesiva (3,5 kW)', { cargaTermica: 3.5 }], ['Calor extremo (46 °C)', { tAmb: 46 }], ['Presostato de alta mal tarado (12 bar)', { apCorte: 12 }], ['Presostato de baja corta en vacío', { bpCorte: -0.3 }], ['Térmico mal ajustado (3 A)', { ith: 3 }], ['Diferencial muy corto (ciclos cortos)', { difTermostato: 0.5 }], ['Desescarche muy espaciado (36 h)', { descarcheCadaH: 36 }], ['Fuga lenta de gas (carga 75 %)', { carga: 75 }], ['Termostato descalibrado (consigna -5 °C)', { tConsigna: -5 }],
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
      { id: 'circ', nombre: 'Circuito frigorífico', campos: [num('carga', 'Carga de refrigerante', 30, 160, 1, '%'), num('shAjuste', 'Recalentamiento', 2, 15, 0.5, 'K'), num('obstruccion', 'Obstrucción del circuito', 0, 100, 1, '%'), sel('bombaCondensados', 'Bomba de condensados', [['ok', 'Funciona'], ['fallo', 'Averiada']]), sel('comunicacion', 'Comunicación interior-exterior', [['ok', 'Correcta'], ['error', 'Error']])] },
      { id: 'seg', nombre: 'Seguridades', campos: [sel('placa', 'Placa electrónica', [['ok', 'Correcta'], ['fallo', 'Averiada']]), sel('contactor', 'Contactor del compresor', [['ok', 'Normal'], ['pegado', 'Pegado (no para)'], ['abierto', 'No cierra (no arranca)']]), sel('valvula4v', 'Válvula de 4 vías', [['ok', 'Correcta'], ['atascada', 'Atascada (no invierte)']]), num('sondaOffset', 'Error de la sonda ambiente', -8, 8, 0.5, 'K'), num('apCorte', 'Alta presión: corte', 20, 48, 0.5, 'bar'), num('bpCorte', 'Baja presión: corte', 0, 6, 0.1, 'bar'), num('ith', 'Térmico del compresor', 1, 20, 0.1, 'A'), num('tDescargaMax', 'Descarga máxima', 90, 140, 1, '°C'), num('fugaPPM', 'Detector de fugas: lectura', 0, 2000, 10, 'ppm'), num('fugaUmbral', 'Detector de fugas: umbral', 100, 1500, 50, 'ppm')] },
    ],
    averias: [
      ['Filtro de aire muy sucio', { filtroSucio: 90 }], ['Ventilador interior lento', { ventInt: 'lento' }], ['Ventilador interior parado', { ventInt: 'parado' }], ['Ventilador exterior parado', { ventExt: 'parado' }], ['Batería exterior sucia', { suciedadExt: 80 }],
      ['Falta de gas (55 %)', { carga: 55 }], ['Compresor gripado', { compEstado: 'gripado' }], ['Motor quemado', { compEstado: 'motor_quemado' }], ['Bomba de condensados averiada', { bombaCondensados: 'fallo' }],
      ['Error de comunicación', { comunicacion: 'error' }], ['Fuga de gas R-32', { gas: 'R-32', fugaPPM: 900 }], ['Calor con 3 °C exterior', { modo: 'calor', tExt: 3, tInt: 15, consigna: 21, cargaLocal: 2.5 }],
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
};
export const NOMBRE_OBJETIVO = OBJETIVOS;
