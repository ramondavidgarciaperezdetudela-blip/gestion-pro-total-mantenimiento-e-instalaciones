# Guía de Supabase y del paquete completo — Gestión Pro Total 1.180.0

Esta guía tiene dos partes:

- **Parte A**: cómo guardar los datos en Supabase (nube gratuita) en la versión **sin Base44**.
- **Parte B**: lista de todos los archivos y documentos oficiales que deben ir en el proyecto y en los ZIP, y los de la propiedad intelectual.

El archivo `supabase/esquema.sql` va en la misma carpeta que esta guía.

---

# PARTE A — Supabase

### 1. Crear la cuenta gratuita
1. Entra en **supabase.com** y pulsa **Start your project**.
2. Regístrate con tu cuenta de GitHub o con tu correo.
3. Crea una organización con el plan **Free**. No pide tarjeta.

### 2. Crear el proyecto
1. Pulsa **New project**.
2. Ponle un nombre, por ejemplo `gestion-pro-total`.
3. Elige una contraseña de base de datos y guárdala (el programa no la usa).
4. Elige la región **West EU (Ireland)** o la más cercana.
5. Plan **Free** y pulsa **Create new project**. Tarda un par de minutos.

### 3. Crear las tablas y la carpeta de archivos
1. Menú izquierdo → **SQL Editor** → **New query**.
2. Abre `supabase/esquema.sql`, copia todo su contenido y pégalo.
3. Pulsa **Run**. Debe decir «Success».
4. Se crean la tabla `registros` y la carpeta pública `archivos` (fotos, firmas, planos).

### 4. Copiar la dirección y la clave
1. **Project Settings → API** (puede llamarse «Data API» o «API Keys»).
2. Copia la **Project URL**: `https://xxxx.supabase.co`.
3. Copia la clave **anon public** (si solo ves «Publishable key», es la equivalente).
4. **Nunca** copies la clave `service_role`.

### 5. Conectar el programa
1. Al abrir el programa por primera vez elige **Supabase (nube)**. Si ya lo usabas: **Configuración de empresa → Dónde se guardan los datos → Cambiar**.
2. Pega la URL y la clave anon.
3. Pulsa **Probar y guardar**.

Si falla, el programa lo explica:
- «Falta crear la tabla registros»: no se hizo el paso 3.
- «La clave anon no es válida»: se pegó otra clave.
- «No se alcanza Supabase»: la URL está mal escrita.

### 6. Crear los usuarios del equipo
1. En Supabase: **Authentication → Users → Add user**.
2. Escribe el correo y la clave y marca **Auto Confirm User**.
3. Entra en el programa con esos datos. Repite para cada persona.
4. Cuando estén todos, ve a **Authentication → Providers → Email** y desactiva **Allow new users to sign up**, para que nadie más pueda crearse una cuenta.

### 7. Pasar los datos que ya tienes
Los datos no se mueven solos.
1. En el sitio de origen: **Copia de seguridad → Exportar**, y guarda el archivo.
2. Cambia el destino a Supabase (paso 5).
3. **Copia de seguridad → Restaurar**, elige el archivo y espera al 100 %.

### 8. Límites del plan gratuito
- Base de datos: 500 MB. Archivos: 1 GB.
- Si pasa una semana sin usarse, el proyecto se pausa; se reactiva con un clic desde el panel de Supabase.
- Para muchas fotos o planos pesados puede quedarse corto. Las opciones son el plan de pago de Supabase (desde unos 25 $/mes) o el servidor propio en casa (`GUIA-SERVIDOR-PROPIO.md`), que no tiene límites.

### 9. Seguridad
- La clave anon es pública por diseño; la protección está en que solo entran los usuarios que has creado.
- Guarda la contraseña de la base de datos y no compartas nunca la clave `service_role`.
- Haz copias de seguridad periódicas desde el programa.

### 10. Qué crea el esquema (`supabase/esquema.sql`)
- Tabla `registros` (`entidad`, `id`, `data` JSON, fechas) con seguridad por filas: solo entran usuarios autenticados.
- Carpeta `archivos` para fotos, firmas y planos.
- Los archivos de la carpeta `archivos` son **legibles por cualquiera que tenga el enlace**. No guardes en ella datos que no quieras que se vean por enlace.
- Si el programa dice «Falta crear la tabla registros», vuelve al paso 3.

