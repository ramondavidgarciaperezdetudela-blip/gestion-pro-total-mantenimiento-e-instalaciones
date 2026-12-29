# Changelog — Gestión Pro Total

Todos los cambios notables de **Gestión Pro Total Mantenimiento e Instalaciones** se documentan en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es/1.1.0/) y este proyecto sigue [Versionado Semántico](https://semver.org/lang/es/).

---

## [1.103.1] — 2026-11-06

### Corregido
- **Documentos en el móvil: ya se ven el número y el cliente.** En pantallas pequeñas la tarjeta de cada presupuesto, factura o recibo solo mostraba el importe; ahora va en dos filas: arriba el tipo, número, referencia y cliente, y abajo el importe, el estado y los botones.
- **Abrir documentos en el móvil es más fácil.** Toda la zona de datos de la tarjeta abre el documento, y hay un botón azul **«Ver»** en cada tarjeta. La vista previa aprovecha mejor la pantalla y la tabla de líneas se desplaza en horizontal en lugar de apretarse.
- Los botones Editar, Duplicar y Borrar quedan siempre visibles en el móvil (antes solo aparecían al pasar el ratón).

---

## [1.202.0] - 2026-12-29

### Añadido
- **Descuento de compra al importar tarifas.** Si el Excel del proveedor trae PVP, se pone el descuento general y, si hace falta, uno por familia (comienzo de la referencia). Coste = PVP menos descuento. Se recuerda para la próxima tarifa de ese proveedor.
- **Vista previa antes de guardar:** artículos nuevos, cuántos suben o bajan de coste, los mayores cambios y las filas que no se importan, con su motivo.

### Cambiado
- Al volver a subir una tarifa se mantienen el descuento y el margen propios de cada artículo (se puede desmarcar) y solo se guarda lo que ha cambiado.
- La pregunta del IVA dice lo que hace: dejar los precios como vienen o sumarles el IVA.

### Corregido
- Si no se puede leer la tarifa guardada, la importación se detiene. Antes seguía y podía duplicar todos los artículos.

## [1.201.5] - 2026-12-27

### Añadido
- **Aviso de cuántos envíos no tienen correo válido.** Para empresas con clientes mixtos (unos con correo guardado, otros solo con teléfono), el aviso junto al botón de correo masivo dice cuántos de los que faltan por enviar no tienen correo y por eso solo se pueden mandar por WhatsApp, uno a uno.

## [1.201.4] - 2026-12-26

### Añadido
- **Aviso al mandar WhatsApp a varios clientes seguidos.** WhatsApp sigue igual (se abre con el texto listo y hay que pulsar enviar), pensado para envíos sueltos. Si en la misma nota se manda WhatsApp varias veces seguidas, sale un aviso recomendando el botón de correo para lo que quede: el correo ya se manda solo y no tiene riesgo, mientras que WhatsApp puede llegar a bloquear el número de la empresa si detecta un patrón de envío masivo. También aparece una nota junto al botón de correo masivo explicando cuándo usar cada canal.

## [1.201.3] - 2026-12-26

### Corregido
- **Respaldo si el envío automático de correo no está disponible.** En la versión sin Base44 (la de los instaladores) no hay servidor de correo propio, así que el correo automático de 1.201.2 fallaba sin alternativa. Ahora, si el envío automático no se puede hacer (por el motivo que sea), se abre el correo ya escrito para mandarlo a mano, como siempre se hizo.

## [1.201.2] - 2026-12-26

### Cambiado
- **El correo de la nota informativa se manda solo, sin abrir Gmail/Outlook ni nada parecido.** Antes dejaba el mensaje escrito en el gestor de correo y había que pulsar enviar; ahora se manda directamente desde el servidor al pulsar el botón, igual que ya hacía el envío masivo. Funciona igual desde el móvil, la tablet o el ordenador.
- WhatsApp se queda como estaba: abre la conversación con el mensaje ya escrito y el enlace listo, y hay que pulsar enviar. WhatsApp no deja que ningún programa mande mensajes por tu cuenta sin que tú lo pulses; la única forma de que se mande solo es contratando la API oficial de WhatsApp Business (de Meta), con verificación de empresa, un número aparte y coste por conversación.

## [1.201.1] - 2026-12-26

### Corregido
- **El enlace de las notas informativas (WhatsApp y correo) daba error al abrirlo.** Al no tener cuenta, el cliente se encontraba con la pantalla de acceso en vez de con la nota: faltaba añadir `/nota-publica` a la lista de enlaces públicos (como ya tenían presupuesto, SAT y verificación de documento).

### Añadido
- **Borrar un envío de una nota informativa.** Útil para quitar una prueba (aunque esté firmada) sin que quede constancia en la ficha del cliente.
- **Botón «Reenviar» / «Enviar de nuevo».** Prepara un enlace nuevo para el mismo cliente, por si no le llegó o no se acuerda; funciona igual esté la nota firmada o no.

### Fiabilidad
- Nueva comprobación automática (`test:rutas-publicas`) que avisa si alguna página que abre un cliente sin cuenta se queda fuera de la lista de rutas públicas, para que este fallo no se repita con otra página futura.

## [1.201.0] - 2026-12-26

### Seguridad
- Los enlaces de presupuesto y parte de SAT llevan una clave secreta. Sin ella no se puede ver, aceptar ni rechazar nada.
- Los enlaces enviados antes de esta versión dejan de abrir: hay que volver a enviarlos.
- Hay que publicar en Base44 las entidades Invoice y SATOrder, las funciones y la aplicación a la vez.

## [1.200.2] - 2026-12-25

### Seguridad
- Los textos de clientes, notas y proveedores ya no pueden ejecutar código en las ventanas de impresión y vistas previas.
- Los correos que envía el programa muestran esos textos como texto, nunca como HTML.
- El recordatorio de citas solo puede lanzarse una vez al día.
- Servidor propio y escritorio: cerradas dos formas de llegar a la red interna.
- Librerías actualizadas y retiradas tres que no se usaban (una tenía un fallo de inyección).

## [1.200.1] - 2026-12-22

### Corregido
- La cuenta administradora de las reglas de acceso y del servidor propio pasa a ser kairigarcia.gestionprototal@gmail.com (antes, con la errata "kairigardia"). En Base44 hay que publicar los cambios de entidades.

## [1.200.0] - 2026-12-22

### Añadido
- Pestaña "Textos legales" en Configuración: datos complementarios (registro mercantil, DPD, pasarela de pago y otros) y los cinco documentos con Abrir, Imprimir y PDF.
- Titular del programa para rellenar Términos y EULA.

### Corregido
- Imprimir y descargar los textos legales usa la impresión y el PDF del programa (también en Android).

## [1.199.0] - 2026-12-22

### Añadido
- Aviso Legal, Privacidad y Cookies se rellenan solos con la ficha de la empresa y cambian al guardar. Nuevo bloque "Textos legales" en Configuración > Datos empresa con los datos opcionales (email de privacidad, tribunales, registro mercantil, DPD, pasarela, alojamiento, encargo).
- Visor de los textos legales dentro del programa, con Imprimir / PDF y Descargar.

## [1.198.1]

### Seguridad y legal (auditoría RGPD / LOPDGDD / LSSI-CE)
- **Banner de cookies** con "Aceptar todas", "Rechazar todas" y "Configurar" del mismo tamaño. Categorías técnicas, preferencias, analítica y marketing; la elección caduca a los 12 meses y se cambia desde el pie de página.
- **Páginas legales nuevas:** Aviso Legal (art. 10 LSSI-CE) y Política de Cookies; Política de Privacidad reescrita con los arts. 13 y 14 del RGPD (responsable, finalidades, base jurídica, plazos, destinatarios, derechos, AEPD). Enlaces en el pie y en la pantalla de licencia. Hay que rellenar los datos entre corchetes.
- **Sin terceros antes del permiso:** las fuentes (Inter, JetBrains Mono, Archivo) y los iconos de los mapas salen del propio programa, ya no se piden a Google, unpkg ni cdnjs. Los logotipos de empresas (Clearbit, DuckDuckGo, Google) solo se piden si se aceptan las cookies de preferencias.
- **Servidor:** se quita el CORS abierto (`*`) del proxy de la API, se añaden HSTS, Content-Security-Policy, Permissions-Policy, cifrados más seguros y se oculta la versión de nginx.

---

## [1.198.0]

### Añadido
- **Plano: seis menús nuevos con todos sus equipos.** Aerotermia, Solar térmica, UTA (climatizadora), VRV / VRF, Gas y Agua sanitaria (fontanería). Cada menú trae sus equipos propios (131 nuevos, con dibujo en el mismo estilo ilustrado) y además los equipos de otros menús que se usan en esa instalación, para no tener que ir saltando de uno a otro.
- **Aerotermia:** unidades monobloc y split, módulo hidráulico interior, compacta con depósito de ACS, interacumulador, resistencia de apoyo, válvula de 3 vías, circulador modulante, botella de equilibrio, filtro magnético, flujostato, controlador y sondas.
- **Solar térmica:** captador plano, de tubos de vacío y termosifón, estructura, estación solar, centralita diferencial, vasos de expansión y de protección, purgador, válvula de seguridad, disipador de calor, intercambiador externo, mezcladora antiquemaduras y llenado de glicol.
- **UTA:** módulos de ventilador de impulsión y retorno, mezcla, filtros, baterías de agua fría, agua caliente, eléctrica y de expansión directa, recuperadores rotativo y de placas, humidificador, silenciador, compuertas con servomotor, sondas, presostatos, termostato antihielo, variador y cuadro de control.
- **VRV / VRF:** exteriores de 2 y 3 tubos y modulares, cassette de 4 y 2 vías, conductos, mural, suelo, módulo hidrónico, selector de ramal, derivaciones refnet, mandos, control centralizado, pasarela BMS y detección de fugas.
- **Gas y fontanería:** contador, regulador, llaves, electroválvula, detectores de gas y CO, cocina, horno, calderas, depósito de GLP, bombona, evacuación de humos, grupos de presión, hidroacumulador, termos, calentador instantáneo, sanitarios y antiariete.
- **Barra de herramientas del plano:** tres líneas nuevas con su icono: circuito solar de ida, circuito solar de retorno y retorno de ACS. Salen en la leyenda, la numeración, el DXF, el PDF, el 3D y el presupuesto de tuberías.
- Prueba automática del catálogo nuevo (apartados, dibujos y líneas).

---

## [1.197.0]

### Simulador: calefacción, gas, fontanería y solar
- Cinco simuladores nuevos en el selector: calefacción con caldera de gas de condensación, instalación de gas natural, fontanería con grupo de presión y agua caliente, solar fotovoltaica y solar térmica. Cada uno con sus datos, su esquema y todos sus elementos pulsables.
- Calefacción: circulador, vaso de expansión, presión, lodos, aire, ionización, tiro de humos, condensados, termostato, sonda y polaridad. Gas: regulador, contador, electroválvula, detector, fugas por zona, ventilación, CO y prueba de estanqueidad. Fontanería: acometida, filtro, depósito, bomba, presostato, vaso, fugas, termo y legionela. Fotovoltaica: cadenas, sombras, diodo de paso, aislamiento, PID, inversor y red. Solar térmica: bomba, centralita, sondas, antirretorno, estancamiento, glicol y apoyo.
- UTA revisada: el regulador de la válvula de 3 vías pasa a ser un PI que no depende del paso de cálculo y se estabiliza en la consigna sin oscilar.
- Esquemas de enfriadora, UTA y VRF con los carteles reordenados para que no se solapen.

### Documentos y fichas
- Nuevos tipos de equipo en documentos, órdenes de servicio, fichas de máquinas, diario de equipos, inventario e informe de aseguradora: grupo de frío, central, enfriadoras, torre, UTA, VRF, conductos, aerotermia (monobloc, split, ACS), calderas, termos, gas, fontanería, grupo de presión, solar fotovoltaica y solar térmica.
- Los documentos tienen un campo nuevo de modo de funcionamiento: verano (refrigeración), invierno (calefacción), reversible o solo ACS.

## [1.196.0]

### Simulador: elegir tipo y muchos más fallos
- Al abrir Simulación se pide primero el tipo de simulador: refrigeración (cámara), climatización (split), grupo de frío, conductos, enfriadora por aire, enfriadora por agua con torre de refrigeración, UTA y VRV/VRF. Cada uno con sus datos editables, su esquema y sus elementos pulsables.
- Nuevos fallos en frío y clima: apertura de la válvula de expansión (de cerrada a inundada), fugas de gas refrigerante por zona (evaporador, condensador, soldadura, Schrader, visor) con carga que se pierde, y recarga.
- Red eléctrica: monofásica o trifásica, falta de fase R/S/T, secuencia invertida, falta de neutro, sin tensión, tensión baja o alta, diferencial, cable de mando cortado, cable del ventilador y comunicación entre condensadora y evaporadora.
- Enfriadora: flujostato, antihielo, filtro Y, bombas, torre (nivel, ventilador, incrustación). UTA: filtros, compuertas, batería, válvula de 3 vías, humo. VRV/VRF: EEV por unidad interior, bus F1-F2, direcciones y placa exterior.
- Documentos, órdenes de servicio, fichas de máquinas, diario de equipos e informe de aseguradora: nuevos tipos de equipo (grupo de frío, central frigorífica, enfriadora por aire y por agua, torre de refrigeración, UTA, VRF/VRV, conductos, condensador evaporativo, enfriador seco, túnel de congelación).
- Se retira del repositorio un archivo de pruebas que se había colado en la 1.195.0.

## [1.195.0] - 2026-12-20

### Añadido
- **Simulador: esquema mucho más grande y legible.** Los tres esquemas (cámara frigorífica, climatización y ventilación) se han redibujado con más espacio, letra mayor y los carteles de presiones, temperaturas y valores colocados sin pisarse. Botón "Esquema grande" para ocultar los controles y dejar el dibujo a todo el ancho.
- **Elementos interactivos:** al pulsar cualquier elemento del esquema (compresor, condensador, ventiladores, válvulas, presostatos, filtro, resistencias, sondas, puerta, seta...) se abre una ventana con su estado, para qué sirve y las opciones (encender, apagar, marcha lenta, averías) explicando antes qué pasará. Cada opción puesta se marca y hay un botón para volver a su estado normal.
- **Más averías y elementos que fallan:** resistencias de desescarche quemadas, sonda de fin de desescarche averiada, sonda de la cámara o del local descalibrada, contactor pegado o que no cierra, placa electrónica averiada, válvula de 4 vías atascada, con sus avisos y su efecto en presiones, consumos y temperaturas. Ya son más de 70 averías para cámaras, clima y ventilación.

### Corregido
- **Forzar desescarche** ahora funciona: empieza al momento, dura un mínimo de 7 minutos simulados, se ve una barra de progreso en la cámara y se funde el hielo (con resistencias quemadas no se funde). También se puede cortar a mano.
- Las averías rápidas y el diagnóstico pasan debajo del esquema para que el dibujo quede arriba.

### Cambiado
- **Plano: líneas de alta y de baja.** Dos botones nuevos en la barra para dibujar la línea de baja (aspiración, azul) y la de alta (líquido, roja), cada una con su color en el plano y en la leyenda. La tubería con las dos sigue disponible.
- **Iconos de la barra de herramientas ilustrados**, al estilo de los de los elementos (pared de ladrillo, cámara, calculadora, cota, lápiz, goma, tijeras, tuberías, conducto, desagüe, cable, grifos, radiador, gas...) para distinguir cada herramienta de un vistazo. Las versiones "a mano" llevan un lápiz.

## [1.194.0] - 2026-12-20

### Cambiado
- **Plano: barra de herramientas compacta y siempre a la vista.** Los iconos por categorías (Refrigeración, Climatización, Electricidad...), el buscador, Guardar, PDF y Visor 3D van en una sola franja encima del dibujo, y debajo las herramientas de dibujo, edición y conexiones solo con iconos (el activo muestra su nombre). El dibujo empieza mucho más arriba y la barra se queda fija al bajar, sin tener que subir a buscar elementos. CAD, cuadrícula, zoom y capas están en "Más herramientas". Se puede ocultar la barra.
- Se corrige un ajuste global de la hoja de estilos que impedía que cualquier barra pudiera quedarse fija arriba.

## [1.193.0] - 2026-12-20

### Corregido
- **Copias de seguridad grandes: ya no se cierra el programa al restaurar.** La copia se lee del fichero por partes, registro a registro, y se va restaurando sobre la marcha sin cargarla entera en memoria. Con una copia de 66 MB y 20.400 registros la memoria no pasó de 266 MB. Al crear la copia ya se escribía sección a sección. Se lee cualquier copia de versiones anteriores y las secciones nuevas se incluyen sin tocar nada.
- **Planos sin cliente vinculado.** En la versión de escritorio el enlace desde la ficha del cliente perdía el cliente y el plano; ahora lo respeta. Al guardar un plano se enlaza solo con el cliente por su nombre o avisa de que no tiene cliente.

### Añadido
- **Apartado "Planos" en la ficha de cada cliente** con el plano, su vista 3D, el último cálculo y equipos recomendados y los documentos del plano. Los planos sin cliente se pueden unir con un botón.
- **Menú de planos** en la pantalla del plano frigorífico para abrir cualquier plano, su 3D o su cálculo.
- **Kilometraje, dietas y alojamiento:** se puede calcular desde la dirección del cliente vinculado o desde otra dirección distinta (obra o instalación). Los precios del kilómetro extra, las dietas y el alojamiento se ajustan desde el propio cuadro con un botón de ajuste y se guardan en los datos de la empresa.
- **Simulador:** las averías se activan y se desactivan (al volver a pulsar vuelve el valor anterior) y hay un botón para quitarlas todas. Más de 25 averías nuevas en cámaras, clima y ventilación.
- **Diagnóstico en el simulador:** se escriben las medidas reales (presiones, recalentamiento, subenfriamiento, descarga, intensidad, temperaturas) y el simulador se pone como el equipo y avisa de los fallos probables y qué revisar. Desde Diagnóstico de carga hay un botón para pasar los datos al simulador.

## [1.192.0] - 2026-12-19

### Añadido
- **Desplazamiento, dietas y alojamiento automáticos** en presupuestos, facturas, recibos y avisos SAT. Se mide la distancia por carretera desde Perafort (Tarragona) hasta la dirección del cliente; los primeros 10 km de ida no se cobran y a partir de ahí se suma el importe por km contando ida y vuelta.
- **Días mínimos y asesor de jornadas**: el programa pide cuántos días hay que ir como mínimo y, según las horas de trabajo y el viaje diario, recomienda cuántos días facturar de desplazamiento, cuántas dietas y cuántas noches de alojamiento. Todo se puede corregir a mano.
- Botón "Desplazamiento y dietas" en Documentos y en el aviso SAT. En un documento nuevo se pregunta solo al elegir cliente. Las líneas automáticas se sustituyen al recalcular y se pueden quitar.
- Nueva tarjeta "Desplazamientos y dietas" en la configuración de empresa: origen, franquicia, precio por km, dieta, alojamiento, técnicos y jornada.
- Si no hay conexión, se estima en línea recta por 1,3 y se marca como estimada.

## [1.191.0] - 2026-12-19

### Añadido
- **Tres estilos de pantalla** que conviven en el programa: **Ingeniería** (claro, para oficina, clientes y facturación), **Sala de control** (oscuro, para operación, avisos y técnicos en campo) y **Carril DIN** (colores RAL, para planos y cálculos).
- **Automático** (por defecto): cada área del menú se ve con el estilo que mejor le va y cambia al moverse entre áreas, sin recargar. El cuadro general sigue en Carril DIN.
- Desplegable **«Estilo de pantalla»** en la barra superior y tarjetas para elegirlo en **Ajustes > Empresa y logotipo**. Se guarda en cada aparato y viaja en la copia de configuración.
- Prueba nueva `npm run test:estilos`: elección por área, guardado y contraste WCAG AA de cada estilo.

### Cambiado
- La barra superior y los menús usan variables de color propias, para que cada estilo los pinte. El Carril DIN queda exactamente igual que antes.
- Tus iconos del programa no cambian en ningún estilo: solo toman el color de cada uno.

---

## [1.190.1] - 2026-12-19

### Corregido
- **Rampa de la puerta de cámara**: ahora va siempre por FUERA de la cámara, tanto en pivotante como en corredera y se cambie como se cambie el sentido en que abre la puerta (antes, al abrir hacia dentro, la rampa salía por dentro). Sale igual en el plano, en el PDF y en la vista 3D.

### Añadido
- En la ficha de la puerta con rampa: **«Rampa: va por el lado»** (fuera o dentro de la cámara) y **«Rampa: largo (cm)»**.

## [1.190.0] - 2026-12-19

### Añadido
- **Calcular el plano y recomendar equipos** (botón «Cálculo frío» del plano): según lo que hayas dibujado calcula la carga de cada cámara, la climatización de cada sala y la protección de cada línea eléctrica con potencia (calibre del magnetotérmico y sección del cable), y propone equipos de las tarifas de todos tus proveedores. Al elegirlos se rellenan los equipos ya dibujados (referencia, marca, proveedor y precio) o se añaden al plano si faltan.
- **Proveedor por equipo**: cada necesidad y cada equipo se puede elegir con un proveedor distinto, y en la ficha de cualquier equipo hay un selector de proveedor y artículo. El presupuesto y la hoja de materiales usan el precio del proveedor de cada equipo, no solo el proveedor general del plano.
- **Ocultar nombres**: el dibujo deja de mostrar los nombres y pone un número en cada equipo y un código en cada línea (T1 tuberías, E1 cables, C1 conductos, D1 desagües...).
- **Leyenda completa** con la imagen de cada símbolo, su nombre, marca, referencia, proveedor y precio, y todas las tuberías, conductos y cables con su código, recorrido, diámetro o sección y metros. También sale en el PDF junto al plano.

### Cambiado
- El PDF numera los equipos igual que el dibujo y marca el código de cada línea en el plano.

## [1.189.0] - 2026-12-19

### Añadido
- **Simulador de sistemas** (Cálculos > Simulador de sistemas): tres simuladores en vivo, cámara frigorífica, climatización (frío y bomba de calor) y ventilación. Cada vez que cambias un dato se recalculan al momento el ciclo (presiones, temperaturas, recalentamiento, subenfriamiento, consumo), la temperatura del local y el caudal.
- **Alarmas y seguridades**: presostatos de alta, baja y aceite, térmico y fallo de motor, falta de fase, fuga de gas, golpe de líquido, hielo, filtros sucios, humo, compuerta cortafuegos, CO2 y límites del RITE. Las enclavadas se rearman a mano y solo si la causa ya está resuelta.
- **Sistema de emergencia**: cuando salta una seguridad se paran los elementos asociados (compresor, ventiladores, solenoide, resistencias, compuertas), suena la sirena y entra la ventilación de emergencia. Hay una matriz editable para decidir qué para cada alarma.
- **Esquema con símbolos o con imágenes reales de los componentes**, con valores y colores que cambian según los datos, aviso de errores de configuración y averías de prueba con un clic.

## [1.188.4] - 2026-12-19

### Añadido
- Cuadro eléctrico y de control del plano: lista de elementos a instalar con sus características técnicas (magnetotérmicos, diferenciales, protectores de sobretensiones, contactores, guardamotores, relés térmicos, fuentes, controladores, sondas...), con marca, modelo y circuito de cada uno. Se ve también en el panel del cuadro.
- Dibujo del cuadro con esos elementos y esquema unifilar del cableado (cabecera, diferenciales, salidas con contactor y guardamotor, mando y control). Se puede imprimir, pasar a PDF y bajar en SVG.
- «Cuadro típico de frío (trifásico)» como punto de partida.
- Dentro de Electricidad aparecen también las protecciones y el mando de cuadro (antes solo salían en Aparamenta), y nuevos elementos: analizador de redes, seta de emergencia, sondas PT100 y PT1000, sonda del cuadro y sensor de presión 4-20 mA.

## [1.188.3] - 2026-12-19

### Añadido
- Tuberías frigoríficas de líquido (alta) y de gas (baja) independientes: al conectar se elige cuál es (se propone sola según los accesorios: válvula de expansión, visor, recibidor y solenoide van en líquido; separador y recibidor de aceite y acumulador en gas) y cada una se dibuja y se ve en 3D por separado, con su diámetro.
- Compresor, grupo y central: presión de alta y de baja como dato de partida.
- Instrumentos de cámara: higrómetro, termómetro interior y termómetro de reloj analógico exterior.

## [1.188.2] - 2026-12-19

### Añadido
- Catálogo completo: más de 100 equipos nuevos en todos los apartados (válvulas y reguladores frigoríficos, presostatos de alta y baja, transductor de presión, sondas, resistencias, luz de cámara fluorescente, bombilla o LED, interruptor de luz de cámara con piloto, sirena con flash, pulsador de alarma interior, sensor de presión de cámara, sensores, difusores, aparatos sanitarios, elementos de obra y más), todos con dibujo realista, bloque CAD y 3D.
- Protecciones eléctricas con características completas al colocarlas: magnetotérmicos (In, curva, polos, poder de corte, tensión, norma), diferenciales (sensibilidad, clase, disparo, rearme), protectores de sobretensiones (tipo, Uc, Up, In, Imax, Iimp, protección previa), fusibles, seccionadores, contactores y guardamotores. El resumen se ve sobre el plano.
- Tamaño del desagüe de cada aparato (diámetro, unidades de desagüe, pendiente y material), visible sobre el plano.

## [1.188.1] - 2026-12-19

### Añadido
- Tuberías: al trazar a mano se elige por dónde sale del equipo (encima con curva o lateral) y el siguiente punto puede ser curva a nivel, sube o baja (con su altura). Las esquinas salen redondeadas y el 3D dibuja la tubería con sus curvas, subidas y bajadas, con el grosor según el diámetro.
- El tamaño de la tubería frigorífica (gas y líquido) se ve sobre el plano.
- La longitud de la tubería incluye los tramos que suben o bajan.
- Al colocar compresor, grupo de frío, evaporador, condensadora, central, termostato o puerta de cámara se piden sus datos técnicos (marca, modelo, gas refrigerante, potencia, etc.). El gas se ve bajo el equipo en el plano.
- Evaporador tipo zapatilla, con su dibujo igual que el resto.
- Puerta de cámara frigorífica: medidas del hueco, espesor, pivotante o corredera con y sin rampa, hacha de seguridad, cuadro eléctrico, extractor de calor y sondas (ambiente, desescarche, producto); se ve en el 3D con las medidas reales y en la leyenda.
- Termostato: marca, modelo, consigna, temperaturas mínima y máxima, histéresis, descarche (tipo, cada cuántas horas, duración, fin y goteo), retardos y alarmas.

## [1.188.0] - 2026-12-18

### Añadido
- Planos: todos los iconos de equipos con dibujo realista de frente (unos 110 equipos nuevos de refrigeración, clima, ventilación, conductos, electricidad, aparamenta, hidráulica, calefacción, ACS, solar, seguridad y estructura) y nuevo apartado "Sanitarios y desagües". Cada uno tiene su bloque CAD.
- Líneas con aspecto real: tubería frigorífica (gas aislada y líquido de cobre), cable eléctrico, conducto de chapa, desagüe de PVC y líneas nuevas de agua fría, ACS, calefacción y gas (diámetro y material).
- Paredes: al dibujar se elige el tipo (ladrillo visto, bloque de hormigón, etc.) con colores bien diferenciados y si lleva cámara de aire (con su grosor). También se ve en 3D con textura.
- Puertas con "Abre hacia" (dentro o fuera) y 3D más realista (depósitos, calderas, radiadores, sanitarios, luminarias, bombas).
- Al pulsar el icono de cámara frigorífica se piden los datos de la cámara, igual que con el botón Cámara.
- Presupuesto: selector "Precios de" con el proveedor elegido; el precio orientativo sale de su tarifa (mediana de los artículos que coinciden) y se indica la fuente en cada línea.

## [1.187.0] - 2026-12-18

- Plano: cada apartado de equipos va por separado (Hidráulica, Calefacción y ACS; Ventilación y Conductos y difusores; Electricidad y Aparamenta).
- Plano: iconos realistas en todos los equipos (aparamenta, hidráulica, calefacción, ACS, solar, climatización, ventilación) en menús, paleta y plano.
- CAD: cada equipo se exporta como bloque con su dibujo real (líneas, círculos y arcos) y por capas de apartado; antes eran un rectángulo con una X. La hidráulica ya sale al DXF.
- PDF y DXF de hojas: el símbolo de cada equipo se dibuja dentro de su caja.
- Tableta: menús largos con desplazamiento propio, plano con todo el espacio y panel de herramientas que se abre y cierra; ya se puede mover el plano y dibujar.
- Tableta: botón "Abrir en CADCraft" (versión web incluida) y "Abrir en otro programa CAD" (comparte el DXF con cualquier app CAD instalada).


## [1.186.2] - 2026-12-17

### Corregido
- **Error 404 «Page Not Found» con una ruta del tipo «2/6475» en la versión web**: los enlaces del documento ya no pueden cargar la aplicación dentro del visor, y una ruta suelta formada por dos números separados por una barra vuelve al inicio en vez de mostrar el 404.

## [1.186.1] - 2026-12-17

### Cambiado
- **Tamaño de letra libre al imprimir y crear el PDF**: en el visor se escribe el tamaño en px que se necesite (de 6 a 36 px; la letra base del informe es de 11 px) o se usan los botones A- y A+. Sigue habiendo una lista de tamaños rápidos.

## [1.186.0] - 2026-12-17

### Cambiado
- **Los datos de los cálculos salen en TABLA** (Etiqueta | Valor, a dos columnas de pares) en pantalla, en el PDF y al imprimir, en vez de nombre y debajo el dato.
- **Ningún apartado se parte entre dos hojas**: si un apartado no cabe en lo que queda de hoja, pasa entero a la siguiente (solo se parte lo que es más alto que una hoja entera). Los títulos se quedan con lo que tienen debajo.
- **Elegir tipo de letra y tamaño** en el visor del documento (Arial, Calibri, Segoe UI, Verdana, Tahoma, Times, Georgia, Courier; de 100 % a 180 %). Por defecto ya sale a 130 %, antes salía muy pequeño. Se recuerda lo elegido.
- **Visor del documento**: botones **Volver**, **Cancelar**, **Imprimir** y **Descargar PDF**. «Imprimir» (barra superior y botón de cada cálculo) abre ese visor para elegir letra y tamaño antes de imprimir.

## [1.185.1] - 2026-12-16

### Corregido
- **Imprimir ya saca el diálogo de impresión** (impresoras, copias y «Guardar como PDF»). En el programa de escritorio el diálogo se pedía desde una ventana oculta y en Windows no llegaba a aparecer: ahora se saca desde la propia página, y el botón «Imprimir» del visor de informes imprime lo que se ve. Con una impresora fija elegida en Configuración sigue imprimiendo directo, y si falla, vuelve al diálogo.

## [1.185.0] - 2026-12-16

### Corregido
- **El PDF de los cálculos (cámaras frigoríficas y el resto) ahora crea un fichero PDF de verdad.** Antes solo abría un resumen para imprimir, sin planos ni esquemas y sin forma de volver. Ahora, al pulsar «PDF» (barra superior, «Imprimir / PDF» de cada cálculo o «PDF completo»), se abre el informe a pantalla completa con **Volver**, **Descargar PDF** e **Imprimir**, y se descarga el fichero (en Android se guarda en Documentos/Informes y se abre «Compartir»; en el programa de escritorio se pregunta dónde guardarlo).
- **El PDF completo de la cámara frigorífica lleva todo**: datos del cliente, parámetros y cargas, plano de la cámara y su situación, ciclo frigorífico, esquema del cuadro de control, equipos recomendados con su evaporador, material y componentes eléctricos, en hojas A4.
- **Datos completos del cliente** (nombre, NIF/CIF, dirección, teléfono, móvil, correo) en pantalla y en el PDF de los cálculos de cámara, térmico, solar, baterías y solar con batería. Antes solo salía el nombre.

### Añadido
- **Mínimo 5 equipos recomendados** (antes 1 a 3): los que mejor encajan con la carga y la temperatura; los que no cubren del todo llevan un aviso claro (rango de temperatura, potencia insuficiente o «montar 2 en paralelo»).
- **Evaporador que corresponde a cada equipo**: capacidad, paso de aleta, ventiladores, caudal, desescarche y conexiones. En un monobloc se indica que el evaporador va incluido (todo junto).
- En «Cálculo de cámaras (por partidas)»: lista ampliada (siempre 5 equipos cercanos a la carga) y selector de cliente.

## [1.184.0]

### Añadido
- **Calefacción, ventilación, fontanería (agua fría y ACS), evacuación de aguas y gas.** Cada instalación tiene su cálculo con la normativa (RITE, CTE DB-HE, HS3, HS4, HS5 y reglamento de gas ITC-ICG), la revisión con ✔ por punto, el plano 2D, la vista 3D, la exportación a CADCraft/DXF/SVG y la memoria técnica en A4. Todas comparten las mismas estancias: se dibujan una vez y sirven para las cinco.
- **Planos con el estilo del vídeo de referencia (Archicad MEP)**: conductos como bandas de color con eje de trazos, tuberías en doble línea, etiquetas «DN 125» con flecha, nombres de estancia en gris y paredes fantasma en 3D. El estilo está en un único archivo (`src/lib/instalaciones/estilo.js`).
- **Menú reorganizado**: «Cálculos» (todo junto: aire acondicionado, cámaras, instalaciones, eléctrico y solar), «Planos y diseños» (todos los planos juntos) y «Memorias» (todas las memorias por cliente, para abrir o imprimir en A4).
- **Cliente vinculado a las instalaciones**: el proyecto se guarda en la ficha del cliente y se recupera desde el propio cálculo o desde «Memorias».

### Corregido
- La prueba de copia en Drive fallaba con Node 18 (`crypto` no era global); ahora funciona también ahí.

## [1.183.0]

### Añadido
- **Plano de la cámara y su situación** en el cálculo de la cámara frigorífica (pestañas «Esquema» y «Cámara»): planta a escala con cotas, panel, puerta con su apertura, evaporador, y situación esquemática con el condensador y la longitud de tubería. Se abre en **CADCraft** (o se descarga el DXF), se imprime en A4 y se baja en SVG. Se redibuja al cambiar las medidas.

### Corregido
- **Esquema interactivo de la cámara**: Largo, Ancho y Alto no mostraban su valor. Ahora tienen cuadro numérico (se puede escribir cualquier medida) y deslizador.

## [1.182.0]

### Añadido
- **Revisión de normativa con todo en verde.** «Corregir automáticamente» ahora también fija el grado de electrificación (básica/elevada), pone sección y longitud típica en los circuitos que no la tenían, asigna el poder de corte de cada automático y añade el relé de sobretensión permanente. Los puntos marcados con la «i» que solo puede comprobar el instalador (puesta a tierra, inversor certificado, batería, proyecto) se pasan a verde marcando «Lo he comprobado y cumple».
- **Grado de electrificación y poder de corte editables** a mano en la revisión y en el editor de módulos.
- **Cliente vinculado al cuadro o a la instalación solar**: se asigna un cliente, el proyecto se guarda solo en su ficha (documentos del cliente) y se puede recuperar desde la misma pantalla.

### Cambiado
- **Memoria técnica al imprimir o exportar a PDF**: cada apartado y cada esquema sale completo en una hoja A4, escalado automáticamente al margen de la hoja; los esquemas verticales usan hoja vertical y los demás apaisada. Solo las tablas muy largas continúan en la hoja siguiente.

## [1.181.0]

### Añadido
- Cuadro 2D y 3D: de cada magnetotérmico, diferencial, general, protector de sobretensiones, relé, etc. sale su **línea de salida** hasta un **cuadro de información** con el código, la protección, **a dónde va la línea** y la **carga total** (W y A) del circuito; el diferencial suma la carga de todos sus circuitos y el general la de toda la instalación. Los cuadros bajan en escalera para que ninguna línea atraviese otro cuadro.
- **Leyenda con iconos**: cada elemento del cuadro (general, magnetotérmico, diferencial, magneto + diferencial, SPD, relé U>, y los que haya en el cuadro como contador, contactor, inversor…) aparece con su mismo dibujo en pequeño, en el 2D y bajo la vista 3D.

## [1.180.0]

### Corregido
- Cuadro 2D y 3D: los cables ya no salen cortados. Se marca la **entrada desde el contador** (derivación individual) en los bornes superiores del interruptor general, la **salida del general hacia las barras de reparto** (con nudos de conexión) y la **conexión de la fila 2 con la fila 1** (barras unidas con nudos y rótulo «viene de la fila 1»).
- Unifilar: barra de PE verde que une cada circuito y la toma de tierra, SPD con su magnetotérmico y tierra, bajada al embarrado sin pisar textos, nota de conexión de la instalación solar (ITC-BT-40).

### Añadido
- **Leyenda** de colores de cable (L1/L2/L3/N/PE), módulos (magnetotérmico, diferencial, general, SPD, relé U>, contador) y manguitos en 2D, 3D y en el unifilar (cuadro y solar, con placas, inversor y cable DC).

## [1.179.0]
### Añadido
- **Dibujo manual del cuadro** igual de completo que el automático: diferencial con sus térmicos debajo (D1 → C1–C5, con llave en el dibujo), añadir térmicos a un diferencial, numeración C1.., D1.. y secciones rellenadas solas al editar a mano. Al abrir el unifilar, si falla algún apartado ofrece «Corregir y redibujar».
- **Protectores de sobretensiones**: transitorias (SPD tipo 1, 1+2, 2 o 3) y permanentes (relé U>), por separado o ambos; salen en 2D, 3D, unifilar, DXF y normativa.
- **CADCraft**: el cuadro se exporta en módulos con capas por tipo, palancas y bornes, rótulos ajustados al ancho y numeración de cables; nuevo botón «Unifilar en CADCraft». DXF solo ASCII.
- **63 símbolos nuevos** en la biblioteca (aparamenta y mecanismos, hidráulica/calefacción/ACS, clima y solar).
### Cambiado
- 3D: los cables llevan un rótulo con su número (C1 L1…) delante del cable, que ya no lo tapa.

## [1.178.0]
### Añadido
- **Corrección automática según el reglamento**: en «Normativa», un botón ajusta calibres, secciones, diferenciales, interruptor general, protector de sobretensiones y, en solar, las cadenas de placas y el inversor; lista cada cambio y permite deshacerlo.
- **Esquema unifilar completo** (pestaña «Unifilar») del cuadro eléctrico (acometida, CGP, LGA, contador, DI, general, SPD, diferenciales D1.., circuitos C1.. con sección, longitud y caída) y de la instalación solar (cadenas, protecciones DC, inversor, protecciones AC, contador, cálculos). Incluido en la memoria.
- **Pantalla completa** para el editor (Esc para salir).
### Cambiado
- El cuadro ya no pone un diferencial en cada circuito: magnetotérmicos con un diferencial por grupo de hasta 5 circuitos (ITC-BT-25).
- Circuitos nombrados C1, C2… y diferenciales D1, D2…
- La sección se rellena sola y, al indicar la longitud, se calcula la caída de tensión y se sube la sección si hace falta.

## [1.177.0] — 2026-12-12

### Cambiado
- **Cuadro eléctrico e instalación solar separados, y ahora en «Cálculo y diagnóstico».** Salen dos entradas en el menú de Cálculo: «Cuadro eléctrico (dibujo y normativa)» con solo sus opciones (lista de circuitos, IA, cuadro 2D y 3D, normativa REBT) e «Instalación solar (esquema y sombras)» con solo las suyas (placas e inversor, cuadro solar, conexionado, 3D, simulador de sombras y normativa solar). Cada uno guarda su propio trabajo. Se han quitado del menú Comercial.

---

## [1.176.0] — 2026-12-12

### Añadido
- **Simulador solar con sombras (interactivo, sin internet).** Dentro de «Cuadro eléctrico y solar» hay una pestaña nueva, «Simulador y sombras»: plano en planta con la casa, las placas y la trayectoria del Sol (verano, equinoccio e invierno). Mueves la fecha y la hora, o pulsas «Mover el Sol», y ves al momento qué placas quedan en sombra y cuántos vatios se pierden. Puedes añadir y arrastrar árboles, edificios y muros, cambiar la orientación (con brújula), la inclinación, el montaje en tejado o en suelo (con la separación mínima entre filas) y la latitud (o usar tu ubicación). Calcula la potencia de cada placa y de cada cadena, la producción mensual y anual con y sin sombras, y el desglose de pérdidas (temperatura, sombras, suciedad, cableado, inversor y recorte).
- **Plano de situación.** Puedes subir una imagen del mapa (Catastro, SIGPAC o Google Maps) con la referencia catastral y las coordenadas; sale en la memoria impresa.
- **Esquema de conexionado completo y clicable.** Placas por cadenas, fusibles, seccionador y protector de continua, inversor con entradas MPPT, protecciones de alterna, cuadro general, contador bidireccional, red, puesta a tierra y batería, con la orientación de la vivienda y una lista numerada de equipos; al tocar un equipo se ve su detalle.
- **Revisión de normativa.** Nueva pestaña «Normativa» que revisa el cuadro (REBT: interruptor general, diferenciales de 30 mA y máximo de circuitos por diferencial, calibre frente a potencia, circuitos y calibres de la ITC-BT-25, sección, intensidad admisible y caída de tensión con la longitud y sección de cada circuito, sobretensiones, fases) y la instalación solar (tensión máxima y mínima de las cadenas frente al inversor, corriente por MPPT, seccionador y protecciones de continua, protecciones de salida, monofásico hasta 5 kW, cables recomendados, pérdidas por orientación y sombras del IDAE, separación entre filas, documentación según potencia y compensación de excedentes). Es una revisión orientativa: no sustituye al proyecto ni a la inspección.
- **Memoria imprimible** con plano de situación, esquema de conexionado, estudio de sombras en tres momentos, producción, cuadro y revisión de normativa.

---

## [1.175.0] — 2026-12-11

### Mejorado
- **Cuadro eléctrico y placas solares mucho más reales, en 2D y en 3D.** En 2D los módulos tienen relieve, degradados, sombra, tornillos metálicos con ranura, asas azules con brillo, pantallas de cristal y cables con sombra y borde. En 3D los módulos tienen bordes redondeados, rótulos y etiquetas naranjas con textura, terminales con casquillo amarillo, cables curvos, sombras suaves y reflejos. La instalación solar muestra placas con celdas y marco de aluminio, casa con ventanas, puerta y chimenea, césped y árboles.

---

## [1.174.0] — 2026-12-11

### Añadido
- **Cuadro eléctrico y solar en 2D y en 3D.** Botones «Cuadro 2D / Cuadro 3D / Solar 2D / Solar 3D». El 3D del cuadro muestra la caja, los carriles DIN, los módulos con sus manetas y los cables de colores por fase a tamaño real (unos 9 cm de alto por módulo). El 3D solar muestra una casa con tejado a dos aguas, las placas agrupadas por cadenas sobre la vertiente, el inversor, el cuadro y la batería. Se gira, se acerca y se hace foto PNG. Si el aparato no admite WebGL se queda en 2D con un aviso.
- La prueba `test:cuadro` comprueba también las escenas 3D (35 comprobaciones).

## [1.173.0] — 2026-12-11

### Añadido
- **Cuadro eléctrico y solar** (Comercial → «Cuadro eléctrico y solar», y un botón también en CADCraft). Dibuja el cuadro con aspecto real: carril DIN, módulos (general, magnetotérmicos, diferenciales, magneto+diferencial, contactores, protector de sobretensiones, relé de tensión, contador, reloj, bloque de distribución), bornes, etiquetas naranjas por circuito y **cables de colores por fase** (L1 gris, L2 negro, L3 rojo, N azul) con sus terminales amarillos.
- Se crea **sin internet desde una lista de circuitos** («Horno C20 3500W», una línea por circuito), con la IA a partir de una descripción o de la foto de un boceto, o con la parte **solar**: protecciones de continua por cadena (portafusibles, seccionador, descargador), inversor, protecciones de alterna y contador bidireccional, más un esquema de bloques paneles → inversor → red.
- Se edita tocando cada módulo (nombre, calibre, curva, polos, potencia, fase), con aviso si una fila pasa de 24 módulos y «Equilibrar fases» (reparte los circuitos entre L1, L2 y L3).
- Se exporta a SVG, PNG, PDF/impresión y **DXF en milímetros reales** con capas por color (módulos, bornes, cables L1/L2/L3/N, textos) que se abre en CADCraft o en cualquier CAD.
- Prueba `test:cuadro` (30 comprobaciones).

## [1.172.0] — 2026-12-11

### Añadido
- **Mejora automática de las fotos, sin internet.** Al subir una foto (cámara de la tablet o galería) se corrigen sola la luz, el color (balance de blancos), el contraste, el ruido y el enfoque. Se hace en el propio aparato, sin internet ni créditos. Es procesado de imagen, no IA generativa: mejora lo que la cámara captó pero no inventa detalle que no vio (una foto muy movida sigue siendo movida). Se puede apagar en Configuración (junto al interruptor de IA). Los PNG, logos, firmas y planos no se tocan.
- Prueba `test:mejorarfoto` (9 comprobaciones).

## [1.171.3] — 2026-12-11

### Corregido
- **La búsqueda de imágenes de los catálogos ya no se rinde por tiempo.** Antes, a los 20 segundos saltaba el artículo con el aviso «Tardó demasiado». Ahora espera hasta 3 minutos por intento y reintenta hasta 3 veces; el aviso ya no existe. La búsqueda sigue mirando en internet en general (cualquier página), no solo en la del proveedor, y descarga la imagen cuando coincide la referencia o el nombre.

## [1.171.2] — 2026-12-11

### Corregido
- **El documento mandado por WhatsApp ya se abre.** Antes el enlace llevaba a una página del programa que exigía que estuviera publicado y accesible; si no lo estaba, el cliente no veía nada. Ahora se genera el PDF del documento, se sube y se manda el enlace directo al PDF: se abre en el navegador del móvil o del ordenador del cliente sin cuenta, y desde su visor puede verlo, imprimirlo o guardarlo. Si no se pudiera subir el PDF, se manda el enlace de la página pública como antes.
- Los dos botones de WhatsApp de Documentos (enlace y PDF) usan este sistema; en el móvil el botón del PDF sigue adjuntando el archivo directamente.

## [1.171.1] — 2026-12-11

### Corregido
- **Exportar a PDF ya no se queda clavado.** En el programa de escritorio la hoja se cargaba como dirección "data:" y, con fotos o firmas grandes, se quedaba esperando para siempre (sin diálogo de guardar y sin poder salir). Ahora se usa un archivo temporal, con tiempo máximo de carga (30 s) y de generación (60 s). Si guardar directamente falla, se abre el diálogo de impresión normal (con "Guardar como PDF") en vez de dejarte sin salida.

## [1.171.0] — 2026-12-11

### Cambiado
- **Las imágenes de los documentos se imprimen pequeñas.** Al imprimir o guardar como PDF cualquier documento (partes, informes, notas, hojas, facturas, presupuestos…), cada imagen se limita a un recuadro de 70 × 50 mm sin deformarla ni agrandar las que ya son pequeñas. En pantalla, y al ampliarlas con un clic, se siguen viendo grandes.
- No se encogen los logotipos, las firmas, los sellos, los códigos QR ni los planos. Cualquier imagen se puede excluir con el atributo `data-imprimir-completo`.
- Vale para todos los caminos de impresión: ordenador, Android, ventanas de impresión, PDF y Ctrl+P.

### Comprobado
- Nuevo `test:imagenesimpresion`: mide en un Chromium real que en papel la imagen cabe en el recuadro, que en pantalla no cambia y que las excepciones se respetan.

## [1.170.0] — 2026-12-11

### Añadido
- **Dibujar el plano desde un boceto con IA** («Dibujar desde boceto (IA)» en el editor de planos y «Boceto → plano con IA» en CADCraft). Haces una foto o una captura del boceto, o lo describes con palabras, y la IA dibuja el plano: recintos y cámaras, muros, puertas y ventanas, equipos, tuberías, cables y conductos, formas CAD y cotas.
- **Cinco plugins de especialidad**, que se pueden combinar: Planos y obra, Placas solares, Electricidad, Climatización y ventilación, y Refrigeración. Cada uno le da a la IA su catálogo de equipos y sus reglas de diseño.
- **Placas solares** en el catálogo (panel, inversor, batería, cuadro de protecciones CC/CA y contador bidireccional). La IA pide campos de paneles (filas × columnas, inclinación, orientación, giro) y el programa coloca cada panel; en 3D se ven inclinados sobre su estructura y el resultado indica los kWp.
- **Vista previa, 3D y exportación** antes de aceptar: se ve el plano dibujado, se mira en 3D (real o isométrica de reserva), y se puede dibujar en el plano (añadiendo o sustituyendo), abrir en CADCraft o descargar como DXF.
- **Sin IA a mano**: «Copiar petición» para usarla en cualquier otra IA y «Pegar respuesta» para traer el resultado; además hay un plano de ejemplo por especialidad.
- **CADCraft**: el plano de la IA se abre en CADCraft (en el ordenador, en su ventana; en móvil y tableta, en la versión web); tuberías, cables y formas CAD viajan en su capa; nuevo comando `PLACAS` para colocar un campo solar; los equipos solares entran en su biblioteca y menú; y «Ver un plano DXF o DWG en 3D» para enseñárselo al cliente.
- La IA lee imágenes también en la versión sin Base44 (Claude, OpenRouter con modelos de visión y Ollama con modelos de visión).

### Comprobado
- Nuevo `test:boceto` (73 comprobaciones): plugins, prompt, validación de respuestas absurdas o peligrosas, solar, aplicar al plano sin tocar el original, ida y vuelta con CADCraft y escena 3D.

## [1.169.0] — 2026-12-11
- **3D real del plano (WebGL).** La pestaña «Vista 3D» y el «Visor 3D» ahora enseñan la instalación en 3D de verdad: giras, acercas y desplazas con el ratón o los dedos; pulsas **Entrar** y la recorres por dentro a pie (flechas, W A S D o los botones de pantalla). Las cámaras llevan sus muros con espesor, suelo, techo opcional, **puertas con la hoja abierta** y **ventanas** que abren hueco en el muro; los equipos tienen su forma (evaporador con ventiladores, condensadora con ventilador y batería, split de pared, cassette, conductos, rejillas, central, cuadro, vitrina, arcón) y las tuberías (aspiración aislada y línea de líquido), conductos, cables y desagües van a su altura. Opciones: techo, muros transparentes, nombres, girar solo, planta/alzado. Para el cliente: **Foto** (PNG), **Vídeo 360°** (WebM) y **pantalla completa**.
- **Vista isométrica de reserva.** Si el dispositivo no admite WebGL, o el 3D real falla, se muestra sola la vista isométrica de siempre (con aviso); también se puede elegir a mano con el selector «3D real / Isométrica».
- **Dibujo CAD en el editor de planos** (barra «CAD»): línea, polilínea (doble clic o Intro termina, clic en el primero cierra), rectángulo, arco por tres puntos y círculo, con **imán** a extremo, punto medio, centro, intersección y perpendicular de paredes y formas; escribir la longitud + Intro; Mayús u «Orto» para ángulos de 45°; cada forma va en la **capa** elegida (frigorífico, ventilación, eléctrico, seguridad, estructura) y se oculta con los botones de capas. Al seleccionar una forma se ve su longitud y su superficie.
- **Medir** (distancia, ángulo, ΔX y ΔY entre dos puntos) y órdenes de edición sobre lo seleccionado: **mover, copiar, girar, simetría, escalar, matriz rectangular y matriz polar**. Las salas y cámaras se pueden mover, copiar y repetir en matriz (las demás órdenes avisan).
- **Cotas automáticas** («Acotar todo»): ancho y largo de cada sala, cámara o rectángulo y una cota por cada pared suelta o tramo, de izquierda a derecha, sin repetir las que ya existen; «Quitar cotas auto» las borra todas de golpe. Las cotas que se arrastraban a medias ahora se mueven enteras (y el texto ya no sale boca abajo).
- **DXF/DWG:** nueva exportación **«Exportar DXF a escala»** (espacio modelo, 1 unidad = 1 mm, con capas MUROS, CAMARAS, EQUIPOS_*, TUBERIAS, ELECTRICO, CONDUCTOS, COTAS, TEXTOS y las de las formas CAD) para seguir dibujando en AutoCAD, BricsCAD, LibreCAD o QCAD. Al importar un DXF o DWG ahora también entran los **arcos y círculos** como formas editables, y las capas «CAMARAS» se sugieren como muros.
- Nueva prueba automática `npm run test:cad` (63 comprobaciones: geometría, imán, edición, cotas, DXF ida y vuelta y escena 3D).

---

## [1.168.0] — 2026-11-23
- **PDF e Imprimir en la barra de arriba.** Los dos botones que flotaban abajo a la derecha de cada pantalla (y tapaban cosas) ahora están en la barra superior, junto a Buscar. Hacen lo mismo que antes (guardar la pantalla como PDF / imprimirla, también con Ctrl+P). En pantallas estrechas se ven solo los iconos. «Tareas y avisos» sigue llevando los suyos en su propia ventana.

## [1.167.0] — 2026-11-23
- **Restaurar copias grandes sin quedarse sin memoria (tablets y móviles).** Las copias de más de 30 MB ya no se cargan enteras: se apunta dónde está cada sección y se lee, se restaura y se suelta una a una (y los archivos grandes de la copia, uno a uno). La memoria que gasta es la de la sección más grande, no la de toda la copia. Si la copia no tiene la forma esperada, se lee como siempre. Las copias pequeñas y antiguas siguen el camino de siempre.

## [1.166.1] — 2026-11-23
- **Tablet: restaurar copias sin que se cierre el programa.** Las copias normales se vuelven a leer de una vez, como antes de la 1.166.0 (era la lectura por trozos lo que gastaba de más en la tablet). Solo las copias muy grandes (más de 120 MB) se leen por flujo. Los archivos grandes de la copia se dejan en el aparato según se leen, en vez de juntarlos todos en memoria, y se libera la memoria de la lectura antes de analizar los datos.

## [1.166.0] — 2026-11-21
- **Ampliar imágenes de los documentos:** un clic en cualquier imagen dentro de una hoja de documento (vista previa de presupuestos, partes, informes, notas, documentos legales, firmas…) la abre a pantalla completa, con lupa (hasta 8×, doble clic, Ctrl+rueda), desplazamiento y descarga. Solo en pantalla: lo que se imprime o se guarda no cambia.
- **Copias de seguridad con archivos grandes:** la copia sigue siendo un único fichero .json (las copias antiguas, de cualquier versión, se restauran igual) y ahora puede llevar dentro, sin límite de peso, los catálogos, tarifas y documentos grandes del modo local y del servidor propio. Al restaurar se lee por flujo (valen copias de varios GB) y las fichas se corrigen para que encuentren sus archivos. Hay un interruptor «Incluir los archivos grandes en la copia». La copia que va a Google Drive no lleva los archivos (sigue siendo válida). Las copias reanudables del móvil no llevan archivos.

## [1.165.0] — 2026-11-21

### Cambiado
- **Sin límite de peso al subir catálogos y documentos.** Se quita el tope de 50 MB del catálogo de proveedor y los de más abajo que impedían subir archivos grandes: el servidor propio (guardaba cada archivo entero en memoria con un máximo de 60 MB) ahora lo escribe directo a disco, sin tamaño ni tiempo máximo; y el tiempo de espera de la subida ya no es fijo (45 s): crece con el tamaño del archivo, así un catálogo de cientos de MB no se corta.
- **Modo local (sin servidor):** los archivos grandes que no son fotos (más de 8 MB) se guardan aparte en el aparato y no dentro de la ficha, para que el programa no se vuelva lento; se abren o descargan con un clic como siempre. Esos archivos grandes no entran en la copia de seguridad en JSON: cópialos aparte si los necesitas fuera del aparato.

## [1.164.0] — 2026-11-21

### Añadido
- **Subir archivos al catálogo del proveedor.** En la pestaña «Catálogos» de la ficha del proveedor hay un botón **«Subir archivo»** para subir desde el ordenador (o el móvil) un catálogo o una tarifa ya descargados: PDF, Excel, Word, CSV, presentaciones, imágenes o ZIP (hasta 50 MB cada uno, varios a la vez). Quedan en la lista con su nombre y tamaño, y se abren o descargan con un clic. También está como tipo «Archivo subido» al añadir un catálogo.

## [1.163.0] — 2026-11-21

### Añadido
- **Plano de situación en la ficha del cliente.** En la tarjeta «Dirección» sale el mapa del lugar (necesita internet; sin conexión avisa) con tres botones: **Cómo llegar (GPS)**, que abre la ruta más rápida desde donde estés (en el móvil, en la app de mapas), **Waze** y **Abrir mapa**.
- **Botón «Cómo llegar (GPS)» y Waze en la ficha principal de cada proveedor**, con la dirección del proveedor, para calcular la mejor ruta.

## [1.162.1] — 2026-11-21

### Corregido
- **Código postal de Vila-seca (y municipios parecidos).** Al escribir la ciudad en una ficha, el programa ponía el código más bajo de los que toca el municipio, aunque lo compartiera con otro (Vila-seca salía con el 43206 de Reus). Ahora elige el código propio del municipio: Vila-seca → 43480. Las fichas ya guardadas con el código antiguo hay que corregirlas a mano o volver a escribir la ciudad.

## [1.162.0] — 2026-11-21

### Corregido
- **«Abrir web del proveedor» ya abre la web.** Con webs guardadas sin «https://» (Saltoki, Comfred, Hidroelectric SYG…) el enlace se tomaba por una página de la propia aplicación: en escritorio salía otra ventana de Gestión Pro Total y, al cerrarla, se cerraba también el programa principal. Ahora las webs se corrigen solas (al abrir la lista y al guardar) y en la aplicación de escritorio ningún enlace abre ya una ventana nueva del programa: todo lo externo va al navegador del sistema.
- **Logotipo del proveedor: falla mucho menos.** Ahora se lee de la propia web del proveedor (logotipo de la cabecera, datos de la web, icono de la web) y se guarda reducido dentro de la ficha; antes dependía de un servicio externo que ya no responde.

### Añadido
- **Dirección en la ficha del proveedor** (calle y número, polígono…) más código postal, ciudad y provincia, con enlace al mapa en la tarjeta.
- **Ficha más completa:** razón social, CIF/NIF, país, móvil, WhatsApp, horario, forma de pago, plazo de entrega, pedido mínimo y descuento acordado.
- **Completar desde la web del proveedor:** en la ficha, un botón rellena solo los campos vacíos (dirección, teléfono, correo, CIF, logotipo) leyendo su web y su página de contacto; y arriba, «Completar desde sus webs» lo hace con todos los proveedores a la vez, sin tocar lo ya escrito.

## [1.161.0] — 2026-11-21

### Añadido
- **Descarga masiva de fotos: ahora también trae el precio.** Al encontrar un artículo en la web del proveedor se guarda la foto y, si el coste estaba vacío, el precio actual de la web; si la descripción estaba vacía, también el nombre que da la web. El panel de abajo cuenta cuántos han recibido precio.
- **Varios resultados en la web: eliges al final.** Si la web del proveedor da más de un resultado para un artículo, no se guarda ninguno a ciegas: se apuntan y, cuando acaba el proceso, sale una ventana con las fotos, nombres y precios de cada opción para marcar la correcta (o «Ninguno»). Al guardar se rellenan en la ficha la foto, el precio y la descripción que falten.

## [1.160.0] — 2026-11-21

### Añadido
- **Búsqueda de imágenes y precios en la web de cada proveedor.** Al buscar la foto de un artículo, el programa entra primero en la web del proveedor de su ficha (Salvador Escoda, Obramat, Kide, Saltoki… y los que añadas): detecta el buscador de la propia web y busca por código y por nombre; si no sale, recorre los submenús de su página de tarifas (refrigeración, agua, gas, electricidad…) según el tipo de artículo. Trae la foto y el **precio actual de la web** (en la ficha del artículo, botón «Poner como coste»). Hace pocas peticiones a la vez y con pausa para no saturar la web. Si no la encuentra, sigue con la búsqueda de siempre (web del fabricante, Bing, DuckDuckGo…).
- En Ajustes de IA se puede escribir el buscador de un proveedor cuya web no se detecte sola.

## [1.159.0] — 2026-11-21

### Cambiado
- **Los botones del Asistente IA y de la Base de precios ya no flotan abajo a la derecha** (tapaban los botones de imprimir y otras opciones). Ahora son dos iconos pequeños en la barra de arriba, junto a «Buscar», y se mueven con la barra. El panel del asistente y la ventana de la base de precios se abren igual que antes (Alt+P sigue funcionando).

## [1.158.0] — 2026-11-20

### Cambiado
- **La copia de seguridad en el móvil se escribe directamente en el fichero final, en la carpeta que has elegido, a medida que se va leyendo.** Ya no se guardan tramos temporales ni se unen al final: página a página (de 1.000 en 1.000 registros) se lee, se escribe en el fichero y se suelta de la memoria. El diario sigue apuntando hasta dónde llegó, así que si el programa se cierra, al volver continúa en el mismo fichero (si quedó un trozo a medias por el cierre, se recorta y se sigue). Si hay Drive, lo ya escrito se sube primero y el resto a la vez que se escribe.

## [1.157.0] — 2026-11-20

### Corregido
- **La copia de seguridad en Android se retoma sola si el programa se cierra.** La copia se va guardando por tramos en el teléfono y un diario apunta hasta dónde llegó. Si Android cierra el programa (sin memoria, etc.), al volver a la pantalla de copias sigue desde el último punto guardado, sin repetir nada. Cada vez que se retoma, las páginas son la mitad de grandes para gastar menos memoria. Al terminar, los tramos se unen en el fichero definitivo y se borran. Si hay una copia interrumpida, sale un aviso con «Continuar la copia» y «Empezar de nuevo».
- **El cierre al 92 %:** la subida a Google Drive iba acumulando en memoria todos los trozos pendientes cuando era más lenta que la copia (cientos de MB al final). Ahora espera y nunca tiene más de dos trozos a la vez. Si algo falla al leer una sección, lo ya copiado no se tira: se puede continuar.

## [1.156.0] — 2026-11-20

### Corregido
- **Copia de seguridad en Android: ya no se cierra el programa a mitad de la copia.** La causa era que cada sección (por ejemplo las tarifas con miles de fotos) se leía ENTERA en memoria antes de escribir nada; el móvil se quedaba sin memoria, reiniciaba la aplicación y el fichero quedaba roto. Ahora se lee y se escribe página a página (en el móvil, de 1.000 en 1.000): nunca hay más de una página en memoria.
- **Se pueden recuperar copias dañadas** (error «El archivo está dañado… Expected ',' or '}'…»): se leen las secciones y registros que están enteros y se avisa de lo que falta. Una copia rescatada solo se puede restaurar en modo «actualizar» (no borra nada).
- **Copia en Google Drive: pasos claros y a prueba de errores.** El programa genera la clave y la pone ya dentro del código que se copia (antes había que cambiarla a mano, y si se olvidaba daba «clave incorrecta»). Nuevo paso «autorizar» en el script para que Google pida el permiso (antes no pedía nada y la aplicación no conectaba). Cada fallo dice qué paso falta (acceso «Cualquier usuario», permiso sin dar, clave que no coincide, sin internet).
- El script de Drive (v2) guarda cada copia en trozos dentro de su carpeta, comprueba al final que están todos y no ofrece copias a medias; así aguanta copias de cientos de MB. Las copias antiguas siguen apareciendo. **Hay que pegar el script nuevo** (el programa lo da) y elegir «Nueva versión» al implementar.

## [1.155.0] — 2026-11-20

### Corregido
- **Si el programa se reinicia o se recarga, vuelves a la pantalla en la que estabas trabajando** (antes caía siempre en el menú principal y había que volver a abrirla). Se recuerda la última pantalla y, si el reinicio ocurre en los 15 minutos siguientes (Android que cierra la ventana al ir a WhatsApp o a la cámara, recarga, actualización), se abre esa misma. Abrir el programa más tarde sigue empezando en el menú. Las páginas que abre el cliente no se ven afectadas. Lo que estabas escribiendo se sigue devolviendo a su formulario.

## [1.154.0] — 2026-11-20

### Corregido
- **Las notas informativas ya no quedan «pendientes de envío» si no las has enviado.** Al modificar o preparar una nota para los clientes, no se marca como enviada ni se archiva en la ficha del cliente como «pendiente de firma». Solo cuenta como enviada cuando pulsas tú **WhatsApp** o **correo**.
- Estados claros en cada cliente: «Preparada · sin enviar», «Enviada · pendiente de firma» y «Firmada». El botón de correo masivo solo envía las que aún no se han enviado.
- Las que una versión anterior ya había archivado como pendientes sin enviarse se retiran de la ficha del cliente.

## [1.153.0] — 2026-11-19

### Corregido
- **Menos parpadeos y recargas del programa con tarifas grandes.** Con los datos en el servidor propio o en Supabase, cada consulta suelta a una tabla de miles de artículos con fotos (tarifas de 10.000 líneas, cientos de MB) volvía a bajar la tabla ENTERA si habían pasado más de 4 segundos. En una tablet o un móvil eso congelaba la pantalla o hacía que el sistema cerrase y recargase la aplicación. Ahora las tablas de más de 1.000 registros se descargan una vez y se mantienen al día con lo que graba este aparato; en la prueba, abrir la tarifa y hacer tres consultas sueltas pasó de 4 descargas completas a 1. Los cambios de otros aparatos se ven al pulsar «Recargar» (que ahora vuelve a bajar los datos) o pasados 10 minutos.
- **Recargar la tarifa ya no parpadea.** Al recargar con la lista a la vista, se cambia de una vez al final en lugar de vaciarse, encogerse y volver a crecer.

## [1.152.0] — 2026-11-18

### Añadido
- **Catálogos con la foto al lado de la tabla.** En páginas como «Split de pared» (foto del equipo a la izquierda y, a su derecha, «Serie H14X» con su tabla Código | Artículo | €), cada foto se asigna ahora a TODAS las filas de la tabla que tiene al lado, hasta que cambia la serie o el modelo, y así en todo el catálogo. Si dentro de una misma tabla hay otra banda de serie («SERIE H12») con su propia foto, esa serie lleva la suya. Las pegatinas, el QR y los iconos de la página no se toman por foto del producto.
- **Descripción del artículo.** Cuando la tabla trae el modelo y la descripción entre la referencia y el precio, el artículo se guarda con ella («MUPR-09-H14X Refrigeración 2.720 W - Calefacción 3.130 W») y con la referencia del proveedor (CL20060); la serie queda en las notas.

### Cambiado
- Los nombres largos de la tarifa se ven en tres líneas.

## [1.151.0] — 2026-11-18

### Corregido
- **Tarifa bien puesta en tablet y móvil.** Las columnas Ref., Categoría, Coste, Venta y Margen ya no se parten letra a letra: tienen su ancho y la tabla se desliza si no cabe. La casilla de selección y la foto van una al lado de la otra.
- **Tarifas de miles de artículos.** Se dibujan de 100 en 100 (botones «Mostrar 200 más» y «Mostrar las N»), así el aparato no se bloquea y las fotos cargan al momento.

### Añadido
- **Filtro Todos / Con foto / Sin foto** en cada tarifa, con contador. La cabecera dice cuántos artículos llevan foto.
- **Foto guardada que no se puede mostrar:** se marca con un icono rojo y la cabecera lo cuenta, para no confundirla con «sin foto».

## [1.150.0] — 2026-11-18

### Cambiado
- **Artículos sin descripción no se importan.** Si en una tarifa (Excel, CSV o PDF) una fila solo trae números —o solo su referencia— y ninguna descripción que diga qué es, ya no se añade: no sabemos qué artículo es ni se puede buscar su foto. Al importar, la app avisa de cuántas filas ha descartado.
- **Eliminar una tarifa entera es de golpe.** «Toda la tarifa de…» borra por bloques de 1.000 líneas en una sola operación (antes iba línea por línea). Si algún bloque falla, solo ese se reintenta una a una para decir cuáles no se pudieron borrar. El botón Deshacer también recupera por bloques.

## [1.149.0] — 2026-11-18

### Corregido
- **Móvil — «Tareas y avisos»:** la ventana ya no sube por debajo de la barra del teléfono (hora, batería…): deja el margen de seguridad arriba y el botón de cerrar queda a la vista. Abajo hay dos botones grandes, **Atrás** y **Menú principal**.

### Añadido
- **«Marcar completada»** en todas las tareas y avisos (facturas, presupuestos, SAT, firmas, proyectos…): desaparece de la lista y se puede recuperar en «Anulados».
- Los mantenimientos ya no vuelven a avisar hasta la revisión del año siguiente cuando se pulsa «Quitar aviso» o «Revisión hecha» (comprobado: tras recargar la app no reaparecen y el mensaje indica la fecha en que volverán).

### Cambiado
- Las listas de SAT y mantenimientos que alimentan los avisos leen hasta 5.000 registros (antes 300).

## [1.148.0] — 2026-11-18

### Corregido
- **Las fotos de los PDF y de internet no se guardaban bien con servidor propio (ni Supabase).** Cada foto era una petición al servidor; con 11.000 fotos se superaba el límite de 1.500 peticiones por minuto y muchas se rechazaban, además de reescribir todo el fichero de datos cada vez y llegar a bloquear la pantalla por falta de memoria. Ahora las fotos se guardan en lotes de 100 (una sola escritura por lote). Con el catálogo de Tarragona: 11.302 fotos en 3 min 14 s y 145 peticiones (antes más de 1.900 y la pantalla se caía).
- La búsqueda de fotos en internet también guarda por grupos (una escritura por artículo-grupo en vez de una por medida).
- `bulkUpdate` de los almacenes propios escribe el lote de una vez.

## [1.147.0] — 2026-11-18

### Cambiado
- **«Fotos desde PDF» ya no bloquea el programa.** Antes abría una ventana que impedía usar nada hasta terminar. Ahora corre en segundo plano: puedes cambiar de pantalla y trabajar, y un panel abajo a la izquierda (visible en cualquier pantalla) enseña la página, las fotos guardadas, el tiempo y los pasos; al acabar muestra el resumen y el fichero de las que faltan.
- **Búsqueda de fotos en internet más rápida:** 12 búsquedas a la vez (antes 6) y 20 s máximo por artículo (antes 30).
- **La lectura del PDF cede el hilo entre páginas**, así la pantalla sigue respondiendo.

### Corregido
- Los paneles de avance en segundo plano (fotos e importación) se pintaban en mitad de la página en lugar de en la esquina de la pantalla.

## [1.146.0] — 2026-11-18

### Corregido
- **Al volver a subir una tarifa se actualizan precios y fotos solos.** Comprobado en pantalla: una segunda versión de la tarifa cambia los precios de los artículos que ya existían, pone sus fotos nuevas y añade los artículos nuevos, sin duplicar ninguno.
- **Tarifas en tabla con fotos pequeñas:** las miniaturas de producto de 30–50 puntos (típicas de las listas de precios con una foto por fila) no se detectaban y el artículo se quedaba sin imagen. Ahora se importan.

## [1.145.0] — 2026-11-17

### Añadido
- **Las fotos se pueden ampliar.** En las tarifas, pulsa la foto de cualquier artículo (o la del cuadro de edición) y se abre el visor a pantalla completa con lupa, flechas y teclado para pasar a las demás fotos.

### Cambiado
- **Fotos más ligeras pero más nítidas.** Se guardan en WebP (≈35 % menos peso que JPEG con la misma calidad; JPEG de respaldo donde no exista) y con más resolución (hasta 480 px de lado), así se ven bien al ampliarlas sin engordar la base de datos.
- **Sin tope de artículos por proveedor.** Todas las pantallas que consultan precios de proveedor (buscador global, presupuestos con IA, calculadoras, consulta de producto, resumen de compras…) leen ahora TODOS los precios por tandas, en lugar de los primeros 500 o 1000.

## [1.144.0] — 2026-11-17

### Sin límites en las tarifas
- La lista de tarifas carga **todos** los artículos (sin tope de 500.000) y todos los proveedores (antes 200). La importación ya no tenía tope: probado con 11.421 artículos, todos guardados sin error.

### Corregido
- **«Fotos desde PDF» era lentísimo** (más de 20 minutos con 11.421 artículos, parecía que no encontraba nada): la lista se repintaba entera por cada foto. Ahora se pinta por tandas: el catálogo de Tarragona completo se recupera en **2 min 36 s** (11.302 fotos guardadas en sus artículos; las 119 restantes salen en el informe con su motivo). Probado en la aplicación de escritorio real y en el navegador.

---

## [1.143.0] — 2026-11-17

### Corregido
- **«Fotos desde PDF» no recuperaba ninguna foto** (con el catálogo de Tarragona: 0 fotos tras 10 minutos). Nuevo motor: entiende catálogos con foto + tabla de referencias, fotos dentro de formularios del PDF y tarifas con una foto por bloque o página. Con el mismo catálogo: **11.302 de 11.421 fotos en 1 minuto**. Las medidas del mismo producto comparten la foto. Si el motor nuevo no saca ninguna, se prueba el clásico.
- Las fotos se guardan en los artículos del proveedor elegido (la pregunta «¿De qué proveedor es la tarifa?» llegó en la 1.142.0).

---

## [1.142.0] — 2026-11-17

### Mejorado
- **«Fotos desde PDF» y «Rellenar imágenes que faltan» preguntan primero de qué proveedor es la tarifa.** Solo se buscan las fotos de los artículos de ese proveedor (con el número de artículos sin foto de cada uno), así la carga es mucho más rápida. «Todos los proveedores» sigue disponible, pero más lento.

### Windows
- El flujo de compilación firma el instalador de Windows automáticamente cuando se añaden los secretos de firma (Azure Artifact Signing o certificado .pfx). Nueva guía `GUIA-FIRMAR-WINDOWS.md` con los pasos, costes y qué hacer mientras tanto. Sin certificado, Windows seguirá avisando: es la única forma real de quitar el aviso de SmartScreen.

---

## [1.141.0] — 2026-11-17

### Corregido
- **Tarifas y folletos en PDF leídos como tabla ya traen las imágenes.** Antes se leían los precios pero las fotos se perdían. Ahora cada artículo recibe la foto más cercana de su página (la imagen del bloque), se ignoran logos y sellos repetidos y fondos a página completa, y las medidas del mismo producto comparten la foto principal.
- Se leen también las fotos que los programas de maquetación (InDesign, Canva, Illustrator) guardan dentro de «formularios» del PDF: en el catálogo de Tarragona suben de 6.310 a 6.794 artículos con foto.
- Si un PDF no trae fotos de producto, el aviso lo dice y sugiere «Rellenar imágenes».

---

## [1.140.0] — 2026-11-17

### Mejorado
- **Mismo producto en varias medidas = misma foto.** En catálogos y tarifas, los artículos con el mismo título y descripción (aunque estén en otra página u otro bloque) comparten la foto principal. «Rellenar imágenes» busca una sola vez por producto y aplica la foto a todas sus medidas.
- **Folletos tipo tarifa.** Los folletos cortos con fotos de producto y precios (con o sin «€») se leen con todos sus datos y su imagen. Si la tabla da mejores nombres, se usa y se le unen las fotos por referencia.
- **Rellenar imágenes** busca en internet por nombre (sin la medida), por descripción y por referencia, y recuerda lo encontrado.
- **Desde el navegador con servidor propio**, la búsqueda de imágenes funciona: el servidor lee los buscadores (nueva ruta protegida `/api/web`, solo con sesión, solo direcciones públicas y con límites).

---

## [1.139.0] — 2026-11-17

### Corregido
- **Catálogos y revistas en PDF con fotos.** Al importar un catálogo en formato revista (fotos + tablas de código y precio) la aplicación ahora lee el título, la descripción, la variante, el código, el precio y **la foto de cada artículo**. Con el catálogo de Tarragona de 524 páginas: 11.421 artículos, 6.310 con foto. Los que no tienen foto se completan con **«Rellenar imágenes»** (búsqueda en internet).
- **Actualizar un catálogo ya cargado** ahora también actualiza las imágenes, la descripción y el precio, no solo el precio; y no duplica artículos que no tienen código.
- Barra de progreso al leer PDFs grandes y posibilidad de cancelar.

### Seguridad (servidor propio)
- Bloqueo temporal tras varios intentos fallidos de inicio de sesión (por dirección y por correo) y límite de peticiones por minuto.
- Las sesiones abiertas caducan al cambiar la contraseña.
- Cabeceras de seguridad en todas las respuestas (nosniff, no incrustable, política de contenido, HSTS con HTTPS).
- Archivos subidos: nombres impredecibles, no se aceptan .html/.js/.exe…, y se sirven aislados (sandbox) para que no puedan ejecutar código en la aplicación.
- Corregido el acceso a carpetas fuera de la web (`../`), el envío de correo ya no puede apuntar a la red interna, límites de tamaño y tiempos de conexión, y `/api/estado` no revela cuántos usuarios hay.
- Nueva guía «Publicar en internet con seguridad» en `GUIA-SERVIDOR-PROPIO.md` y pruebas automáticas (`npm run test:seguridad`).

---

## [1.138.0] — 2026-11-16

### Corregido
- **«Nueva cita» en la Agenda no abría nada.** El botón no hacía nada porque la ventana de la cita no se abría desde él. Ahora abre el formulario vacío con la fecha de hoy. Editar una cita existente ya funcionaba y sigue igual.

---

## [1.137.0] — 2026-11-16

### Mejorado
- **«Tareas y avisos» se abre por encima de cualquier pantalla.** Antes la campana dibujaba su ventana dentro de la barra superior y las pestañas del programa la tapaban. Ahora se abre fuera de todas las barras, desde la campana o desde el apartado «Tareas y avisos» del menú, sin sacarte de la pantalla en la que estás. Se cierra con la X, tocando fuera o con Esc.
- **Todo en un solo sitio, sin ir cliente por cliente.** Una única lista con: presupuestos sin respuesta, facturas vencidas o por vencer, SAT pendientes, firmas que faltan, mantenimientos atrasados, citas de hoy, proyectos vencidos y cambios de opinión. Filtro por tipo y buscador por cliente o número.
- **Acciones directas en cada aviso:** *anular* el presupuesto, factura, orden SAT, cita o proyecto (con confirmación), marcar cobrada, pasar el SAT a en curso o completado, confirmar o dar por hecha una cita, completar o pausar un proyecto, marcar atendido un cambio de opinión, recordatorio por WhatsApp (busca el teléfono del cliente al pulsar), «Abrir para cambiar» y «Ficha» del cliente. «Quitar aviso» lo esconde sin tocar el documento, y en «Anulados» se puede restaurar.
- **Barra de título fija con PDF e Imprimir a la derecha.** Solo se mueve la lista; el título y los filtros se quedan arriba. En esta pantalla ya no flotan los botones PDF e Imprimir sobre la lista.
- **El número de la campana** sale de la misma lista que la ventana, así que siempre coinciden. Las listas ya no se limitan a los 60 documentos más recientes, y un mantenimiento solo avisa si la última revisión de ese equipo es antigua.

---

## [1.136.0] — 2026-11-16

### Mejorado
- **Fotos al buscar y al añadir artículos.** En «Buscar en proveedores» y en el desplegable de la descripción de cada línea sale la **foto** de cada artículo (una miniatura) para reconocerlo de un vistazo.
- **Al imprimir un documento pregunta por las fotos:** *sin fotos*, *con todas* o *solo las que yo elija* (con la lista de líneas y su foto para marcar). Recuerda lo último que elegiste. Las fotos no se guardan dentro del documento (no pesa), se toman del artículo.
- **Filtro por proveedor más completo:** se puede elegir el proveedor **sin escribir nada** y ver sus artículos, y con el proveedor elegido sirven todos los tipos de búsqueda (todo, nombre/descripción, referencia, marca/categoría). Si ningún artículo tiene todas las palabras, enseña los que tienen alguna (los de más coincidencias primero).
- **La pantalla «Tarifas por proveedor» busca igual:** sin tildes, palabras en cualquier orden y referencia con otro formato.
- **Importar tarifas y catálogos de más tipos de archivo:** además de PDF y Excel, ahora LibreOffice (.ods), .xlsm, .xlsb, CSV/TSV, TXT y tablas web (.html). Los **catálogos en PDF que no son una tabla** (artículos con su referencia y precio repartidos por la página) se leen por líneas, sin IA.
- **Búsqueda de fotos en internet desde el navegador, sin IA:** hasta ahora solo funcionaba en el programa de escritorio y en el móvil. En la versión con Base44 la hace una función del servidor (`buscarImagenWeb`, hay que desplegarla).

### Corregido
- **Precios con coma en CSV/TXT:** «9,5» se leía como 95 y «1.949,69» como 1,949. Ahora se leen bien («9,5» → 9,50; «1.949,69» → 1949,69), también en Excel con texto.

---

## [1.135.0] — 2026-11-16

### Mejorado
- **Buscar artículos de proveedores al poner líneas en un documento.** Nuevo botón «Buscar en proveedores» (en presupuestos, facturas, recibos y en los materiales del SAT): se busca por nombre, descripción, referencia o palabras sueltas, sin importar tildes, mayúsculas ni el orden. Cada resultado dice **en qué proveedor está**, su referencia y su precio, y hay un **filtro de proveedor** con el número de coincidencias de cada uno («Frigicoll (3), Zanotti (1)…»). También se puede limitar a «Nombre / descripción» o a «Referencia» (esta acepta la referencia con o sin guiones, puntos o espacios).
- **Rápido:** los artículos se cargan una vez y se preparan para buscar; con 100.000 artículos cada búsqueda tarda unos 16 ms.
- **El desplegable de la descripción de cada línea** ya busca igual (palabras sueltas, sin tildes, por referencia) y enseña el proveedor de cada opción, con botones para quedarse con uno solo.
- **«Base de precios»** buscaba solo en los 200 primeros artículos y solo en la descripción; ahora lee todos y busca también por referencia, marca y proveedor.

## [1.134.0] — 2026-11-13

### Añadido
- **Notas personalizadas para cada cliente, también al enviarlas a todos.** La nota se guarda con los avisos y, al prepararla para los clientes, el programa rellena solo en cada una: `[nombre de cliente]`, `[nombre de tu empresa]`, `[Tu nombre]` (el usuario que la envía), `[Teléfono / Correo electrónico]` (los de la empresa) y `[fecha]` (la del envío), además de `[teléfono]`, `[correo electrónico]`, `[dirección]`, `[web]` y los datos propios del cliente (`[teléfono del cliente]`…). Se aceptan mayúsculas, tildes y llaves. Si falta algún dato, el aviso se queda visible. Botones para insertarlos y vista previa con un cliente real. Los modelos estándar ya llevan fecha, saludo y despedida con estos avisos.
- **La nota queda en la ficha de cada cliente desde que se prepara** (pendiente de firma) y la misma ficha pasa a «firmada» cuando firma, sin duplicarse.
- **Editar:** la nota guardada se puede cambiar cuando quieras y puedes aplicar el cambio a los envíos pendientes (los ya firmados no cambian); también se puede editar el texto de un cliente concreto.
- El correo de aviso de firma incluye ahora el texto de la nota y la firma.

### Cambiado
- Los huecos de fecha de los modelos (p. ej. fecha del cambio) pasan a `[FECHA DEL CAMBIO]`; `[fecha]` es siempre la de envío.

## [1.133.0] — 2026-11-13

### Corregido
- **«Redactar» en las notas informativas ya siempre te da un texto.** Antes, si la IA no estaba configurada o no respondía (por ejemplo sin Ollama encendido o sin clave), no pasaba nada. Ahora salen dos opciones a la vez: la versión de la IA y un modelo estándar (cierre por vacaciones, horarios, tarifas, mantenimiento, gases refrigerantes, interrupción de servicio, facturación, protección de datos, urgencias…) que aparece al instante, sin IA ni internet. Si la IA falla, se explica el motivo en palabras llanas.
- Botón «Ver modelos en internet» para buscar un modelo en el navegador.
- Los huecos del modelo van entre [corchetes] y el programa avisa antes de guardar la nota si quedan sin completar.

## [1.132.0] — 2026-11-13

### Añadido
- **Notas informativas a clientes con firma de lectura** (Clientes → Notas informativas). Escribes la nota a mano o le pides un borrador a la IA y lo cambias antes de guardarla; eliges mandarla a todos los clientes o solo a algunos; y la envías por WhatsApp, correo o copiando el enlace personal de cada cliente. El cliente la lee y la firma desde su enlace (página pública `/nota-publica`), y la firma queda guardada con fecha y hora.
- Cada firma se archiva sola en la ficha del cliente (pestaña Archivos y notas → Notas informativas, y en Documentación → Otros archivos → Notas informativas firmadas), donde se puede recuperar e imprimir con la constancia de lectura. Cada envío conserva el texto tal como lo recibió el cliente, aunque después edites la nota.
- También se puede recoger la firma sin enlace: que el cliente firme en tu pantalla o subir la foto/PDF del papel firmado.
- Entran en las copias de seguridad (NotaInformativa y NotaEnvio). Funciones nuevas de Base44: `getNotaPublica`, `firmarNota` (avisa a la empresa por correo) y `enviarNotaInformativa` (correo a varios clientes).

### Nota
- La firma a distancia por enlace y el correo masivo necesitan Base44; en la versión sin Base44 se firma en pantalla o con el papel escaneado.

## [1.131.0] — 2026-11-11

### Corregido
- **Restaurar una copia deja exactamente lo que guardaste.** Antes se quedaban los clientes antiguos o repetidos que no estaban en la copia y había que borrarlos a mano. Ahora, al restaurar, lo que no está en la copia (o está repetido) se quita; si la copia no coincide con nada de lo actual no se borra nada, por seguridad.
- **Los partes SAT quedan unidos a su cliente al restaurar.** Con clientes repetidos, el parte se vinculaba a uno de los antiguos y al borrarlo perdía al cliente. Ahora siempre se une al cliente que se conserva, y los partes sin número se reconocen por fecha y cliente para no duplicarse.

## [1.130.0] — 2026-11-11

### Corregido
- **Al borrar un presupuesto, factura o recibo ya desaparece de Documentación del cliente.** La copia que se guarda en la ficha del cliente no llevaba vínculo con el original y se quedaba para siempre. Ahora la copia lleva el vínculo, se borra junto con el documento (desde Documentos, desde la ficha del cliente y desde Presupuestos IA) y las copias huérfanas de borrados anteriores se ocultan y se limpian solas al abrir la ficha.

## [1.129.0] — 2026-11-11

### Corregido
- **Imprimir directamente desde la vista previa y desde las páginas del cliente.** Antes había que exportar a PDF y luego imprimir. Ahora el botón Imprimir abre el diálogo de impresión en el acto: en navegador con un marco oculto de la propia página (sin ventanas emergentes que se bloquean), en el programa de escritorio con un fichero temporal (los documentos con fotos o firmas ya no fallan) y en Android con el sistema de impresión nativo. Si el programa de escritorio falla, imprime desde la propia página en vez de quedarse sin hacer nada.
- El botón «Imprimir o guardar en PDF» de los presupuestos y partes que ve el cliente también funciona dentro del programa.

## [1.128.0] — 2026-11-09

### Corregido
- **El botón del Asistente Técnico IA quedaba escondido bajo la barra de abajo en móvil y tablet** (y tapado por el icono de la base de precios en escritorio), y no se podía abrir. Ahora está siempre encima del icono de la base de datos, por encima de la barra y de la zona de gestos del móvil. La ventana del chat se abre ajustada a la pantalla (en el móvil ocupa el ancho disponible) y deja a la vista la barra de abajo.

## [1.127.0] — 2026-11-09

### Añadido
- **Cambiar el margen de ganancia desde Tarifas de proveedores** (botón «Cambiar margen»): escribes el nuevo margen (por ejemplo, 35 en lugar del 30 actual) y eliges si se aplica a **todas las tarifas juntas**, a **unas tarifas seleccionadas** o a **una sola**. Antes de aplicar muestra cuántos artículos cambian y cuántos se quedan como están (los que no tienen coste no se tocan); la venta se recalcula como coste + margen. Opción de cambiar solo los que aún no tienen precio de venta. Con barra de progreso, porcentaje y tiempos, y se puede detener.

### Mejorado
- **«Fotos desde PDF» mucho más rápido y apto para equipos con poca memoria:** el PDF se lee por trozos desde el propio archivo (sin copiarlo entero a memoria), solo se analizan las imágenes de las páginas donde aparece algún código pendiente, cada foto se reduce directamente a miniatura y se guarda al momento, se libera la memoria de cada página y la pantalla no se queda bloqueada. En equipos de 4 GB o menos se usan miniaturas más pequeñas y se descartan fotos enormes en vez de colgarse. La búsqueda de códigos es instantánea aunque la tarifa tenga decenas de miles de artículos.
- **Barra de progreso con porcentaje, tiempo transcurrido y tiempo restante**, página que se está leyendo, fotos encontradas y botón «Detener».
- **Informe de lo que no se ha podido recuperar:** al terminar, el programa avisa de cuántas fotos faltan y lista las referencias; el botón «Descargar fichero de las que faltan» da un CSV (se abre con Excel) con proveedor, referencia, nombre y motivo, para buscar esas fotos y añadirlas desde la ficha del artículo.

## [1.126.0] — 2026-11-08

### Añadido
- **Fotos de tarifas: primero la web del proveedor y del fabricante, después internet.** Para cada artículo se busca antes en la web que figura en la ficha del proveedor y en la del fabricante (el programa conoce las de las marcas habituales de frío, clima, electricidad y calefacción; se pueden añadir más en Ajustes de IA, una línea «marca=web»). Solo si no aparece ahí, se busca en todo internet, por código y por nombre.
- **«Fotos desde PDF»:** sube la tarifa del proveedor en PDF y el programa recupera las fotos que lleva dentro, asignando cada una al artículo cuyo código tiene al lado. Funciona sin conexión. Lo que no encuentre se puede añadir a mano desde la ficha del artículo (subir archivo o pegar enlace).
- El botón «Buscar imagen en internet» de la ficha del artículo usa ahora el mismo buscador (web del proveedor/fabricante primero).

## [1.125.0] — 2026-11-08

### Añadido
- **Más buscadores para las fotos de tarifas:** además de Bing y DuckDuckGo, ahora Google (web) y Yandex; se prueban por orden hasta que uno responde. Con clave de Google propia, ese va primero y funciona también en el navegador. Los ajustes llevan la guía paso a paso para conseguir la clave y el buscador de Google.
- **Que Claude implemente las peticiones de cambio:** el botón «Que Claude la implemente» crea una incidencia de GitHub con la etiqueta `claude`; el flujo `.github/workflows/claude-implementa.yml` (Claude Code en GitHub) programa el cambio y abre una pull request. Guía en `docs/CLAUDE-IMPLEMENTA.md`.

## [1.124.0] — 2026-11-08

### Añadido
- **Claude con tu propia clave como IA de todo el programa** (Configuración → IA y Centro de IA → Ajustes de IA). Se usa la clave de la API de la cuenta de Anthropic que ya usas; Anthropic no permite entrar con usuario y contraseña ni con una suscripción Pro/Max desde otros programas. Si no hay internet o se acaba el saldo, el programa repite la consulta en **Ollama** (IA local, gratis, sin límite y sin internet) cuando está instalado.
- **El Centro de IA usa la IA que elijas:** Claude, Ollama (sin límite y sin conexión) u OpenRouter. Los modelos locales pequeños crean módulos más sencillos.
- **Imágenes de las tarifas de proveedores:** el programa busca la foto de cada artículo primero por el **código del proveedor** y, si no la encuentra, por el **nombre** (la IA elegida desempata). Funciona en la app de escritorio y en el móvil sin configurar nada; en el navegador, con un buscador de Google propio (opcional). La foto se reduce y se guarda dentro del artículo, así se sigue viendo sin conexión; sin internet no se buscan fotos nuevas y se avisa sin estropear nada.

## [1.123.0] — 2026-11-08

### Añadido
- **Centro de IA** (menú «IA y asistencia»). Permite configurar el programa con funciones propias:
  - **Pídele una función:** describes lo que quieres y Claude (con la clave de Anthropic de cada empresa) crea una pantalla nueva. Se puede probar antes de guardar («modo prueba»: lee tus datos, pero no escribe ni envía nada) y se activa al aprobar los permisos que pide. Si lo pedido exige cambiar el propio código del programa, se guarda como petición de cambio.
  - **Mis módulos:** las pantallas creadas aparecen en un área nueva del menú, «Mis módulos». Se pueden activar, desactivar, mejorar con IA, revisar sus permisos, exportar o borrar.
  - **Skills:** instrucciones permanentes para la IA (tono, normativa, diseño) con plantillas para empezar.
  - **Conectores:** webs/APIs y GitHub. La clave se guarda solo en el aparato y nunca entra en las copias de seguridad.
  - **Complementos:** exportar e importar módulos, skills y conectores en un archivo. Todo lo importado entra desactivado y sin permisos.
  - **Peticiones:** cambios del programa pedidos a la IA, con copiar, descargar .md y crear incidencia en GitHub.
- Seguridad: los módulos corren aislados (sin red ni acceso al programa) y solo hablan por un puente que comprueba cada permiso; nunca ven usuarios, ajustes de empresa, contraseñas ni claves.
- Cinco entidades nuevas de Base44: `ModuloIA`, `SkillIA`, `ConectorIA`, `PeticionCambioIA` y `DatoModulo`.

## [1.122.0] — 2026-11-08

### Corregido
- **Los diarios de reparaciones se vinculan con el cliente por su nombre y con el equipo por su tipo.** Antes la ficha del cliente solo enseñaba los diarios con su identificador exacto, y los creados sin cliente, con un registro duplicado o importados solo con el nombre quedaban sueltos. Ahora el cliente se reconoce por nombre (sin mayúsculas, tildes ni signos, y en cualquier orden nombre/apellidos o por nombre de empresa) y el equipo por número de serie o por tipo de equipo (con marca/modelo/nombre si hay varios del mismo tipo). Si dos clientes se llaman igual no se adivina: ese diario se deja sin tocar.
- La ficha del cliente trae sola los diarios que son suyos y avisa de cuántos ha vinculado; el diario de reparaciones general hace lo mismo al abrirse y tiene el botón **«Vincular con clientes»**. La pasada es repetible: volver a ejecutarla no cambia nada más.

### Añadido
- Filtro por **tipo de equipo** en los diarios de la ficha del cliente.
- La lista general carga hasta 1.000 diarios (antes 200).

---

## [1.121.0] — 2026-11-08

### Mejorado
- **Menú lateral de un solo clic.** Al pasar el ratón por un área (Operación, Comercial, Cálculo…) se abre a su derecha la lista de apartados, y un clic en el apartado abre la pantalla. Antes había que pulsar el área y luego buscar el apartado. Pulsar el área sigue abriendo su primer apartado, y con el teclado se abre al enfocar (Esc la cierra).
- **Las pantallas abren más rápido.** Al acercar el ratón (o tocar) un enlace del menú o del cuadro general, la pantalla se empieza a descargar antes del clic, y al arrancar se adelantan las más usadas (SAT, clientes, documentos, agenda, reparto, inventario, tarifas…).
- **Al abrir una pantalla el menú y la barra ya no desaparecen**: solo cambia el contenido, con un indicador de carga en su sitio.

---

## [1.120.0] — 2026-11-08

### Cambiado
- **Pantalla principal limpia:** solo el cuadro general con todas las áreas del programa (y el aviso de copia de seguridad si toca). Se quitan de ahí los paneles de datos y los accesos rápidos.
- **Nuevo menú «Paneles del negocio»** con submenús para abrir cada panel por separado: Cómo va el negocio, Cifras clave, Hoy (citas, documentos y SAT), Tablero SAT, Agenda y firmas pendientes, Tareas y avisos, Presupuestos aceptados y rechazados, Estado de documentos y facturas, Ingresos y trabajos pendientes, Compras y proveedores, Mantenimiento y stock bajo, Clientes recientes y crear documento, y Automatizaciones. «Resumen completo» los muestra todos juntos como antes.
- Los paneles ahora también se ven en el móvil.

---

## [1.119.0] — 2026-11-08

### Añadido
- **Artículos a mano en cualquier tarifa.** Botón **«Añadir artículo»** arriba y **«Añadir artículo a esta tarifa»** dentro de cada proveedor: se escribe nombre, referencia, marca, coste, venta, margen, unidad y notas, y se guarda solo ese artículo sin tocar el resto de la tarifa. Lo que dejes en blanco entre coste, venta y margen se calcula con lo demás. Hay «Guardar y añadir otro» para meter varios seguidos.

### Corregido
- **Editar precios en las tarifas.** Los cuadros de coste, venta y margen son ahora de texto libre (coma o punto, al pulsar se selecciona el valor para escribir encima). Si guardar falla (por ejemplo, tarifa creada por otra cuenta), ahora sale un aviso claro en lugar de quedarse sin hacer nada.

### Cambiado
- **Pantalla principal sin los bloques negros de accesos** («Refrigeración y Gases» y «Accesos por secciones»): todos esos accesos están en el cuadro general de arriba y en el menú lateral.

---

## [1.118.0] — 2026-11-08

### Añadido
- **Nuevo diseño «Carril DIN».** Menú lateral oscuro en el escritorio con las áreas del programa (y los apartados del área abierta), barra superior con la ruta, papel milimetrado de fondo y, en cada pantalla, su dibujo técnico de fondo. Todas las pantallas anteriores siguen accesibles, agrupadas por áreas.
- **Móvil:** barra inferior fija (Hoy, Partes, Material, Menú) y menú en mosaico de áreas.
- **Pantalla principal con el cuadro general:** todas las áreas y apartados de un vistazo, con los avisos de hoy y los urgentes.
- **Reparto del día** (Operación): cada técnico es un carril y cada aviso del SAT un módulo; al arrastrar un aviso al carril de un técnico, se le asigna.
- **Cálculo de cámaras** y **visor 3D de cámara** (Comercial).
- **Placa de características** y tarjetas de presión en cada equipo de la ficha del cliente.
- **Configuración › Logotipo y fondos:** se sube el logotipo y se elige la intensidad del logotipo y de los dibujos de fondo. Se guarda con los datos de la empresa.
- Prueba del cálculo de cámara (`npm test` ahora ejecuta las pruebas principales).

### Quitado
- El diseño antiguo (menú lateral oscuro anterior, barra inferior del móvil y fondos por sección) ya no está en el programa. Quien quiera la versión anterior dispone del paquete «antigua» (1.117.0).

### Para Base44
- Añade a la entidad `CompanySettings` los campos `tema_mostrar_logo_fondo`, `tema_opacidad_logo`, `tema_mostrar_dibujo_fondo` y `tema_opacidad_dibujo` (están en `base44/entities/CompanySettings.jsonc`). Sin ellos, los ajustes se recuerdan solo en el aparato.

---

## [1.117.0] — 2026-11-08

### Añadido
- **Copia de seguridad en Google Drive, cada empresa en el suyo.** En Copias de seguridad hay un panel «Copia en Google Drive»: se pega el enlace (y la clave) de un pequeño script que la empresa instala en su propia cuenta de Google, y cada copia se sube también a una carpeta de ese Drive. Las instrucciones y el código están en el propio panel y en la carpeta `drive-copias/`.
- **Recuperar desde cualquier equipo:** en Restaurar, con el mismo enlace y clave, «Ver copias del Drive» lista las copias y «Usar esta copia» la carga para restaurarla.
- El enlace y la clave de Drive no se incluyen dentro de las copias.

---

## [1.116.2] — 2026-11-08

### Cambiado
- **Al abrir el programa siempre se entra en el menú principal**, no en la pantalla donde se dejó. Si había texto a medio escribir se sigue devolviendo al abrir ese mismo formulario.

---

## [1.116.1] — 2026-11-08

### Añadido
- **Buscar artículos por nombre o por un trozo de la descripción**, no solo por referencia, en la línea de búsqueda de presupuestos, facturas y recibos. Si lo escrito no es una referencia exacta, se busca en todas las tarifas de proveedores y en Mi base de datos (sin tildes ni mayúsculas, con varias palabras en cualquier orden); si hay varios resultados se elige uno, y si hay uno solo se añade directamente.

---

## [1.116.0] — 2026-11-08

### Añadido
- **IVA a elegir en cada línea** de presupuestos, facturas y recibos (y en el presupuesto con IA): *IVA aparte* (se suma, como siempre), *IVA incluido* (el precio escrito ya lleva el IVA) o *Exenta de IVA*. Los totales se recalculan con cada opción; si hay líneas con IVA incluido o exentas, el total muestra «Base imponible». En la vista, la impresión y la página pública, esas líneas llevan una etiqueta.
- **Plano frigorífico:** selector «IVA de la mano de obra» en el panel de presupuesto (se recuerda la última elección), que se aplica a las líneas de mano de obra al generar el presupuesto.
- Los documentos antiguos no cambian: sin elección, todo sigue siendo IVA aparte.

---

## [1.115.6] — 2026-11-08

### Corregido
- **Vista previa de presupuestos, facturas y recibos:** el precio, la cantidad y el total salían partidos en varias líneas (la mitad arriba y el resto debajo) porque la columna de la descripción se comía el ancho. Ahora cantidad, precio unitario, descuento y total salen en una sola línea, como al imprimir. Aplicado a la vista de Documentos, la ventana de factura, el presupuesto IA y la página pública del presupuesto.

---

## [1.115.5] — 2026-11-07

### Añadido
- **Tras actualizar, la app pregunta si mantienes dónde se guardan los datos** («Mantener estos ajustes» o «Cambiar»: Base44, Supabase, servidor propio o solo este dispositivo), con la casilla «No volver a preguntar». Al cambiar se puede volver atrás con «Mantener como está».
- Guía ilustrada en PDF (`docs/GUIA-ILUSTRADA-DONDE-GUARDAR-LOS-DATOS.pdf`) para configurar Supabase y el servidor propio, con capturas reales de la app y esquemas de los pasos en Supabase.
- Se incluye `supabase/esquema.sql` también en esta versión (faltaba).

---

## [1.115.4] — 2026-11-07

### Corregido
- Nippon Gases: el botón de contacto tenía una dirección con doble barra; ahora abre la web oficial `eu.nipponsanso.com/es/`.

---

## [1.115.3] — 2026-11-07

### Corregido
- Proveedores de gases: teléfonos verificados — Carburos 935 661 480 (consultas gases), Nippon Gases 914 533 000 (web oficial `eu.nipponsanso.com/es`) y Messer 977 309 500. Linde sigue sin teléfono hasta confirmarlo.

---

## [1.115.2] — 2026-11-07

### Corregido
- **Proveedores de gases: webs y contactos actualizados.** Carburos Metálicos usa el acceso de clientes de Air Products (`account.airproducts.com/login`) y, en vez de «Tienda online», enlaza con `carburos.com`. Gases GRIT apunta al catálogo `gasesgrit.com/gases-refrigerantes/`, con su formulario de contacto y teléfono (se añade también al portal de proveedores). Nippon Gases, Linde, Air Liquide, Messer y Climalife usan ya sus direcciones vigentes.
- Se quitan los teléfonos que no se han podido verificar (Carburos, Linde, Nippon, Messer) para no dar números erróneos; se mantienen los verificados de Gases GRIT y Air Liquide.

---

## [1.115.1] — 2026-11-07

### Corregido
- **Los planos frigoríficos ya salen en la ficha del cliente.** La pestaña «Planos» del cliente leía mal la lista y salía siempre vacía, aunque el plano estuviera bien vinculado (por eso solo se veían desde el apartado general de planos). Ahora los muestra.
- Si tras restaurar una copia hay planos con el nombre del cliente pero sin vínculo válido, la pestaña los avisa y los vincula con un clic.
- Al recuperar una copia, el vínculo por nombre también reconoce el nombre completo o el de empresa del cliente.

---

## [1.115.0] — 2026-11-07

### Añadido
- **Elegir dónde se guardan los datos en la propia aplicación con Base44** (APK, instalador de Windows, versión portable y web): cuenta de Base44 (como siempre), solo en el dispositivo, tu proyecto de Supabase o **un servidor propio en casa**. La primera vez que se abre la app instalada pregunta; después se cambia en *Configuración de empresa → Dónde se guardan los datos*. Quien no cambie nada sigue exactamente igual que antes.
- Con datos propios la aplicación no contacta con Base44 y la IA de Base44 pasa a Ollama.
- El servidor propio (`servidor-datos/`) se incluye también en esta versión, con la guía paso a paso `GUIA-SERVIDOR-PROPIO.md`.

---

## [1.114.0] — 2026-11-07

### Corregido
- **La copia de seguridad ahora incluye los planos frigoríficos.** Antes no se copiaban. Ahora entran en la copia (con su vista 3D, su cliente y todo el dibujo), junto con el catálogo propio de elementos del plano y las fichas técnicas de máquinas, y se pueden elegir al restaurar, también en el móvil y la tablet.
- **Cada plano vuelve unido a su cliente** al restaurar (por identificador y, si no, por nombre), y se ve en la ficha del cliente.
- **Los presupuestos generados desde un plano guardan el plano al que pertenecen** y, al restaurar, lo recuperan.

## [1.113.0] — 2026-11-07

### Añadido
- **Importar tarifas en segundo plano.** Mientras se guarda una tarifa puedes cerrar la ventana («Seguir trabajando») y seguir usando el programa: abajo a la derecha sale un panel con la barra, el porcentaje, el tiempo transcurrido y el que queda. Al terminar avisa con «Importación realizada con éxito»; si hay errores o avisos, la notificación se queda en pantalla con el detalle para revisarlo. Vale para la tarifa de proveedor y para Mi base de datos.

## [1.112.0] — 2026-11-07

### Añadido
- **Importar una tarifa enseña el progreso de cada apartado**, como la copia de seguridad: barra con porcentaje y contador para «Leer la tarifa actual», «Guardar productos nuevos» y «Actualizar precios» (tarifa de proveedor), y para «Leer tu base de datos» y «Guardar y actualizar artículos» (Mi base de datos).

## [1.111.0] — 2026-11-07

### Añadido
- **Subir la tarifa de un proveedor desde su ficha:** botón «Subir tarifa (PDF / Excel)» en cada proveedor, con el proveedor ya elegido.
- **Cálculo de cámaras: alimentación y monobloc.** Se elige 230 V monofásica o 400 V trifásica y se descartan las máquinas de la tarifa que dicen la otra tensión; además de evaporador y condensadora, propone equipos monobloc, y enseña la tensión de cada máquina y el volumen de la cámara.

## [1.110.0] — 2026-11-07

### Añadido
- **Subir la tarifa de un proveedor en PDF sin IA.** Al elegir el proveedor y subir su PDF, el programa lee la tabla de precios (referencia, descripción, unidad y precio) en el momento, sin internet ni IA y de cualquier tamaño, y la deja en la tarifa de ese proveedor tras revisarla. Solo si el PDF es una foto escaneada, sin texto, hace falta la IA o pedir el Excel al proveedor.

## [1.109.0] — 2026-11-07

### Añadido
- **Vista 3D sin nombres:** ya no salen los nombres de los equipos ni de las cámaras, para enseñárselo bien al cliente; con la casilla «Mostrar nombres» los vuelves a ver. El PDF del plano también sale sin nombres.
- **Color de paredes y suelo** al dibujar una cámara frigorífica (si lo sabes), y editable después en cámaras, salas y paredes sueltas. La vista 3D usa esos colores.
- **Posición exacta de cualquier equipo** (X / Y en metros), además de la altura sobre el suelo, el alto, el giro y las medidas que ya se podían cambiar.

## [1.108.0] — 2026-11-07

### Añadido
- **Tubería de desagüe** en el plano: botones «Desagüe» y «Desagüe a mano» para dibujar la línea por donde se necesite, con diámetro del tubo, pendiente y si sale por gravedad o con bomba. Sale en la leyenda, en el PDF y en la hoja de materiales.
- **Bomba de condensados** en Climatización y en Refrigeración, para impulsar el agua de condensación de la máquina.
- **Atajos de teclado en el plano:** Ctrl+C copiar, Ctrl+X cortar, Ctrl+V pegar, Ctrl+Z deshacer, Ctrl+Y rehacer. Pegar varias veces va desplazando cada copia.

### Corregido
- **Esc** cierra el cuadro de la tubería/cable recién dibujado, y al pulsarlo otra vez suelta la herramienta y quita la selección.

## [1.107.0] — 2026-11-07

### Añadido
- **Plano: distancia a la pared al colocar equipos.** Al colocar, arrastrar o seleccionar un equipo salen en el plano las distancias a las paredes de los cuatro lados, con milímetros (por ejemplo 0,375 m) y un punto de referencia marcado en la pared. Escribe la distancia que quieras, sin límite de 1 m o 0,5 m, y pulsa Intro: el equipo se coloca exactamente ahí. Con Tab cambias de pared de referencia.
- **Panel de distancias del equipo seleccionado**, con las cuatro medidas editables desde 1 mm.
- **Cuadrícula con cualquier medida** (de 1 mm a 50 m), además de 1 m y 0,5 m.

### Cambiado
- El imán de puntos cercanos ahora se ajusta solo a las paredes, no a otros equipos, que van a distancias distintas.

## [1.106.0] — 2026-11-07

### Añadido
- **Lista de elementos del plano en el lateral derecho.** Todo lo dibujado (cámaras y salas, puertas y ventanas, equipos, conexiones, paredes y cotas) aparece en una lista agrupada, con buscador. Pulsando un elemento en la lista se selecciona en el plano —y al revés: lo que seleccionas en el dibujo se marca en la lista—. Así se llega a las puertas sin que se coja la cámara por error.
- **Puertas y elementos finos más fáciles de pulsar en el dibujo**: tienen una zona mínima de pulsación (18 px en pantalla), aunque estén pegados a la pared de la cámara.
- **Cambiar la escala del dibujo ya no deforma el plano.** Antes, al pasar de 50 a 80 px por metro las paredes y equipos cambiaban de medida real. Ahora se reescalan todas las coordenadas (paredes, cámaras, equipos, tuberías, cotas) y el dibujo mantiene sus medidas en metros; se puede deshacer.
- **Escala siempre visible bajo el plano**: px por metro, cuadrícula, zoom y la escala normalizada a la que saldría impreso en A3 y en A4 (1:50, 1:100…).
- **Hoja de materiales para el pedido** (botón «Hoja de materiales» y apartado «Materiales y pedido» al exportar el plano en PDF/imprimir, en su propia hoja): tubería frigorífica por diámetro (metros, codos y pedido con +10 %), distancia de cada tramo, cableado por sección, conductos, paneles de cámara (m² de paredes, techo y suelo y medida de cada pared), paredes y tabiques, y equipos/puertas con sus medidas. Se puede guardar en PDF, imprimir o bajar a Excel (CSV). Las medidas salen del dibujo y se actualizan solas.
- Prueba automática nueva: `npm run test:planolista`.

---

## [1.105.0] — 2026-11-07

### Añadido
- **Fichas técnicas de máquinas** (nuevo apartado en el menú y en Inicio → Herramientas y Manuales). Cada ficha guarda fabricante, modelo, referencia, enlace a la ficha del fabricante, copia en PDF (si la subes o se puede descargar), las conexiones de tubería (líquido y aspiración) y notas. Se puede buscar, editar y borrar, y entra en las copias de seguridad.
- **Al añadir una máquina a un presupuesto**, el aviso de tubería reconoce **fabricante y modelo** a partir de la descripción o la referencia y:
  - si la máquina **ya está en Fichas técnicas**, saca a un lado «✔ Guardada» con el botón **Abrir la ficha** (la copia guardada si la hay, si no el enlace) y usa sus conexiones de tubería: ya no hace falta ir a internet;
  - si **no está**, ofrece **Buscar la ficha con IA** (solo si la ayuda con IA está encendida; usa búsqueda en internet y lo que devuelve es una sugerencia que hay que revisar), enlaces de **búsqueda en Google** con fabricante y modelo, y la página de descargas del fabricante cuando se conoce; puedes **pegar el enlace** o **subir el PDF** y pulsar **Guardar en Fichas técnicas**, que guarda también las conexiones elegidas;
  - con el programa del ordenador o la app del móvil puede además **guardar una copia del PDF** del enlace (el navegador no deja).
- Prueba automática nueva: `npm run test:fichasmaquinas`.

### Para Base44
- Entidad nueva `FichaTecnicaMaquina`: sincronizar main en Base44 y publicar.

---

## [1.104.0] — 2026-11-06

### Añadido
- **Tubería automática al añadir equipos frigoríficos o de clima** (splits, cassettes, multisplits, unidades condensadoras, evaporadores, cámaras… ZANOTTI, INTARCON, DANFOSS, KIDE, TAVER, etc.). Unos segundos después de añadir un equipo a un documento aparece un aviso azul que:
  - **averigua las conexiones** (líquido y aspiración): primero las que hayas guardado para esa referencia, luego las que vengan escritas en la descripción (`1/4" - 3/8"`, `líquido 3/8 aspiración 5/8`, `Ø 6,35/12,7 mm`…) y, si no hay, unas orientativas según la potencia (BTU, kW, frigorías o CV). Te dice de dónde ha salido cada dato y siempre puedes cambiar los diámetros;
  - **propone el material**: tubo de cobre de líquido y de aspiración, aislamiento, codos 90º, uniones/manguitos y, opcionales, soldadura de plata y cinta/abrazaderas; con tu distancia, número de codos y de uniones, que puedes cambiar;
  - **pone el precio** de Mi base de datos si ya tienes ese tubo, codo, etc. (por diámetro); si no, lo dejas tú;
  - se añade al presupuesto solo lo que marques, y puede **recordar las conexiones** de esa referencia para la próxima vez (en este dispositivo).
- Avisos propios: multisplit (una línea por unidad interior) y baja temperatura (la aspiración suele subir una medida).
- Prueba automática nueva: `npm run test:tuberias`.

---

## [1.103.0] — 2026-11-06

### Añadido
- **Mi base de datos se actualiza con lo que modifiques.** Al guardar un documento, si una línea tiene una referencia que ya está en Mi base de datos y has cambiado su descripción, precio, unidad o plazo, se abre un aviso con «antes → ahora» de cada dato; marcas lo que quieres y se actualiza el artículo (nada cambia sin tu confirmación). Se ignoran los campos vacíos y la descripción «.».
- Prueba automática nueva: `npm run test:actualizarbase`.

---

## [1.102.0] — 2026-11-06

### Añadido
- **Documentos vencidos por falta de respuesta.** Al cumplirse el plazo, los documentos sin respuesta pasan solos a **«vencido»** y aparece un aviso rojo arriba en Documentos con el número, cliente, referencia, importe y los días de retraso.
  - **Plazo**: la fecha de vencimiento del propio documento si la tiene; si no, la fecha de emisión + **30 días** (cambiable en el propio aviso, «Plazo para responder»).
  - **Qué vence**: presupuestos en borrador o enviados y facturas enviadas, mientras el cliente no haya firmado (aceptado o rechazado). Los pagados, cancelados y recibos no se tocan.
  - **Recuperarlos**: «Ampliar plazo» (vuelve a enviado con nueva fecha límite), «Pasar a…» (borrador, enviado, pagado o cancelado), «Recordar» por WhatsApp (presupuestos) o «Descartar aviso».
  - **El aviso se borra solo** al hacer cualquiera de esas gestiones, o al cambiar el estado desde la lista o al editar el documento. Si el plazo ya había pasado, se renueva para que no vuelva a vencer al instante.
- Prueba automática nueva: `npm run test:vencimientos`.

### Para Base44
- `Invoice` gana los campos `vencido_el` y `vencido_aviso_cerrado`: sincronizar main en Base44.

---

## [1.101.1] — 2026-11-06

### Añadido
- **Referencia del presupuesto**: un campo «Referencia» (ej.: «Reforma cocina», «Cámara nave 2») para distinguir de un vistazo varios presupuestos del mismo cliente sin abrirlos. Sale junto al número en la lista de documentos y en la de pendientes, se puede **buscar** por ella, y aparece en la vista previa, en el PDF impreso, en la página que ve el cliente y en los asuntos de los mensajes.

### Corregido
- **Importar de fichero — artículos sin codificar**: cuando el programa del proveedor pone solo un punto («.») en la descripción y la descripción real en la línea de debajo, se coge la descripción de debajo (una o varias líneas) y se conservan la cantidad, el precio y el descuento de la línea del punto. Avisa de cuántas líneas ha recuperado.

### Para Base44
- `Invoice` gana el campo `doc_reference`: sincronizar main en Base44.

---

## [1.101.0] — 2026-11-05

### Añadido
- **Importar un presupuesto o tarifa desde un fichero** (botón «Importar de fichero» en las líneas del presupuesto). Admite **Excel, CSV, Word (.docx) y PDF con texto**, sin IA y sin conexión. Detecta solo las columnas: referencia / artículo, descripción, cantidad, precio unitario o PVP, descuento %, importe o precio total y **plazo de entrega** (días, semanas o meses; «stock» = inmediata). Calcula lo que falte (el precio a partir del importe, el importe a partir de cantidad × precio − descuento), avisa si el importe del fichero no cuadra y descarta las filas de subtotal, IVA y total.
- **Comprobación contra las bases de datos**: cada artículo se busca por referencia (aunque cambie la forma de escribirla) y por descripción parecida en **Mi base de datos** y en las **tarifas de los proveedores**.
  - Si ya existe, eliges **de qué proveedor quieres el precio** (el del fichero, el de Mi base de datos o el de cada proveedor).
  - Si no existe, te pregunta si quieres guardarlo y **dónde**: en **Mi base de datos** (con su **apartado** y el **proveedor** del precio) o en la **tarifa de cualquier proveedor** (KIDE, TAVER, los que tengas dados de alta; si el proveedor no existe se crea), o en ambos a la vez. También puedes poner un margen % sobre los precios del fichero.
- **Mi base de datos por apartados**: Cámaras frigoríficas KIDE, Cámaras frigoríficas TAVER, Equipos frigoríficos, Evaporadores y condensadores, Compresores y unidades condensadoras, Climatización, Ventilación, Eléctrico, Solar, Fontanería, Tubería, Material de instalación, Mano de obra y Otros (puedes crear los tuyos). En «Base de precios» hay filtro por apartado, referencia y plazo de entrega, y ya no se corta a 300 artículos.
- **Al añadir líneas a mano** se comprueba si el artículo existe en Mi base de datos: si existe ofrece usar su precio, y si no existe ofrece guardarlo. La búsqueda por referencia ahora enseña todas las coincidencias (proveedores y Mi base de datos) para elegir, y si no hay ninguna ofrece añadirla.
- Las líneas del presupuesto llevan **referencia y plazo de entrega**; salen en el PDF impreso y en la página que ve el cliente.
- Prueba automática nueva: `npm run test:importar`.

### Para Base44
- La entidad `PriceItem` gana los campos `reference`, `section` y `delivery_days`, y `Invoice.items` gana `reference`, `delivery_days`, `delivery_text` y `supplier_name`: hay que sincronizar main en Base44.

---

## [1.100.0] — 2026-11-02

### Añadido
- **CADCraft funciona también en móvil y tableta (APK) para hacer planos.**
  - **Tamaño de pantalla**: la interfaz se reduce sola según el ancho (en el móvil además empieza con las paletas cerradas para dejar sitio al dibujo; se abren desde el menú Ventana). Antes salía enorme y cortada.
  - **Guardar de verdad**: al guardar un plano (Archivo › Guardar / Guardar como / exportar) se guarda en **Documentos/CADCraft** del dispositivo, con botón para **compartirlo** (WhatsApp, correo, Drive…). Antes la descarga no funcionaba dentro de la app de Android.
  - **Mis planos**: lista de los planos guardados para reabrirlos con un toque, compartirlos o borrarlos, y botón «Abrir un plano del dispositivo» (DXF/DWG).
  - **Táctil**: un dedo dibuja o selecciona; dos dedos acercan y mueven el plano; ya no se mueve la página al tocar.
  - Aviso si intentas cerrar con cambios sin guardar.
- Prueba automática nueva: `npm run test:planos`.

---

## [1.99.0] — 2026-11-02

### Añadido
- **Todos los documentos y pantallas se pueden guardar en PDF y imprimir.** En cada pantalla (salvo Inicio) aparecen abajo a la derecha los botones **PDF** e **Imprimir**. Cogen lo que ves, sin menús ni botones, en A4 y con colores.
  - En el programa de Windows/Linux, **PDF** guarda el archivo directamente y te pregunta dónde.
  - En el móvil o la tablet (APK) y en el navegador sale el menú de impresión del sistema, que incluye «Guardar como PDF».
  - **Ctrl+P** hace lo mismo que el botón Imprimir.
- Prueba automática nueva: `npm run test:pdf`.

---

## [1.98.0] — 2026-11-02

### Corregido
- **CADCraft ya no pide «Update and Restart»**: ese aviso era el actualizador propio de CADCraft y no podía sustituir la copia que viene con Gestión Pro Total, así que no hacía nada. Ahora lo gestiona Gestión Pro Total: **cada vez que abres CADCraft desde el programa se instala solo la última versión** (si la hay) y se conservan tus dibujos, ajustes y comandos propios.

## [1.97.0] — 2026-11-02

### Mejorado
- **Menú HVAC de CADCraft con imágenes**: cada máquina y elemento muestra una miniatura de su símbolo real de plano (compresor, condensadoras con ventiladores, cámara, válvulas, rejillas, símbolos eléctricos…) junto a su nombre, y el mismo dibujo es el que se coloca en el plano.

## [1.96.0] — 2026-11-02

### Mejorado
- **CADCraft en móvil y tableta (APK)** ahora incluye dentro las paredes y la biblioteca de equipos con los símbolos nuevos: la pestaña HVAC funciona también en la versión web.

## [1.95.0] — 2026-11-02

### Mejorado
- **Paredes en CADCraft rehechas**: se dibujan seguidas (una cadena de tramos con las esquinas bien unidas), con un solo aviso al empezar donde puedes cambiar material, grosor y alto; cada tramo muestra y rotula su medida; con la opción «Largo» escribes la longitud exacta en metros. Cada material tiene su color. «Editar pared» elige el tramo con un clic y cambia su largo (los tramos siguientes se desplazan con él), grosor, alto o material, y vuelve a rotular las medidas. Nuevo comando PAREDMEDIDAS.
- **Símbolos de CADCraft más reales y claros**: los 74 equipos se dibujan como en un plano de verdad (ventiladores con palas, serpentines y aletas, cámara con puerta y evaporadores, cassette, split, válvulas, rejillas, difusores, símbolos eléctricos y de seguridad…). Los símbolos pequeños se dibujan a 0,60 m como mínimo para que se vean. Los equipos aparecen al instante y se colocan con un clic (con la opción de giro).
- Los planos que se mandan desde Gestión Pro Total a CADCraft muestran también los símbolos nuevos.

## [1.94.0] — 2026-11-01

### Añadido
- **Pantalla de inicio completa**: faltaban accesos directos que sí estaban en el menú lateral. Ahora también salen CADCraft, Gases refrigerantes, Gamas y plan, Instrumentos, Informes Aseguradora, Galería de imágenes y Nuevo contacto, cada uno en su grupo.

## [1.93.0] — 2026-11-01

### Añadido
- **CADCraft se puede abrir solo**, sin plano frigorífico, para cualquier otro tipo de plano: nueva página «CADCraft (dibujo CAD)» en el menú.
- **CADCraft se actualiza automáticamente**: cada semana se descarga su última versión oficial (storytold/cadcraft), se le aplican las mejoras de Gestión Pro Total y se publica. El programa de escritorio la baja con un botón y **conserva tus dibujos, ajustes y comandos propios**; si cambiaste una rutina nuestra, se respeta la tuya y la nueva se guarda al lado como «.nuevo».
- **CADCraft en móvil y tableta (APK)**: se incluye la versión web de CADCraft dentro del APK.

## [1.92.0] — 2026-11-01

### Añadido
- **CADCraft incluido con el programa** (versión de escritorio): CADCraft, el CAD libre y gratuito, se instala junto con Gestión Pro Total. Trae una pestaña **HVAC** con paredes (`PARED`, `PAREDEDIT`) con largo, grosor, alto y material (ladrillo, bloque, hormigón, cemento, yeso, pladur, panel, madera, cristal), medida en vivo mientras se dibuja, precisión libre hasta el milímetro, snaps a objetos y una biblioteca de 74 equipos de frío y electricidad.
- Botón **«Abrir en CADCraft»** en el plano: envía el plano a CADCraft y, al guardar, vuelve a Gestión Pro Total con paredes, materiales, medidas y equipos (la vista 3D se ve en Gestión Pro Total).

### Corregido
- **Copias de seguridad compatibles con cualquier versión**: al restaurar se aceptan copias hechas por versiones anteriores o posteriores, con distintos envoltorios, mayúsculas, BOM o campos nuevos, sin el error «no es una copia del programa». Se muestran mensajes concretos si el archivo está dañado.

---

## [1.91.0] — 2026-11-01

### Añadido
- **Editor de planos con estilo CAD** en pantalla completa (ordenador): panel fijo a la izquierda con todas las máquinas y elementos por categorías plegables y buscador (un clic y se coloca), pestañas **Plano 2D / Vista 3D** para ver la instalación en 3D dentro del propio editor, y barra de estado inferior con las coordenadas del cursor en metros, imán, modo de movimiento y zoom.

## [1.90.0] — 2026-11-01

### Añadido
- **Medida en vivo al dibujar paredes**: mientras se traza una pared aparece su longitud en metros junto al cursor (o el dedo), para saber hasta dónde llegar.
- **Editar una pared ya dibujada**: al seleccionarla se cambia el largo (las paredes encadenadas siguen el extremo), el grosor, el alto y el tipo de pared (ladrillo, bloque de hormigón, hormigón, cemento, yeso, pladur, panel sándwich, madera, cristal u otro). El tipo se ve con su color y grosor en el plano y en la vista 3D.

## [1.90.0] — 2026-11-01

### Añadido
- **Imán a puntos al dibujar paredes y cotas** (como el «punto cercano» de CAD): engancha al extremo y al centro de las paredes y al centro de los equipos, con una marca naranja que indica a qué se engancha, y a la alineación horizontal o vertical con ellos. Se activa o desactiva con «Imán a puntos».
- **Escribir la medida exacta de la pared**: al dibujar, se teclea el largo en metros (por ejemplo 2,5) y con Intro se crea la pared en la dirección del ratón.

### Cambiado
- **Movimiento libre hasta el milímetro**: «Libre» ya no está limitado a pasos de 0,1 m; la medida en vivo de la pared muestra tres decimales. «A cuadrícula» sigue disponible.

## [1.89.0] — 2026-11-01

### Añadido
- **Galería de imágenes por carpetas** (menú Documentos): las fotos de órdenes SAT, fichas de mantenimiento, informes de aseguradora, averías, notas y documentos de clientes se agrupan en una carpeta con el nombre del documento al que pertenecen, con buscador y visor a pantalla completa (flechas, teclado, ampliar, descargar).
- **Ampliar las fotos desde el propio documento**: al tocar una miniatura en cualquier galería de fotos se abre el mismo visor grande.
- **Descarga directa de internet sin IA** en el Centro de Actualizaciones: normativa del BOE (últimos 7 días, filtrada a frío, climatización e instalaciones), tarifas de proveedores que publican su lista (CSV o JSON) en el enlace de su ficha, e imágenes de artículos desde Wikimedia Commons. No gasta créditos.
- **Barra de porcentaje en cualquier pantalla** mientras se baja algo de internet (precios, imágenes, tarifas, normativa, carga de la galería): se puede cancelar y desaparece sola al terminar.

### Corregido
- **Plano en el móvil**: ya no se queda clavado. Dos dedos mueven y amplían (pellizco) el plano en cualquier herramienta, un toque cancelado ya no deja el lienzo bloqueado, y en pantalla completa las herramientas van plegadas («Herramientas», «Mover plano», «Datos») para que el plano ocupe la pantalla.
- Las descargas largas ceden el control a la pantalla entre elemento y elemento, así que el programa no se queda congelado.

## [1.88.0] — 2026-11-01

### Añadido
- **Lectura directa de archivos .dwg de AutoCAD** en el importador de planos (además del DXF): se leen líneas, polilíneas y el contenido de los bloques con su posición, giro y escala; se eligen las capas de muros y las unidades, se ve la vista previa y se crea la vista 3D vinculada al plano y al cliente. La lectura se hace en el propio equipo (WebAssembly), sin enviar el plano a ningún servidor.
- No se convierten círculos, arcos, textos ni bloques con elementos especiales (se avisa de cuántos hay); si un DWG no se puede leer, se sugiere guardarlo desde AutoCAD en una versión anterior o como DXF.

## [1.87.0] — 2026-11-01

### Añadido
- **Foto en todas las fichas**, con «Hacer foto» (cámara del móvil, tableta u ordenador) o «Subir imagen», y «Quitar»: clientes, equipos/maquinaria (ahora dentro de *Identificación*), proveedores, técnicos e instrumentos.
- **Ficha de maquinaria y equipos** con la foto del equipo en el bloque de identificación y un bloque de *Observaciones*.
- **Importar planos de AutoCAD (DXF)** en el editor de planos frigoríficos y eléctricos: se reconocen los muros por capas y unidades, se muestra una vista previa, se crea la vista 3D y el archivo original queda guardado y vinculado al plano, a la ficha y al cliente (aparece en su menú *Equipos > Planos y archivos CAD*). Los .dwg se piden en DXF («Guardar como»).
- **Gases refrigerantes**: botellas (con saldo en kg), registro de cargas y recuperaciones (no deja sacar más de lo que hay ni superar la capacidad) y resumen anual de manipulación con existencias.
- **Gamas de mantenimiento y plan preventivo**: gamas con tareas, asignación a equipos, tarjetas de vencidas/próximas y generación de órdenes SAT preventivas sin duplicar las ya abiertas.
- **Instrumentos** con calibración (próxima fecha, vencida/próxima) y foto.
- **Ficha de técnico** en tarjetas (datos personales, habilitaciones y caducidades F-Gas, RITE, PRL y reconocimiento médico) con aviso de caducados.
- Nuevas entidades: `RefrigerantCylinder`, `GasMovement`, `MaintenanceGama`, `GamaAssignment`, `Instrument`.

### Cambiado
- **Órdenes SAT en un formato profesional** por tarjetas (datos de la orden, equipo, planificación y técnico, trabajo, materiales, mano de obra, fotos, notas), manteniendo todos los apartados anteriores y añadiendo marca, modelo, nº de serie y ubicación del equipo, que también salen en la vista previa.

## [1.86.0] — 2026-11-01

### Añadido
- **Nuevo formulario de cliente en tarjetas** (Datos generales, Contacto, Dirección, Zona climática, Facturación, Contrato de mantenimiento y Notas), igual para crear y para editar. Valida razón social/nombre, correo, código postal e IBAN.
- **Zona climática CTE DB-HE** dentro del cliente: se busca **por comunidad autónoma → provincia**, o pulsando la provincia en el mapa; muestra la zona (por ejemplo B3), la leyenda y la rejilla, y se puede quitar o fijar a mano. La altitud se guarda pero no corrige la zona automáticamente.
- **Ficha del cliente con menús y submenús**: todos los apartados donde se vinculan documentos (facturas, presupuestos, recibos, órdenes SAT, fichas de mantenimiento, informes de aseguradora, legalización, cálculos, manuales, fotos y archivos) con sus ficheros, en una pantalla «Documentación» y navegación de dos niveles.

### Cambiado
- **Los clientes que ya existen se muestran automáticamente con el nuevo formato**, incluida su zona climática calculada desde su provincia, sin tocar sus datos.

## [1.85.0] — 2026-11-01

### Cambiado
- **Panel de firma a pantalla completa** para el técnico y para el cliente, en móvil, tableta y portátil. Ocupa toda la pantalla, **no se mueve ni se desplaza la página mientras se firma** (se bloquea y se recupera su posición al cerrar) y se dibuja por encima de cualquier ventana, de modo que ya no se desplaza dentro de los diálogos. Se firma con dedo, lápiz o ratón.
- La firma **se conserva al girar el dispositivo** o cambiar el tamaño de la ventana; en el móvil en vertical sugiere girarlo para tener más espacio. Los botones son grandes (Borrar, Confirmar firma, Cancelar) y no deja confirmar una firma vacía o un simple toque.
- La imagen guardada se **recorta a la firma y se encaja siempre en el mismo formato**, así se ve igual de grande en el documento firmes grande o pequeño.
- Aplicado en: firmas del SAT y de los informes (técnico y cliente), páginas públicas del cliente para aceptar o rechazar **órdenes SAT** y **presupuestos**, y **documentos legales**.

### Notas
- No hay campos nuevos en la base de datos.

---

## [1.84.0] — 2026-11-01

### Añadido
- **Carga latente por psicrometría** en *Calculadora de potencia de aire acondicionado*: con temperatura y humedad relativa interior y exterior, altitud, caudal de ventilación, número de personas y humedad extra (kg/h), calcula la **carga latente**, la carga sensible de ventilación, el total, el factor de calor sensible y los kilos de agua a retirar por hora. Avisa cuando el factor es bajo y conviene una máquina con buena deshumectación.
- **Densidad del aire según la altitud**: la presión local y la densidad del aire (interior y exterior) se corrigen con la altitud, además del punto de rocío y la humedad absoluta. Las entradas se recuerdan en el equipo.

### Notas
- Valores orientativos para pre-dimensionar. No hay campos nuevos en la base de datos.

---

## [1.83.0] — 2026-11-01

### Añadido
- **Averías e incidencias como tarjetas con micro-estados**: borde fino con color semántico (rojo, ámbar, verde, gris), icono mínimo y rejilla densa con etiquetas diminutas en mayúsculas sobre cada cifra (tipo, fecha, días abierta o que tardó, coste, técnico, horas, piezas). Una avería sin reparar pasa a **urgente** (roja y con pulso) si lleva más de 7 días o es una fuga de gas. Sustituye a la lista en *Historial de averías* e *Incidencias*; la galería y la impresión no cambian.
- **Simulador del ciclo frigorífico** en *Diagnóstico de carga*: cuatro deslizadores (presión de baja, presión de alta, recalentamiento, subenfriamiento) que funcionan como mandos físicos; el diagnóstico se recalcula al mover cada uno (falta de gas, exceso de carga, válvula obstruida, golpe de líquido, condensación alta, compresor gastado…). Parte de tus medidas reales, se puede restablecer y **aplicar al diagnóstico**.
- **Zona climática del CTE en la ficha del cliente**: a partir del código postal, la provincia, la población o las coordenadas se muestra la zona (por ejemplo A3, D3, E1), su descripción de invierno y verano y un **mapa de puntos** de las capitales de provincia coloreadas por severidad, con la del cliente resaltada. Es la zona de la capital, orientativa: el municipio puede variar por altitud.
- **Generador de órdenes de mantenimiento preventivo** en *Plan de mantenimiento*: lista los equipos vencidos, próximos y al día según su periodicidad; se marcan los que se quieran y se genera la **hoja de trabajo en PDF** (una por página, con lista de tareas según el tipo de equipo, control de fugas de gas fluorado cuando es obligatorio, zona climática, espacio para mediciones y firmas) o se **crean como órdenes de SAT** numeradas rellenando huecos.

### Notas
- No hay campos nuevos en la base de datos: no hace falta sincronizar entidades en Base44.

---

## [1.82.0] — 2026-11-01

### Cambiado
- **Todo el programa con el estilo de la ficha de maquinaria**: las tarjetas llevan cabecera con línea de separación y relleno compacto; las etiquetas de los campos van en mayúsculas pequeñas; los campos, desplegables y áreas de texto tienen fondo propio y borde fino; las pestañas tienen marco y la activa se destaca como tarjeta; las tablas llevan cabecera tenue en mayúsculas y cifras alineadas; las etiquetas de estado (insignias) usan tipografía de instrumento; y los diálogos separan su título con una línea.
- Se aplica en los componentes base, así que lo heredan **todas las pantallas** a la vez, en claro y en oscuro. La barra «Volver» de los diálogos ya respeta el modo oscuro.

---

## [1.81.0] — 2026-11-01

### Cambiado
- **Registro de maquinaria de clientes en secciones**, como una ficha técnica: *Identificación*, *Refrigerante · Reglamento (UE) 2024/573*, *Circuito frigorífico*, *Potencias y consignas*, *Mantenimiento preventivo* y *Foto y notas*. Se usa tanto en Inventario › Equipos Cliente como en la pestaña de equipos de la ficha del cliente.
- **Con el gas y la carga se calcula al momento** el CO₂ equivalente (t), los kg de HFO (Anexo II) y el **control de fugas obligatorio** (cada 12, 6 o 3 meses según toneladas; se duplica con detector de fugas; no obligatorio por debajo de 5 t, o de 10 t si es hermético), con la fecha del próximo control. Al elegir el gas se rellena el PCA, que se puede corregir.
- Nuevos datos de la máquina: carga de refrigerante, PCA, último control de fugas, hermético / detección de fugas / residencial, aceite y su carga, expansión, compresor, presiones nominales y PS de placa, potencia sensible y calorífica, consignas de frío y calor, humedad relativa y último preventivo (con el próximo calculado).
- El cliente y el nombre del equipo son obligatorios al guardar.

---

## [1.80.0] — 2026-11-01

### Añadido
- **Diseño de panel de control (estilo SCADA)** para las herramientas de refrigeración, con colores termodinámicos semánticos: cian (baja presión, frío), rojo (alta presión, calor), verde (estable) y ámbar (tolerancia).
- **Panel de instrumentos en Diagnóstico de carga**: presión baja, presión alta, recalentamiento (SH), subenfriamiento (SC) y salto en el filtro como tarjetas con **medidor de zonas** (crítica · tolerancia · estable) y aguja. Si el recalentamiento es casi nulo, la tarjeta **pulsa en rojo** con el aviso «peligro de golpe de líquido»; el estado global del ciclo (estable / tolerancia / crítico) sale arriba.
- **Tendencia de presiones**: «Anotar lectura» guarda cada medición y dibuja las curvas de baja y alta superpuestas en el mismo eje, como un manómetro digital.
- Presiones de gas con displays de instrumento: valores en tipografía monoespaciada, etiquetas en mayúsculas y las unidades en tono más claro.
- Los campos numéricos de toda la aplicación usan tipografía monoespaciada con cifras alineadas.

---

## [1.79.0] — 2026-10-31

### Añadido
- **Vista 3D en CAD**: al guardar en CAD con el apartado «Vista 3D» marcado salen dos cosas: una **hoja isométrica** en líneas, como un apartado más (vertical u horizontal), y el **modelo 3D real** (paredes y equipos como cuerpos 3D, a escala 1:1 en milímetros) en las capas `VISTA3D_PAREDES` y `VISTA3D_EQUIPOS`, a la derecha de las hojas, que se puede girar en AutoCAD, LibreCAD o FreeCAD.

### Nota
- El CAD se guarda en **DXF**. Un DWG real no se puede generar desde la aplicación; en AutoCAD basta «Guardar como» DWG, o convertirlo con el programa gratuito *ODA File Converter*.

---

## [1.78.0] — 2026-10-31

### Cambiado
- **El plano se guarda e imprime POR APARTADOS**, no todo mezclado en una hoja. Cada apartado sale en su propia hoja, con marco, cajetín (cliente, empresa, apartado, escala y fecha) y número de hoja:
  1. **Plano frigorífico** con su leyenda y los datos de cada elemento (marca, modelo, referencia, proveedor, precio…).
  2. **Plano eléctrico** con su leyenda de líneas y elementos, y a continuación el esquema eléctrico.
  3. **Cálculos y medidas**: resumen, cargas de cada cámara, metros de tubería por diámetro, instalación eléctrica y presupuesto aproximado.
  4. **Vista 3D**, aparte.
- **Eliges la posición de cada hoja**: vertical u horizontal por apartado, papel A3 o A4 y qué apartados incluir. Lo elegido se recuerda.
- Un solo botón **«Guardar / imprimir…»** (también el PDF de la barra superior) para PDF, imprimir o CAD, en vez de botones sueltos.
- **CAD (DXF) nuevo y válido**: las hojas van una al lado de otra, en milímetros de papel y a escala normalizada 1:N, con capas por apartado. Los textos salen sin acentos para que cualquier CAD los lea.
- El envío por Gmail adjunta el mismo PDF por apartados.

### Corregido
- Algunos símbolos del esquema eléctrico (magnetotérmico, diferencial…) daban error al generar el PDF.

---

## [1.77.2] — 2026-10-30

### Añadido
- **Eliminar tarifas antiguas**: en Tarifas por proveedor, dentro de cada proveedor hay casillas para elegir líneas y botones para eliminar las **seleccionadas**, las **caducadas** (vigencia ya pasada) o **toda la tarifa de ese proveedor**. Se borra por lotes con contador, dice cuántas no se pudieron borrar y por qué, y deja **Deshacer** durante 15 segundos.

### Corregido
- Al eliminar una tarifa o un catálogo que falla (casi siempre porque lo creó otra cuenta), ahora lo dice en vez de no hacer nada.

## [1.77.1] — 2026-10-30

### Añadido
- **Accesos directos en la pantalla de inicio (Android)**: al mantener pulsado el icono salen Nueva orden SAT, Agenda, Clientes, Documentos, Plano frigorífico y Copia de seguridad, y se pueden arrastrar a la pantalla de inicio como iconos propios. Abren la app directamente en esa pantalla, esté cerrada o abierta. En la web instalada (PWA) se han añadido también Plano y Copias a sus accesos. En Windows el instalador ya crea el acceso en el escritorio y en el menú Inicio.

## [1.77.0] — 2026-10-30

### Añadido
- **Cálculo frigorífico en el plano** (botón «Cálculo frío»): para cada cámara dibujada calcula la carga (transmisión, producto, aire y puertas, luz y personas, ventiladores y desescarche), la potencia del equipo según las horas de marcha y el escalón comercial. Todos los datos se pueden cambiar.
- **Máquinas y precios de tu proveedor**: eliges el proveedor con el que trabajas y se buscan en su tarifa los evaporadores y condensadoras que cubren esa potencia (la potencia se lee del nombre: kW, W o kcal/h). Al elegirlas se añaden al plano con su referencia y precio, y el presupuesto del plano las cuenta en su propia línea.
- **La copia de seguridad guarda la configuración completa del programa**: además de los datos de empresa y ajustes del sistema, los ajustes del aparato (aspecto, letra, IA, impresión, carpeta de copias, proveedor elegido…). Al restaurar se vuelven a poner solos. Nunca se copian sesiones ni licencias.

## [1.76.2] — 2026-10-30

### Corregido
- **Invitar usuarios o administradores**: si falla, ahora dice el motivo real y avisa de que la cuenta con la que has entrado no es administradora (solo una administradora puede invitar).
- **Restauración «pero NO se ve»**: indica con qué cuenta has entrado y si es administradora; los datos solo se ven con la cuenta que los creó o con la administradora.

### Cambiado
- **Administradora de serie**: la cuenta kairigardia.gestionprototal@gmail.com figura en las reglas de acceso de todas las tablas, así que ve todos los datos sin depender de quién los creó. Requiere publicar los cambios de entidades en Base44.

## [1.76.1] — 2026-10-30

### Añadido
- **Plano frigorífico más técnico**: puertas, puertas de cámara y ventanas se encajan solas en la pared (ancho de la pared o de la cámara), se pueden mover a lo largo de ella, cambiar de ancho, centrar, abrir hacia dentro o fuera; en el visor 3D se ven los huecos, marcos y hojas también desde dentro.
- **Tubería frigorífica, cableado eléctrico y conductos «a mano»**: botones de trazado manual, punto a punto por el recorrido que elijas, con longitud y codos en vivo, modo ortogonal, y edición de puntos (arrastrar, insertar, borrar). Las tuberías y cables también se dibujan en el visor 3D y en los informes.

### Corregido
- **QR y enlaces al cliente**: llevan de serie una dirección pública (la del programa publicado), sin tener que configurarla; si se pone otra en Configuración, manda esa.
- **Documentos ↔ cliente**: al abrir el programa se unen solos con su cliente (por identificador o por nombre) los documentos, facturas, órdenes y fichas que hubieran quedado sueltos.
- **Pantalla «La página no se cargó correctamente»** (APK): ahora muestra el motivo real del fallo, lo guarda para diagnóstico y el botón «Limpiar caché y recargar» vacía solo cachés y service workers, sin tocar datos ni documentos.
- **Restauración de copia de seguridad**: tras restaurar se lee cada entidad del servidor para comprobar que los datos son visibles; si no lo son, se avisa claramente en vez de decir que está todo bien. Se reenlazan clientes y ficheros por id y por nombre.

## [1.75.1] — 2026-10-30

### Corregido
- **«Añadir elemento al catálogo» → «Crear estándar + IA»** ya no depende de que la IA responda: si ninguna vía de IA da el icono, se avisa y se guarda con el icono propio (sin IA), que se puede cambiar después. Antes, si fallaba el generador, no se guardaba nada.

## [1.75.0] — 2026-10-30

### Mejorado
- **Iconos con IA en ordenador, móvil y tablet**: si el generador de imágenes del servicio no está disponible o no da permiso, el programa prueba solo con tu clave de OpenRouter (modelo de imagen) y, si tampoco, hace que la IA de texto configurada dibuje el icono en SVG. Si ninguna responde, sigue existiendo el icono propio sin IA, así que siempre se puede guardar.

## [1.74.2] — 2026-10-30

### Corregido
- **«Crear estándar + IA»** daba «Permission denied for create operation on PlanoCatalogItem»: la regla de seguridad solo dejaba crear a administradores. Ahora cada usuario crea, ve y edita sus propios elementos (el administrador, todos).
- En **pantalla completa** las ventanas de «Añadir elemento» y de iconos IA quedaban ocultas detrás del plano; ahora se muestran por encima.

## [1.74.1] — 2026-10-30

### Corregido
- **Restaurar copia de seguridad**: ahora cada factura, documento, orden SAT, ficha, cálculo, nota y cita se vuelve a vincular con su cliente. Antes, al crearse los registros con identificadores nuevos, los enlaces se rompían. Se restaura primero clientes y proveedores, luego facturas/órdenes/fichas y por último el resto, enlazando por identificador y, si este ya estaba roto en la copia, por el nombre del cliente. Al terminar se informa de cuántos registros se han vinculado y cuántos apuntan a un cliente que no está.
- Los documentos de cliente con el mismo nombre ya no se confunden entre sí al restaurar.

## [1.74.0] — 2026-10-30

### Añadido
- **Filtro deshidratador** (Refrigeración → Filtros): caudal de refrigerante, velocidad en la línea de líquido por tubo, capacidad de catálogo mínima, caída de presión con el filtro de tu catálogo, riesgo de vapor antes de la válvula, esquema del circuito e informe A4 vinculado al cliente («+ Filtros» en su ficha).
- **Plano frigorífico**: alto de sala y de cámara; altura de montaje y alto de cada equipo (evaporador colgado, etc.); girar e invertir iconos (90°, ángulo libre, espejo izquierda/derecha y arriba/abajo, p. ej. puerta que abre hacia fuera); desplazar el plano (arrastrar en un hueco, botón central o derecho, barra espaciadora, rueda, herramienta «Mover plano»); la tecla Esc suelta el elemento que se está colocando y deselecciona.
- **Vista 3D más realista**: equipos con forma propia (ventiladores, aletas, puertas, cristal, depósitos), sombras, paredes con espesor y alturas reales.
- Equivalencias de gases, tablas P–T y diagnóstico con datos reales de 29 gases.

### Corregido
- Copia de seguridad: tras restaurar se vacía la memoria del programa y se recarga, para que se vean los datos restaurados; una sección que el servidor no conoce ya no se da por restaurada.
- Iconos con IA: ya no usa una función inexistente para subir; si la IA falla (permiso, créditos, conexión) explica el motivo y guarda un icono propio del equipo.
- Los diálogos de sala, cámara y visor 3D quedaban por debajo de la pantalla completa; ahora van por encima. Las medidas admiten coma decimal.

## [1.72.0] — 2026-10-28

### Añadido
- **Planos frigoríficos, ahora con los cálculos dentro** (Refrigeración →
  Plano Frigorífico, y en los accesos de Inicio). La pantalla ya dejaba
  dibujar el local con sus paredes, colocar equipos, conectarlos y sacar el
  presupuesto con IA. Lo que faltaba era que supiera de frío y de electricidad:
  - **Catálogo de 55 elementos** en cinco categorías: refrigeración,
    climatización (nueva), electricidad y aparamenta, seguridad y estructura.
    Entran centrales, vitrinas, murales, arcones, abatidores, recibidores,
    separadores de aceite, filtros, visores, solenoides, presostatos,
    termostatos, splits, cassettes, conductos, fancoils, recuperadores,
    contactores, guardamotores, variadores, autómatas, luminarias, detectores
    de fugas, alarmas de persona encerrada y ventilación de emergencia.
  - **Cada equipo pide lo suyo.** El evaporador pregunta potencia,
    refrigerante, desescarche y nº de ventiladores; el diferencial,
    sensibilidad, clase y polos; la válvula de seguridad, el tarado y a dónde
    descarga; el cuadro, módulos y grado IP. Los valores que casi nunca
    cambian vienen ya puestos (un diferencial, 30 mA clase A). El detector de
    fugas avisa de lo que pide el Reglamento (UE) 2024/573, y la válvula de
    seguridad de a dónde puede descargar.
  - **Cálculo de tubería.** Al seleccionar una tubería pide gas y líquido y
    los **sugiere** con la potencia del equipo al que va enganchada, la
    longitud dibujada y el desnivel, penalizando las tiradas largas. Dice la
    carga aproximada que se queda en la línea de líquido y avisa cuando la
    tirada pide sifones de retorno de aceite o cuando se sale de tabla.
  - **Cálculo eléctrico.** Las líneas eléctricas distinguen lo que llevan
    (potencia, maniobra, comunicación o tierra) y **sugieren la sección en
    mm²** por intensidad y por caída de tensión, diciendo cuál de las dos
    manda. La de comunicación pide el bus (Modbus RTU, Modbus TCP, BACnet,
    KNX, CAN, LonWorks, Ethernet, Wi-Fi o propietario) y se pinta de otro
    color en el plano, aparte de la fuerza.
  - **Presupuesto aproximado a la vista**, recalculándose mientras se dibuja:
    material por equipo, metros de tubería y de cable, y un 35 % de mano de
    obra. Si tienes tus precios en Tarifas, manda el tuyo. La IA parte de esa
    cifra en vez de inventarla de cero.
  - **El PDF y la impresión** llevan ahora los datos de cada equipo, el
    desnivel de cada tubería, la sección y el bus de cada línea eléctrica y el
    total aproximado, con el aviso de que los diámetros y las secciones son
    orientativos.

### Corregido
- **El PDF del plano no se generaba nunca**, ni al exportar ni al imprimir: el
  exportador llamaba a un método de jsPDF que no existe, y el aviso en
  pantalla solo decía «No se pudo generar el PDF» sin contar el motivo.
- La pantalla de planos **no cargaba** («La página no se cargó correctamente»)
  en cuanto el catálogo traía una categoría nueva, porque la paleta se quedaba
  sin icono para ella. Ahora lleva icono de reserva.
- La tubería recién creada no quedaba seleccionada, así que la ficha donde se
  piden los diámetros de gas y de líquido no se abría: había que ir a buscar
  la línea al plano para rellenarla.
- El resumen del PDF se escribía fuera del papel cuando la instalación tenía
  muchos equipos: ahora pasa a una hoja nueva.
- Al imprimir cualquier pantalla con un lienzo, el dibujo salía **en blanco**:
  lo pintado no está en el HTML, está dentro del lienzo. Ahora se imprime como
  imagen.
- La ficha de cliente se quedaba en «Cargando…» para siempre cuando se abría
  sin indicar cliente: ahora dice qué ha pasado y ofrece ir a la lista.

---

## [1.71.0] — 2026-10-28

### Añadido
- **Pantalla «Novedades del programa».** Hasta ahora el historial que se veía
  dentro del programa solo anotaba ediciones de DATOS (clientes, documentos…),
  porque es lo único que pasa por el registrador de cambios. Los arreglos y las
  mejoras del programa se escribían en el CHANGELOG, que vivía solo en el
  repositorio: podías tener dos días de trabajo hecho y, mirando el programa,
  parecía que no había pasado nada. Ahora se ven desde Sistema → Novedades, y
  también desde los accesos de Inicio.
  - Una ficha por versión, con su fecha y cuántos cambios trae; la que tienes
    instalada viene abierta y marcada.
  - Los cambios separados por apartado (añadido, corregido, mejorado, internos),
    cada uno con su color.
  - Buscador: se escribe «copias», «gas» o «firma» y salen solo los cambios que
    hablan de eso.
- El CHANGELOG se empaqueta DENTRO del programa, así que esta pantalla funciona
  sin cobertura y sin ir a buscar nada a GitHub.

---

## [1.70.0] — 2026-10-28

### Añadido
- **Documentación de arquitectura y workflow.** Diagramas técnicos (HTML + imágenes) generados con Archify y sincronizados desde el repositorio de GitHub:
  - `docs/arquitectura/Arquitectura-Gestion-Pro-Total.html`
  - `docs/arquitectura/Workflow-Gestion-Pro-Total.html`
  - `docs/arquitectura/arquitectura.archify.json`
  - `docs/arquitectura/workflow.archify.json`
  - `docs/arquitectura/README.md`
- **Integración con GitHub.** Sincronización bidireccional del repositorio
  `gestion-pro-total-mantenimiento-e-instalaciones`; los commits externos ya se
  reflejan automáticamente en la app.

### Corregido
- **Copias de seguridad incompletas silenciosas.** Antes, una página de lectura
  cortada por exceso de peticiones se tomaba por "fin de los datos", así que la
  copia se guardaba a medias sin avisar y una restauración en modo "copia limpia"
  se llevaba por delante lo que faltaba. Ahora cualquier lectura incompleta falla
  de forma explícita y la sección se marca como fallida, no como vacía.
- **Saturación del servidor durante la copia/restauración.** Se lanzaban 4
  entidades × 3 páginas en paralelo (12 lecturas simultáneas), que vaciaban el
  cupo de 140 lecturas/min en segundos y provocaban reintentos encadenados hasta
  agotarlos. Ahora las páginas van seguidas dentro de cada entidad y solo 2
  entidades a la vez.
- **Restauración a ciegas en modo "actualizar".** Si la lectura de registros
  actuales fallaba por exceso de peticiones, antes se actualizaba igual y se
  creaban duplicados o se machacaban datos sin saberlo. Ahora esa sección se
  omite y se anota, sin tocarla.

### Mejorado (rendimiento y fiabilidad)
- **Limitador global de peticiones compartido.** Nuevo `crearFrenoGlobal()` en
  `src/lib/limiteServidor.js` como singleton que coordina el ritmo proactivo
  entre conteos, copias, restauraciones y borrado de duplicados, evitando que
  operaciones paralelas compitan y vuelvan a saturar el servidor.
- **Conteo de registros sin descargar el contenido.** `contarRegistros()` ahora
  pide solo el campo `id` en vez de la ficha entera (fotos, PDF, firmas), por lo
  que la pantalla de copias se abre y vuelve tras restaurar mucho más rápido.
- **Progreso por sección en copia/restauración.** Nuevo componente
  `SeccionesProgreso` integrado en el Centro de Copias que muestra el avance de
  cada apartado (leyendo / guardando / borrando / hecho / fallo) con su conteo de
  registros, en vez de una barra única global.
- **Restauración "limpia" con rescate previo.** Antes de borrar nada se guarda
  una copia de los registros existentes; si ese rescate falla, no se borra. La
  "copia limpia" deja de ser una operación sin vuelta atrás.
- **Secciones vacías no se vacían.** Una sección sin registros en la copia casi
  siempre significa que no se pudo leer cuando se hizo, no que estuviera vacía.
  Ahora no se toca, en vez de borrarla para no meter nada dentro.
- **Duplicados: análisis y borrado separados.** `analizarDuplicados()` muestra lo
  que va a pasar antes de borrar; `borrarDuplicados()` solo toca lo marcado como
  seguro y cuenta los fallos en vez de tragárselos.

### Cambios internos
- `backupEngine.js` refactorizado para usar `crearFrenoGlobal()` en todos los
  procesos de conteo, copia, restauración y borrado de duplicados.
- Reducida la concurrencia de conteos de registros de 8 a 2.
- `crearFreno` refactorizado para persistir como singleton global.

---

## [1.69.1] — 2026-10-27

### Corregido
- Fallo intermitente en copias y restauraciones por saturación de peticiones al
  servidor (140 lecturas/min), ahora centralizado bajo un único limitador
  compartido.
- El indicador global de progreso de copia no se perdía al navegar a otra
  pantalla (el motor vive fuera del componente `BackupCenter`).

### Mejorado
- Progreso por sección visible durante la copia y la restauración.
- Concurso de peticiones reducido de 12 lecturas simultáneas a 2.

---

## [1.69.0] — 2026-10-27

### Añadido
- Componente `SeccionesProgreso` con progreso granular por apartado.
- `crearFrenoGlobal` en `src/lib/limiteServidor.js`.

### Cambios internos
- Centralización del control de flujo de datos en `BackupCenter.jsx` usando un
  único limitador de peticiones compartido.
- Versión verificada con build de producción exitoso.