// Datos del termostato / controlador de la cámara: marca, modelo y toda la
// configuración que se programa en él (temperaturas, descarche, histéresis, alarmas).
export const CAMPOS_CONTROL_TEMPERATURA = [
  { id: 'marca', etiqueta: 'Marca', tipo: 'texto', ayuda: 'Dixell, Eliwell, Carel, Danfoss...' },
  { id: 'modelo', etiqueta: 'Modelo', tipo: 'texto', ayuda: 'XR60CX, ID Plus 974, IR33...' },
  { id: 'tipo_control', etiqueta: 'Tipo', tipo: 'opcion', opciones: ['Digital', 'Analógico', 'Pantalla táctil', 'Controlador de cuadro (carril DIN)'], porDefecto: 'Digital' },
  { id: 'consigna_c', etiqueta: 'Temperatura de consigna (°C)', tipo: 'numero', porDefecto: 2 },
  { id: 'temp_min_c', etiqueta: 'Temperatura mínima ajustable (°C)', tipo: 'numero', porDefecto: -2 },
  { id: 'temp_max_c', etiqueta: 'Temperatura máxima ajustable (°C)', tipo: 'numero', porDefecto: 8 },
  { id: 'histeresis_k', etiqueta: 'Histéresis / diferencial (K)', tipo: 'numero', porDefecto: 2 },
  { id: 'retardo_arranque_min', etiqueta: 'Retardo de arranque del compresor (min)', tipo: 'numero', porDefecto: 3 },
  { id: 'tipo_descarche', etiqueta: 'Tipo de descarche', tipo: 'opcion', opciones: ['Natural (parada de compresor)', 'Eléctrico (resistencias)', 'Gas caliente', 'Agua'], porDefecto: 'Eléctrico (resistencias)' },
  { id: 'descarche_cada_h', etiqueta: 'Descarche cada (horas)', tipo: 'numero', porDefecto: 6 },
  { id: 'descarche_duracion_min', etiqueta: 'Duración máxima del descarche (min)', tipo: 'numero', porDefecto: 30 },
  { id: 'descarche_fin_c', etiqueta: 'Fin de descarche por temperatura (°C)', tipo: 'numero', porDefecto: 8 },
  { id: 'goteo_min', etiqueta: 'Tiempo de goteo (min)', tipo: 'numero', porDefecto: 2 },
  { id: 'retardo_ventilador_min', etiqueta: 'Retardo de ventilador tras descarche (min)', tipo: 'numero', porDefecto: 2 },
  { id: 'alarma_alta_c', etiqueta: 'Alarma de temperatura alta (°C)', tipo: 'numero', porDefecto: 10 },
  { id: 'alarma_baja_c', etiqueta: 'Alarma de temperatura baja (°C)', tipo: 'numero', porDefecto: -4 },
  { id: 'alarma_retardo_min', etiqueta: 'Retardo de alarma (min)', tipo: 'numero', porDefecto: 30 },
  { id: 'sondas', etiqueta: 'Sondas que usa', tipo: 'opcion', opciones: ['Ambiente', 'Ambiente + desescarche', 'Ambiente + desescarche + condensador', 'Ambiente + producto'], porDefecto: 'Ambiente + desescarche' },
  { id: 'comunicacion', etiqueta: 'Comunicación', tipo: 'opcion', opciones: ['Ninguna', 'RS485 / Modbus', 'WiFi / nube', 'Ethernet'], porDefecto: 'Ninguna' },
  { id: 'tension', etiqueta: 'Alimentación', tipo: 'opcion', opciones: ['230 V monofásica', '24 V', '12 V'], porDefecto: '230 V monofásica' },
];

/** Avisos de coherencia de la configuración (para mostrarlos junto a los datos). */
export function avisosControl(d = {}) {
  const n = (x) => (x === '' || x == null ? null : Number(x));
  const out = [];
  const mn = n(d.temp_min_c), mx = n(d.temp_max_c), c = n(d.consigna_c), h = n(d.histeresis_k);
  if (mn != null && mx != null && mn >= mx) out.push('La temperatura mínima debe ser menor que la máxima.');
  if (c != null && mn != null && c < mn) out.push('La consigna está por debajo del mínimo ajustable.');
  if (c != null && mx != null && c > mx) out.push('La consigna está por encima del máximo ajustable.');
  if (h != null && h <= 0) out.push('La histéresis tiene que ser mayor que 0.');
  const ah = n(d.alarma_alta_c), ab = n(d.alarma_baja_c);
  if (ah != null && c != null && ah <= c) out.push('La alarma alta debe estar por encima de la consigna.');
  if (ab != null && c != null && ab >= c) out.push('La alarma baja debe estar por debajo de la consigna.');
  return out;
}
