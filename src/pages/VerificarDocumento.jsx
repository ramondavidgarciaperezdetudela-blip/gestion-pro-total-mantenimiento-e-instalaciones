import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { CheckCircle2, XCircle, Clock, ShieldCheck, Loader2 } from 'lucide-react';

// Página PÚBLICA de verificación de un documento (se abre al escanear el QR).
export default function VerificarDocumento() {
  // El código puede venir de tres sitios según cómo se abra el enlace: la
  // dirección normal (?id=), detrás de la almohadilla (#/…?id=) —así es en el
  // programa instalado y en el móvil— o al final de la ruta. Se buscan los
  // tres, porque este enlace lo abre gente en su móvil desde una cámara de
  // fotos y no hay una segunda oportunidad para explicarlo.
  const docId = (() => {
    if (typeof window === 'undefined') return null;
    const href = window.location.href || '';
    const busca = (texto) => {
      const m = /[?&]id=([^&#/]+)/.exec(texto || '');
      return m ? decodeURIComponent(m[1]) : null;
    };
    return busca(window.location.search) || busca(window.location.hash) || busca(href);
  })();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!docId) {
      // Entrar aquí sin código no es un error: es lo que pasa al abrir la
      // página "a pelo" para ver cómo es. Se explica en vez de dar un fallo.
      setErr('Esta es la página que se abre al escanear el QR de un documento. '
        + 'Para comprobar uno, escanea su QR o abre el enlace que lleva su código.');
      setLoading(false);
      return;
    }
    base44.functions.invoke('verificarDocumento', { doc_id: docId })
      .then((res) => setData(res?.data || res))
      .catch((e) => {
        // Un 404 aquí no es "documento no encontrado": es que la función de
        // comprobación todavía no está publicada en el panel. Decirlo ahorra
        // buscar el fallo donde no está.
        const estado = e?.status ?? e?.response?.status ?? null;
        setErr(estado === 404
          ? 'La comprobación no está disponible: falta publicar la función «verificarDocumento» '
            + 'en el panel de Base44. Avisa a quien te ha mandado el documento.'
          : 'No se ha podido comprobar el documento ahora mismo. Inténtalo dentro de un rato.');
      })
      .finally(() => setLoading(false));
  }, [docId]);

  const money = (n) => (Number(n) || 0).toFixed(2) + ' €';

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ background: '#fff', borderRadius: 16, boxShadow: '0 10px 40px rgba(0,0,0,.12)', maxWidth: 460, width: '100%', overflow: 'hidden' }}>
        <div style={{ background: '#1e3a5f', color: '#fff', padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldCheck className="w-6 h-6" />
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>Verificación de documento</div>
            <div style={{ fontSize: 12, opacity: .8 }}>Gestión Pro Total</div>
          </div>
        </div>

        <div style={{ padding: 22 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>
              <Loader2 className="w-8 h-8 animate-spin" style={{ margin: '0 auto 10px' }} /> Comprobando…
            </div>
          ) : err ? (
            <p style={{ color: '#b91c1c', textAlign: 'center' }}>{err}</p>
          ) : !data?.found ? (
            <div style={{ textAlign: 'center', padding: 20 }}>
              <XCircle className="w-12 h-12" style={{ color: '#dc2626', margin: '0 auto 10px' }} />
              <p style={{ fontWeight: 700, color: '#dc2626' }}>Documento no encontrado</p>
              <p style={{ fontSize: 13, color: '#64748b' }}>No existe un documento con este código.</p>
            </div>
          ) : (
            <>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                {data.valido ? (
                  <>
                    <CheckCircle2 className="w-14 h-14" style={{ color: '#16a34a', margin: '0 auto 8px' }} />
                    <p style={{ fontWeight: 800, color: '#16a34a', fontSize: 18 }}>DOCUMENTO AUTÉNTICO</p>
                  </>
                ) : data.caducado ? (
                  <>
                    <Clock className="w-14 h-14" style={{ color: '#d97706', margin: '0 auto 8px' }} />
                    <p style={{ fontWeight: 800, color: '#d97706', fontSize: 18 }}>VERIFICACIÓN CADUCADA</p>
                    <p style={{ fontSize: 12, color: '#64748b' }}>El periodo de verificación de este documento ha finalizado.</p>
                  </>
                ) : (
                  <>
                    <XCircle className="w-14 h-14" style={{ color: '#dc2626', margin: '0 auto 8px' }} />
                    <p style={{ fontWeight: 800, color: '#dc2626', fontSize: 18 }}>VERIFICACIÓN NO DISPONIBLE</p>
                  </>
                )}
              </div>

              {/*
                * Los datos van dentro de «documento». Se leen con cuidado
                * porque esta página la abre un cliente con la cámara del
                * móvil: si la respuesta viniera sin ese bloque (una versión
                * antigua de la función en el panel, por ejemplo), antes se
                * caía entera y salía «La página no se cargó correctamente».
                * Más vale enseñar el sello de auténtico con los huecos a
                * rayas que una pantalla de error.
                */}
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden', fontSize: 14 }}>
                {[
                  ['Tipo', (data.documento?.tipo || '').toUpperCase()],
                  ['Número', data.documento?.numero || '—'],
                  ['Fecha', data.documento?.fecha || '—'],
                  ['Cliente', data.documento?.cliente || '—'],
                  ['Importe', money(data.documento?.total)],
                  ['Estado', data.documento?.estado || '—'],
                  ['Firmado', data.documento?.firmado ? `Sí${data.documento.firma_fecha ? ' · ' + data.documento.firma_fecha : ''}` : 'No'],
                ].map(([k, v], i) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: i % 2 ? '#f8fafc' : '#fff' }}>
                    <span style={{ color: '#64748b' }}>{k}</span>
                    <span style={{ fontWeight: 600, textAlign: 'right' }}>{v}</span>
                  </div>
                ))}
              </div>

              {data.empresa?.nombre && (
                <p style={{ textAlign: 'center', fontSize: 12, color: '#64748b', marginTop: 12 }}>
                  Emitido por <b>{data.empresa.nombre}</b>{data.empresa.nif ? ` · ${data.empresa.nif}` : ''}
                </p>
              )}
              {data.valido && data.verify_expires && (
                <p style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', marginTop: 6 }}>
                  Verificación válida hasta {new Date(data.verify_expires).toLocaleDateString('es-ES')}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
