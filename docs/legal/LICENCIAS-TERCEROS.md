# Licencias de componentes de terceros

Gestión Pro Total 1.180.0 incluye bibliotecas de código abierto. **No forman parte de la autoría reclamada** y conservan su propia licencia. Esta lista sale de las dependencias directas de `package.json` (`dependencies`) y se regenera al publicar una versión.

| Paquete | Versión | Licencia |
|---|---|---|
| @base44/sdk | 0.8.57 | MIT |
| @base44/vite-plugin | 1.0.50 | MIT |
| @bcyesil/capacitor-plugin-printer | 0.0.6 | MIT |
| @capacitor/android | 8.4.0 | MIT |
| @capacitor/app | 8.1.2 | MIT |
| @capacitor/core | 8.4.0 | MIT |
| @capacitor/filesystem | 8.1.3 | MIT |
| @capacitor/share | 8.0.1 | MIT |
| @hello-pangea/dnd | 17.0.0 | Apache-2.0 |
| @hookform/resolvers | 4.1.3 | MIT |
| @mlightcad/libredwg-web | 0.8.3 | GPL-3.0 |
| @radix-ui/react-accordion | 1.2.12 | MIT |
| @radix-ui/react-alert-dialog | 1.1.15 | MIT |
| @radix-ui/react-aspect-ratio | 1.1.7 | MIT |
| @radix-ui/react-avatar | 1.1.10 | MIT |
| @radix-ui/react-checkbox | 1.3.3 | MIT |
| @radix-ui/react-collapsible | 1.1.12 | MIT |
| @radix-ui/react-context-menu | 2.2.16 | MIT |
| @radix-ui/react-dialog | 1.1.15 | MIT |
| @radix-ui/react-dropdown-menu | 2.1.16 | MIT |
| @radix-ui/react-hover-card | 1.1.15 | MIT |
| @radix-ui/react-label | 2.1.7 | MIT |
| @radix-ui/react-menubar | 1.1.16 | MIT |
| @radix-ui/react-navigation-menu | 1.2.14 | MIT |
| @radix-ui/react-popover | 1.1.15 | MIT |
| @radix-ui/react-progress | 1.1.7 | MIT |
| @radix-ui/react-radio-group | 1.3.8 | MIT |
| @radix-ui/react-scroll-area | 1.2.10 | MIT |
| @radix-ui/react-select | 2.2.6 | MIT |
| @radix-ui/react-separator | 1.1.7 | MIT |
| @radix-ui/react-slider | 1.3.6 | MIT |
| @radix-ui/react-slot | 1.2.3 | MIT |
| @radix-ui/react-switch | 1.2.6 | MIT |
| @radix-ui/react-tabs | 1.1.13 | MIT |
| @radix-ui/react-toast | 1.2.15 | MIT |
| @radix-ui/react-toggle | 1.1.10 | MIT |
| @radix-ui/react-toggle-group | 1.1.11 | MIT |
| @radix-ui/react-tooltip | 1.2.8 | MIT |
| @stripe/react-stripe-js | 3.10.0 | MIT |
| @stripe/stripe-js | 5.10.0 | MIT |
| @tanstack/react-query | 5.89.0 | MIT |
| canvas-confetti | 1.9.4 | ISC |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| clsx | 2.1.1 | MIT |
| cmdk | 1.1.1 | MIT |
| date-fns | 3.6.0 | MIT |
| electron-updater | 6.8.9 | MIT |
| embla-carousel-react | 8.6.0 | MIT |
| framer-motion | 11.16.4 | MIT |
| html2canvas | 1.4.1 | MIT |
| input-otp | 1.4.2 | MIT |
| jspdf | 4.0.0 | MIT |
| lodash | 4.17.21 | MIT |
| lucide-react | 0.475.0 | ISC |
| moment | 2.30.1 | MIT |
| next-themes | 0.4.6 | MIT |
| pdfjs-dist | 4.10.38 | Apache-2.0 |
| qrcode | 1.5.4 | MIT |
| react | 18.3.1 | MIT |
| react-day-picker | 8.10.1 | MIT |
| react-dom | 18.3.1 | MIT |
| react-hook-form | 7.63.0 | MIT |
| react-hot-toast | 2.6.0 | MIT |
| react-leaflet | 4.2.1 | Hippocratic-2.1 |
| react-markdown | 9.1.0 | MIT |
| react-quill | 2.0.0 | MIT |
| react-resizable-panels | 2.1.9 | MIT |
| react-router-dom | 6.30.1 | MIT |
| recharts | 2.15.4 | MIT |
| sonner | 2.0.7 | MIT |
| tailwind-merge | 3.3.1 | MIT |
| tailwindcss-animate | 1.0.7 | MIT |
| three | 0.171.0 | MIT |
| vaul | 1.1.2 | MIT |
| xlsx | 0.18.5 | Apache-2.0 |
| zod | 3.25.76 | MIT |

## Puntos que conviene revisar antes de distribuir

- **`@mlightcad/libredwg-web` (GPL-3.0).** Se usa solo para importar planos DWG (`src/lib/planoDwgImport.js`). La GPL-3.0 es una licencia de copyleft: si se distribuye el programa con esa biblioteca dentro, puede obligar a ofrecer el código fuente de la parte enlazada bajo la misma licencia. Opciones: (a) pedir asesoramiento jurídico, (b) sustituirla o convertir DWG a DXF fuera del programa, (c) quitarla del paquete comercial. Hasta decidirlo, no se puede afirmar que el programa se distribuya sin obligaciones de copyleft.
- **`react-leaflet` (Hippocratic-2.1).** Es una licencia «ética» con condiciones de uso propias, no aprobada por la OSI. Conviene leerla antes de un uso comercial.
- **`xlsx` 0.18.5 (Apache-2.0)** y las demás (MIT, ISC, Apache-2.0) solo exigen conservar el aviso de copyright y la licencia.
- Las dependencias de desarrollo (`devDependencies`) no se distribuyen dentro del programa.

Este documento es informativo y no es asesoramiento jurídico.
