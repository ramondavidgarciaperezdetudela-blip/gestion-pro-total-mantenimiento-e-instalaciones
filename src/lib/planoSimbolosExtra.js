// Símbolos adicionales del catálogo (eléctrico, hidráulica/calefacción, clima, solar), con su dibujo vectorial.
// Coordenadas normalizadas: la caja del símbolo va de -1 a 1 en x e y (se escala al ancho y alto del elemento);
// los radios son relativos al lado menor. Primitivas: L línea, R rectángulo, C círculo, A arco (grados), T texto.
// De aquí salen los bloques de CADCraft (scripts/gen-cadcraft-simbolos.mjs), los iconos del menú y las fichas del catálogo.
const L = (...a) => ['L', ...a]; const R = (...a) => ['R', ...a]; const C = (...a) => ['C', ...a]; const A = (...a) => ['A', ...a]; const T = (...a) => ['T', ...a];
const caja = [R(-1, -1, 1, 1)];
const tri = (x, y, s, dir = 1) => [L(x, y + s, x, y - s), L(x, y + s, x + dir * s * 1.6, y), L(x, y - s, x + dir * s * 1.6, y)];
const corbata = (x, y, s) => [L(x - s, y + s * 0.7, x - s, y - s * 0.7), L(x + s, y + s * 0.7, x + s, y - s * 0.7), L(x - s, y + s * 0.7, x + s, y - s * 0.7), L(x - s, y - s * 0.7, x + s, y + s * 0.7)];
const zig = (x1, x2, y, n, amp) => { const out = []; const d = (x2 - x1) / (n * 2); let px = x1; let py = y; for (let i = 0; i < n * 2; i++) { const nx = x1 + d * (i + 1); const ny = i % 2 === 0 ? y + amp : y - amp; out.push(L(px, py, nx, ny)); px = nx; py = ny; } out.push(L(px, py, x2, y)); return out; };
const tierra = (x, y) => [L(x, y, x, y - 0.4), L(x - 0.5, y - 0.4, x + 0.5, y - 0.4), L(x - 0.32, y - 0.62, x + 0.32, y - 0.62), L(x - 0.14, y - 0.84, x + 0.14, y - 0.84)];

