import React, { useState, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NumberField } from "@/components/ui/number-field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Zap, Calculator } from 'lucide-react';
import PrintButton from '../components/PrintButton';
import CompanyHeader from '../components/CompanyHeader';
import CabeceraEstudio from '@/componentes/estudio/CabeceraEstudio';
import ColumnasCalculo from '@/componentes/estudio/ColumnasCalculo';

const WIRE_COLORS = { L1: 'Marrón', L2: 'Negro', L3: 'Gris', N: 'Azul', PE: 'Amarillo-Verde' };

// Resistividad del cobre en Ω·mm²/m: con ella la sección se usa directamente
// en mm² (no hay que pasarla a m²).
const RHO_COBRE = 0.0178;

function calcSection(I, L, V, dv_max_pct, system) {
  const rho = RHO_COBRE;
  const dv_max_V = V * (dv_max_pct / 100);
  const k = system === 'monofasico' ? 2 : Math.sqrt(3);
  const S = (rho * k * I * L) / dv_max_V;
  // Sección normalizada
  const sections = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120];
  return sections.find(s => s >= S) || 120;
}

export default function ElectricalCalc() {
  const [form, setForm] = useState({
    power_kw: '', voltage: 230, system: 'monofasico', cos_phi: 0.9,
    length_m: '', dv_max: 3, protection_type: 'magnetotermico',
  });
  const [result, setResult] = useState(null);
  const printRef = useRef(null);

  const calculate = () => {
    const P = parseFloat(form.power_kw) * 1000;
    const V = parseFloat(form.voltage);
    const pf = parseFloat(form.cos_phi);
    const L = parseFloat(form.length_m);
    const dv = parseFloat(form.dv_max);

    let I, S;
    if (form.system === 'monofasico') {
      I = P / (V * pf);
    } else if (form.system === 'bifasico') {
      I = P / (2 * V * pf);
    } else {
      I = P / (Math.sqrt(3) * V * pf);
    }
    S = calcSection(I, L, V, dv, form.system);

    // Magnetotérmico
    const mcbRatings = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100];
    const mcb = mcbRatings.find(r => r >= I * 1.25) || 100;

    // Diferencial
    const rcd = I > 40 ? 63 : I > 25 ? 40 : I > 16 ? 25 : 16;

    const materials = [
      { material: `Cable Cu ${S}mm² ${form.system === 'trifasico' ? '(x3 fases + N + PE)' : '(fase + neutro + tierra)'}`, specification: `Sección calculada ${S}mm²`, quantity: L, unit: 'm' },
      { material: `Interruptor magnetotérmico ${mcb}A`, specification: `In calculada ${I.toFixed(1)}A`, quantity: 1, unit: 'ud.' },
      { material: `Diferencial ${rcd}A/30mA`, specification: 'Clase AC', quantity: 1, unit: 'ud.' },
      { material: 'Tubo corrugado PVC o bandeja', specification: `Longitud instalación ${L}m`, quantity: L, unit: 'm' },
    ];

    // Caída de tensión con la sección normalizada elegida, en mm²:
    // ΔV = k · ρ · I · L / S   (ρ en Ω·mm²/m, L en m, S en mm²)
    const caidaTensionV = (RHO_COBRE * (form.system === 'monofasico' ? 2 : Math.sqrt(3)) * I * L) / S;
    setResult({ I: I.toFixed(2), S, mcb, rcd, materials, caida_tension: caidaTensionV.toFixed(2), caida_tension_val: caidaTensionV, caida_tension_max: V * (dv / 100) });
  };

  return (
    <div className="space-y-4 max-w-6xl">
      <CabeceraEstudio familia="electricidad" icono={<Zap className="w-6 h-6" />} titulo="Cálculo Eléctrico"
        subtitulo="Intensidad, sección de cable, caída de tensión y protección" />

      <ColumnasCalculo unidades={['A', 'mm²', 'V']}
        datos={(
          <Card>
          <CardContent className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-xs text-gray-500">Potencia (kW)</label><NumberField value={form.power_kw} onChange={v => setForm({...form, power_kw: v})} /></div>
              <div>
                <label className="text-xs text-gray-500">Sistema</label>
                <Select value={form.system} onValueChange={v => setForm({...form, system: v, voltage: v === 'monofasico' ? 230 : 400})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monofasico">Monofásico 230V</SelectItem>
                    <SelectItem value="trifasico">Trifásico 400V</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><label className="text-xs text-gray-500">Cos φ (factor potencia)</label><NumberField value={form.cos_phi} onChange={v => setForm({...form, cos_phi: v})} /></div>
              <div><label className="text-xs text-gray-500">Longitud (m)</label><NumberField value={form.length_m} onChange={v => setForm({...form, length_m: v})} /></div>
              <div><label className="text-xs text-gray-500">Caída tensión máx. (%)</label><NumberField value={form.dv_max} onChange={v => setForm({...form, dv_max: v})} /></div>
            </div>
            <Button onClick={calculate} className="w-full bg-yellow-500 hover:bg-yellow-600 text-black">
              <Calculator className="w-4 h-4 mr-2" /> Calcular
            </Button>
          </CardContent>
        </Card>
        )}
        resultados={result && (
          <div ref={printRef}>
            <CompanyHeader className="mb-3" />
            <Card className="border-yellow-200">
              <CardHeader className="bg-yellow-50">
                <CardTitle className="text-yellow-700 text-lg">Resultado cálculo eléctrico</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-yellow-50 p-3 rounded-lg text-center">
                    <p className="text-xl font-bold text-yellow-600">{result.I} A</p>
                    <p className="text-xs text-yellow-500">Intensidad</p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg text-center">
                    <p className="text-xl font-bold text-blue-600">{result.S} mm²</p>
                    <p className="text-xs text-blue-500">Sección cable</p>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg text-center">
                    <p className="text-xl font-bold text-orange-600">{result.mcb} A</p>
                    <p className="text-xs text-orange-500">Magnetotérmico</p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg text-center">
                    <p className="text-xl font-bold text-green-600">{result.rcd} A</p>
                    <p className="text-xs text-green-500">Diferencial</p>
                  </div>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg text-sm">
                  <p>Caída de tensión: <strong>{result.caida_tension} V</strong></p>
                  <p className="text-xs text-gray-500 mt-1">Colores: L1={WIRE_COLORS.L1}, L2={WIRE_COLORS.L2}, L3={WIRE_COLORS.L3}, N={WIRE_COLORS.N}, PE={WIRE_COLORS.PE}</p>
                </div>
  
                {/* Gráfico: caída de tensión calculada vs límite admisible (imagen del resultado) */}
                <div className="bg-white border border-gray-200 rounded-lg p-3">
                  <p className="text-sm font-semibold text-gray-700 mb-2">Caída de tensión: calculada vs. límite admisible (V)</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={[
                      { n: 'Calculada', v: parseFloat(result.caida_tension_val.toFixed(2)) },
                      { n: 'Límite admisible', v: parseFloat(result.caida_tension_max.toFixed(2)) },
                    ]} margin={{ left: 4, right: 12, top: 4, bottom: 4 }}>
                      <XAxis dataKey="n" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v) => [`${v} V`, 'Caída de tensión']} />
                      <Bar dataKey="v" radius={[4, 4, 0, 0]}>
                        <Cell fill={result.caida_tension_val > result.caida_tension_max ? '#ef4444' : '#22c55e'} />
                        <Cell fill="#94a3b8" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <p className="text-[10px] mt-1" style={{ color: result.caida_tension_val > result.caida_tension_max ? '#dc2626' : '#16a34a' }}>
                    {result.caida_tension_val > result.caida_tension_max
                      ? `La caída de tensión supera el límite del ${form.dv_max}% (${result.caida_tension_max.toFixed(2)} V). Aumente la sección del cable.`
                      : `Dentro del límite del ${form.dv_max}% (${result.caida_tension_max.toFixed(2)} V).`}
                  </p>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead><tr className="bg-gray-100"><th className="border p-1 text-left">Material</th><th className="border p-1 text-left">Especificación</th><th className="border p-1 text-right">Cant.</th><th className="border p-1">Ud.</th></tr></thead>
                  <tbody>
                    {result.materials.map((m, i) => (
                      <tr key={i} className="border-b"><td className="border p-1">{m.material}</td><td className="border p-1">{m.specification}</td><td className="border p-1 text-right">{m.quantity}</td><td className="border p-1">{m.unit}</td></tr>
                    ))}
                  </tbody>
                </table>
                <PrintButton contentRef={printRef} title="Cálculo Eléctrico" />
              </CardContent>
            </Card>
          </div>
        )} />
    </div>
  );
}