import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { PenTool, Download, Printer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { svgPlanoCamara, planoCamaraADxf, LADOS, SITUACION_DEF } from '@/lib/planoCamara';
import { printDocument } from '@/lib/printHelper';

const bajar = (nombre, contenido, tipo) => {
  const u = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a'); a.href = u; a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
};

/**
 * Plano de la cámara (planta a escala) y su situación, con las medidas del cálculo.
 * Se abre en CADCraft (o se descarga el DXF), se imprime en A4 o se baja en SVG.
 * `datos`: largo, ancho, alto, espesor, tCamara, tipo, gas, tuberia, cargaW, equipoKw, nombre.
 */
export default function PlanoCamara({ datos }) {
  const [sit, setSit] = useState(SITUACION_DEF);
  const d = useMemo(() => ({ ...datos, ...sit }), [datos, sit]);
  const svg = useMemo(() => svgPlanoCamara(d), [d]);
  const nombre = `camara_${String(d.nombre || 'plano').replace(/[^\w-]+/g, '_')}_${d.largo}x${d.ancho}`;

  const abrirCad = async () => {
    const dxf = planoCamaraADxf(d);
    const puente = typeof window !== 'undefined' ? window.gptCadcraft : null;
    if (puente?.abrirLibre) {
      const r = await puente.abrirLibre({ dxf, nombre }).catch((e) => ({ ok: false, error: String(e?.message || e) }));
      if (r?.ok) { toast.success('Plano de la cámara abierto en CADCraft'); return; }
      toast.error(r?.error || 'No se pudo abrir CADCraft; se descarga el DXF.');
    }
    bajar(`${nombre}.dxf`, dxf, 'application/dxf');
    toast.success('DXF descargado: ábrelo en CADCraft o en cualquier programa CAD');
  };
  const imprimir = () => printDocument(`<!doctype html><html><head><meta charset="utf-8"><title>Plano cámara</title><style>@page{size:A4 landscape;margin:10mm}html,body{margin:0}svg{display:block;width:100%;height:190mm}</style></head><body>${svg}</body></html>`, `Plano cámara ${d.nombre || ''}`);
  const sel = (k, lab) => (
    <label className="text-[11px] text-gray-500">{lab}
      <select className="mt-1 w-full rounded border bg-white px-2 py-1.5 text-sm text-gray-900" value={sit[k]} onChange={(e) => setSit({ ...sit, [k]: e.target.value })} data-prueba={`plano-${k}`}>
        {Object.entries(LADOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  return (
    <Card data-prueba="plano-camara">
      <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><PenTool className="h-4 w-4 text-blue-500" />Plano de la cámara y su situación</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {sel('puerta', 'Puerta en la pared')}
          {sel('condensador', 'Condensador / unidad exterior')}
          <label className="text-[11px] text-gray-500">Ancho de puerta (m)
            <input type="number" step="0.1" min="0.6" className="mt-1 w-full rounded border px-2 py-1.5 text-sm text-gray-900" value={sit.puertaAncho} onChange={(e) => setSit({ ...sit, puertaAncho: e.target.value })} />
          </label>
          <label className="text-[11px] text-gray-500">Nombre / cliente
            <input className="mt-1 w-full rounded border px-2 py-1.5 text-sm text-gray-900" value={sit.nombre} onChange={(e) => setSit({ ...sit, nombre: e.target.value })} placeholder="Opcional" />
          </label>
        </div>
        <div className="overflow-hidden rounded-lg border bg-white" data-prueba="plano-camara-svg" dangerouslySetInnerHTML={{ __html: svg.replace(/ width="\d+" height="\d+"/, ' style="width:100%;height:auto;display:block"') }} />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={abrirCad} data-prueba="plano-camara-cad"><PenTool className="mr-1 h-4 w-4" />Abrir en CADCraft (CAD)</Button>
          <Button size="sm" variant="outline" onClick={() => bajar(`${nombre}.dxf`, planoCamaraADxf(d), 'application/dxf')}><Download className="mr-1 h-4 w-4" />DXF</Button>
          <Button size="sm" variant="outline" onClick={() => bajar(`${nombre}.svg`, svg, 'image/svg+xml')}><Download className="mr-1 h-4 w-4" />SVG</Button>
          <Button size="sm" variant="outline" onClick={imprimir}><Printer className="mr-1 h-4 w-4" />Imprimir / PDF</Button>
        </div>
        <p className="text-[10px] text-gray-400">Se redibuja al cambiar las dimensiones. La planta está a escala; la situación es esquemática.</p>
      </CardContent>
    </Card>
  );
}
