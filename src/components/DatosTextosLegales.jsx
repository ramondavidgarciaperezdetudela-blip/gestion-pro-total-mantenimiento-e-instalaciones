import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Scale, Save, Eye, Printer, FileDown } from 'lucide-react';
import EnlaceLegal from '@/components/EnlaceLegal';
import { DOCUMENTOS_LEGALES, imprimirLegal, pdfLegal } from '@/lib/documentosLegales';
import { faltanDatos, publicarDatosLegales, construirDatosLegales } from '@/lib/datosLegales';

const CAMPOS = [
  ['email_privacidad', 'Email para privacidad', 'Si se deja vacío se usa el email de la empresa'],
  ['ciudad_tribunales', 'Ciudad de los tribunales', 'Si se deja vacío se usa la población de la empresa'],
  ['registro_mercantil', 'Inscripción en el Registro Mercantil', 'Solo sociedades: tomo, folio y hoja'],
  ['dpd', 'Delegado de protección de datos', 'Vacío: sale "No designado"'],
  ['pasarela_pago', 'Pasarela de pago', 'Por ejemplo Stripe o Redsys'],
  ['proveedor_alojamiento', 'Proveedor de alojamiento', 'Donde está tu web o servidor'],
  ['encargo_url', 'Contrato de encargado de tratamiento', 'Enlace o anexo, si lo tienes'],
];

const CAMPOS_TITULAR = [
  ['titular_nombre', 'Nombre o razón social del titular', 'Autor o vendedor del programa'],
  ['titular_nif', 'NIF del titular', 'NIF o CIF'],
  ['titular_domicilio', 'Domicilio del titular', 'Dirección completa'],
];
const BOTON = 'inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100';

export default function DatosTextosLegales({ empresa, onCambio, onGuardar, guardado }) {
  const faltan = faltanDatos(empresa);
  const extra = empresa.legal_config || {};
  const [aviso, setAviso] = useState('');
  const conDatos = (accion) => async () => { publicarDatosLegales(empresa); setAviso('Preparando el documento...'); setAviso(await accion()); };
  const usarMiEmpresa = () => {
    const d = construirDatosLegales(empresa);
    onCambio('titular_nombre', d.nombre); onCambio('titular_nif', d.nif); onCambio('titular_domicilio', d.domicilio);
  };
  const campo = ([id, etiqueta, ayuda]) => (
    <div key={id}>
      <label className="text-sm font-medium text-gray-700">{etiqueta}</label>
      <Input className="mt-1" value={extra[id] || ''} onChange={(e) => onCambio(id, e.target.value)} data-prueba={`legal-${id}`} />
      <p className="mt-0.5 text-xs text-gray-400">{ayuda} (opcional)</p>
    </div>
  );
  return (
    <Card data-prueba="textos-legales">
      <CardHeader><CardTitle className="flex items-center gap-2"><Scale className="w-5 h-5" />Textos legales</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-600">Se rellenan solos con la ficha de "Datos empresa". Al cambiar un dato y guardar, cambian también.</p>
        {faltan.length > 0 && <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900" data-prueba="faltan-legales">Faltan datos obligatorios: {faltan.join(', ')}.</p>}

        <h3 className="text-sm font-semibold text-gray-900">Documentos</h3>
        <ul className="space-y-2">
          {DOCUMENTOS_LEGALES.map(([p, t]) => (
            <li key={p} className="rounded-lg border border-slate-200 p-3">
              <p className="mb-2 text-sm font-medium text-gray-900">{t}</p>
              <div className="flex flex-wrap gap-2" onClickCapture={() => publicarDatosLegales(empresa)}>
                <EnlaceLegal pagina={p} data-prueba={`ver-${p}`} className={BOTON}><Eye className="h-4 w-4" />Abrir</EnlaceLegal>
                <button type="button" className={BOTON} onClick={conDatos(() => imprimirLegal(p))} data-prueba={`imprimir-${p}`}><Printer className="h-4 w-4" />Imprimir</button>
                <button type="button" className={BOTON} onClick={conDatos(() => pdfLegal(p))} data-prueba={`pdf-${p}`}><FileDown className="h-4 w-4" />PDF</button>
              </div>
            </li>
          ))}
        </ul>
        {aviso && <p className="text-sm text-gray-700" role="status" data-prueba="aviso-legales">{aviso}</p>}

        <h3 className="text-sm font-semibold text-gray-900">Datos complementarios</h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{CAMPOS.map(campo)}</div>

        <h3 className="text-sm font-semibold text-gray-900">Titular del programa (solo Términos y EULA)</h3>
        <p className="text-xs text-gray-500">Es quien vende la licencia del programa. Déjalo vacío si no eres tú.</p>
        <Button variant="outline" size="sm" onClick={usarMiEmpresa} data-prueba="titular-mi-empresa">Usar los datos de mi empresa</Button>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">{CAMPOS_TITULAR.map(campo)}</div>
        <Button onClick={onGuardar} className="w-full bg-blue-600"><Save className="w-4 h-4 mr-2" />{guardado ? '¡Guardado!' : 'Guardar'}</Button>
      </CardContent>
    </Card>
  );
}