### 11. Comprobar que funciona
1. Entra con un usuario creado, crea un cliente de prueba y cierra el programa.
2. Ábrelo desde otro dispositivo con la misma URL y clave: debe aparecer el cliente.
3. En Supabase → **Table Editor → registros** debe verse la fila.

---

# PARTE B — Paquete completo y documentos oficiales

## B1. Archivos que debe incluir cada ZIP «sin Base44»
| Archivo o carpeta | Para qué sirve |
|---|---|
| Instalador o paquete de la plataforma | `.exe` Instalador y Portable (Windows), `.AppImage` y `.deb` (Linux), `.apk` (Android) |
| `GUIA-SUPABASE.md` y `supabase/esquema.sql` | Esta guía y el esquema de la base de datos |
| `GUIA-SERVIDOR-PROPIO.md` y `servidor-datos/` | Alternativa sin nube |
| `GUIA-FIRMAR-WINDOWS.md` y `CREAR-CLAVE-FIRMA.bat` / `crear-clave-firma.sh` | Firma de instaladores |
| `CHANGELOG.md` y `LEEME.txt` | Cambios y arranque rápido |
| `LICENCIA.md` | Derechos reservados del autor |
| `docs/legal/` | Documentos legales (B2) |
| `docs/propiedad-intelectual/` | Documentos de registro (B3) |
| `distribucion/` | Material de distribución |
| `pruebas/` | Capturas de las pruebas de la versión |

## B2. Documentos legales y oficiales (`docs/legal/`)
| Documento | Contenido |
|---|---|
| `EULA` | Contrato de licencia de usuario final |
| `TERMINOS` | Términos de servicio |
| `PRIVACIDAD` | Política de privacidad |
| `RGPD-CUMPLIMIENTO` | Medidas de cumplimiento del RGPD |
| `LICENCIAS-TERCEROS` | Licencias de las bibliotecas de terceros |

Hay versiones en `.md`, Word y PDF. Antes de dar el programa a clientes, rellena los datos de la empresa (nombre, NIF, domicilio, correo de contacto) en cada uno.

Si guardas datos de clientes en Supabase, **eres el responsable del tratamiento** y Supabase es tu encargado: firma su acuerdo de tratamiento de datos (DPA) desde su panel y elige región de la UE.

## B3. Propiedad intelectual (`docs/propiedad-intelectual/`)
| Documento | Para qué sirve |
|---|---|
| `GUIA-REGISTRO` | Dónde, cómo y con qué tasa se registra (empieza por aquí) |
| `MEMORIA-DESCRIPTIVA` | Descripción técnica y funcional de la versión 1.180.0 |
| `DECLARACION-AUTORIA-Y-TITULARIDAD` | Declaración firmada de autoría |
| `INVENTARIO-CODIGO-FUENTE` | Lista de ficheros del código depositado |

Pasos:
1. Rellena los campos `[ ]` (NIF, domicilio, fecha de finalización, si hay cesiones previas).
2. Genera el depósito del código y su huella desde la carpeta del proyecto:
   ```bash
   git archive --format=zip -o codigo-fuente.zip HEAD
   sha256sum codigo-fuente.zip > codigo-fuente.sha256.txt
   python3 scripts/gen-inventario-fuente.py
   ```
3. Anota la huella SHA-256 en la declaración de autoría.
4. Presenta la solicitud en el **Registro Territorial de la Propiedad Intelectual** de tu Comunidad Autónoma, con la memoria, el depósito, la declaración, el DNI y la tasa pagada.
5. Revisa `LICENCIAS-TERCEROS` antes de registrar o vender: una biblioteca (`libredwg-web`, importación DWG) tiene licencia GPL-3.0 y puede imponer condiciones al distribuir el programa.

La marca «Gestión Pro Total» no se protege con este registro; se solicita en la Oficina Española de Patentes y Marcas.

## B4. Lo que no puedo darte yo
- Los datos personales y firmas (NIF, domicilio, firma de la declaración).
- Las tasas, modelos oficiales y requisitos de tu Comunidad Autónoma: verifícalos en su sede electrónica.
- La firma de código de Windows (necesita tu certificado).
- Asesoramiento jurídico: estos documentos son material de apoyo.
