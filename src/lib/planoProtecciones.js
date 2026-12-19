// Características completas de las protecciones eléctricas (magnetotérmicos, diferenciales,
// protectores de sobretensiones, fusibles, seccionadores, contactores y guardamotores).
const op = (id, etiqueta, opciones, porDefecto, ayuda) => ({ id, etiqueta, tipo: 'opcion', opciones, porDefecto, ayuda });
const nu = (id, etiqueta, porDefecto, ayuda) => ({ id, etiqueta, tipo: 'numero', porDefecto, ayuda });
const tx = (id, etiqueta, ayuda) => ({ id, etiqueta, tipo: 'texto', ayuda });

const INTENSIDADES = ['6', '10', '13', '16', '20', '25', '32', '40', '50', '63', '80', '100', '125', '160', '200', '250', '400', '630'];
const KA = ['3', '4.5', '6', '10', '15', '25', '36', '50', '70'];

export const CAMPOS_MAGNETOTERMICO = [
  op('intensidad_a', 'Intensidad nominal In (A)', INTENSIDADES, '16'),
  op('curva', 'Curva de disparo', ['B', 'C', 'D', 'K', 'Z'], 'C', 'B: cables largos; C: uso general; D: motores y arranques fuertes'),
  op('polos', 'Polos', ['1P', '1P+N', '2P', '3P', '3P+N', '4P'], '1P+N'),
  op('poder_corte_ka', 'Poder de corte (kA)', KA, '6'),
  op('tension_v', 'Tensión nominal (V)', ['230', '230/400', '400', '440'], '230/400'),
  op('norma', 'Norma', ['UNE-EN 60898-1 (doméstico)', 'UNE-EN 60947-2 (industrial)'], 'UNE-EN 60898-1 (doméstico)'),
  op('clase_limitacion', 'Clase de limitación', ['1', '2', '3'], '3'),
  op('ancho_modulos', 'Ancho (módulos de 18 mm)', ['1', '2', '3', '4', '6', '8'], '1'),
  tx('circuito', 'Circuito que protege', 'p. ej. Cámara 1 - compresor'),
  nu('seccion_cable_mm2', 'Sección del cable protegido (mm²)', '', 'Debe soportar la In'),
];

export const CAMPOS_DIFERENCIAL = [
  op('intensidad_a', 'Intensidad nominal In (A)', ['16', '25', '40', '63', '80', '100', '125'], '40'),
  op('sensibilidad_ma', 'Sensibilidad IΔn (mA)', ['10', '30', '100', '300', '500', '1000'], '30'),
  op('clase', 'Clase', ['AC', 'A', 'A-Si (superinmunizado)', 'F', 'B'], 'A', 'A en general; B con variadores; A-Si con equipos sensibles a disparos'),
  op('polos', 'Polos', ['2P', '4P'], '2P'),
  op('retardo', 'Tipo de disparo', ['Instantáneo', 'Selectivo (S)', 'Retardado (R)'], 'Instantáneo'),
  op('poder_corte_ka', 'Poder de corte (kA)', ['3', '4.5', '6', '10'], '6'),
  op('tension_v', 'Tensión nominal (V)', ['230', '230/400', '400'], '230/400'),
  op('rearme_automatico', 'Rearme automático', ['No', 'Sí'], 'No'),
  op('ancho_modulos', 'Ancho (módulos de 18 mm)', ['2', '4'], '2'),
  tx('circuito', 'Circuitos que protege', 'p. ej. Fuerza y alumbrado de cámaras'),
];

export const CAMPOS_SPD = [
  op('tipo_spd', 'Tipo', ['Tipo 1', 'Tipo 2', 'Tipo 1+2', 'Tipo 3'], 'Tipo 2', 'Tipo 1: cabecera con pararrayos; Tipo 2: cuadro general; Tipo 3: equipo final'),
  op('polos', 'Polos', ['1P', '1P+N', '2P', '3P', '3P+N', '4P'], '3P+N'),
  op('uc_v', 'Tensión máxima de servicio Uc (V)', ['275', '320', '385', '440', '600'], '275'),
  op('up_kv', 'Nivel de protección Up (kV)', ['0.9', '1.2', '1.5', '1.8', '2', '2.5', '4'], '1.5'),
  op('in_ka', 'Corriente nominal de descarga In (kA, 8/20)', ['5', '10', '15', '20', '30'], '20'),
  op('imax_ka', 'Corriente máxima Imax (kA, 8/20)', ['20', '40', '65', '100'], '40'),
  op('iimp_ka', 'Corriente de impulso Iimp (kA, 10/350)', ['', '6.25', '12.5', '25', '50'], ''),
  op('categoria_spd', 'Tipo de protección', ['Transitorias', 'Permanentes'], 'Transitorias'),
  tx('proteccion_previa', 'Protección previa recomendada', 'p. ej. Magnetotérmico C 40 A / fusible gG 125 A'),
  op('cartucho_enchufable', 'Cartuchos enchufables', ['Sí', 'No'], 'Sí'),
  op('senalizacion_remota', 'Contacto de señalización remota', ['No', 'Sí'], 'No'),
  op('norma', 'Norma', ['UNE-EN 61643-11', 'UNE-EN 61643-31 (fotovoltaico)'], 'UNE-EN 61643-11'),
];

