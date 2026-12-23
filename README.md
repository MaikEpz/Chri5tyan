# Chri5tyan

El nombre comercial de la empresa y de la página web es **Chri5tyan**, con el
número **5** y esta capitalización. Usa este nombre en textos públicos,
documentación y comunicaciones; no «Proyecto Cris», «Proyecto Cristian» ni «Chris».
Los nombres históricos de carpetas, archivos y claves internas se conservan por
compatibilidad y no representan el nombre comercial.

Visor web para cargar `Chris.glb` con React, Three.js, React Three Fiber y drei usando una estructura inspirada en Clean Architecture.

## Rendimiento y publicación

El diagnóstico, los objetivos y la lista de cambios pendientes para preparar el proyecto para la web están documentados en [`PERFORMANCE_ROADMAP.md`](./PERFORMANCE_ROADMAP.md).

## Ejecutar

```bash
npm install
npm run dev
```

Abre `http://127.0.0.1:5173/`.

## Backend e integración

El backend vive en la carpeta hermana `Proyecto Chris - Backend`. Para trabajar
con ambos proyectos:

1. Inicia PostgreSQL y el backend en `http://localhost:8080`.
2. Copia `.env.example` a `.env` si necesitas cambiar la URL de la API.
3. Inicia este frontend con `npm run dev`.

La variable `VITE_API_BASE_URL` define el origen del backend. Si queda vacía, la
aplicación activa automáticamente el modo de demostración sin solicitudes de
red. Para conectar el backend local usa `VITE_API_BASE_URL=http://localhost:8080`;
el backend debe permitir el origen exacto de Vite mediante `CORS_ALLOWED_ORIGINS`.

El selector de ubicación de las locaciones utiliza Leaflet y los mapas de
OpenStreetMap, sin claves ni variables de entorno. Permite colocar o arrastrar
un marcador, importar enlaces completos o cortos de Google Maps y usar, con
permiso explícito, la ubicación actual del navegador. El backend resuelve los
enlaces cortos siguiendo exclusivamente redirecciones HTTPS de Google. La
dirección se mantiene como un dato manual y obligatorio. El marcador actual se
puede abrir en una pestaña independiente de Google Maps sin utilizar una clave.

El modo de demostración conserva los catálogos públicos de ejemplo, pero no
habilita autenticación ni acceso administrativo. Para iniciar sesión y usar las
vistas de Administración es necesario conectar el backend.

Casting, locaciones y equipos se consultan desde la API. Si el backend no está
disponible, la interfaz conserva los registros de ejemplo incluidos en el
frontend. El registro de usuarios, los formularios con imágenes y las
solicitudes cinematográficas requieren autenticación. Las cotizaciones y su
PDF continúan funcionando localmente y no se guardan en el backend.

## Términos y privacidad

El registro y, cuando corresponda, el inicio de sesión solicitan aceptación de
términos y lectura del aviso de privacidad, con evidencia versionada en el
backend. **Los textos actuales son borradores pendientes de datos legales y
revisión antes de publicar.** Consulta [alcance, pendientes y despliegue](docs/legal/README.md).
La lista de datos faltantes y bloqueantes está en
[IMPORTANTE: antes de publicar](docs/legal/IMPORTANTE-ANTES-DE-PUBLICAR.md).

Los documentos tienen páginas públicas independientes en `terminos/` y
`privacidad/`, relativas a la raíz del sitio (también bajo la carpeta del
repositorio en GitHub Pages). El pie las abre en otra pestaña; durante el
registro se conserva el lector modal. Todas consultan la misma API pública
configurada mediante `VITE_API_BASE_URL`, sin exigir sesión ni cargar la escena 3D.

## Verificación de correo

El registro crea una cuenta pendiente y muestra una vista para ingresar el código
numérico de seis dígitos, con reenvío limitado a una vez por minuto. El código
vence en 15 minutos y se bloquea después de cinco intentos incorrectos. Verificar
no inicia sesión: al finalizar,
el usuario vuelve al diálogo de acceso con su correo recordado solamente en
`sessionStorage`.

El backend conserva los envíos en una cola durable y reintenta Gmail ante
fallos temporales. Los enlaces se conservan únicamente para la recuperación de
contraseña; `FRONTEND_URL` debe coincidir con la URL pública de esta aplicación.

## Navegacion

- La camara permanece fija en la habitacion.
- Lleva el mouse hacia el borde izquierdo o derecho del visor para girar la vista.
- El giro horizontal esta limitado a 5 grados hacia cada lado desde la vista inicial.
- Lleva el mouse hacia el borde superior o inferior para inclinar la vista.
- La inclinacion vertical esta limitada a 5 grados hacia arriba y abajo.
- Mantener el mouse cerca del centro detiene el giro.

## Publicar en Railway

Railway puede usar los comandos definidos en `package.json`:

