// Menús y equipos de energía y agua del plano: aerotermia, solar térmica, UTA, VRV/VRF, gas y fontanería.
// Cada menú tiene sus equipos propios (filas de ENERGIA) y además enseña los equipos de otros menús
// que también se usan en esa instalación (RELACIONADOS), para tener todo a mano sin ir saltando.
// El dibujo realista de cada equipo está en components/plano_frigorifico/simbolosEnergia.jsx.

export const APARTADOS_ENERGIA = [
  { id: 'aerotermia', label: 'Aerotermia', color: '#0891B2', cat: 'hidraulica' },
  { id: 'solar_termica', label: 'Solar térmica', color: '#EA580C', cat: 'hidraulica' },
  { id: 'uta', label: 'UTA (climatizadora)', color: '#059669', cat: 'ventilacion' },
  { id: 'vrf', label: 'VRV / VRF', color: '#D97706', cat: 'clima' },
  { id: 'gas', label: 'Gas', color: '#CA8A04', cat: 'hidraulica' },
  { id: 'fontaneria', label: 'Agua sanitaria (fontanería)', color: '#2563EB', cat: 'hidraulica' },
];

// [id, apartado, categoría, nombre, ancho m, alto m, sigla, precio €, familia CAD]
export const ENERGIA = [
  // ── Aerotermia ──
  ['aerotermia_monobloc', 'aerotermia', 'hidraulica', 'Aerotermia monobloc (unidad exterior)', 1.1, 0.8, 'AMB', 4200, 'condensadora_aire'],
  ['aerotermia_split_ext', 'aerotermia', 'hidraulica', 'Aerotermia split - unidad exterior', 1.0, 0.7, 'ASE', 3100, 'condensadora_aire'],
  ['aerotermia_modulo_int', 'aerotermia', 'hidraulica', 'Módulo hidráulico interior (split)', 0.5, 0.9, 'MHI', 1900, 'acumulador_acs'],
  ['aerotermia_compacta_acs', 'aerotermia', 'hidraulica', 'Aerotermia compacta con depósito ACS', 0.65, 1.9, 'ACD', 2600, 'acumulador_acs'],
  ['interacumulador_aero', 'aerotermia', 'hidraulica', 'Interacumulador ACS de serpentín grande', 0.6, 1.6, 'IAA', 1150, 'acumulador_acs'],
  ['resistencia_apoyo', 'aerotermia', 'hidraulica', 'Resistencia eléctrica de apoyo', 0.25, 0.25, 'RAP', 180, 'toallero_electrico'],
  ['valvula_3v_acs_aero', 'aerotermia', 'hidraulica', 'Válvula de 3 vías calefacción / ACS', 0.2, 0.2, 'V3A', 160, 'valvula_3_vias'],
  ['circulador_modulante', 'aerotermia', 'hidraulica', 'Circulador modulante alta eficiencia', 0.2, 0.2, 'CMO', 210, 'bomba_circuladora'],
  ['separador_hidraulico', 'aerotermia', 'hidraulica', 'Botella de equilibrio (separador hidráulico)', 0.2, 0.7, 'BEQ', 240, 'deposito_inercia'],
  ['filtro_magnetico', 'aerotermia', 'hidraulica', 'Filtro magnético / desfangador', 0.15, 0.4, 'FMG', 130, 'filtro_agua'],
  ['flujostato', 'aerotermia', 'hidraulica', 'Flujostato de circuito', 0.1, 0.1, 'FLJ', 55, 'valvula_zona'],
  ['controlador_aero', 'aerotermia', 'electrico', 'Controlador / termostato de la aerotermia', 0.15, 0.1, 'CTA', 120, 'termostato_ambiente'],
  ['sonda_exterior_aero', 'aerotermia', 'electrico', 'Sonda de temperatura exterior', 0.08, 0.08, 'SEX', 25, 'sonda_humedad'],
  ['sonda_acs', 'aerotermia', 'electrico', 'Sonda de temperatura del depósito ACS', 0.08, 0.08, 'SAC', 22, 'sonda_humedad'],
  ['bancada_aero', 'aerotermia', 'estructura', 'Soporte antivibratorio de unidad exterior', 1.0, 0.2, 'SAV', 95, 'pilar'],
  ['kit_antihielo', 'aerotermia', 'hidraulica', 'Kit antihielo y bandeja de condensados', 0.6, 0.15, 'KAH', 140, 'bomba_condensados'],

  // ── Solar térmica ──
  ['captador_plano', 'solar_termica', 'hidraulica', 'Captador solar plano', 2.0, 1.0, 'CPL', 520, 'captador_solar_termico'],
  ['captador_tubos_vacio', 'solar_termica', 'hidraulica', 'Captador de tubos de vacío', 2.0, 1.5, 'CTV', 780, 'captador_solar_termico'],
  ['termosifon_solar', 'solar_termica', 'hidraulica', 'Equipo compacto termosifón', 2.0, 1.6, 'TSF', 1450, 'captador_solar_termico'],
  ['estructura_captador', 'solar_termica', 'estructura', 'Estructura de captadores (cubierta)', 2.0, 0.3, 'ESC', 220, 'estructura_solar'],
  ['bomba_solar', 'solar_termica', 'hidraulica', 'Bomba del circuito solar', 0.2, 0.2, 'BSO', 230, 'bomba_circuladora'],
  ['estacion_solar', 'solar_termica', 'hidraulica', 'Estación solar (bomba, caudalímetro y válvulas)', 0.3, 0.5, 'ESO', 480, 'grupo_presion'],
  ['centralita_solar', 'solar_termica', 'electrico', 'Centralita de control solar diferencial', 0.2, 0.15, 'CSO', 190, 'termostato_ambiente'],
  ['sonda_captador', 'solar_termica', 'electrico', 'Sonda de captador (alta temperatura)', 0.08, 0.08, 'SCP', 28, 'sonda_humedad'],
  ['sonda_acumulador', 'solar_termica', 'electrico', 'Sonda de acumulador solar', 0.08, 0.08, 'SAS', 22, 'sonda_humedad'],
  ['vaso_expansion_solar', 'solar_termica', 'hidraulica', 'Vaso de expansión solar (glicol)', 0.3, 0.45, 'VES', 120, 'vaso_expansion'],
  ['vaso_seguridad_solar', 'solar_termica', 'hidraulica', 'Vaso intermedio de protección térmica', 0.25, 0.3, 'VIP', 85, 'vaso_expansion'],
  ['purgador_solar', 'solar_termica', 'hidraulica', 'Purgador de aire de alta temperatura', 0.08, 0.15, 'PSO', 42, 'purgador_aire'],
  ['valvula_seguridad_solar', 'solar_termica', 'hidraulica', 'Válvula de seguridad solar 6 bar', 0.1, 0.12, 'VSS', 35, 'valvula_seguridad_hidr'],
  ['disipador_calor', 'solar_termica', 'hidraulica', 'Disipador de calor (aerotermo de emergencia)', 0.8, 0.5, 'DIS', 310, 'fancoil'],
  ['intercambiador_solar_ext', 'solar_termica', 'hidraulica', 'Intercambiador de placas solar externo', 0.15, 0.4, 'ISE', 260, 'intercambiador_placas'],
  ['mezcladora_termostatica_solar', 'solar_termica', 'hidraulica', 'Válvula mezcladora termostática antiquemaduras', 0.15, 0.15, 'VMT', 120, 'valvula_termostatica'],
  ['deposito_acumulacion_solar', 'solar_termica', 'hidraulica', 'Depósito de acumulación (sin serpentín)', 0.7, 1.7, 'DAC', 980, 'acumulador_acs'],
  ['llenado_glicol', 'solar_termica', 'hidraulica', 'Bomba de llenado y depósito de glicol', 0.4, 0.4, 'LLG', 270, 'bomba_circuladora'],
  ['contador_energia_solar', 'solar_termica', 'electrico', 'Contador de energía térmica solar', 0.15, 0.15, 'CES', 210, 'contador_agua'],

  // ── UTA (unidad de tratamiento de aire) ──
  ['uta_modulo_ventilador', 'uta', 'ventilacion', 'UTA - módulo de ventilador de impulsión', 1.0, 0.8, 'UVI', 1850, 'uvt'],
  ['uta_modulo_retorno', 'uta', 'ventilacion', 'UTA - módulo de ventilador de retorno', 1.0, 0.8, 'UVR', 1650, 'uvt'],
  ['uta_modulo_mezcla', 'uta', 'ventilacion', 'UTA - cámara de mezcla con compuertas', 0.8, 0.8, 'UMZ', 980, 'uvt'],
  ['uta_modulo_filtros', 'uta', 'ventilacion', 'UTA - módulo de filtros (G4 + F7)', 0.7, 0.8, 'UFL', 760, 'filtro_aire'],
  ['uta_bateria_agua_fria', 'uta', 'ventilacion', 'UTA - batería de agua fría con bandeja', 0.7, 0.8, 'UBF', 1250, 'filtro_aire'],
  ['uta_bateria_agua_caliente', 'uta', 'ventilacion', 'UTA - batería de agua caliente', 0.5, 0.8, 'UBC', 780, 'bateria_calor'],
  ['uta_bateria_electrica', 'uta', 'ventilacion', 'UTA - batería eléctrica de apoyo', 0.5, 0.8, 'UBE', 640, 'bateria_calor'],
  ['uta_bateria_expansion_directa', 'uta', 'ventilacion', 'UTA - batería de expansión directa (DX)', 0.7, 0.8, 'UDX', 1480, 'evaporador'],
  ['uta_recuperador_rotativo', 'uta', 'ventilacion', 'UTA - recuperador rotativo (rueda entálpica)', 1.0, 0.9, 'URR', 2900, 'recuperador'],
  ['uta_recuperador_placas', 'uta', 'ventilacion', 'UTA - recuperador de placas de flujo cruzado', 1.0, 0.9, 'URP', 2100, 'recuperador'],
  ['uta_humidificador_vapor', 'uta', 'ventilacion', 'UTA - humidificador de vapor', 0.5, 0.8, 'UHV', 1320, 'humidificador'],
  ['uta_silenciador', 'uta', 'ventilacion', 'UTA - módulo silenciador de baffles', 0.9, 0.8, 'USL', 540, 'silenciador'],
  ['uta_compuerta_aire_exterior', 'uta', 'ventilacion', 'Compuerta de aire exterior motorizada', 0.5, 0.4, 'CAE', 210, 'compuerta_regulacion'],
  ['uta_compuerta_recirculacion', 'uta', 'ventilacion', 'Compuerta de recirculación motorizada', 0.5, 0.4, 'CRE', 210, 'compuerta_regulacion'],
  ['uta_compuerta_expulsion', 'uta', 'ventilacion', 'Compuerta de expulsión motorizada', 0.5, 0.4, 'CEX', 210, 'compuerta_regulacion'],
  ['uta_servomotor_compuerta', 'uta', 'electrico', 'Servomotor de compuerta 24 V', 0.1, 0.1, 'SMC', 95, 'valvula_zona'],
  ['uta_valvula_3v_modulante', 'uta', 'hidraulica', 'Válvula de 3 vías modulante para batería', 0.2, 0.2, 'V3B', 210, 'valvula_3_vias'],
  ['uta_bomba_bateria', 'uta', 'hidraulica', 'Bomba de circuito de batería', 0.2, 0.2, 'BCB', 220, 'bomba_circuladora'],
  ['uta_presostato_filtro', 'uta', 'electrico', 'Presostato diferencial de filtro sucio', 0.1, 0.1, 'PDF', 48, 'presostato'],
  ['uta_presostato_ventilador', 'uta', 'electrico', 'Presostato de caudal de ventilador', 0.1, 0.1, 'PCV', 48, 'presostato'],
  ['uta_sonda_temp_impulsion', 'uta', 'electrico', 'Sonda de temperatura de impulsión', 0.08, 0.08, 'STI', 38, 'sonda_humedad'],
  ['uta_sonda_temp_retorno', 'uta', 'electrico', 'Sonda de temperatura de retorno', 0.08, 0.08, 'STR', 38, 'sonda_humedad'],
  ['uta_sonda_temp_exterior', 'uta', 'electrico', 'Sonda de temperatura exterior', 0.08, 0.08, 'STE', 38, 'sonda_humedad'],
  ['uta_sonda_humedad', 'uta', 'electrico', 'Sonda de humedad relativa', 0.08, 0.08, 'SHR', 65, 'sonda_humedad'],
  ['uta_termostato_antihielo', 'uta', 'electrico', 'Termostato antihielo de batería', 0.1, 0.1, 'TAH', 52, 'termostato_ambiente'],
  ['uta_variador_ventilador', 'uta', 'electrico', 'Variador de frecuencia del ventilador', 0.2, 0.3, 'VFV', 540, 'variador'],
  ['uta_cuadro_control', 'uta', 'electrico', 'Cuadro de control de la UTA (regulador)', 0.4, 0.5, 'CCU', 1250, 'cuadro_electrico'],
  ['uta_junta_flexible', 'uta', 'ventilacion', 'Junta antivibratoria de lona', 0.3, 0.2, 'JAV', 45, 'silenciador'],
  ['uta_toma_exterior_louvre', 'uta', 'ventilacion', 'Rejilla exterior de lamas (louver)', 0.6, 0.4, 'LVR', 120, 'rejilla_extraccion'],

  // ── VRV / VRF ──
  ['vrf_exterior_ciclo_dos_tubos', 'vrf', 'clima', 'VRF - exterior bomba de calor (2 tubos)', 1.0, 1.7, 'VR2', 9800, 'condensadora_aire'],
  ['vrf_exterior_recuperacion', 'vrf', 'clima', 'VRF - exterior con recuperación de calor (3 tubos)', 1.8, 1.7, 'VR3', 14800, 'condensadora_aire'],
  ['vrf_exterior_modular', 'vrf', 'clima', 'VRF - módulo exterior combinado', 1.8, 1.7, 'VRM', 17500, 'condensadora_aire'],
  ['vrf_cassette_4v', 'vrf', 'clima', 'VRF - cassette 4 vías', 0.84, 0.84, 'V4V', 1250, 'cassette'],
  ['vrf_cassette_2v', 'vrf', 'clima', 'VRF - cassette 2 vías', 0.95, 0.45, 'V2V', 1150, 'cassette'],
  ['vrf_conductos_media', 'vrf', 'clima', 'VRF - unidad de conductos de presión media', 1.0, 0.45, 'VCM', 1050, 'conductos'],
  ['vrf_conductos_alta', 'vrf', 'clima', 'VRF - unidad de conductos de alta presión', 1.2, 0.55, 'VCA', 1650, 'conductos'],
  ['vrf_mural', 'vrf', 'clima', 'VRF - unidad mural', 0.9, 0.3, 'VMU', 780, 'split_pared'],
  ['vrf_suelo', 'vrf', 'clima', 'VRF - unidad de suelo / consola', 0.9, 0.6, 'VSU', 820, 'consola_suelo'],
  ['vrf_hidrokit', 'vrf', 'clima', 'VRF - módulo hidrónico (agua caliente / fría)', 0.6, 0.9, 'VHK', 3600, 'intercambiador_placas'],
  ['vrf_uta_conexion', 'vrf', 'clima', 'VRF - kit de conexión a UTA', 0.5, 0.4, 'VKU', 2400, 'valvula_expansion'],
  ['vrf_recuperador_aire', 'vrf', 'clima', 'VRF - ventilación con recuperador (tipo Lossnay)', 1.0, 0.7, 'VRA', 1900, 'recuperador'],
  ['vrf_selector_ramal', 'vrf', 'clima', 'VRF - selector de ramal (BS / caja de recuperación)', 0.45, 0.25, 'VBS', 780, 'valvula_expansion'],
  ['vrf_derivacion_refnet', 'vrf', 'clima', 'VRF - derivación en Y (refnet / joint)', 0.2, 0.1, 'VDY', 75, 'valvula_expansion'],
  ['vrf_colector_refnet', 'vrf', 'clima', 'VRF - colector de derivación (header)', 0.35, 0.12, 'VCO', 140, 'valvula_expansion'],
  ['vrf_mando_cable', 'vrf', 'clima', 'VRF - control remoto por cable', 0.12, 0.12, 'VMC', 140, 'termostato_ambiente'],
  ['vrf_control_central', 'vrf', 'clima', 'VRF - control centralizado táctil', 0.3, 0.2, 'VCC', 1450, 'automata'],
  ['vrf_pasarela_bms', 'vrf', 'electrico', 'VRF - pasarela de comunicación (BACnet / Modbus)', 0.2, 0.15, 'VPB', 620, 'automata'],
  ['vrf_adaptador_wifi', 'vrf', 'electrico', 'VRF - adaptador Wi-Fi', 0.1, 0.08, 'VWF', 85, 'sonda_humedad'],
  ['vrf_bomba_condensados', 'vrf', 'clima', 'VRF - bomba de condensados', 0.2, 0.1, 'VBC', 95, 'bomba_condensados'],
  ['vrf_kit_aire_fresco', 'vrf', 'clima', 'VRF - kit de aire exterior para cassette', 0.4, 0.3, 'VAF', 160, 'caja_toma'],
  ['vrf_deteccion_fugas', 'vrf', 'seguridad', 'VRF - detector de fugas de refrigerante (CTE / EN 378)', 0.15, 0.1, 'VDF', 340, 'detector_fugas'],

  // ── Gas ──
  ['contador_gas', 'gas', 'hidraulica', 'Contador de gas', 0.25, 0.25, 'CGA', 160, 'contador_agua'],
  ['regulador_gas', 'gas', 'hidraulica', 'Regulador de presión de gas', 0.15, 0.2, 'RGA', 85, 'valvula_seguridad_hidr'],
  ['llave_acometida_gas', 'gas', 'hidraulica', 'Llave de acometida / de corte general', 0.12, 0.12, 'LAG', 45, 'valvula_esfera'],
  ['llave_aparato_gas', 'gas', 'hidraulica', 'Llave de corte de aparato', 0.1, 0.1, 'LGA', 18, 'valvula_esfera'],
  ['electrovalvula_gas', 'gas', 'hidraulica', 'Electroválvula de corte de gas', 0.15, 0.15, 'EVG', 130, 'valvula_solenoide'],
  ['detector_gas_natural', 'gas', 'seguridad', 'Detector de gas natural / GLP con electroválvula', 0.12, 0.12, 'DGN', 95, 'detector_fugas'],
  ['detector_co_gas', 'gas', 'seguridad', 'Detector de monóxido de carbono (CO)', 0.12, 0.12, 'DCO', 55, 'detector_fugas'],
  ['cocina_gas', 'gas', 'hidraulica', 'Cocina / placa de gas', 0.6, 0.6, 'COC', 480, 'calentador_gas'],
  ['horno_gas', 'gas', 'hidraulica', 'Horno de gas', 0.6, 0.6, 'HGA', 650, 'calentador_gas'],
  ['caldera_estanca_gas', 'gas', 'hidraulica', 'Caldera mural estanca de gas', 0.45, 0.75, 'CME', 1450, 'caldera'],
  ['caldera_condensacion_gas', 'gas', 'hidraulica', 'Caldera mural de condensación de gas', 0.45, 0.75, 'CMC', 1950, 'caldera'],
  ['caldera_pie_gas', 'gas', 'hidraulica', 'Caldera de pie de gas', 0.6, 1.0, 'CPG', 3200, 'caldera'],
  ['conducto_evacuacion_gas', 'gas', 'hidraulica', 'Conducto de evacuación de humos (concéntrico)', 0.15, 0.6, 'CEH', 120, 'extractor_eolico'],
  ['rejilla_ventilacion_gas', 'gas', 'estructura', 'Rejilla de ventilación inferior / superior (gas)', 0.3, 0.1, 'RVG', 25, 'rejilla_extraccion'],
  ['deposito_glp', 'gas', 'hidraulica', 'Depósito de GLP (propano)', 1.8, 0.8, 'GLP', 1900, 'deposito_agua'],
  ['bombona_gas', 'gas', 'hidraulica', 'Bombona de butano / propano', 0.35, 0.35, 'BOM', 28, 'deposito_agua'],
  ['manometro_gas', 'gas', 'hidraulica', 'Manómetro de gas', 0.1, 0.1, 'MGA', 20, 'manometro'],
  ['valvula_exceso_flujo_gas', 'gas', 'hidraulica', 'Válvula de exceso de flujo', 0.1, 0.1, 'VEF', 38, 'valvula_retencion'],
  ['tubo_flexible_gas', 'gas', 'hidraulica', 'Tubo flexible de gas con fecha de caducidad', 0.5, 0.06, 'TFG', 14, 'tuberia_refrigerante'],
  ['grupo_regulacion_gas', 'gas', 'hidraulica', 'Conjunto de regulación y medida (ERM)', 0.5, 0.35, 'ERM', 980, 'contador_agua'],

  // ── Agua sanitaria (fontanería) ──
  ['contador_divisionario', 'fontaneria', 'hidraulica', 'Contador divisionario de vivienda', 0.2, 0.2, 'CDV', 70, 'contador_agua'],
  ['llave_paso_general', 'fontaneria', 'hidraulica', 'Llave de paso general', 0.12, 0.12, 'LPG', 20, 'valvula_esfera'],
  ['llave_paso_estancia', 'fontaneria', 'hidraulica', 'Llave de paso de estancia (cocina, baño)', 0.1, 0.1, 'LPE', 12, 'valvula_esfera'],
  ['llave_escuadra', 'fontaneria', 'hidraulica', 'Llave de escuadra (aparato sanitario)', 0.08, 0.08, 'LES', 7, 'valvula_esfera'],
  ['reductor_presion_agua', 'fontaneria', 'hidraulica', 'Reductor de presión de agua', 0.15, 0.2, 'RPA', 85, 'valvula_seguridad_hidr'],
  ['filtro_autolimpiante', 'fontaneria', 'hidraulica', 'Filtro autolimpiante de entrada', 0.15, 0.3, 'FAL', 150, 'filtro_agua'],
  ['grupo_presion_variador', 'fontaneria', 'hidraulica', 'Grupo de presión con variador de frecuencia', 0.9, 0.6, 'GPV', 2900, 'grupo_presion'],
  ['deposito_acumulador_agua', 'fontaneria', 'hidraulica', 'Depósito acumulador de agua (aljibe)', 1.2, 1.0, 'ALJ', 780, 'deposito_agua'],
  ['hidroacumulador', 'fontaneria', 'hidraulica', 'Hidroacumulador / vaso de presión', 0.35, 0.8, 'HAC', 190, 'vaso_expansion'],
  ['presostato_agua', 'fontaneria', 'electrico', 'Presostato de agua', 0.1, 0.1, 'PRA', 35, 'presostato'],
  ['valvula_flotador', 'fontaneria', 'hidraulica', 'Válvula de flotador', 0.15, 0.15, 'VFL', 30, 'valvula_zona'],
  ['bateria_contadores', 'fontaneria', 'hidraulica', 'Batería de contadores', 0.9, 0.4, 'BCT', 520, 'contador_agua'],
  ['calentador_electrico_instantaneo', 'fontaneria', 'hidraulica', 'Calentador eléctrico instantáneo', 0.2, 0.35, 'CEI', 160, 'termo_electrico'],
  ['termo_electrico_80', 'fontaneria', 'hidraulica', 'Termo eléctrico 80 litros', 0.45, 0.8, 'T80', 210, 'termo_electrico'],
  ['termo_electrico_150', 'fontaneria', 'hidraulica', 'Termo eléctrico 150 litros', 0.5, 1.1, 'T15', 320, 'termo_electrico'],
  ['bomba_retorno_acs', 'fontaneria', 'hidraulica', 'Bomba de retorno de ACS', 0.15, 0.15, 'BRA', 160, 'bomba_recirculacion'],
  ['valvula_antilegionela', 'fontaneria', 'hidraulica', 'Válvula de equilibrado térmico de retorno (antilegionela)', 0.1, 0.12, 'VAL', 65, 'valvula_termostatica'],
  ['lavadora_toma', 'fontaneria', 'hidraulica', 'Toma de lavadora / lavavajillas', 0.15, 0.15, 'LAV', 25, 'desague'],
  ['lavabo_pedestal', 'fontaneria', 'hidraulica', 'Lavabo con pedestal', 0.55, 0.45, 'LVP', 180, 'desague'],
  ['inodoro_cisterna', 'fontaneria', 'hidraulica', 'Inodoro con cisterna', 0.4, 0.7, 'WCI', 240, 'desague'],
  ['fregadero_doble', 'fontaneria', 'hidraulica', 'Fregadero de dos senos', 1.2, 0.5, 'FRD', 260, 'desague'],
  ['ducha_columna', 'fontaneria', 'hidraulica', 'Ducha con columna termostática', 0.9, 0.9, 'DCT', 320, 'desague'],
  ['grifo_exterior', 'fontaneria', 'hidraulica', 'Grifo exterior / de jardín', 0.1, 0.1, 'GEX', 18, 'desague'],
  ['contador_riego', 'fontaneria', 'hidraulica', 'Contador de riego con válvula', 0.2, 0.2, 'CRI', 90, 'contador_agua'],
  ['anti_golpe_ariete', 'fontaneria', 'hidraulica', 'Antiariete (amortiguador de golpe)', 0.08, 0.15, 'AAR', 24, 'vaso_expansion'],
];

