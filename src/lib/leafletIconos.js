// Iconos de los marcadores de Leaflet servidos desde el propio programa.
// Antes se pedían a unpkg.com / cdnjs.cloudflare.com: cada vez que se abría un mapa se enviaba la
// IP del usuario a un tercero sin avisar (RGPD, arts. 5 y 13) y, sin internet, no salían los marcadores.
import L from 'leaflet';
import icono2x from 'leaflet/dist/images/marker-icon-2x.png';
import icono from 'leaflet/dist/images/marker-icon.png';
import sombra from 'leaflet/dist/images/marker-shadow.png';

let hecho = false;
export function iconosLeafletLocales() {
  if (hecho) return;
  hecho = true;
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({ iconRetinaUrl: icono2x, iconUrl: icono, shadowUrl: sombra });
}
iconosLeafletLocales();
