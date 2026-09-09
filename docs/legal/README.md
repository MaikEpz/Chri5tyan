# Términos y privacidad de Chri5tyan

## Estado: borrador, no publicar todavía

**Checklist prioritaria:** [IMPORTANTE: antes de publicar](IMPORTANTE-ANTES-DE-PUBLICAR.md).
Separa los datos por completar de los procedimientos y autorizaciones que aún
requieren implementación; no todos los pendientes se resuelven editando textos.

Se implementó el flujo técnico, no una certificación de cumplimiento legal. Los
textos deben completarse y revisarse con asesoría jurídica antes de habilitar esta
versión en producción. La interfaz muestra expresamente el estado de borrador.

Los documentos canónicos están en el backend, en
`src/main/resources/legal/2026-08-30-draft-6/terms.txt` y `privacy.txt`.
El frontend los obtiene del servidor: no mantiene otra copia susceptible de
divergir del texto aceptado. Están adaptados a cuentas, casting, locaciones,
equipos, portafolio, moderación, archivos audiovisuales y cotizaciones locales.

El correo de contacto confirmado por el desarrollador es
`soyprueban52@gmail.com`, del dueño del negocio. Se incorpora en la versión
`2026-08-30-draft-2`, conservando los archivos de la versión anterior. Los enlaces
del pie del workspace permiten leer ambos documentos sin iniciar sesión; el
registro reutiliza el mismo lector y la misma fuente del backend. El correo es
un enlace `mailto:`: no cambia la cuenta SMTP ni envía mensajes automáticamente.

