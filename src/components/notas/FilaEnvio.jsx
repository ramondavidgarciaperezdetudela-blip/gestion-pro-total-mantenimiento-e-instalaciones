import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle, Mail, Copy, PenLine, Pencil, Printer, CheckCircle2, Clock, RotateCw, Trash2, Loader2 } from 'lucide-react';
import { estadoDe, estaSinEnviar, fechaLarga } from '@/lib/notasInformativas';

/** Una fila de envío: estado y las acciones que tocan según esté firmada o no. */
export default function FilaEnvio({ envio, onWhatsApp, onCorreo, enviandoCorreo = false, onCopiar, onFirmar, onImprimir, onEditar, onReenviar, onBorrar, mostrarNota = false }) {
  const firmada = envio.status === 'firmada';
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2 last:border-0" data-envio={envio.id}>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{mostrarNota ? envio.nota_title : envio.contact_name}</p>
        <p className={`flex items-center gap-1 text-xs ${firmada ? 'text-green-700' : estaSinEnviar(envio) ? 'text-slate-500' : 'text-amber-700'}`} data-estado-envio={estaSinEnviar(envio) ? 'sin-enviar' : firmada ? 'firmada' : 'enviada'}>
          {firmada ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
          {estadoDe(envio)}{firmada && envio.signed_at ? ` · ${fechaLarga(envio.signed_at)}` : ''}
        </p>
      </div>
      {!firmada && onEditar && <Button size="sm" variant="outline" onClick={() => onEditar(envio)} title="Editar el texto de este cliente" data-testid="editar-envio"><Pencil className="h-4 w-4" /></Button>}
      {!firmada && onWhatsApp && <Button size="sm" variant="outline" onClick={() => onWhatsApp(envio)} title="Enviar por WhatsApp"><MessageCircle className="h-4 w-4" /></Button>}
      {!firmada && onCorreo && (
        <Button size="sm" variant="outline" disabled={enviandoCorreo} onClick={() => onCorreo(envio)} title="Enviar por correo (se manda solo, sin abrir el gestor de correo)">
          {enviandoCorreo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
        </Button>
      )}
      {!firmada && onCopiar && <Button size="sm" variant="outline" onClick={() => onCopiar(envio)} title="Copiar enlace"><Copy className="h-4 w-4" /></Button>}
      {!firmada && onFirmar && <Button size="sm" variant="outline" className="gap-1" onClick={() => onFirmar(envio)}><PenLine className="h-4 w-4" />Firmar aquí</Button>}
      {onImprimir && <Button size="sm" variant={firmada ? 'default' : 'outline'} className="gap-1" onClick={() => onImprimir(envio)} data-testid="imprimir-nota"><Printer className="h-4 w-4" />Imprimir</Button>}
      {onReenviar && (
        <Button size="sm" variant="outline" className="gap-1" onClick={() => onReenviar(envio)} title="Prepara un enlace nuevo para este cliente, por si no le llegó o no se acuerda" data-testid="reenviar-nota">
          <RotateCw className="h-4 w-4" />{firmada ? 'Enviar de nuevo' : 'Reenviar'}
        </Button>
      )}
      {onBorrar && (
        <Button size="sm" variant="outline" className="gap-1 text-red-600 border-red-200 hover:bg-red-50" onClick={() => onBorrar(envio)} title={firmada ? 'Borra esta firma: no quedará constancia en la ficha del cliente' : 'Borra este envío'} data-testid="borrar-envio">
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
