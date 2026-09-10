# Términos y privacidad de Chri5tyan

## Estado

La versión canónica preparada para producción es `2026-09-09-v1` y utiliza
`reviewRequired=false`. Los textos están en el backend:

- `src/main/resources/legal/2026-09-09-v1/terms.txt`
- `src/main/resources/legal/2026-09-09-v1/privacy.txt`

Las versiones `draft-*` se conservan únicamente como historial y no se sirven a
usuarios. Esta revisión comprueba consistencia normativa y técnica, pero no es
una certificación ni sustituye la asesoría jurídica profesional que el responsable
decida obtener.

## Datos y decisiones incorporados

- Responsable: Christian David Peñaloza Guamán.
- Domicilio: Francisco Cueto y De las Luces, sin número, Cuenca, Azuay, Ecuador.
- Teléfono: +593 96 701 4787.
- Correo oficial de contacto y privacidad: `soyprueban52@gmail.com`.
- Sitio: `https://www.chri5tyan.productions`.
- El responsable aprobó publicar el domicilio, teléfono y correo; confirmación
  comunicada por el desarrollador el 2026-09-09.
- Infraestructura: Cloudflare Workers y R2; Railway US East Metal para backend,
  PostgreSQL y Redis; Google/Gmail para correo.
- Solo se publican perfiles de casting declarados de personas adultas.
- Los campos públicos de casting, locaciones y portafolio corresponden al alcance
  funcional solicitado por el responsable.
- Las cotizaciones se guardan y sus cálculos automáticos son informativos.
- Rechazados, retirados y cotizaciones canceladas sin contratación se eliminan a
  los seis meses; los respaldos de PostgreSQL deben rotar en un máximo de 90 días.

## Controles implementados

- Una aceptación conjunta de términos y lectura del aviso, inicialmente
  desmarcada, vinculada a versión y SHA-256.
- Evidencia inmutable para el flujo de la aplicación: usuario, textos exactos,
  versión, hash, fecha del servidor y origen.
- Autorizaciones separadas para publicación, datos sensibles y derechos de
  imagen, video, voz o locación; incluyen versión, texto, hash y revocación.
- Moderación previa y DTO públicos que excluyen correo de contacto, propietario,
  estado, motivo y auditoría interna.
- R2 privado con URLs firmadas breves; secretos limitados al backend.
- Purga diaria, cola reintentable de borrado multimedia y registro de eventos.
- Solicitudes de derechos desde la cuenta y registro administrativo para correo,
  con identidad, plazo de 15 días, responsable, estado y resolución.
- Evaluación de riesgos y procedimiento de respuesta a incidentes documentados en
  el backend bajo `docs/`.

## Funcionamiento del frontend

`GET /api/v1/auth/legal-documents` devuelve `version`, `contentHash`,
`termsText`, `privacyText` y `reviewRequired`. Las páginas `/terminos/` y
`/privacidad/`, el registro y el inicio de sesión consumen esa misma fuente.

Abrir un texto no registra aceptación. Registro y login envían la versión y hash
recibidos; un documento cambiado produce `409 LEGAL_DOCUMENTS_CHANGED`, recarga
los textos y desmarca la confirmación. Las cuentas que no hayan aceptado la versión
vigente reciben `428 LEGAL_ACCEPTANCE_REQUIRED` antes de obtener un JWT.

## Cómo publicar una versión posterior

1. No modificar `2026-09-09-v1` cuando ya existan aceptaciones.
2. Copiar ambos textos a una carpeta con una versión nueva.
3. Revisar el cambio contra el sistema, la evaluación de riesgos y la normativa.
4. Actualizar `LegalDocuments.VERSION`; usar `reviewRequired=true` durante una
   revisión inconclusa y `false` solo para el texto aprobado.
5. Ejecutar pruebas y desplegar primero el backend y después el frontend.

## Antes de captar datos reales

Completar [la verificación operativa](IMPORTANTE-ANTES-DE-PUBLICAR.md): aprobación
del responsable, configuración y prueba de respaldos, acuerdos de proveedores,
R2 privado, secretos, CORS, Resend mediante HTTPS y simulación de derechos e incidentes.

Referencias oficiales empleadas: [LOPDP](https://spdp.gob.ec/wp-content/uploads/2024/12/03.pdf.pdf),
[Reglamento General](https://spdp.gob.ec/wp-content/uploads/2024/12/04.pdf.pdf),
[resoluciones de la SPDP](https://spdp.gob.ec/resoluciones2/) y
[guía de gestión de riesgos](https://spdp.gob.ec/wp-content/uploads/2026/06/guia_v2_vfinal.pdf).