```bash
npm ci
npm run build
npm start
```

El servidor escucha el puerto proporcionado por Railway mediante la variable `PORT`.

## Vista previa en GitHub Pages

`.github/workflows/pages.yml` publica cada cambio de `main` en
`https://maikepz.github.io/Chri5tyan/` con el modelo nuevo (`Boceto.glb`, mediante
`VITE_SCENE_MODEL=boceto`) y en modo de demostración, sin API. Requiere elegir
**GitHub Actions** en **Settings → Pages → Source**. Sin esa variable, la web usa
`Chris.glb`.

## Publicar en Cloudflare Workers

Conecta el repositorio `MaikEpz/Chri5tyan` mediante la integración Git de
**Workers & Pages** y usa esta configuración:

- Rama de producción: `main`.
- Comando de compilación: `npm run build`.
- Comando de despliegue: `npx wrangler deploy`.
- Comando de ramas no productivas: `npx wrangler versions upload`.
- Ruta: `/`.
- Node.js: `22.16.0` mediante `NODE_VERSION`.

`wrangler.jsonc` publica `dist` como activos estáticos y aplica el fallback de
SPA. Cloudflare crea automáticamente el token de despliegue durante la conexión.

Configura `VITE_QUOTE_WHATSAPP_NUMBER=593967014787` en producción. Define
`VITE_API_BASE_URL=https://api.chri5tyan.productions` únicamente cuando ese
hostname tenga HTTPS válido y el backend esté desplegado; si se omite, el sitio
funciona en modo de demostración, sin autenticación ni Administración.

Después del primer despliegue exitoso, añade `www.chri5tyan.productions` en
**Custom domains** y redirige el dominio raíz hacia `www`. El backend debe
permitir `https://www.chri5tyan.productions` mediante `CORS_ALLOWED_ORIGINS` y
usar esa misma dirección como `FRONTEND_URL` para los enlaces de correo.

### Enlaces directos y códigos QR

La experiencia admite rutas hash, por lo que una recarga funciona directamente
en Cloudflare Workers. Después de la carga global se conserva la
animación del mundo 3D y se abre el dispositivo correspondiente:

- `/#/cotizaciones`
- `/#/casting`
- `/#/locaciones`
- `/#/equipos`
- `/#/portafolio`
- `/#/portafolio/{slug-publico}`

Los QR se pueden crear externamente con la URL completa publicada. El slug del
proyecto se genera al crearlo, es único y no cambia cuando se edita el título.
El backend expone únicamente proyectos activos mediante
`GET /api/v1/portfolio/by-slug/{slug}`.

## Estructura

- `src/domain`: entidades del dominio, como `ModelAsset`.
- `src/application`: casos de uso y servicios especializados; los catálogos separan lectura pública, envíos, administración, moderación, mappers y fallback.
- `src/infrastructure`: adaptadores externos. HTTP se divide por capacidad y React Three separa escena, monitor, geometría, overlays y renderizado Canvas.
- `src/presentation`: features independientes que reutilizan componentes de `components/admin`, `components/catalog`, `components/forms`, `components/layout` y `components/ui`.

Las pruebas de arquitectura validan la dirección de las dependencias y evitan
imports entre features hermanos, salvo desde el compositor del workspace.

## Finalizar cotizaciones

En Reel y Spot, «Continuar» prepara una copia del PDF localmente y abre un diálogo
con mensaje editable. Permite descargarlo, descargar y abrir WhatsApp, o abrir
solo el chat. El usuario debe adjuntar el PDF manualmente; no se suben archivos,
guardan cotizaciones ni envían mensajes automáticamente.

El destinatario se configura al compilar con `VITE_QUOTE_WHATSAPP_NUMBER` (código
de país y número, sin `+` ni espacios). Si está vacío, se usa `593967014787`.
La generación se realiza una vez por apertura y el mismo archivo se reutiliza
para las descargas. Producción cine ofrece contacto directo por WhatsApp y un
acceso a referencias: cierra la PC, espera al retorno de la cámara al mundo 3D y
abre el portafolio del iPhone con su secuencia habitual de acercamiento y desbloqueo.

## Sistema visual

La interfaz utiliza Tailwind CSS v4 mediante su plugin oficial de Vite. Los
tokens de marca y las utilidades base viven en `src/presentation/tailwind.css`,
y los componentes reutilizables (`Button`, `Dialog`, `TextField` y controles
segmentados) se encuentran en `src/presentation/components/ui`.

`src/presentation/styles.css` conserva únicamente el orden de importación de
las hojas especializadas de `src/presentation/styles`: visor, workspace,
catálogo/media y portafolio/administración. Las pantallas nuevas deben preferir
los tokens y primitivas compartidas antes de agregar selectores globales nuevos.

El archivo `Chris.glb` se carga desde la raiz del proyecto y Vite lo copia automaticamente al compilar.
