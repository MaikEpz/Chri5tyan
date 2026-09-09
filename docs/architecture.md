# Arquitectura

El proyecto sigue Clean Architecture con una composición explícita en `src/main.jsx`.

## Regla de dependencias

```text
Domain <- Application <- Presentation
   ^             ^             ^
   +-------------+-- Infrastructure
```

- `domain`: entidades, catálogos y reglas puras. No conoce React, Three.js ni el navegador.
- `application`: casos de uso y coordinación de acciones del dominio.
- `presentation`: componentes, hooks y estado de interfaz. Recibe adaptadores mediante propiedades.
- `infrastructure`: Three.js, detección del dispositivo, carga del GLB y demás adaptadores externos.
- `main.jsx`: composition root. Es el único lugar que conecta implementaciones concretas con la aplicación.

Las pruebas de `test/architecture` protegen esta dirección de dependencias.

## Organización por funcionalidad

La aplicación web se divide bajo `presentation/features`:

- `quotes`: cotización y controles de producción.
- `casting`: búsqueda y registro de talento.
- `locations`: búsqueda y registro de locaciones.
- `equipment`: catálogo de alquiler.
- `workspace`: navegación y componentes compartidos del área web.

Cada funcionalidad puede crecer con sus propios componentes, hooks y adaptadores sin modificar el visor 3D.

## Flujo de cotización

1. La vista emite una intención.
2. `useProductionQuote` la convierte en una acción del caso de uso.
3. `productionQuoteReducer` coordina la actualización.
4. Las reglas de `domain/production` validan mínimos y calculan las horas.
5. React renderiza el nuevo estado.

Los precios, persistencia o una API futura deben entrar como puertos/casos de uso; nunca dentro de los componentes.

## Exportación de la cotización

La interfaz solicita la exportación mediante `ExportProductionQuoteUseCase`. Este caso de uso
depende del puerto `QuotePdfExporter`, mientras que `JsPdfQuoteExporter` implementa el puerto
en infraestructura. `main.jsx` conecta ambos y entrega el caso de uso a la presentación.

De esta forma, React no conoce jsPDF y el generador puede cambiarse sin modificar componentes
ni reglas de cotización.

## Criterios para nuevas funcionalidades

- Una regla de negocio nueva empieza en `domain`.
- Una operación que coordina reglas pertenece a `application`.
- Una integración HTTP, almacenamiento o SDK pertenece a `infrastructure`.
- Un formulario o interacción visual pertenece a `presentation/features`.
- Evitar importar infraestructura desde presentación; inyectar el adaptador desde `main.jsx`.
- Añadir pruebas del dominio antes de conectar una regla nueva a la interfaz.

## Navegación pública

El parser y constructor de rutas viven en `application/navigation` y dependen
solo de la validación pura del slug en `domain/catalog`. El hook de
`presentation/hooks` adapta esa intención al History API. La vista principal
coordina las rutas con las transiciones existentes mediante propiedades; ni el
dominio ni la aplicación conocen `window`, React o la escena Three.js.

El slug público se transporta por el puerto `CatalogService`. El adaptador HTTP
implementa la consulta pública y el gateway de demostración conserva el mismo
contrato. Las fichas nunca reciben un identificador administrativo desde la URL.

## Optimización de fotografías antes del envío

`CatalogService` comparte `PrepareUploadImagesUseCase` entre los servicios de
registro y administración. El caso de uso valida los lotes, conserva su orden y
coordina el puerto `ImageProcessor`. `CompressorJsImageProcessor`, inyectado desde
`main.jsx`, implementa ese puerto con CompressorJS 1.3.0 cargado bajo demanda.
Ni presentación ni aplicación importan el SDK. El multipart y la autenticación
mantienen sus contratos; un fallo en cualquier foto impide enviar ese formulario.

Se cubren las tres fotos de casting y su galería adicional (hasta 4), locaciones,
altas y ediciones de equipos, fotografías de portafolio y portadas de video.
Los videos y los identificadores de imágenes conservadas no se transforman.

La política pura está en `domain/media/imageUploadPolicy.js`: originales JPEG,
PNG o WebP hasta 20 MiB, 32 megapíxeles y 8192 píxeles por lado; resultado hasta
5 MiB. El perfil usa calidad 0.85 y hasta 2560 píxeles por lado, sin ampliar ni
recortar. Son ajustes para visualización web, no una reproducción del algoritmo
de Instagram ni un archivo maestro para impresión. No se fuerza un peso objetivo.
Si el original ya cumple el límite y el ahorro es inferior al 5 %, se conserva.

El adaptador comprueba firma, formato y dimensiones antes de la decodificación
para comprimir. Rechaza animaciones APNG/WebP para no perder fotogramas. Procesa
una imagen a la vez, limita el tiempo del codec a 45 segundos y libera canvas y
URLs temporales. PNG nunca se convierte automáticamente a JPEG. En navegadores
sin codificador WebP, la salida PNG conserva transparencia; si es mayor que un
original válido, se conserva el original. Los errores se muestran en los avisos
existentes, manteniendo la selección para reintentar. Las previsualizaciones de
selección siguen mostrando los originales, no la futura copia comprimida.

Las copias comprimidas no solicitan conservar EXIF, pero los originales retenidos
pueden mantenerlo: esto no es un servicio de eliminación garantizada de metadatos.
La compresión tampoco sustituye validación del servidor (firma, decodificación,
tamaño, cantidad, permisos, nombres seguros y almacenamiento). No acepta HEIC,
GIF, SVG ni archivos vacíos. No hay CDN externo, telemetría ni envío de imágenes
a terceros por parte del adaptador. Las licencias MIT del SDK y sus dos dependencias
se distribuyen en `public/licenses/` y se copian al build.

Verificación manual: con Vite en desarrollo, abrir
`/tools/image-compression-check.html` y ejecutar las comprobaciones. Usa muestras
locales y fotografías sintéticas sin realizar peticiones de escritura al backend.
Permite revisar ahorro, dimensiones, transparencia, orientación EXIF y comparar
original/copia. Ejecutar también en Safari/iOS, Chrome/Android y Firefox reales
antes de afirmar cobertura de esos dispositivos; emular el ancho de pantalla no
valida un motor de navegador distinto. La página no forma parte del build de producción.
