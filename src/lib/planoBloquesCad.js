// Dibujo CAD de cada equipo del catálogo, en primitivas normalizadas (la caja va de -1 a 1 en x e y):
// L línea, R rectángulo, C círculo (radio relativo al lado menor), A arco (grados), T texto.
// Sirve para los bloques EQ-<ID> del DXF de CADCraft y de cualquier otro programa CAD.
import { SIMBOLOS_EXTRA } from './planoSimbolosExtra.js';

const L = (...a) => ['L', ...a]; const R = (...a) => ['R', ...a]; const C = (...a) => ['C', ...a]; const A = (...a) => ['A', ...a]; const T = (...a) => ['T', ...a];
const caja = () => R(-1, -1, 1, 1);
const aspas = (cx, cy, r, n = 4, giro = 0) => Array.from({ length: n }, (_, i) => {
  const a = ((giro + (360 / n) * i) * Math.PI) / 180; const b = a + 0.9;
  return [L(cx, cy, cx + r * Math.cos(a), cy + r * Math.sin(a)), A(cx, cy, r, (a * 180) / Math.PI, (b * 180) / Math.PI)];
}).flat();
const ventilador = (cx, cy, r) => [C(cx, cy, r), C(cx, cy, r * 0.14), ...aspas(cx, cy, r * 0.9, 4, 20)];
const aletas = (x1, x2, y1, y2, n) => Array.from({ length: n }, (_, i) => { const x = x1 + ((x2 - x1) * (i + 0.5)) / n; return L(x, y1, x, y2); });
const rayas = (x1, x2, y1, y2, n) => Array.from({ length: n }, (_, i) => { const y = y1 + ((y2 - y1) * (i + 0.5)) / n; return L(x1, y, x2, y); });
const serpentin = (x1, x2, y1, y2, n) => { const o = []; for (let i = 0; i < n; i++) { const y = y1 + ((y2 - y1) * i) / (n - 1); o.push(L(x1, y, x2, y)); if (i < n - 1) { const y2b = y1 + ((y2 - y1) * (i + 1)) / (n - 1); o.push(i % 2 ? L(x1, y, x1, y2b) : L(x2, y, x2, y2b)); } } return o; };
const flecha = (x1, y1, x2, y2, s = 0.18) => { const a = Math.atan2(y2 - y1, x2 - x1); const p = (d) => [x2 - s * Math.cos(a + d), y2 - s * Math.sin(a + d)]; return [L(x1, y1, x2, y2), L(x2, y2, ...p(0.45)), L(x2, y2, ...p(-0.45))]; };
const corbata = (x, y, s) => [L(x - s, y + s * 0.7, x - s, y - s * 0.7), L(x + s, y + s * 0.7, x + s, y - s * 0.7), L(x - s, y + s * 0.7, x + s, y - s * 0.7), L(x - s, y - s * 0.7, x + s, y + s * 0.7)];
const tierra = (x, y) => [L(x, y, x, y - 0.4), L(x - 0.5, y - 0.4, x + 0.5, y - 0.4), L(x - 0.32, y - 0.62, x + 0.32, y - 0.62), L(x - 0.14, y - 0.84, x + 0.14, y - 0.84)];
const rejilla = (n) => [caja(), R(-0.78, -0.78, 0.78, 0.78), ...rayas(-0.78, 0.78, -0.78, 0.78, n)];
const bocaCirc = () => [C(0, 0, 0.95), C(0, 0, 0.62), C(0, 0, 0.28), L(-0.95, 0, 0.95, 0), L(0, -0.95, 0, 0.95)];
const modulos = (n, y1, y2) => Array.from({ length: n }, (_, i) => { const x = -0.84 + (1.68 * i) / n; return R(x + 0.02, y1, x + 1.68 / n - 0.02, y2); });
const maquinaFrio = (n) => [caja(), R(-0.95, -0.95, -0.05, 0.95), ...Array.from({ length: n }, (_, i) => C(-0.5, -0.55 + (1.1 * i) / Math.max(1, n - 1), 0.12)), ...aletas(0.05, 0.95, -0.9, 0.9, 7)];
const mueble = (n) => [caja(), R(-0.9, -0.85, 0.9, 0.5), ...rayas(-0.9, 0.9, -0.85, 0.5, n), L(-1, 0.72, 1, 0.72)];

