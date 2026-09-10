# Verificación operativa antes de publicar términos y privacidad

> La versión `2026-09-09-v1` está marcada como final en la aplicación. Antes de
> recibir datos reales deben completarse las verificaciones operativas de este
> documento. Esta revisión no constituye certificación jurídica.

Actualizado: 2026-09-09. Marca: **Chri5tyan**.

## Qué ya funciona

- Registro con una sola casilla desmarcada: «Acepto los términos y confirmo la
  lectura del aviso de privacidad». No hay aceptación por pulsar Continuar ni
  por abrir los enlaces. Los dos campos del backend reflejan esta declaración
  conjunta, no dos clics separados.
- Enlaces de lectura junto a la casilla y páginas públicas `terminos/` y
  `privacidad/` desde el pie, sin exigir sesión. El registro mantiene su modal;
  las páginas comparten contenido del backend, no copias estáticas.
- Lector adaptable a móvil y PC, secciones legibles, Escape y retorno del foco.
- Carga, error y reintento; un documento incompleto no permite aceptar.
- La confirmación corresponde a una versión y hash concretos. Una actualización
  exige confirmar de nuevo; abrir un documento no marca ninguna casilla.
- Usuarios anteriores: el backend exige la versión vigente en el siguiente
  inicio de sesión. Las sesiones JWT activas no se revocan por este cambio.
- Evidencia en backend: usuario, versión, hash, textos exactos, fecha del servidor
  y origen. Sin añadir IP o huella del dispositivo ni modificar aceptaciones previas.

La interfaz no contiene copias de nombres, dirección, proveedor o plazo legal.
Lee los documentos canónicos del backend; completar esos textos no requiere
rediseñar la UI ni añadir casillas de cuenta.

## Datos confirmados

| Dato | Valor |
| --- | --- |
| Responsable | Christian David Peñaloza Guamán |
| Marca | Chri5tyan |
| Dirección facilitada | Francisco Cueto y De las Luces, sin número, Cuenca, Azuay, Ecuador |
| Correo de privacidad/contacto | soyprueban52@gmail.com |
| WhatsApp | +593 96 701 4787 |
| Edad para perfiles de casting | 18 años cumplidos o más |
| Aprobación de casting/locaciones | Administrador, tras revisión |
| Atención de acceso/corrección/eliminación | Administrador, por los canales del responsable |
| Ejecución técnica de eliminaciones | Desarrollador de soporte, bajo instrucciones del responsable |

## Verificaciones operativas pendientes del despliegue

Los textos ya incorporan las decisiones confirmadas. Estas tareas verifican que
el entorno de producción cumpla lo descrito:

- [x] El responsable aprobó expresamente los textos y la publicación del domicilio,
  teléfono y correo indicados. Confirmación comunicada por el desarrollador el
  2026-09-09; conservar además la evidencia original del cliente en el expediente
  del proyecto.
- [ ] Railway queda configurado en US East Metal para API, PostgreSQL y Redis.
- [ ] Los respaldos de PostgreSQL tienen rotación máxima de 90 días y se prueba una restauración.
- [ ] El bucket R2 permanece privado y se comprueba carga, URL firmada y eliminación.
- [ ] Se conservan las condiciones o acuerdos de tratamiento aplicables de Railway,
  Cloudflare y Google.
- [ ] Se prueba el procedimiento de derechos y el procedimiento de incidentes con
  los responsables reales.
- [ ] Se verifica `VITE_API_BASE_URL`, CORS, dominio, correo mediante Resend y secretos de producción.

## Controles técnicos implementados

- **Autorizaciones específicas:** casting y locaciones registran texto, versión,
  hash, alcance, fecha y revocación por separado de la aceptación de cuenta.
- **Supresión efectiva:** la purga diaria elimina registros vencidos y utiliza una
  cola reintentable hasta confirmar el borrado de R2.
- **Derechos:** existe registro desde la cuenta y registro administrativo de correo,
  plazo, estados, verificación, responsable y resolución.
- **Minimización pública:** las respuestas públicas excluyen correo de contacto,
  propietario y datos internos; se mantienen los campos visibles requeridos por el servicio.

## Dónde integrar los datos definitivos

Backend, carpeta hermana `Proyecto Chris - Backend`:

1. Fuentes actuales: `src/main/resources/legal/2026-09-09-v1/terms.txt` y
   `privacy.txt`. **Conservar esta versión; crear una carpeta nueva** con la versión
   aprobada y actualizar los textos, incluidas sus referencias de versión.
2. Seleccionar la nueva versión en
   `src/main/java/com/chri5tyan/backend/service/LegalDocuments.java` (`VERSION`).
   El SHA-256 se calcula a partir de la versión y ambos textos: no escribirlo a mano.
3. La versión final usa `reviewRequired=false`. Cualquier cambio material debe crear
   otra carpeta y versión; no modificar una versión que ya tenga aceptaciones.
4. Verificar `GET /api/v1/auth/legal-documents`: versión, hash, textos y estado.
   Este endpoint es la única fuente para registro y lector público.
5. Ejecutar pruebas y desplegar backend antes del frontend compatible. La migración
   `V26__user_legal_acceptances.sql` es necesaria si aún no está aplicada. No ejecutar
   cambios contra producción sin respaldo y el procedimiento de despliegue habitual.

Frontend: `AuthDialog`, `LegalAcceptancePanel`, `useLegalAcceptance` y
`LegalDocumentDialog` consumen el mismo contrato. La validación y la construcción
del payload están en `src/application/auth/legalDocuments.js`; no cambian al
completar el proveedor o el plazo de conservación.

## Comprobación antes de habilitarlo para usuarios reales

- [ ] Registro: una casilla inicialmente desmarcada, enlaces legibles y envío
  bloqueado si no se marca o falla la consulta de documentos.
- [ ] Login anterior: respuesta 428 solicita aceptación; 409 recarga y limpia
  confirmaciones sin perder las credenciales. La recuperación sigue disponible.
- [ ] Nueva versión/hash: no se reutilizan confirmaciones de la versión anterior.
- [ ] Lector público y autenticación en PC/móvil: teclado, foco, cierre, carga y reintento.
- [ ] Páginas `terminos/` y `privacidad/`: acceso directo, recarga, enlaces entre
  documentos y regreso al inicio. Confirmar `VITE_API_BASE_URL` en la compilación
  y CORS del backend; el HTML por sí solo no contiene los documentos.
- [ ] Backend: fecha del servidor, texto exacto, una evidencia por usuario/hash y
  preservación del historial, sin aceptaciones tácitas ni retroactivas.
- [ ] Autorizaciones específicas y procedimientos de derechos/supresión resueltos.

Para el detalle técnico y las referencias de revisión, consultar [README legal](README.md).