// Equipos de otros menús que también se enseñan dentro de cada uno de estos.
export const RELACIONADOS = {
  aerotermia: 'aerotermia bomba_calor_acs deposito_inercia intercambiador_placas vaso_expansion bomba_circuladora valvula_3_vias valvula_seguridad_hidr manometro termometro_hidr purgador_aire separador_aire filtro_y valvula_esfera valvula_retencion valvula_equilibrado contador_energia sonda_agua caudalimetro colector_suelo_radiante fancoil radiador_aluminio cronotermostato termostato_zona acumulador_acs bomba_doble manguito_flexible termostato_ambiente contador_energia',
  solar_termica: 'captador_solar_termico interacumulador_solar acumulador_solar grupo_hidraulico_solar vaso_expansion_sanitario valvula_mezcladora valvula_seguridad_acs antirretorno_acs contador_acs vaso_expansion bomba_circuladora valvula_3_vias intercambiador_placas purgador_aire manometro termometro_hidr valvula_esfera valvula_retencion acumulador_acs termo_electrico bomba_recirculacion caudalimetro valvula_termostatica sonda_agua filtro_agua manguito_flexible',
  uta: 'uvt recuperador bateria_calor bateria_frio filtro_bolsas filtro_aire compuerta_motorizada humidificador regulador_caudal_vav sensor_caudal_aire detector_humo_conducto toma_aire_exterior ventilador_centrifugo ventilador_impulsion ventilador_extraccion compuerta_cortafuego compuerta_regulacion silenciador variador valvula_3_vias bomba_circuladora valvula_equilibrado termometro_hidr sonda_humedad sensor_co2 caja_toma rejilla_impulsion rejilla_retorno difusor_circular difusor_lineal presostato',
  vrf: 'vrf_exterior caja_vrf valvula_expansion_vrf cassette cassette_1via conductos consola_suelo split_pared suelo_techo mando_cable bomba_condensados termostato_ambiente rooftop multisplit_exterior filtro_deshidratador visor_liquido valvula_solenoide detector_gas_refrigerante recuperador sensor_co2 termostato_wifi',
  gas: 'calentador_gas caldera caldera_condensacion quemador salida_humos chimenea detector_co valvula_esfera caldera_gasoil',
  fontaneria: 'contador_agua grupo_presion deposito_agua descalcificador filtro_agua valvula_esfera valvula_retencion electrovalvula_agua bomba_doble bomba_sumergible caudalimetro manguito_flexible acumulador_acs termo_electrico valvula_mezcladora grifo_termostatico lavabo inodoro ducha fregadero banera toma_agua urinario bidet plato_ducha grifo vaso_expansion_sanitario antirretorno_acs bomba_recirculacion manometro valvula_seguridad_acs contador_acs filtro_acs',
};
export const IDS_RELACIONADOS = Object.fromEntries(Object.entries(RELACIONADOS).map(([k, v]) => [k, [...new Set(v.split(' '))]]));

