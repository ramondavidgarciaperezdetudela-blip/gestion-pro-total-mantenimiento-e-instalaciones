// Tamaño del desagüe de cada aparato y sumidero (CTE DB-HS 5: unidades de desagüe y diámetro mínimo del ramal).
export const DIAMETROS_DESAGUE = ['16', '25', '32', '40', '50', '63', '75', '90', '110', '125', '160'];
// id -> [diámetro mm, unidades de desagüe UD]
export const DESAGUE_POR_EQUIPO = {
  lavabo: [40, 1], inodoro: [110, 4], ducha: [50, 2], fregadero: [40, 3], banera: [40, 3], urinario: [40, 2], bidet: [40, 2], plato_ducha: [50, 2],
  sumidero_sifonico: [50, 3], separador_grasas: [75, 0], bomba_achique: [40, 0], canaleta: [75, 3], desague_suelo_camara: [50, 3], desague: [50, 3],
  sifon: [40, 0], sifon_botella: [40, 0], arqueta: [110, 0], bajante: [110, 0], colector_horizontal: [110, 0], valvula_antirretorno_desague: [50, 0],
  bomba_condensados: [16, 0], bomba_condensados_ref: [16, 0],
};

export function camposDesague(id) {
  const [d, ud] = DESAGUE_POR_EQUIPO[id] || [50, 0];
  return [
    { id: 'diametro_desague_mm', etiqueta: 'Diámetro del desagüe (mm)', tipo: 'opcion', opciones: DIAMETROS_DESAGUE, porDefecto: String(d), ayuda: 'Ramal de evacuación del aparato' },
    { id: 'uds_desague', etiqueta: 'Unidades de desagüe (UD)', tipo: 'numero', porDefecto: ud, ayuda: 'Para dimensionar colectores y bajantes' },
    { id: 'pendiente_pct', etiqueta: 'Pendiente (%)', tipo: 'numero', porDefecto: 2 },
    { id: 'material_desague', etiqueta: 'Material', tipo: 'opcion', opciones: ['PVC', 'PP (polipropileno)', 'PE (polietileno)', 'Fundición', 'Acero inoxidable'], porDefecto: 'PVC' },
    { id: 'sifon', etiqueta: 'Sifón', tipo: 'opcion', opciones: ['Sí', 'No'], porDefecto: 'Sí' },
  ];
}

export function aplicarCamposDesagues(elementos) {
  elementos.forEach((e) => { if (DESAGUE_POR_EQUIPO[e.id]) e.campos = [...(e.campos || []).filter((c) => !/desague|pendiente_pct/.test(c.id)), ...camposDesague(e.id)]; });
}

/** Texto corto para ver el tamaño del desagüe sobre el plano: «Ø110». */
export function etiquetaDesague(tipo, datos = {}) {
  if (!DESAGUE_POR_EQUIPO[tipo]) return '';
  const d = datos.diametro_desague_mm || DESAGUE_POR_EQUIPO[tipo][0];
  return d ? `Ø${d}` : '';
}