const FAMILIA = {
  // ── Refrigeración ──
  compresor: () => [caja(), C(0, 0, 0.62), C(0, 0, 0.2), L(-0.62, 0, 0.62, 0), L(0, -0.62, 0, 0.62), R(-0.95, -0.95, -0.7, -0.7), R(0.7, 0.7, 0.95, 0.95), T(0, -0.82, 0.2, 'C')],
  condensador: () => [caja(), ...aletas(-0.95, 0.15, -0.9, 0.9, 7), ...ventilador(0.55, 0, 0.4)],
  condensadora_aire: () => [caja(), ...ventilador(-0.45, 0, 0.5), ...ventilador(0.45, 0, 0.5), L(-0.95, -0.55, 0.95, -0.55)],
  condensadora_centrifugo: () => [caja(), C(-0.4, 0, 0.55), C(-0.4, 0, 0.18), ...aspas(-0.4, 0, 0.5, 8), R(0.2, -0.5, 0.9, 0.5), ...aletas(0.2, 0.9, -0.5, 0.5, 5)],
  condensadora_agua: () => [caja(), R(-0.9, -0.75, 0.9, 0.75), ...serpentin(-0.7, 0.7, -0.55, 0.55, 5), L(-1, -0.55, -0.7, -0.55), L(0.7, 0.55, 1, 0.55)],
  condensadora_evaporativa: () => [caja(), L(-0.9, -0.55, 0.9, -0.55), ...ventilador(0, -0.8, 0.12), ...rayas(-0.8, 0.8, -0.5, 0.3, 4), ...serpentin(-0.6, 0.6, 0.35, 0.85, 3)],
  condensadora_seca: () => [caja(), ...ventilador(-0.5, 0, 0.45), ...ventilador(0.5, 0, 0.45), ...aletas(-0.95, 0.95, 0.62, 0.95, 18)],
  evaporador: () => [caja(), ...aletas(-0.95, 0.95, -0.15, 0.95, 12), ...ventilador(-0.5, -0.55, 0.3), ...ventilador(0.5, -0.55, 0.3)],
  grupo_frio: () => [caja(), C(-0.5, -0.35, 0.35), C(-0.5, -0.35, 0.1), R(0.1, -0.7, 0.9, 0.05), ...aletas(0.1, 0.9, -0.7, 0.05, 7), R(-0.9, 0.3, 0.9, 0.85), L(-0.5, 0.3, -0.5, 0.85), L(0, 0.3, 0, 0.85)],
  central_frigorifica: () => [caja(), ...[-0.7, -0.2, 0.3].map((x) => [C(x, -0.4, 0.22), C(x, -0.4, 0.06)]).flat(), R(-0.95, 0.35, 0.95, 0.85), L(-0.95, 0.6, 0.95, 0.6), ...[-0.55, 0, 0.55].map((x) => L(x, 0.35, x, 0.6)), T(0.72, -0.4, 0.3, 'CF')],
  camara_frigorifica: () => [caja(), R(-0.88, -0.88, 0.88, 0.88), L(-0.88, 0.88, -0.45, 0.88), A(-0.88, 0.88, 0.43, 270, 360), L(-0.45, 0.45, -0.45, 0.88), ...Array.from({ length: 6 }, (_, i) => L(-1 + (i * 0.4), -1, -0.8 + (i * 0.4), -0.88)), T(0.1, -0.1, 0.3, 'CAMARA')],
  ventilador: () => ventilador(0, 0, 0.95),
  valvula_expansion: () => [...corbata(0, 0, 0.45), L(-1, 0, -0.45, 0), L(0.45, 0, 1, 0), L(0, 0, 0, 0.7), C(0, 0.82, 0.12), L(0, -0.5, 0, -0.9)],
  tuberia_refrigerante: () => [L(-1, 0, 1, 0), L(-1, 0.3, 1, 0.3), L(-1, -0.3, 1, -0.3), ...flecha(-0.6, 0, 0.6, 0, 0.3)],
  deshumidificador: () => [caja(), ...ventilador(0.45, 0, 0.42), L(-0.9, -0.4, -0.2, -0.4), A(-0.55, 0.15, 0.3, 200, 340), L(-0.85, 0.15, -0.55, 0.65), L(-0.25, 0.15, -0.55, 0.65)],
  vitrina: () => [caja(), R(-0.92, -0.8, 0.92, 0.55), ...rayas(-0.92, 0.92, -0.8, 0.55, 3), L(-1, 0.75, 1, 0.75)],
  mural: () => [caja(), R(-0.95, -0.8, 0.95, 0.7), ...rayas(-0.95, 0.95, -0.8, 0.7, 5), ...aletas(-0.95, 0.95, 0.8, 0.95, 20)],
  arcon: () => [caja(), R(-0.9, -0.7, 0.9, 0.7), L(-0.9, -0.2, 0.9, -0.2), L(0.7, -0.7, 0.7, 0.7), T(-0.1, 0.25, 0.4, '-18')],
  abatidor: () => [caja(), R(-0.82, -0.82, 0.82, 0.82), ...rayas(-0.82, 0.82, -0.82, 0.82, 4), ...ventilador(0, 0.7, 0.18)],
  botellero: () => [caja(), ...Array.from({ length: 5 }, (_, i) => C(-0.72 + i * 0.36, -0.35, 0.16)), ...Array.from({ length: 5 }, (_, i) => C(-0.72 + i * 0.36, 0.3, 0.16))],
  recibidor: () => [R(-0.6, -0.9, 0.6, 0.9), A(0, 0.9, 0.6, 180, 360), A(0, -0.9, 0.6, 0, 180), L(-1, 0.5, -0.6, 0.5), L(0.6, -0.5, 1, -0.5), T(0, 0, 0.35, 'R')],
  separador_aceite: () => [R(-0.55, -0.85, 0.55, 0.85), L(-0.55, 0.3, 0.55, 0.3), L(-1, -0.5, -0.55, -0.5), L(0.55, -0.5, 1, -0.5), L(0, 0.85, 0, 1), T(0, -0.1, 0.35, 'SA')],
  filtro_deshidratador: () => [R(-0.6, -0.5, 0.6, 0.5), L(-1, 0, -0.6, 0, ), L(0.6, 0, 1, 0), L(-0.6, -0.5, 0.6, 0.5)],
  visor_liquido: () => [C(0, 0, 0.9), C(0, 0, 0.5), L(-1, 0, -0.9, 0), L(0.9, 0, 1, 0), L(-0.35, -0.35, 0.35, 0.35)],
  valvula_solenoide: () => [...corbata(0, 0.2, 0.45), L(-1, 0.2, -0.45, 0.2), L(0.45, 0.2, 1, 0.2), L(0, -0.15, 0, -0.45), R(-0.35, -0.9, 0.35, -0.45), L(-0.2, -0.67, 0.2, -0.67)],
  bomba_condensados_ref: () => [R(-1, -0.7, 0.2, 0.7), C(0.55, 0, 0.55), L(0.55, 0.55, 1, 0.55), L(0.2, -0.2, 0.55, -0.55)],
  presostato: () => [C(0, 0.2, 0.7), L(0, 0.2, 0.3, 0.55), L(0, -0.5, 0, -0.95), L(-0.2, -0.95, 0.2, -0.95), T(0, 0.2, 0.25, 'P')],
  control_temperatura: () => [caja(), R(-0.7, 0.05, 0.7, 0.75), T(0, 0.4, 0.35, '-18'), C(-0.4, -0.5, 0.18), C(0.4, -0.5, 0.18)],
  // ── Clima ──
  exterior_clima: () => [caja(), ...ventilador(0.45, 0, 0.45), ...aletas(-0.95, -0.1, -0.9, 0.9, 6)],
  cassette: () => [caja(), R(-0.72, -0.72, 0.72, 0.72), C(0, 0, 0.3), ...aspas(0, 0, 0.28, 4), L(-0.72, -0.9, 0.72, -0.9), L(-0.72, 0.9, 0.72, 0.9), L(-0.9, -0.72, -0.9, 0.72), L(0.9, -0.72, 0.9, 0.72)],
  conductos: () => [caja(), ...flecha(-0.8, 0, 0.75, 0, 0.3), ...rayas(-0.55, 0.3, -0.7, 0.7, 3), ...rayas(-0.55, 0.3, -0.7, 0.7, 1).map(() => L(0.35, -0.7, 0.35, 0.7))],
  consola_suelo: () => [caja(), ...aletas(-0.9, 0.9, -0.7, 0.7, 14), L(-1, 0.1, 1, 0.1)],
  split_pared: () => [caja(), L(-0.95, 0.3, 0.95, 0.3), ...aletas(-0.9, 0.9, 0.3, 0.9, 16), C(0.75, -0.35, 0.12)],
  fancoil: () => [caja(), ...ventilador(-0.4, 0, 0.65), ...serpentin(0.15, 0.9, -0.7, 0.7, 4)],
  bomba_condensados: () => [R(-1, -0.7, 0.2, 0.7), C(0.55, 0, 0.55), L(0.55, 0.55, 1, 0.55), L(0.2, -0.2, 0.55, -0.55)],
  recuperador: () => [caja(), L(-1, -0.5, 1, -0.5), L(-1, 0.5, 1, 0.5), L(-0.7, -0.9, 0.7, 0.9), L(0.7, -0.9, -0.7, 0.9), ...flecha(-0.95, -0.72, -0.55, -0.72, 0.15), ...flecha(0.95, 0.72, 0.55, 0.72, 0.15)],
  // ── Ventilación ──
  rejilla_impulsion: () => [...rejilla(5), ...flecha(0, -0.2, 0, 0.5, 0.2)],
  rejilla_retorno: () => rejilla(5),
  rejilla_extraccion: () => [...rejilla(5), L(-0.78, -0.78, 0.78, 0.78), L(0.78, -0.78, -0.78, 0.78)],
  difusor_circular: bocaCirc,
  difusor_lineal: () => [caja(), ...rayas(-0.92, 0.92, -0.7, 0.7, 2).map(() => L(-0.92, 0, 0.92, 0)), R(-0.92, -0.55, 0.92, 0.55)],
  boca_impulsion: () => [C(0, 0, 0.95), C(0, 0, 0.55), ...flecha(0, 0.1, 0, 0.5, 0.15)],
  boca_retorno: () => [C(0, 0, 0.95), C(0, 0, 0.55), L(-0.4, -0.4, 0.4, 0.4), L(0.4, -0.4, -0.4, 0.4)],
  ventilador_extraccion: () => [caja(), ...ventilador(0, 0, 0.8), L(0, 0.8, 0, 1)],
  ventilador_impulsion: () => [caja(), ...ventilador(0, 0, 0.8)],
  uvt: () => [caja(), ...ventilador(-0.55, 0, 0.35), ...ventilador(0.55, 0, 0.35), R(-0.2, -0.8, 0.2, 0.8), ...aletas(-0.2, 0.2, -0.8, 0.8, 4)],
  compuerta_cortafuego: () => [caja(), ...Array.from({ length: 4 }, (_, i) => L(-0.8, -0.75 + i * 0.5, 0.8, -0.45 + i * 0.5)), T(0, 0, 0.3, 'EI')],
  silenciador: () => [caja(), ...[-0.6, -0.2, 0.2, 0.6].map((x) => R(x - 0.08, -0.85, x + 0.08, 0.85)), ...flecha(-0.95, 0, -0.75, 0, 0.1)],
  caja_toma: () => [caja(), C(0, 0, 0.55), L(-1, 0, -0.55, 0), L(0.55, 0, 1, 0)],
  extractor_eolico: () => [C(0, 0, 0.95), C(0, 0, 0.2), ...Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return A(0.45 * Math.cos(a), 0.45 * Math.sin(a), 0.45, (a * 180) / Math.PI + 180, (a * 180) / Math.PI + 300); })],
  // ── Electricidad (esquema IEC) ──
  cuadro_electrico: () => [caja(), R(-0.9, -0.8, 0.9, 0.8), ...modulos(8, 0.1, 0.65), ...modulos(8, -0.65, -0.1), T(0, 0, 0.25, 'CGMP')],
  magnetotermico: () => [L(-1, 0, -0.45, 0), C(-0.45, 0, 0.07), L(-0.45, 0, 0.5, 0.7), L(0.5, 0, 1, 0), L(0.5, -0.5, 0.5, 0.5), R(0, 0.1, 0.8, 0.9)],
  diferencial: () => [L(-1, 0, -0.45, 0), L(-0.45, 0, 0.5, 0.7), L(0.5, 0, 1, 0), C(0, -0.55, 0.3), T(0, -0.55, 0.35, 'I')],
  contactor: () => [L(-1, 0, -0.4, 0), L(-0.4, 0, 0.4, 0.7), L(0.4, 0, 1, 0), R(-0.7, -0.9, 0.7, -0.4), L(-0.7, -0.65, -1, -0.65)],
  guardamotor: () => [L(-1, 0, -0.4, 0), L(-0.4, 0, 0.4, 0.7), L(0.4, 0, 1, 0), C(0, -0.6, 0.35), T(0, -0.6, 0.3, 'M')],
  variador: () => [caja(), L(-0.9, -0.9, 0.9, 0.9), T(-0.45, 0.5, 0.35, '~'), T(0.5, -0.5, 0.35, '=')],
  automata: () => [caja(), R(-0.8, -0.7, 0.8, 0.7), ...Array.from({ length: 6 }, (_, i) => C(-0.65 + i * 0.26, -0.45, 0.08)), ...Array.from({ length: 6 }, (_, i) => C(-0.65 + i * 0.26, 0.45, 0.08)), T(0, 0, 0.3, 'PLC')],
  cableado: () => [L(-1, 0, 1, 0), L(-0.4, -0.4, -0.2, 0.4), L(0, -0.4, 0.2, 0.4)],
  toma_corriente: () => [C(0, 0, 0.9), L(-0.9, 0, 0.9, 0), L(0, 0, 0, -0.9)],
  interruptor: () => [C(-0.45, 0, 0.12), L(-0.45, 0, 0.55, 0.7), L(-1, 0, -0.57, 0), L(0.55, 0, 1, 0), L(0.35, 0.85, 0.75, 0.85)],
  luminaria: () => [caja(), R(-0.9, -0.55, 0.9, 0.55), L(-0.9, 0, 0.9, 0)],
  puesta_tierra: () => [L(0, 0.9, 0, 0.2), ...tierra(0, 0.2)],
  // ── Seguridad ──
  valvula_seguridad: () => [...corbata(0, 0.3, 0.4), L(-1, 0.3, -0.4, 0.3), L(0.4, 0.3, 1, 0.3), L(0, 0.3, 0, -0.1), L(-0.35, -0.2, 0.35, -0.3), L(-0.35, -0.5, 0.35, -0.4), L(-0.35, -0.6, 0.35, -0.7), L(0, -0.7, 0, -0.95)],
  detector_fugas: () => [C(0, 0, 0.9), A(0, 0, 0.5, 20, 160), A(0, 0, 0.5, 200, 340), T(0, 0, 0.35, 'F')],
  alarma_camara: () => [A(0, 0.2, 0.8, 0, 180), L(-0.8, 0.2, 0.8, 0.2), L(-0.9, 0.2, -0.9, 0.05), L(0.9, 0.2, 0.9, 0.05), C(0, -0.5, 0.15), L(-0.9, 0.05, 0.9, 0.05)],
  pulsador_emergencia: () => [C(0, 0, 0.95), C(0, 0, 0.55), C(0, 0, 0.2)],
  paro_emergencia: () => [C(0, 0, 0.95), C(0, 0, 0.6), R(-0.28, -0.28, 0.28, 0.28)],
  extraccion_emergencia: () => [caja(), ...ventilador(0, 0, 0.8), T(0, 0.9, 0.18, 'EM')],
  extintor: () => [R(-0.4, -0.7, 0.4, 0.9), A(0, 0.9, 0.4, 0, 180), L(-0.15, 1, 0.15, 1), L(0.15, 1, 0.55, 0.8), L(0.4, 0.2, 0.9, -0.6), L(-0.4, -0.15, 0.4, -0.15)],
  detector_humo: () => [C(0, 0, 0.9), C(0, 0, 0.55), ...[[-0.2, 0.1], [0.15, 0.25], [0.05, -0.2]].map(([x, y]) => C(x, y, 0.05))],
  luz_emergencia: () => [caja(), R(-0.8, -0.5, 0.8, 0.5), ...flecha(-0.5, 0, 0.5, 0, 0.35)],
  senalizacion: () => [L(0, 0.9, -0.9, -0.8), L(0, 0.9, 0.9, -0.8), L(-0.9, -0.8, 0.9, -0.8), T(0, -0.25, 0.7, '!')],
  // ── Solar ──
  panel_solar: () => [caja(), R(-0.88, -0.9, 0.88, 0.9), ...aletas(-0.88, 0.88, -0.9, 0.9, 6), ...rayas(-0.88, 0.88, -0.9, 0.9, 10)],
  inversor_solar: () => [caja(), R(-0.85, 0.1, 0.0, 0.8), T(-0.45, 0.45, 0.3, '~/='), ...aletas(-0.8, 0.9, -0.8, -0.1, 9), C(0.5, 0.45, 0.14)],
  bateria_solar: () => [caja(), ...[-0.6, -0.2, 0.2, 0.6].map((x) => [R(x - 0.15, -0.5, x + 0.15, 0.5), L(x - 0.15, 0.15, x + 0.15, 0.15)]).flat(), T(-0.85, 0.75, 0.2, '+'), T(0.85, 0.75, 0.2, '-')],
  cuadro_solar: () => [caja(), R(-0.88, -0.78, 0.88, 0.78), ...[-0.55, 0, 0.55].map((x) => [L(x, 0.7, x, 0.3), L(x, 0.3, x + 0.25, -0.2), L(x, -0.2, x, -0.7)]).flat()],
  contador_bidireccional: () => [caja(), C(0, 0, 0.7), ...flecha(-0.4, 0.3, 0.4, 0.3, 0.15), ...flecha(0.4, -0.3, -0.4, -0.3, 0.15)],
  // ── Estructura ──
  pilar: () => [caja(), L(-1, -1, 1, 1), L(-1, 1, 1, -1)],
  puerta: () => [L(-1, 0.4, 1, 0.4), L(-1, -0.4, 1, -0.4), L(-1, 0.4, -1, -0.4), L(1, 0.4, 1, -0.4), A(-0.9, 0.4, 1.8, 270, 360)],
  desague: () => [C(0, 0, 0.95), L(-0.7, -0.7, 0.7, 0.7), L(0.7, -0.7, -0.7, 0.7), L(-0.95, 0, 0.95, 0), L(0, -0.95, 0, 0.95)],
};
FAMILIA.ventana = () => [caja(), L(-1, 0.33, 1, 0.33), L(-1, -0.33, 1, -0.33)];
FAMILIA.puerta = () => [R(-1, 0.55, 1, 1), L(-0.95, 0.55, -0.95, -1), A(-0.95, 0.55, 1.9, 270, 360)];

const extras = new Map(SIMBOLOS_EXTRA.map((s) => [s[0], s[7]]));

/** Primitivas del bloque CAD de un equipo: del catálogo extra, de su familia o, si no hay, la caja con su sigla. */
export function primitivasBloque(def) {
  const e = extras.get(def.id) || (def.cad && !FAMILIA[def.id] ? extras.get(def.cad) : null);
  if (e) return e;
  const f = FAMILIA[def.id] || FAMILIA[def.cad];
  const out = f ? f().filter(Boolean) : [];
  const limpias = out.filter((p) => p[0] !== 'T' || String(p[4]).trim());
  if (limpias.length) return limpias;
  return [caja(), L(-1, -1, 1, 1), L(-1, 1, 1, -1), ['T', 0, 0, 0.5, def.glyph || def.label.slice(0, 3).toUpperCase()]];
}

export const TIENE_DIBUJO_CAD = (d) => { const id = typeof d === 'string' ? d : d.id; return extras.has(id) || Boolean(FAMILIA[id]) || Boolean(d.cad && (FAMILIA[d.cad] || extras.has(d.cad))); };
