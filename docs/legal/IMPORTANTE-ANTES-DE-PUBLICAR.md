# IMPORTANTE: términos y privacidad pendientes de cierre

> **NO PUBLICAR LOS BORRADORES COMO TEXTOS LEGALES DEFINITIVOS.**
> La UI y el flujo de aceptación de cuenta están implementados para pruebas.
> Esto no certifica cumplimiento legal ni habilita por sí solo la publicación
> de datos sensibles, fotografías o perfiles. No quitar el aviso de borrador
> solamente para ocultar que aún faltan decisiones.

Actualizado: 2026-08-30. Marca: **Chri5tyan**.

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

## Datos y decisiones que faltan completar

No inventar estos valores ni convertir automáticamente la propuesta en compromiso.

- [ ] Confirmación del dueño para publicar el domicilio completo facilitado.
- [ ] Proveedores definitivos de frontend, backend, base de datos, imágenes/videos,
  correo y, si se utiliza, autenticación externa; nombre de la entidad contratada.
- [ ] País/región de cada tratamiento y respaldo, subencargados y garantías de
  transferencias que correspondan. **Railway es solo una opción en evaluación.**
- [ ] Conservación por tipo de dato: cuentas, perfiles, archivos, aceptaciones,
  moderación, tokens, registros y respaldos. **Un año es provisional.**
- [ ] Desde cuándo se cuenta cada plazo, qué ocurre al vencerlo y qué excepciones
  justificadas se aplican. No se ha programado borrado automático.
- [ ] Procedimiento de derechos: verificación proporcional de identidad, registro
  de solicitudes, plazos de respuesta, coordinación de soporte y confirmación al usuario.
- [ ] Revisar finalidad y base jurídica de cada tratamiento y el alcance exacto
  de los datos públicos, especialmente contacto, características de casting,
  fotografías, videos y dirección de locaciones.
- [ ] Cómo comprobar la edad declarada en casting; la validación numérica actual
  no comprueba documentos de identidad. Definir por separado la edad de cuentas.
- [ ] Evaluar si corresponde delegado de protección de datos y, de ser así, su contacto.
- [ ] Revisión y aprobación de los textos definitivos por el responsable con la
  asesoría que corresponda. Contrato de soporte pendiente fuera de esta implementación.

## Importante: estos pendientes NO se resuelven solo rellenando texto

- **Autorización de publicación y datos sensibles:** las casillas de cuenta no
  la implementan. Falta definir el alcance y, según corresponda, implementar su
  captura específica en casting/locaciones, evidencia en backend y revocación.
  La aprobación del administrador no constituye esa autorización del titular.
- **Supresión efectiva:** la baja lógica existente no elimina necesariamente los
  datos, archivos o respaldos. Falta el procedimiento operativo de ejecución y
  verificación por soporte. No prometer que un botón o el transcurso de un año borra todo.
- **Minimización de datos públicos:** revisar también las respuestas de API, no
  solo los campos que dibujan las tarjetas; cualquier cambio requiere código y pruebas.

## Dónde integrar los datos definitivos

Backend, carpeta hermana `Proyecto Chris - Backend`:

1. Fuentes actuales: `src/main/resources/legal/2026-08-30-draft-6/terms.txt` y
   `privacy.txt`. **Conservar esta versión; crear una carpeta nueva** con la versión
   aprobada y actualizar los textos, incluidas sus referencias de versión.
2. Seleccionar la nueva versión en
   `src/main/java/com/chri5tyan/backend/service/LegalDocuments.java` (`VERSION`).
   El SHA-256 se calcula a partir de la versión y ambos textos: no escribirlo a mano.
3. Mantener `reviewRequired=true` mientras existan pendientes. Cambiarlo a `false`
   únicamente tras completar la revisión y los procedimientos aplicables; retirar
   entonces los marcadores BORRADOR/PENDIENTE de la nueva versión, no del historial.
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
