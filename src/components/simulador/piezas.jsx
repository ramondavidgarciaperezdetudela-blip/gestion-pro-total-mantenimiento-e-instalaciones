import React from 'react';
import PlanoSimbolo from '@/components/plano_frigorifico/PlanoSimbolo';
import { ELEMENTO_POR_ID } from '@/lib/planoFrigorificoCatalogo';

export const COL = { ok: '#16a34a', aviso: '#d97706', mal: '#dc2626', off: '#64748b', info: '#0284c7', tinta: '#0f172a' };
const S = { stroke: COL.tinta, fill: '#fff', strokeWidth: 2, strokeLinejoin: 'round' };

/** Imagen real del componente, la misma del plano (PlanoSimbolo). */
export function ImagenReal({ tipo, x = 0, y = 0, tam = 72, color }) {
  const def = ELEMENTO_POR_ID?.[tipo] || { id: tipo, cat: 'refrigeracion', w_m: 1, h_m: 1, glyph: '?' };
  const w = def.w_m || 0.6; const h = def.h_m || 0.6; const sc = tam / Math.max(w, h);
  return <g transform={`translate(${x} ${y})`}><PlanoSimbolo el={{ ...def, type: def.id, id: `sim-${tipo}`, datos: {}, color, w_m: w, h_m: h }} scale={sc} mini /></g>;
}