// Equipos que se mudan al menú propio (para que no estén sueltos en Hidráulica / Climatización / Ventilación).
export const MUDANZAS = {
  aerotermia: ['aerotermia', 'bomba_calor_acs'],
  solar_termica: ['captador_solar_termico', 'interacumulador_solar', 'acumulador_solar', 'grupo_hidraulico_solar'],
  uta: ['uvt', 'bateria_frio', 'bateria_calor', 'filtro_bolsas', 'compuerta_motorizada', 'regulador_caudal_vav', 'recuperador'],
  vrf: ['vrf_exterior', 'caja_vrf', 'valvula_expansion_vrf'],
  gas: ['calentador_gas'],
};

export const ELEMENTOS_ENERGIA = ENERGIA.map(([id, apartado, cat, label, w_m, h_m, glyph, precio, cad]) => ({ id, cat, label, w_m, h_m, glyph, precio, cad, apartado, campos: [] }));

// Líneas nuevas de la barra de herramientas (además de las ya existentes).
export const LINEAS_ENERGIA = {
  solar_ida: { label: 'Circuito solar - ida (glicol caliente)', color: '#dc2626', precioM: 24, tuberia: true, nucleo: '#ef4444', funda: '#b45309', alto: 0.1 },
  solar_retorno: { label: 'Circuito solar - retorno (glicol frío)', color: '#2563eb', precioM: 24, tuberia: true, nucleo: '#3b82f6', funda: '#b45309', alto: 0.1 },
  retorno_acs: { label: 'Retorno de recirculación de ACS', color: '#f97316', precioM: 16, tuberia: true, nucleo: '#fb923c', funda: '#1f2937', alto: 0.1 },
};