export const CAMPOS_SOBRETENSION_PERMANENTE = [
  op('polos', 'Fases', ['1P+N', '3P+N'], '1P+N'),
  nu('umbral_alto_v', 'Umbral de sobretensión (V)', 253),
  nu('umbral_bajo_v', 'Umbral de subtensión (V)', 195),
  nu('retardo_s', 'Retardo de disparo (s)', 1),
  op('rearme', 'Rearme', ['Automático', 'Manual'], 'Automático'),
  nu('intensidad_a', 'Intensidad del contacto (A)', 16),
];

export const CAMPOS_FUSIBLE = [
  op('intensidad_a', 'Calibre (A)', ['2', '4', '6', '10', '16', '20', '25', '32', '40', '50', '63', '80', '100', '125', '160', '200', '250', '400'], '25'),
  op('clase_fusible', 'Clase', ['gG (uso general)', 'aM (acompañamiento de motor)', 'gL', 'gR (semiconductores)'], 'gG (uso general)'),
  op('tamano', 'Tamaño', ['10x38', '14x51', '22x58', 'NH00', 'NH1', 'NH2', 'NH3'], '14x51'),
  op('tension_v', 'Tensión (V)', ['400', '500', '690'], '400'),
  op('poder_corte_ka', 'Poder de corte (kA)', ['20', '50', '100'], '100'),
];

export const CAMPOS_SECCIONADOR = [
  op('intensidad_a', 'Intensidad nominal (A)', INTENSIDADES, '63'),
  op('polos', 'Polos', ['1P', '2P', '3P', '3P+N', '4P'], '3P'),
  op('categoria', 'Categoría de empleo', ['AC-21', 'AC-22', 'AC-23'], 'AC-22'),
  op('tension_v', 'Tensión (V)', ['230', '400', '690'], '400'),
  op('mando', 'Mando', ['Manual', 'Con enclavamiento / candado', 'Motorizado'], 'Manual'),
  op('ip', 'Grado IP', ['IP20', 'IP44', 'IP54', 'IP65'], 'IP20'),
];

export const CAMPOS_CONTACTOR = [
  op('intensidad_a', 'Intensidad AC-3 (A)', ['9', '12', '18', '25', '32', '40', '50', '65', '80', '95', '115'], '25'),
  op('polos', 'Polos', ['2P', '3P', '4P'], '3P'),
  op('categoria', 'Categoría', ['AC-1 (resistiva)', 'AC-3 (motores)', 'AC-4'], 'AC-3 (motores)'),
  op('bobina_v', 'Tensión de la bobina', ['24 V AC', '24 V DC', '110 V AC', '230 V AC', '400 V AC'], '230 V AC'),
  op('aux', 'Contactos auxiliares', ['Ninguno', '1 NA', '1 NA + 1 NC', '2 NA + 2 NC'], '1 NA'),
  nu('potencia_kw', 'Potencia del motor a 400 V (kW)', ''),
];

export const CAMPOS_GUARDAMOTOR = [
  tx('rango_a', 'Rango de regulación (A)', 'p. ej. 9-14'),
  nu('regulado_a', 'Intensidad regulada (A)', ''),
  op('polos', 'Polos', ['3P'], '3P'),
  op('clase_disparo', 'Clase de disparo', ['10A', '10', '20', '30'], '10'),
  op('poder_corte_ka', 'Poder de corte a 400 V (kA)', ['10', '15', '25', '50', '100'], '50'),
  op('mando', 'Mando', ['Pulsadores', 'Rotativo'], 'Rotativo'),
  nu('potencia_kw', 'Motor que protege (kW)', ''),
];