El nombre del dueño proporcionado por el desarrollador es **Christian David
Peñaloza Guamán**. Se incorpora en `2026-08-30-draft-3`, conservando las versiones
anteriores. El enlace de Google Maps facilitado identifica el punto
`-2.874701, -78.9857254`; no se pudo verificar una dirección postal desde Maps.
Posteriormente el desarrollador comunicó las calles facilitadas por el dueño:
**Francisco Cueto y De las Luces, sin número**. Se incorporan en
`2026-08-30-draft-4`. El usuario confirmó después la ciudad y país: Cuenca, Ecuador.
En `2026-08-30-draft-5` se completa la dirección como **Francisco Cueto y De las
Luces, sin número, Cuenca, Azuay, Ecuador**. La provincia se contrastó con la
[información del GAD Municipal de Cuenca](https://www.cuenca.gob.ec/page_socioeconomica).
Esta comprobación territorial no verifica por sí misma la residencia del dueño.
Antes de desplegar, confirmar con el dueño la publicación del domicilio completo.

El usuario se encargará por separado de los contratos con el desarrollador
freelancer. No se ha creado ni dado por firmado un contrato de soporte. Esto no
completa por sí solo los restantes puntos del aviso de privacidad.

### Decisiones confirmadas en draft-6

- Publicaciones de casting exclusivamente de personas de 18 años cumplidos o más.
  Ya existe el mínimo en `CastingView`, `CastingRequest` y la restricción CHECK
  del esquema inicial. No se ha añadido verificación documental de identidad ni
  una nueva restricción de edad general para crear cuentas.
- Casting y locaciones nuevos entran como PENDING; solo el administrador puede
  aprobarlos. Los cambios del propietario vuelven a PENDING; los cambios del
  administrador conservan su estado. La aprobación editorial no sustituye el
  consentimiento del titular para publicación o datos sensibles.
- El administrador recibe y atiende solicitudes de acceso, corrección y
  eliminación por los canales del responsable. El desarrollador de soporte
  ejecutaría las eliminaciones técnicas necesarias bajo instrucciones del
  responsable; el usuario no tiene que tramitar una segunda solicitud a soporte.
- Railway se evalúa, pero no se ha confirmado proveedor ni región contratada.
- Un año es una referencia provisional, no un plazo aprobado para todos los
  datos. Falta definir alcance, inicio del cómputo, excepciones y respaldos.
  No se ha implementado ni programado eliminación automática.

Se conservan intactos los borradores anteriores y `reviewRequired=true`.
No se han modificado operaciones de moderación, alojamiento ni bases reales.

### Pendientes del responsable

- Confirmación del dueño para publicar el domicilio completo ya proporcionado.
- Confirmar cómo se verifica la edad declarada para casting. La prohibición de
  publicar menores no define por sí sola una política de edad para las cuentas.
- Finalidad y base jurídica de cada tratamiento, especialmente datos sensibles
  del casting y publicación de fotografías, videos, perfiles y direcciones.
- Autorizaciones específicas que correspondan. La casilla de cuenta no
  implementan ni sustituyen consentimientos de publicidad, publicación, datos
  sensibles.
- Campos exactos que se publican, proveedores contratados, países de tratamiento,
  transferencias y garantías. Los nombres de tecnologías no identifican por sí
  solos a todos los encargados del tratamiento.
- Aprobar plazos y procedimientos efectivos de conservación, supresión y
  respaldos, partiendo de la propuesta provisional de un año. Concretar el
  procedimiento de atención de derechos (verificación, plazos y confirmación),
  con los roles y canales ya definidos; evaluar la necesidad de delegado.

La revisión tomó como referencia la [Ley Orgánica de Protección de Datos
Personales de Ecuador](https://spdp.gob.ec/wp-content/uploads/2024/12/03.pdf.pdf)
(en particular información, consentimiento y datos especiales) y su
[Reglamento](https://spdp.gob.ec/wp-content/uploads/2024/12/04.pdf.pdf).
No se presume que una aceptación general legitime todos los tratamientos.

## Flujo y contrato

### Páginas públicas

`/terminos/` y `/privacidad/` son entradas HTML reales generadas en `dist` por
Vite. Funcionan al acceder directamente o recargar en GitHub Pages, sin reglas
de reescritura de SPA. En Pages de un repositorio, las rutas quedan bajo su
prefijo: `/nombre-del-repositorio/terminos/` y `/nombre-del-repositorio/privacidad/`.
Los enlaces relativos conservan ese prefijo; ambas páginas enlazan entre sí y al inicio.

`src/legal-main.jsx` es un punto de composición público y ligero: no instancia
la escena 3D, no consulta la sesión ni envía tokens. Usa `VITE_API_BASE_URL` igual
que la aplicación. El backend debe estar disponible y permitir el origen del
sitio en CORS. Sin backend disponible se muestra error y reintento; no se inventan
textos definitivos ni se copian los borradores en los HTML.

`LegalDocumentContent` comparte la representación del texto entre página y modal;
`useLegalDocuments` consulta y valida el mismo contrato. El pie abre las páginas
en otra pestaña para conservar los formularios. Los enlaces dentro del registro
siguen abriendo el modal. Las páginas muestran versión y aviso de borrador cuando
corresponde y no registran aceptaciones por el hecho de visitarlas.

No es necesario modificar el workflow de Pages: ya publica el directorio `dist`
completo, que ahora incluye `terminos/index.html` y `privacidad/index.html`.

`GET /api/v1/auth/legal-documents` es público y devuelve, dentro de `data`,
`version`, `contentHash`, `termsText`, `privacyText` y `reviewRequired`.

Registro muestra una única casilla, inicialmente desmarcada: «Acepto los términos
y confirmo la lectura del aviso de privacidad». Ambos documentos tienen enlaces
separados. La declaración conjunta conserva los dos campos del contrato del
backend; no supone dos clics independientes ni consentimiento para publicar.
Abrir un enlace no marca la casilla. La petición añade:

```json
{
  "legalAcceptance": {
    "termsAccepted": true,
    "privacyAcknowledged": true,
    "version": "versión recibida del servidor",
    "contentHash": "SHA-256 recibido del servidor"
  }
}
```

La versión y el hash nunca se toman de una casilla persistida en el navegador.
La aceptación de registro se guarda solo al crear una cuenta nueva. Repetir un
registro de una cuenta pendiente puede reenviar verificación, pero no modifica
su evidencia de aceptación ni permite aceptar por el titular existente.

En login primero se validan credenciales y verificación del correo. Si falta la
aceptación actual, se devuelve `428 LEGAL_ACCEPTANCE_REQUIRED`, sin JWT. La UI
mantiene lo escrito, permite leer ambos documentos y pide confirmarlos. Una
aceptación actual ya registrada no se vuelve a pedir ni altera su fecha.
Google aplica la misma comprobación en el backend si se habilita esa integración.

Una versión o hash antiguos producen `409 LEGAL_DOCUMENTS_CHANGED`: se recargan
los textos y se desmarca la casilla. Un error de carga no habilita registro;
hay reintento. No se descarga ni acepta un texto automáticamente.

Las sesiones JWT que ya estaban activas **no se revocan**. Las cuentas existentes
aceptan en su siguiente inicio de sesión, no al restaurar una sesión válida.
La recuperación de contraseña y verificación de correo siguen disponibles.

## Evidencia y arquitectura

`LegalService` comprueba y registra la aceptación; `LegalDocuments` carga las
fuentes versionadas. `user_legal_acceptances` conserva usuario, versión, hash,
texto exacto de ambos documentos, fecha del servidor y origen REGISTER/LOGIN/
GOOGLE. No añade IP ni huellas de dispositivo. El bloqueo de fila del usuario y
la clave única por usuario/hash evitan duplicados concurrentes. No hay backfill
ni aceptación tácita de usuarios existentes.

La entidad es de solo inserción para este flujo; el historial anterior no se
reescribe al publicar cambios. No equivale a almacenamiento inviolable frente
a administradores de la base de datos. Su retención debe definirse legalmente.

La presentación usa los controles existentes y un lector accesible con foco,
Escape y restauración de foco. `AuthSessionService` delega al gateway; únicamente
infraestructura conoce las rutas HTTP. No se han cambiado precios ni cotizaciones.

## Publicación coordinada

1. Completar los textos y procedimientos pendientes y obtener su revisión.
2. Crear una nueva carpeta/version de documentos; actualizar `LegalDocuments`
   para seleccionarla y establecer `reviewRequired=false` solo tras aprobación.
   No editar ni reutilizar una versión ya publicada. El hash se calcula al iniciar.
3. Respaldar la base siguiendo el procedimiento habitual. Desplegar primero el
   backend: Flyway aplicará `V26__user_legal_acceptances.sql`. No se ejecutó esta
   migración contra la base del usuario durante la implementación.
4. Desplegar el frontend compatible. Clientes antiguos no podrán registrar ni
   aceptar por cuentas anteriores hasta recibir la actualización; no añadir un
   bypass de aceptación para conservar compatibilidad.
5. Verificar en staging registro, correo, login anterior y nuevo, errores, nueva
   versión, lector con teclado y móvil. Auditar que el texto almacenado coincide.

La integración de pruebas usa PostgreSQL efímero de Testcontainers, nunca la
base de producción. Los documentos en borrador no deben usarse para captar
aceptaciones reales como si fueran definitivos.
