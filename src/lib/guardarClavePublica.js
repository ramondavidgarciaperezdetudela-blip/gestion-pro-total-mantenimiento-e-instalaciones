import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { anadirEntrada, registrarGuardado } from '@/lib/clavePublica';

registrarGuardado(async (entidad, id, entrada) => {
  try {
    const actual = (await base44.entities[entidad].filter({ id }))?.[0];
    await base44.entities[entidad].update(id, { public_token: anadirEntrada(actual?.public_token, entrada) });
  } catch {
    toast.error('No se ha podido activar el enlace que acabas de preparar. Comprueba la conexión y envíalo otra vez.', { duration: 15000 });
  }
});