const POR_ID = {
  magnetotermico: CAMPOS_MAGNETOTERMICO, icp: CAMPOS_MAGNETOTERMICO, iga: CAMPOS_MAGNETOTERMICO, caja_moldeada: CAMPOS_MAGNETOTERMICO,
  diferencial: CAMPOS_DIFERENCIAL, bloque_diferencial: CAMPOS_DIFERENCIAL, rele_diferencial_toroidal: CAMPOS_DIFERENCIAL,
  spd_transitorias: CAMPOS_SPD, spd_tipo1: CAMPOS_SPD, spd_tipo2: CAMPOS_SPD, spd_dc_solar: CAMPOS_SPD,
  rele_sobretension: CAMPOS_SOBRETENSION_PERMANENTE,
  fusible: CAMPOS_FUSIBLE, seccionador: CAMPOS_SECCIONADOR, interruptor_seccionador: CAMPOS_SECCIONADOR, seccionador_dc_solar: CAMPOS_SECCIONADOR,
  contactor: CAMPOS_CONTACTOR, guardamotor: CAMPOS_GUARDAMOTOR,
};
export const IDS_PROTECCION = Object.keys(POR_ID);

/** Valores iniciales según el tipo (p. ej. el tipo 1 de sobretensiones). */
const AJUSTE = {
  spd_tipo1: { tipo_spd: 'Tipo 1', iimp_ka: '12.5', imax_ka: '65' },
  spd_tipo2: { tipo_spd: 'Tipo 2' },
  iga: { intensidad_a: '63', polos: '2P', curva: 'C' },
  icp: { intensidad_a: '32', polos: '2P', curva: 'C' },
  caja_moldeada: { intensidad_a: '250', polos: '3P', norma: 'UNE-EN 60947-2 (industrial)', poder_corte_ka: '36' },
};

/** Sustituye los campos de las protecciones del catálogo por los completos. */
export function aplicarCamposProtecciones(elementos) {
  elementos.forEach((e) => {
    const base = POR_ID[e.id];
    if (!base) return;
    const ajuste = AJUSTE[e.id] || {};
    e.campos = base.map((c) => (ajuste[c.id] !== undefined ? { ...c, porDefecto: ajuste[c.id] } : c));
  });
}

/** Resumen corto para la etiqueta: «C 16 A 1P+N 6 kA». */
export function resumenProteccion(id, d = {}) {
  if (!POR_ID[id]) return '';
  if (POR_ID[id] === CAMPOS_MAGNETOTERMICO) return [d.curva, d.intensidad_a && `${d.intensidad_a} A`, d.polos, d.poder_corte_ka && `${d.poder_corte_ka} kA`].filter(Boolean).join(' ');
  if (POR_ID[id] === CAMPOS_DIFERENCIAL) return [d.intensidad_a && `${d.intensidad_a} A`, d.sensibilidad_ma && `${d.sensibilidad_ma} mA`, d.clase, d.polos].filter(Boolean).join(' ');
  if (POR_ID[id] === CAMPOS_SPD) return [d.tipo_spd, d.up_kv && `Up ${d.up_kv} kV`, d.in_ka && `In ${d.in_ka} kA`].filter(Boolean).join(' ');
  return '';
}

/** Comprobaciones de coherencia: avisos para mostrar junto a los datos. */
export function avisosProteccion(id, d = {}) {
  const out = [];
  const n = (x) => (x === '' || x == null ? null : Number(x));
  if (POR_ID[id] === CAMPOS_MAGNETOTERMICO) {
    const I = n(d.intensidad_a), s = n(d.seccion_cable_mm2);
    if (I && s) {
      const max = { 1.5: 16, 2.5: 25, 4: 32, 6: 40, 10: 63, 16: 80, 25: 100, 35: 125 }[s];
      if (max && I > max) out.push(`Con cable de ${s} mm² la protección debería ser de ${max} A como máximo.`);
    }
  }
  if (POR_ID[id] === CAMPOS_DIFERENCIAL && n(d.sensibilidad_ma) >= 300 && String(d.retardo).startsWith('Instant')) out.push('Con 300 mA o más se usa en cabecera (protección de incendios), mejor selectivo.');
  if (POR_ID[id] === CAMPOS_SPD && d.tipo_spd === 'Tipo 1' && !d.iimp_ka) out.push('El tipo 1 necesita indicar la corriente de impulso Iimp (10/350).');
  return out;
}