// [id, categoría, nombre, ancho m, alto m, glifo, precio €, dibujo]
export const SIMBOLOS_EXTRA = [
  // ── Electricidad / aparamenta ──
  ['fusible', 'electrico', 'Fusible / portafusibles', 0.2, 0.1, 'FU', 6, [L(-1, 0, 1, 0), R(-0.55, -0.45, 0.55, 0.45)]],
  ['seccionador', 'electrico', 'Seccionador', 0.2, 0.2, 'SC', 40, [L(-1, 0, -0.45, 0), C(-0.45, 0, 0.07), L(-0.45, 0, 0.5, 0.7), L(0.5, 0, 1, 0), L(0.5, -0.5, 0.5, 0.5)]],
  ['interruptor_seccionador', 'electrico', 'Interruptor-seccionador', 0.2, 0.2, 'IS', 55, [L(-1, 0, -0.45, 0), L(-0.45, 0, 0.5, 0.7), L(0.5, 0, 1, 0), R(-0.62, -0.32, -0.28, 0.32), L(0.5, -0.5, 0.5, 0.5)]],
  ['spd_transitorias', 'electrico', 'Protector sobretensiones transitorias (SPD)', 0.2, 0.3, 'SPD', 95, [L(0, 1, 0, 0.7), R(-0.45, -0.7, 0.45, 0.7), L(0.2, 0.5, -0.2, 0.05), L(-0.2, 0.05, 0.2, 0.05), L(0.2, 0.05, -0.2, -0.5), L(0, -0.7, 0, -0.85), ...tierra(0, -0.85)]],
  ['rele_sobretension', 'electrico', 'Protector sobretensiones permanentes (relé)', 0.2, 0.2, 'U>', 70, [R(-0.85, -0.7, 0.85, 0.7), L(-1, 0.3, -0.85, 0.3), L(-1, -0.3, -0.85, -0.3), L(0.85, 0, 1, 0), T(-0.5, -0.25, 0.5, 'U>')]],
  ['contador_kwh', 'electrico', 'Contador de energía', 0.2, 0.2, 'kWh', 60, [C(0, 0, 0.85), L(-1, 0, -0.85, 0), L(0.85, 0, 1, 0), T(-0.55, -0.2, 0.4, 'kWh')]],
  ['transformador', 'electrico', 'Transformador', 0.4, 0.3, 'TR', 600, [C(-0.3, 0, 0.7), C(0.3, 0, 0.7), L(-1, 0, -0.55, 0), L(0.55, 0, 1, 0)]],
  ['motor_trifasico', 'electrico', 'Motor trifásico', 0.3, 0.3, 'M3', 350, [C(0, 0, 0.9), T(-0.3, 0, 0.6, 'M'), T(-0.35, -0.55, 0.3, '3~')]],
  ['motor_monofasico', 'electrico', 'Motor monofásico', 0.3, 0.3, 'M1', 220, [C(0, 0, 0.9), T(-0.3, 0, 0.6, 'M'), T(-0.35, -0.55, 0.3, '1~')]],
  ['pulsador', 'electrico', 'Pulsador', 0.2, 0.2, 'PB', 8, [L(-1, -0.4, -0.45, -0.4), C(-0.45, -0.4, 0.06), L(-0.45, -0.4, 0.35, 0.1), L(0.4, -0.4, 1, -0.4), L(0, 0.9, 0, 0.35), L(-0.35, 0.9, 0.35, 0.9)]],
  ['conmutador', 'electrico', 'Conmutador', 0.2, 0.2, 'CM', 9, [L(-1, 0, -0.4, 0), L(-0.4, 0, 0.45, 0.55), L(0.55, 0.55, 1, 0.55), L(0.55, -0.55, 1, -0.55), C(0.5, 0.55, 0.06), C(0.5, -0.55, 0.06)]],
  ['lampara', 'electrico', 'Punto de luz', 0.2, 0.2, 'PL', 12, [C(0, 0, 0.85), L(-0.6, -0.6, 0.6, 0.6), L(-0.6, 0.6, 0.6, -0.6)]],
  ['enchufe_schuko', 'electrico', 'Base de enchufe 16 A (schuko)', 0.2, 0.2, 'EN', 6, [A(0, 0, 0.8, 0, 180), L(-0.8, 0, 0.8, 0), L(0, 0, 0, -0.8), L(-0.5, -0.2, -0.5, -0.8), L(0.5, -0.2, 0.5, -0.8)]],
  ['caja_registro', 'electrico', 'Caja de registro', 0.15, 0.15, 'CR', 3, [...caja, L(-1, -1, 1, 1), L(-1, 1, 1, -1)]],
  ['bandeja_portacables', 'electrico', 'Bandeja portacables', 1, 0.2, 'BP', 25, [R(-1, -0.7, 1, 0.7), L(-0.6, -0.7, -0.6, 0.7), L(-0.2, -0.7, -0.2, 0.7), L(0.2, -0.7, 0.2, 0.7), L(0.6, -0.7, 0.6, 0.7)]],
  ['cuadro_secundario', 'electrico', 'Cuadro secundario / subcuadro', 0.6, 0.3, 'CS', 450, [R(-1, -0.8, 1, 0.8), R(-0.85, -0.6, 0.85, 0.6), T(-0.45, -0.25, 0.5, 'SC')]],
  ['regleta_bornas', 'electrico', 'Regleta de bornas', 0.4, 0.1, 'BR', 10, [R(-1, -0.7, 1, 0.7), L(-0.6, -0.7, -0.6, 0.7), L(-0.2, -0.7, -0.2, 0.7), L(0.2, -0.7, 0.2, 0.7), L(0.6, -0.7, 0.6, 0.7)]],
  ['pica_tierra', 'electrico', 'Pica de puesta a tierra', 0.2, 0.4, 'PT', 20, [L(0, 1, 0, -0.2), L(-0.8, -0.2, 0.8, -0.2), L(-0.5, -0.5, 0.5, -0.5), L(-0.2, -0.8, 0.2, -0.8)]],
  ['rele_termico', 'electrico', 'Relé térmico', 0.2, 0.2, 'RT', 30, [R(-0.8, -0.7, 0.8, 0.7), ...zig(-0.6, 0.6, 0, 3, 0.35), L(0, -0.7, 0, -1), L(0, 0.7, 0, 1)]],
  ['temporizador', 'electrico', 'Temporizador / reloj programador', 0.2, 0.2, 'TP', 35, [R(-0.9, -0.9, 0.9, 0.9), C(0, 0, 0.6), L(0, 0, 0, 0.45), L(0, 0, 0.3, -0.15)]],
  ['transformador_intensidad', 'electrico', 'Transformador de intensidad', 0.2, 0.2, 'TI', 45, [C(0, 0, 0.55), L(-1, 0, 1, 0)]],
  ['analizador_red', 'electrico', 'Analizador de red / multímetro', 0.2, 0.15, 'AR', 120, [R(-1, -0.8, 1, 0.8), R(-0.8, -0.2, 0.8, 0.55), T(-0.5, -0.65, 0.35, 'kW')]],
  ['voltimetro', 'electrico', 'Voltímetro', 0.2, 0.2, 'V', 25, [C(0, 0, 0.9), T(-0.3, -0.35, 0.8, 'V')]],
  ['amperimetro', 'electrico', 'Amperímetro', 0.2, 0.2, 'A', 25, [C(0, 0, 0.9), T(-0.3, -0.35, 0.8, 'A')]],
  ['cargador_ve', 'electrico', 'Punto de recarga vehículo eléctrico', 0.3, 0.2, 'EV', 900, [R(-0.55, -1, 0.55, 1), R(-0.35, 0.2, 0.35, 0.8), T(-0.4, -0.35, 0.4, 'EV'), A(0.55, -0.3, 0.45, 270, 90)]],
  ['sai_ups', 'electrico', 'SAI / UPS', 0.4, 0.3, 'UPS', 700, [R(-1, -0.8, 1, 0.8), T(-0.6, -0.3, 0.5, 'UPS'), L(-0.5, -0.65, -0.5, -0.5), L(-0.2, -0.7, -0.2, -0.45), L(0.1, -0.65, 0.1, -0.5)]],
  ['cgp', 'electrico', 'Caja general de protección (CGP)', 0.4, 0.3, 'CGP', 140, [R(-1, -0.8, 1, 0.8), R(-0.7, -0.3, -0.4, 0.3), R(-0.15, -0.3, 0.15, 0.3), R(0.4, -0.3, 0.7, 0.3), L(-0.55, 0.3, -0.55, 0.8), L(0, 0.3, 0, 0.8), L(0.55, 0.3, 0.55, 0.8)]],
  ['sensor_presencia', 'electrico', 'Detector de presencia', 0.2, 0.2, 'PIR', 30, [C(0, 0, 0.5), A(0, 0, 0.8, 30, 150), A(0, 0, 1, 30, 150), A(0, 0, 0.8, 210, 330), A(0, 0, 1, 210, 330)]],
  // ── Hidráulica / calefacción / ACS ──
  ['caldera', 'hidraulica', 'Caldera', 0.6, 0.7, 'CAL', 1800, [R(-1, -1, 1, 1), A(0, -0.1, 0.4, 20, 160), L(0, 0.3, 0, 0.7), L(-0.4, -0.5, 0.4, -0.5), T(-0.35, -0.85, 0.3, 'CAL')]],
  ['aerotermia', 'hidraulica', 'Bomba de calor aerotérmica', 1.1, 0.7, 'BC', 4500, [R(-1, -1, 1, 1), C(-0.4, 0.05, 0.6), L(-0.4, -0.45, -0.4, 0.55), L(-0.85, 0.05, 0.05, 0.05), L(0.35, -0.9, 0.35, 0.9), L(0.6, -0.9, 0.6, 0.9), L(0.85, -0.9, 0.85, 0.9)]],
  ['radiador', 'hidraulica', 'Radiador', 0.8, 0.5, 'RAD', 120, [R(-1, -1, 1, 1), L(-0.6, -1, -0.6, 1), L(-0.2, -1, -0.2, 1), L(0.2, -1, 0.2, 1), L(0.6, -1, 0.6, 1)]],
  ['colector_suelo_radiante', 'hidraulica', 'Colector de suelo radiante', 0.8, 0.4, 'COL', 350, [R(-1, 0.5, 1, 1), R(-1, -1, 1, -0.5), L(-0.7, 0.5, -0.7, -0.5), L(-0.3, 0.5, -0.3, -0.5), L(0.1, 0.5, 0.1, -0.5), L(0.5, 0.5, 0.5, -0.5), L(0.9, 0.5, 0.9, -0.5)]],
  ['intercambiador_placas', 'hidraulica', 'Intercambiador de placas', 0.3, 0.5, 'IP', 400, [R(-1, -1, 1, 1), L(-0.6, -1, -0.6, 1), L(-0.2, -1, -0.2, 1), L(0.2, -1, 0.2, 1), L(0.6, -1, 0.6, 1), L(-1, 0.6, 1, 0.6)]],
  ['acumulador_acs', 'hidraulica', 'Acumulador ACS', 0.55, 1.5, 'ACS', 900, [L(-1, 0.7, -1, -0.7), L(1, 0.7, 1, -0.7), A(0, 0.7, 1, 0, 180), A(0, -0.7, 1, 180, 360), ...zig(-0.6, 0.6, -0.3, 3, 0.18), T(-0.45, 0.2, 0.3, 'ACS')]],
  ['deposito_inercia', 'hidraulica', 'Depósito de inercia', 0.6, 1.4, 'INE', 700, [L(-1, 0.7, -1, -0.7), L(1, 0.7, 1, -0.7), A(0, 0.7, 1, 0, 180), A(0, -0.7, 1, 180, 360), T(-0.35, 0, 0.35, 'INE')]],
  ['vaso_expansion', 'hidraulica', 'Vaso de expansión', 0.3, 0.45, 'VE', 45, [C(0, 0.25, 0.7), L(-0.7, 0.25, 0.7, 0.25), L(0, -0.45, 0, -1)]],
  ['bomba_circuladora', 'hidraulica', 'Bomba circuladora', 0.25, 0.25, 'BC', 180, [C(0, 0, 0.8), L(0, 0.8, 0.7, -0.4), L(0, 0.8, -0.7, -0.4), L(-1, -0.7, 1, -0.7)]],
  ['valvula_3_vias', 'hidraulica', 'Válvula de 3 vías', 0.25, 0.25, 'V3', 120, [...corbata(-0.4, 0.3, 0.55), L(0, 0.3, 0.6, 0.3), L(0, 0.3, 0, -0.5), L(-0.25, -0.5, 0.25, -0.5), L(-0.25, -0.9, 0.25, -0.9)]],
  ['valvula_zona', 'hidraulica', 'Válvula de zona motorizada', 0.25, 0.25, 'VZ', 70, [...corbata(0, -0.3, 0.6), L(0, 0.3, 0, 0.55), C(0, 0.8, 0.4), T(-0.25, 0.65, 0.35, 'M')]],
  ['valvula_retencion', 'hidraulica', 'Válvula de retención', 0.2, 0.2, 'VR', 15, [L(-1, 0, 1, 0), C(0, 0, 0.5), L(-0.35, 0.5, -0.35, -0.5)]],
  ['valvula_seguridad_hidr', 'hidraulica', 'Válvula de seguridad hidráulica', 0.2, 0.3, 'VS', 22, [L(0, -1, 0, -0.3), L(-0.6, -0.3, 0.6, -0.3), L(-0.6, -0.3, 0, 0.4), L(0.6, -0.3, 0, 0.4), ...zig(0, 0, 0.4, 1, 0)]],
  ['manometro', 'hidraulica', 'Manómetro', 0.15, 0.2, 'MAN', 14, [C(0, 0.25, 0.75), L(0, 0.25, 0.35, 0.55), L(0, -0.5, 0, -1)]],
  ['termometro_hidr', 'hidraulica', 'Termómetro / sonda de temperatura', 0.1, 0.3, 'ST', 18, [L(0, 1, 0, -0.3), C(0, -0.55, 0.35), T(-0.22, -0.7, 0.4, 'T')]],
  ['filtro_agua', 'hidraulica', 'Filtro de agua', 0.2, 0.2, 'FA', 30, [L(-1, 0, 1, 0), R(-0.45, -0.45, 0.45, 0.45), L(-0.3, -0.3, 0.3, 0.3), L(-0.3, -0.1, 0.1, 0.3)]],
  ['purgador_aire', 'hidraulica', 'Purgador de aire', 0.12, 0.2, 'PU', 12, [L(0, -1, 0, -0.3), C(0, 0.1, 0.6), L(0, 0.7, 0, 1)]],
  ['contador_agua', 'hidraulica', 'Contador de agua / energía térmica', 0.25, 0.2, 'CT', 90, [L(-1, 0, 1, 0), R(-0.6, -0.6, 0.6, 0.6), T(-0.4, -0.25, 0.5, 'm3')]],
  ['termo_electrico', 'hidraulica', 'Termo eléctrico', 0.45, 0.6, 'TE', 280, [C(0, 0.2, 1), L(-0.35, -0.7, -0.35, -1), L(0.35, -0.7, 0.35, -1), R(-0.5, -0.1, 0.5, 0.5), T(-0.3, 0.05, 0.4, 'ACS')]],
  ['captador_solar_termico', 'hidraulica', 'Captador solar térmico', 1.0, 2.0, 'CST', 520, [R(-1, -1, 1, 1), R(-0.85, -0.85, 0.85, 0.85), L(-0.55, -0.85, -0.55, 0.85), L(-0.18, -0.85, -0.18, 0.85), L(0.18, -0.85, 0.18, 0.85), L(0.55, -0.85, 0.55, 0.85), L(-0.85, 0.7, 0.85, 0.7), L(-0.85, -0.7, 0.85, -0.7)]],
  ['interacumulador_solar', 'hidraulica', 'Interacumulador solar', 0.6, 1.6, 'IAS', 1300, [L(-1, 0.7, -1, -0.7), L(1, 0.7, 1, -0.7), A(0, 0.7, 1, 0, 180), A(0, -0.7, 1, 180, 360), ...zig(-0.6, 0.6, -0.25, 3, 0.15), ...zig(-0.6, 0.6, 0.25, 3, 0.15)]],
  ['valvula_termostatica', 'hidraulica', 'Válvula mezcladora termostática', 0.25, 0.25, 'VT', 85, [...corbata(0, 0, 0.5), L(0, 0.35, 0, 0.8), C(0, 0.95, 0.12), T(-0.25, -0.8, 0.3, 'T')]],
  ['bomba_recirculacion', 'hidraulica', 'Bomba de recirculación ACS', 0.25, 0.25, 'BR', 160, [C(0, 0, 0.8), L(0, 0.8, 0.7, -0.4), L(0, 0.8, -0.7, -0.4), L(-1, 0, -0.8, 0), L(0.8, 0, 1, 0), T(-0.25, -0.95, 0.3, 'ACS')]],
  ['calentador_gas', 'hidraulica', 'Calentador de gas / calentador instantáneo', 0.35, 0.6, 'CG', 450, [R(-1, -1, 1, 1), R(-0.6, -0.8, 0.6, -0.2), C(-0.4, 0.45, 0.18), C(0.4, 0.45, 0.18), L(0, 0.1, 0, 0.8)]],
  ['valvula_esfera', 'hidraulica', 'Válvula de esfera / llave de corte', 0.15, 0.2, 'VE', 14, [L(-1, 0, 1, 0), C(0, 0, 0.45), L(0, 0.45, 0, 1), L(-0.45, 1, 0.45, 1)]],
  ['grupo_presion', 'hidraulica', 'Grupo de presión', 0.7, 0.5, 'GP', 950, [R(-1, -0.4, 1, 1), C(-0.5, 0.3, 0.35), C(0.1, 0.3, 0.35), R(0.45, -1, 0.95, 0.2), L(-0.5, -0.05, -0.5, -0.4)]],
  ['deposito_agua', 'hidraulica', 'Depósito de agua', 0.8, 1.0, 'DEP', 600, [L(-1, 0.7, -1, -0.7), L(1, 0.7, 1, -0.7), A(0, 0.7, 1, 0, 180), A(0, -0.7, 1, 180, 360), L(-1, 0, 1, 0), T(-0.4, -0.5, 0.35, 'H2O')]],
  ['descalcificador', 'hidraulica', 'Descalcificador', 0.4, 0.8, 'DESC', 420, [R(-1, -1, 1, 1), C(0, -0.35, 0.55), R(-0.7, 0.35, 0.7, 0.9)]],
  ['caldera_biomasa', 'hidraulica', 'Caldera de biomasa / pellets', 0.7, 0.9, 'CB', 4200, [R(-1, -1, 1, 1), R(-0.7, -0.8, 0.7, -0.3), A(0, 0.2, 0.4, 20, 160), R(-0.6, 0.55, 0.6, 0.9)]],
  ['toallero_electrico', 'hidraulica', 'Radiador toallero', 0.5, 0.8, 'TO', 170, [L(-0.9, -1, -0.9, 1), L(0.9, -1, 0.9, 1), L(-0.9, -0.7, 0.9, -0.7), L(-0.9, -0.35, 0.9, -0.35), L(-0.9, 0, 0.9, 0), L(-0.9, 0.35, 0.9, 0.35), L(-0.9, 0.7, 0.9, 0.7)]],
  // ── Climatización / ventilación ──
  ['termostato_ambiente', 'clima', 'Termostato ambiente', 0.1, 0.1, 'TA', 40, [R(-1, -1, 1, 1), C(0, 0, 0.55), T(-0.25, -0.3, 0.6, 'T')]],
  ['sonda_humedad', 'clima', 'Sonda de humedad', 0.1, 0.1, 'HR', 55, [R(-1, -1, 1, 1), A(0, -0.2, 0.5, 0, 180), L(-0.5, -0.2, 0, 0.7), L(0.5, -0.2, 0, 0.7)]],
  ['difusor_4_vias', 'clima', 'Difusor cuadrado 4 vías', 0.6, 0.6, 'D4', 85, [R(-1, -1, 1, 1), R(-0.6, -0.6, 0.6, 0.6), L(-1, -1, -0.6, -0.6), L(1, -1, 0.6, -0.6), L(-1, 1, -0.6, 0.6), L(1, 1, 0.6, 0.6), R(-0.25, -0.25, 0.25, 0.25)]],
  ['compuerta_regulacion', 'clima', 'Compuerta de regulación', 0.4, 0.15, 'CG', 70, [R(-1, -0.6, 1, 0.6), L(-0.8, -0.35, 0.8, 0.35), C(0, 0, 0.12)]],
  ['humidificador', 'clima', 'Humidificador', 0.6, 0.4, 'HU', 480, [R(-1, -1, 1, 1), A(-0.4, 0.1, 0.3, 0, 180), A(-0.1, 0.1, 0.3, 180, 360), A(0.2, 0.1, 0.3, 0, 180), A(0.5, 0.1, 0.3, 180, 360)]],
  ['bateria_calor', 'clima', 'Batería de calor / frío (de agua)', 0.8, 0.4, 'BAT', 350, [R(-1, -1, 1, 1), ...zig(-0.8, 0.8, 0.4, 5, 0.2), ...zig(-0.8, 0.8, -0.4, 5, 0.2)]],
  ['filtro_aire', 'clima', 'Filtro de aire', 0.5, 0.2, 'FI', 60, [R(-1, -1, 1, 1), L(-0.6, -1, -0.6, 1), L(-0.2, -1, -0.2, 1), L(0.2, -1, 0.2, 1), L(0.6, -1, 0.6, 1)]],
  // ── Placas solares ──
  ['caja_cadenas', 'solar', 'Caja de protecciones de cadenas (string box)', 0.4, 0.3, 'SB', 260, [R(-1, -1, 1, 1), R(-0.7, -0.35, -0.45, 0.35), R(-0.15, -0.35, 0.1, 0.35), R(0.4, -0.35, 0.65, 0.35), T(-0.3, -0.85, 0.28, 'DC')]],
  ['optimizador_solar', 'solar', 'Optimizador de potencia', 0.15, 0.1, 'OPT', 55, [R(-1, -1, 1, 1), L(-0.7, -0.5, 0.7, 0.5), T(-0.55, 0.1, 0.4, 'OPT')]],
  ['microinversor', 'solar', 'Microinversor', 0.25, 0.2, 'MI', 140, [R(-1, -1, 1, 1), L(-0.8, -0.8, 0.8, 0.8), T(-0.7, 0.35, 0.4, '='), T(0.3, -0.7, 0.4, '~')]],
  ['regulador_mppt', 'solar', 'Regulador de carga MPPT', 0.3, 0.2, 'MP', 180, [R(-1, -1, 1, 1), T(-0.65, -0.25, 0.5, 'MPPT')]],
  ['estructura_solar', 'solar', 'Estructura de montaje de placas', 1.2, 0.1, 'EST', 90, [L(-1, 0.6, 1, 0.6), L(-1, -0.6, 1, -0.6), L(-0.8, 0.6, -0.5, -0.6), L(-0.2, 0.6, 0.1, -0.6), L(0.4, 0.6, 0.7, -0.6)]],
  ['pararrayos', 'solar', 'Pararrayos / captador', 0.15, 0.5, 'PR', 300, [L(0, -1, 0, 0.3), L(0, 0.3, -0.5, 0.8), L(0, 0.3, 0.5, 0.8), L(0, 0.3, 0, 1), ...tierra(0, -1).map((p) => p)]],
  ['spd_dc_solar', 'solar', 'Protector sobretensiones DC', 0.2, 0.3, 'SDC', 110, [R(-0.55, -0.7, 0.55, 0.7), L(0.2, 0.5, -0.2, 0.05), L(-0.2, 0.05, 0.2, 0.05), L(0.2, 0.05, -0.2, -0.5), L(-0.3, 0.7, -0.3, 1), L(0.3, 0.7, 0.3, 1), T(-0.3, -1, 0.3, 'DC')]],
  ['seccionador_dc_solar', 'solar', 'Seccionador DC', 0.2, 0.2, 'SDC', 75, [L(-1, 0.4, -0.4, 0.4), L(-0.4, 0.4, 0.5, 0.9), L(0.5, 0.4, 1, 0.4), L(-1, -0.4, -0.4, -0.4), L(-0.4, -0.4, 0.5, 0.1), L(0.5, -0.4, 1, -0.4), T(-0.3, -0.95, 0.3, 'DC')]],
  ['contador_produccion', 'solar', 'Contador de producción', 0.2, 0.2, 'CP', 60, [C(0, 0, 0.85), T(-0.55, -0.2, 0.4, 'kWh'), L(0, 0.6, 0.25, 0.6)]],
  ['cadena_fv', 'solar', 'Cadena de placas (string)', 3, 1.2, 'STR', 0, [R(-1, -1, -0.6, 1), R(-0.5, -1, -0.1, 1), R(0, -1, 0.4, 1), R(0.5, -1, 0.9, 1), L(-1, 0, 0.9, 0), L(0.9, 0.4, 1, 0.4), L(0.9, -0.4, 1, -0.4)]],
];

/** Fichas para el catálogo de elementos (sin el dibujo). */
export const ELEMENTOS_EXTRA = SIMBOLOS_EXTRA.map(([id, cat, label, w_m, h_m, glyph, precio]) => ({ id, cat, label, w_m, h_m, glyph, precio, campos: [] }));