/* ── Símbolos normalizados (centrados en 0,0) ── */
export const Simbolos = {
  compresor: () => <g><circle r="24" {...S} /><path d="M -14 -9 L 14 -3 M -14 9 L 14 3" stroke={COL.tinta} strokeWidth="2.4" fill="none" /><path d="M -14 -9 L -14 9" stroke={COL.tinta} strokeWidth="2.4" /></g>,
  condensador: () => <g><rect x="-42" y="-24" width="84" height="48" rx="4" {...S} /><path d="M -34 12 l 8 -18 l 8 18 l 8 -18 l 8 18 l 8 -18 l 8 18 l 8 -18" fill="none" stroke={COL.tinta} strokeWidth="2" /></g>,
  evaporador: () => <g><rect x="-44" y="-24" width="88" height="48" rx="4" {...S} /><path d="M -34 -12 l 8 18 l 8 -18 l 8 18 l 8 -18 l 8 18 l 8 -18 l 8 18" fill="none" stroke={COL.tinta} strokeWidth="2" /></g>,
  txv: () => <g><path d="M -20 -14 L 0 0 L -20 14 Z M 20 -14 L 0 0 L 20 14 Z" {...S} /><circle cy="-22" r="8" {...S} /><path d="M 0 -14 L 0 0" stroke={COL.tinta} strokeWidth="2" /></g>,
  solenoide: () => <g><path d="M -18 -12 L 0 0 L -18 12 Z M 18 -12 L 0 0 L 18 12 Z" {...S} /><rect x="-10" y="-34" width="20" height="18" {...S} /><text y="-20" fontSize="11" fontWeight="700" textAnchor="middle" fill={COL.tinta}>S</text><path d="M 0 -16 L 0 0" stroke={COL.tinta} strokeWidth="2" /></g>,
  filtro: () => <g><path d="M -22 0 L 0 -16 L 22 0 L 0 16 Z" {...S} /><path d="M -12 0 L 12 0" stroke={COL.tinta} strokeDasharray="3 2" /></g>,
  visor: () => <g><circle r="15" {...S} /><circle r="6" fill="#bae6fd" stroke={COL.tinta} strokeWidth="1.5" /></g>,
  receptor: () => <g><rect x="-20" y="-32" width="40" height="64" rx="18" {...S} /><path d="M -20 6 Q 0 14 20 6" stroke="#2563eb" fill="none" strokeWidth="2" /></g>,
  presostato: ({ txt = 'P' }) => <g><rect x="-20" y="-16" width="40" height="32" rx="4" {...S} /><circle cy="0" r="9" fill="#fff" stroke={COL.tinta} strokeWidth="1.5" /><text y="4" fontSize="10" fontWeight="700" textAnchor="middle" fill={COL.tinta}>{txt}</text></g>,
  resistencia: () => <g><path d="M -30 0 L -22 0 L -18 -10 L -10 10 L -2 -10 L 6 10 L 14 -10 L 18 0 L 30 0" fill="none" stroke="#dc2626" strokeWidth="2.4" /></g>,
  ventilador: ({ marcha }) => <g><circle r="22" {...S} /><g>{[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a})`} d="M 0 0 C 4 -8 12 -16 4 -20 C -2 -16 -4 -8 0 0" fill="#94a3b8" stroke={COL.tinta} strokeWidth="1.3" />)}
    {marcha && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.7s" repeatCount="indefinite" />}</g></g>,
  termometro: ({ t }) => <g><rect x="-6" y="-24" width="12" height="40" rx="6" {...S} /><circle cy="20" r="9" fill="#ef4444" stroke={COL.tinta} strokeWidth="1.5" /><text x="14" y="-6" fontSize="11" fontWeight="700" fill={COL.tinta}>{t}</text></g>,
  puerta: ({ abierta }) => <g><rect x="-22" y="-34" width="44" height="68" {...S} /><path d={abierta ? 'M -22 -34 L -40 -26 L -40 40 L -22 34' : 'M -16 -28 L 16 -28 L 16 28 L -16 28 Z'} fill={abierta ? '#fde68a' : '#e2e8f0'} stroke={COL.tinta} strokeWidth="1.5" /></g>,
  sirena: ({ activa }) => <g><path d="M -14 10 L -14 -2 Q -14 -16 0 -16 Q 14 -16 14 -2 L 14 10 Z" fill={activa ? '#dc2626' : '#fff'} stroke={COL.tinta} strokeWidth="2" />{activa && <animate attributeName="opacity" values="1;0.3;1" dur="0.5s" repeatCount="indefinite" />}</g>,
  seta: () => <g><circle r="16" fill="#dc2626" stroke={COL.tinta} strokeWidth="2" /><circle r="8" fill="#ef4444" /></g>,
  detector: () => <g><circle r="14" {...S} /><path d="M -8 -2 Q 0 -12 8 -2 M -5 4 Q 0 -3 5 4" stroke={COL.tinta} fill="none" strokeWidth="1.6" /></g>,
  filtroAire: () => <g><rect x="-10" y="-30" width="20" height="60" {...S} /><path d="M -10 -22 L 10 -14 M -10 -8 L 10 0 M -10 6 L 10 14 M -10 20 L 10 28" stroke={COL.tinta} strokeWidth="1.5" /></g>,
  compuerta: ({ apertura = 100 }) => <g><rect x="-18" y="-26" width="36" height="52" {...S} /><path d={`M -14 0 L ${14} ${-(apertura / 100) * 22}`} stroke={COL.tinta} strokeWidth="3" /></g>,
  split: () => <g><rect x="-48" y="-18" width="96" height="36" rx="8" {...S} /><path d="M -34 10 L 34 10" stroke={COL.tinta} strokeWidth="3" /></g>,
  humo: () => <g><circle r="13" {...S} /><circle r="3" fill={COL.tinta} /></g>,
  torre: ({ marcha }) => <g><path d="M -34 28 L -26 -26 L 26 -26 L 34 28 Z" {...S} /><circle cy="-34" r="14" {...S} />{[0, 120, 240].map((a) => <path key={a} transform={`translate(0 -34) rotate(${a})`} d="M 0 0 C 3 -6 8 -11 3 -13 C -1 -10 -3 -5 0 0" fill="#94a3b8" stroke={COL.tinta} strokeWidth="1" />)}{[-16, 0, 16].map((x) => <path key={x} d={`M ${x} -18 L ${x * 1.2} 22`} stroke="#38bdf8" strokeWidth="2" strokeDasharray={marcha ? '4 3' : '0'} />)}</g>,
  bateria: () => <g><rect x="-30" y="-26" width="60" height="52" {...S} />{[-18, -6, 6, 18].map((x) => <path key={x} d={`M ${x} -26 L ${x} 26`} stroke="#38bdf8" strokeWidth="3" />)}</g>,
  valvula3v: ({ apertura = 100 }) => <g><path d="M -22 -12 L 0 0 L -22 12 Z M 22 -12 L 0 0 L 22 12 Z M -12 22 L 0 0 L 12 22 Z" {...S} /><text y="-18" fontSize="11" fontWeight="700" textAnchor="middle" fill={COL.tinta}>{apertura}%</text></g>,
  edificio: () => <g><rect x="-34" y="-30" width="68" height="60" {...S} />{[-18, 0, 18].map((x) => [-16, 4, 22].map((y) => <rect key={`${x}${y}`} x={x - 5} y={y - 6} width="10" height="9" fill="#bae6fd" stroke={COL.tinta} strokeWidth="1" />))}</g>,
  flujostato: () => <g><rect x="-16" y="-16" width="32" height="32" rx="4" {...S} /><path d="M -8 6 L 8 -6" stroke={COL.tinta} strokeWidth="2" /><text y="14" fontSize="9" fontWeight="700" textAnchor="middle" fill={COL.tinta}>FLUJO</text></g>,
  cuadro: () => <g><rect x="-26" y="-30" width="52" height="60" rx="4" {...S} /><path d="M -14 -16 L 14 -16 M -14 -4 L 14 -4 M -14 8 L 14 8" stroke={COL.tinta} strokeWidth="2" /><circle cx="-8" cy="20" r="3" fill="#16a34a" /><circle cx="6" cy="20" r="3" fill="#dc2626" /></g>,
  caldera: ({ llama }) => <g><rect x="-34" y="-40" width="68" height="80" rx="8" {...S} /><rect x="-22" y="-30" width="44" height="22" rx="3" fill="#e0f2fe" stroke={COL.tinta} strokeWidth="1.5" /><path d={llama ? 'M 0 28 C -10 18 -4 10 0 2 C 4 10 10 18 0 28 Z' : 'M -8 24 L 8 24'} fill={llama ? '#f97316' : 'none'} stroke={llama ? '#c2410c' : COL.tinta} strokeWidth="2" /></g>,
  radiador: () => <g><rect x="-36" y="-22" width="72" height="44" rx="4" {...S} />{[-24, -12, 0, 12, 24].map((x) => <path key={x} d={`M ${x} -18 L ${x} 18`} stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />)}</g>,
  vaso: () => <g><ellipse cy="-4" rx="22" ry="26" {...S} /><path d="M -22 -4 Q 0 8 22 -4" stroke="#2563eb" strokeWidth="2" fill="#bfdbfe" /></g>,
  regulador: () => <g><circle r="20" {...S} /><path d="M -10 0 L 10 0 M 0 -10 L 0 10" stroke={COL.tinta} strokeWidth="3" /><text y="34" fontSize="10" fontWeight="700" textAnchor="middle" fill={COL.tinta}>REG</text></g>,
  contador: ({ txt = 'm³' }) => <g><rect x="-26" y="-22" width="52" height="44" rx="6" {...S} /><rect x="-18" y="-12" width="36" height="14" fill="#e2e8f0" stroke={COL.tinta} strokeWidth="1.5" /><text y="16" fontSize="11" fontWeight="700" textAnchor="middle" fill={COL.tinta}>{txt}</text></g>,
  llave: ({ cerrada }) => <g><circle r="12" {...S} /><path d={cerrada ? 'M -10 0 L 10 0' : 'M 0 -10 L 0 10'} stroke={cerrada ? COL.mal : COL.ok} strokeWidth="4" strokeLinecap="round" /></g>,
  cocina: ({ on }) => <g><rect x="-34" y="-22" width="68" height="44" rx="5" {...S} />{[-16, 16].map((x) => <circle key={x} cx={x} cy="-4" r="8" fill={on ? '#fed7aa' : '#fff'} stroke={on ? '#ea580c' : COL.tinta} strokeWidth="2" />)}</g>,
  detectorGas: ({ alarma }) => <g><circle r="16" fill={alarma ? '#fecaca' : '#fff'} stroke={COL.tinta} strokeWidth="2" /><text y="5" fontSize="12" fontWeight="800" textAnchor="middle" fill={COL.tinta}>GAS</text></g>,
  deposito: ({ nivel = 50 }) => <g><rect x="-30" y="-34" width="60" height="68" rx="8" {...S} /><rect x="-26" y={30 - (nivel / 100) * 60} width="52" height={(nivel / 100) * 60} rx="4" fill="#7dd3fc" /></g>,
  acumulador: ({ t = 50 }) => <g><rect x="-26" y="-40" width="52" height="80" rx="16" {...S} /><rect x="-20" y="-6" width="40" height="42" rx="10" fill={t > 60 ? '#fb923c' : t > 40 ? '#fcd34d' : '#93c5fd'} /></g>,
  panelSolar: ({ sombra = 0 }) => <g><rect x="-44" y="-26" width="88" height="52" {...S} fill="#1e3a8a" />{[-22, 0, 22].map((x) => <path key={x} d={`M ${x} -26 L ${x} 26`} stroke="#93c5fd" strokeWidth="1.2" />)}{[-9, 9].map((y) => <path key={y} d={`M -44 ${y} L 44 ${y}`} stroke="#93c5fd" strokeWidth="1.2" />)}{sombra > 0 && <rect x="-44" y="-26" width={88 * sombra / 100} height="52" fill="#0f172a" opacity="0.55" />}</g>,
  captador: () => <g><rect x="-40" y="-26" width="80" height="52" {...S} fill="#334155" />{[-24, -8, 8, 24].map((x) => <path key={x} d={`M ${x} -22 L ${x} 22`} stroke="#f59e0b" strokeWidth="3" />)}</g>,
  inversor: ({ on }) => <g><rect x="-28" y="-30" width="56" height="60" rx="5" {...S} /><path d="M -16 -8 L 16 -8 M -16 8 Q -8 -2 0 8 T 16 8" stroke={COL.tinta} strokeWidth="2.4" fill="none" /><circle cx="0" cy="-20" r="3" fill={on ? COL.ok : '#cbd5e1'} /></g>,
  sol: () => <g><circle r="14" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} transform={`rotate(${a})`} d="M 0 -20 L 0 -28" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" />)}</g>,
  grifo: () => <g><path d="M -14 8 L -14 -8 Q -14 -16 -4 -16 L 14 -16 M 14 -16 L 14 -4" fill="none" stroke={COL.tinta} strokeWidth="3" /><circle cx="14" cy="6" r="2.5" fill="#38bdf8" /></g>,
  presostatoAgua: () => <g><rect x="-18" y="-14" width="36" height="28" rx="4" {...S} /><circle r="8" fill="#fff" stroke={COL.tinta} strokeWidth="1.5" /><path d="M 0 0 L 5 -5" stroke={COL.mal} strokeWidth="2" /></g>,
  bomba: () => <g><circle r="14" {...S} /><path d="M -6 6 L 0 -8 L 6 6 Z" fill={COL.tinta} /></g>,
};

const HALO = { paintOrder: 'stroke', stroke: '#ffffff', strokeWidth: 4, strokeLinejoin: 'round' };

/** Un elemento del esquema: símbolo o imagen real, con nombre, valor y estado. Si lleva `id` y `onSelect`, se puede pulsar para ver sus opciones. */
export function Nodo({ x, y, modo, simbolo, imagen, nombre, valor, estado = 'ok', parado, tamImg = 72, props = {}, dy = 44, ancho = 120, color, id, onSelect, seleccionado, escala = 1.35 }) {
  const Sim = Simbolos[simbolo];
  const aro = estado === 'mal' ? COL.mal : estado === 'aviso' ? COL.aviso : null;
  const interactivo = !!(id && onSelect);
  const tam = tamImg * 1.25;
  return (
    <g transform={`translate(${x} ${y})`} data-prueba={interactivo ? `elem-${id}` : `nodo-${simbolo || imagen}`} opacity={parado ? 0.6 : 1}
      onClick={interactivo ? (e) => { e.stopPropagation(); onSelect(id); } : undefined}
      style={interactivo ? { cursor: 'pointer' } : undefined} role={interactivo ? 'button' : undefined} aria-label={interactivo ? `${nombre}: ver opciones` : undefined}>
      {interactivo && <rect x={-ancho / 2 - 4} y={-dy - 6} width={ancho + 8} height={dy * 2 + 34} rx="12" fill={seleccionado ? '#0ea5e922' : 'transparent'} stroke={seleccionado ? '#0284c7' : 'transparent'} strokeWidth="3" className="simhover" />}
      {aro && <rect x={-ancho / 2} y={-dy + 8} width={ancho} height={dy * 2 - 4} rx="10" fill={`${aro}14`} stroke={aro} strokeWidth="2" strokeDasharray="5 3">
        {estado === 'mal' && <animate attributeName="stroke-opacity" values="1;0.2;1" dur="0.9s" repeatCount="indefinite" />}</rect>}
      <g transform={`scale(${escala})`}>{modo === 'imagen' && imagen ? <ImagenReal tipo={imagen} tam={tamImg} color={color} /> : Sim ? <Sim {...props} /> : null}</g>
      {nombre && <text y={dy * escala + 2} fontSize="14" textAnchor="middle" fill="#334155" fontWeight="700" {...HALO}>{nombre}</text>}
      {valor != null && <text y={dy * escala + 19} fontSize="14" textAnchor="middle" fill={estado === 'mal' ? COL.mal : estado === 'aviso' ? COL.aviso : COL.tinta} fontWeight="800" {...HALO}>{valor}</text>}
      {parado && <g transform={`translate(0 ${-dy * escala + 6})`}><rect x="-34" y="-10" width="68" height="18" rx="9" fill={COL.mal} /><text y="3" fontSize="11" fontWeight="800" textAnchor="middle" fill="#fff">PARADO</text></g>}
    </g>
  );
}

export function Tub({ pts, color, flujo, grosor = 4, inversa }) {
  const d = pts.map(([a, b], i) => `${i ? 'L' : 'M'} ${a} ${b}`).join(' ');
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={grosor} strokeLinejoin="round" strokeLinecap="round" opacity={flujo ? 0.95 : 0.35} />
      {flujo && <path d={d} fill="none" stroke="#fff" strokeWidth={grosor - 2} strokeDasharray="2 20" strokeLinecap="round" opacity="0.9" style={{ animation: `simflujo ${inversa ? '-' : ''}0.9s linear infinite` }} />}
    </g>
  );
}

export const EstiloFlujo = () => <style>{`@keyframes simflujo { to { stroke-dashoffset: -22; } } @keyframes simblink { 50% { opacity: .25 } } .simhover:hover { fill: #0ea5e91a; stroke: #0284c7; stroke-dasharray: 6 4; }`}</style>;

export function Etiqueta({ x, y, lineas, color = '#0f172a', ancho = 150 }) {
  const h = lineas.length * 18 + 10;
  return (
    <g transform={`translate(${x} ${y})`} data-prueba="etiqueta-linea">
      <rect width={ancho} height={h} rx="7" fill="#fffffff2" stroke="#94a3b8" />
      {lineas.map((l, i) => <text key={i} x="9" y={20 + i * 18} fontSize="14" fill={Array.isArray(l) ? l[1] : color} fontWeight={i === 0 ? 800 : 600}>{Array.isArray(l) ? l[0] : l}</text>)}
    </g>
  );
}

export const Lampara = ({ x, y, on, color = '#16a34a', texto, parpadea }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="8" fill={on ? color : '#cbd5e1'} stroke="#0f172a" strokeWidth="1.5" style={on && parpadea ? { animation: 'simblink 0.7s infinite' } : undefined} />
    <text y="24" fontSize="12" textAnchor="middle" fill="#334155" fontWeight="700">{texto}</text>
  </g>
);
