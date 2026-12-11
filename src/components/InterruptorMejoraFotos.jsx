import React, { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { mejoraActivada, fijarMejora } from '@/lib/mejorarFoto';

/** Interruptor: mejorar las fotos automáticamente al subirlas (sin internet). */
export default function InterruptorMejoraFotos() {
  const [activa, setActiva] = useState(() => mejoraActivada());
  return (
    <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 cursor-pointer" data-prueba="mejora-fotos">
      <ImagePlus className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-800">Mejorar las fotos automáticamente</span>
        <span className="block text-xs text-slate-600">
          Al subir una foto se corrigen la luz, el color, el enfoque y el ruido. Se hace en el propio aparato, sin internet y sin gastar créditos.
          Las cámaras de las tablets se ven mucho mejor, pero no se inventa detalle que la cámara no captó.
        </span>
      </span>
      <input type="checkbox" className="mt-1 h-5 w-5" checked={activa} onChange={(e) => { setActiva(e.target.checked); fijarMejora(e.target.checked); }} />
    </label>
  );
}
