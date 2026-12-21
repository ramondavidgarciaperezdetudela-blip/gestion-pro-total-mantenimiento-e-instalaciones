import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Scale, Save } from 'lucide-react';
import EnlaceLegal from '@/components/EnlaceLegal';
import { faltanDatos, publicarDatosLegales } from '@/lib/datosLegales';

const CAMPOS = [
  ['email_privacidad', 'Email para privacidad', 'Si se deja vacío se usa el email de la empresa'],
  ['ciudad_tribunales', 'Ciudad de los tribunales', 'Si se deja vacío se usa la población de la empresa'],
  ['registro_mercantil', 'Inscripción en el Registro Mercantil', 'Solo sociedades: tomo, folio y hoja'],
  ['dpd', 'Delegado de protección de datos', 'Vacío: sale "No designado"'],
  ['pasarela_pago', 'Pasarela de pago', 'Por ejemplo Stripe o Redsys'],
  ['proveedor_alojamiento', 'Proveedor de alojamiento', 'Donde está tu web o servidor'],
  ['encargo_url', 'Contrato de encargado de tratamiento', 'Enlace o anexo, si lo tienes'],
];

export default function DatosTextosLegales({ empresa, onCambio, onGuardar, guardado }) {
  const faltan = faltanDatos(empresa);
  const extra = empresa.legal_config || {};
  return (
    <Card className="mt-4" data-prueba="textos-legales">
      <CardHeader><CardTitle className="flex items-center gap-2"><Scale className="w-5 h-5" />Textos legales</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-600">El Aviso Legal y las políticas de Privacidad y Cookies se rellenan solos con los datos de arriba. Al cambiar un dato y guardar, cambian también.</p>
        {faltan.length > 0 && <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900" data-prueba="faltan-legales">Faltan datos obligatorios: {faltan.join(', ')}.</p>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {CAMPOS.map(([id, etiqueta, ayuda]) => (
            <div key={id}>
              <label className="text-sm font-medium text-gray-700">{etiqueta}</label>
              <Input className="mt-1" value={extra[id] || ''} onChange={(e) => onCambio(id, e.target.value)} data-prueba={`legal-${id}`} />
              <p className="mt-0.5 text-xs text-gray-400">{ayuda} (opcional)</p>
            </div>
          ))}
        </div>
        <Button onClick={onGuardar} className="w-full bg-blue-600"><Save className="w-4 h-4 mr-2" />{guardado ? '¡Guardado!' : 'Guardar'}</Button>
        <div className="flex flex-wrap gap-2" onClickCapture={() => publicarDatosLegales(empresa)}>
          {[['aviso-legal', 'Ver Aviso Legal'], ['privacidad', 'Ver Privacidad'], ['cookies', 'Ver Cookies']].map(([p, t]) => (
            <EnlaceLegal key={p} pagina={p} data-prueba={`ver-${p}`} className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-100">{t}</EnlaceLegal>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
