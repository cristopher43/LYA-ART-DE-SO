# Art de Soi

Sitio web de **Art de Soi**, estudio de belleza de Ali. La aplicación permite conocer los servicios y promociones, solicitar una hora y acceder a una cuenta de clienta o al panel administrativo.

## Funciones

- Inicio, catálogo y detalle de servicios.
- Promociones, galería, opiniones, preguntas frecuentes, políticas y datos de contacto.
- Solicitud de horas, con selección de servicio y visualización de promociones disponibles.
- Cuenta de clienta, historial y tarjetas de fidelización.
- Panel administrativo para gestionar información del sitio y solicitudes.
- Integración con Supabase para autenticación y datos.
- Aviso opcional de nuevas reservas mediante EmailJS.

## Tecnologías

- Angular 22 y TypeScript.
- Tailwind CSS.
- Supabase Auth, Postgres, Storage y funciones RPC.
- Vitest para pruebas unitarias.
- Configuración de despliegue para Vercel en `vercel.json`.

## Requisitos

- Node.js y npm compatibles con Angular 22.
- Acceso al proyecto Supabase para trabajar con datos o autenticación.

## Instalación y ejecución

Desde la raíz del repositorio:

```bash
npm ci
npm start
```

Abre la dirección que muestre Angular en la terminal, normalmente `http://localhost:4200`. Si ese puerto está ocupado, Angular puede elegir otro; usa la dirección indicada en la salida de `npm start`.

Comandos disponibles:

```bash
npm run build       # Compila la aplicación
npm test            # Ejecuta las pruebas unitarias
npm run watch       # Recompila al detectar cambios
```

## Configuración de Supabase

La configuración del cliente está en:

- `src/environments/environment.ts` para desarrollo.
- `src/environments/environment.production.ts` para producción.

Ambos archivos contienen la URL del proyecto, una clave pública `publishable` y el indicador `useSupabase`. La clave publishable está diseñada para el cliente web; los permisos reales deben quedar protegidos con políticas RLS y funciones del servidor.

**Nunca agregues una clave `service_role`, contraseña, token privado ni otra credencial secreta a los archivos Angular o al repositorio.** Las claves que permiten privilegios administrativos deben permanecer en un servidor o herramienta segura.

### Cambios de base de datos

El archivo [`supabase/changes/catalogo_admin.sql`](supabase/changes/catalogo_admin.sql) contiene cambios de esquema y funciones RPC para el catálogo y operaciones administrativas. Antes de aplicarlo en otro proyecto, revisa su contenido y compáralo con el esquema existente. En el proyecto actual, confirma en Supabase si ya fue aplicado antes de ejecutarlo; no lo ejecutes repetidamente sin revisar las operaciones.

Las funciones administrativas verifican la sesión y el perfil activo. Para poder ingresar al panel, la cuenta debe existir en **Supabase Auth** y tener un perfil activo en `public.perfiles_administradores` asociado al mismo ID de usuario. La contraseña se administra mediante Auth, no con consultas SQL sobre tablas internas ni con cambios en el frontend. Si la recuperación por correo alcanza su límite, espera o configura un proveedor SMTP propio en Supabase.

La recuperación se inicia desde **Olvidé mi contraseña** en `/admin`. El enlace vuelve a `/restablecer-contrasena`, donde se verifica que la sesión corresponda a un perfil administrador activo antes de permitir el cambio.

## Rutas principales

| Ruta | Página |
| --- | --- |
| `/` | Inicio |
| `/servicios` | Catálogo |
| `/servicios/:id` | Detalle del servicio |
| `/promociones` | Promociones |
| `/galeria` | Galería |
| `/sobre-el-estudio` | Sobre el estudio |
| `/opiniones` | Opiniones |
| `/preguntas-frecuentes` | Preguntas frecuentes |
| `/politicas` | Políticas de reserva |
| `/contacto` | Contacto y ubicación |
| `/reservar` | Solicitar hora |
| `/ingresar` | Ingreso de clientas |
| `/mi-cuenta` | Cuenta de clienta |
| `/fidelizacion` | Tarjetas de fidelización |
| `/admin` | Panel administrativo |
| `/restablecer-contrasena` | Recuperación de contraseña admin |

Las rutas y sus nombres se mantienen en `src/app/app.routes.ts`.

## Despliegue

El proyecto incluye `vercel.json` con el comando de compilación, directorio de salida y reescritura para las rutas de Angular. Al conectar el repositorio a Vercel, revisa que el proyecto use esos valores y que la configuración de producción apunte al proyecto Supabase correcto.

## Pruebas y compilación

Antes de publicar cambios, ejecuta:

```bash
npm test
npm run build
```

Las pruebas unitarias están junto a sus componentes y servicios con extensión `.spec.ts`.
