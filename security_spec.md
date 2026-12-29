# Especificación de Seguridad — Aula Viva

## 1. Invariantes de datos
1. Un documento en `/syllabi/{syllabusId}` solo puede ser leído, listado, creado, actualizado o eliminado por el usuario autenticado cuyo `uid` coincide con `ownerId`.
2. Un documento en `/users/{userId}/progress/{syllabusId}` solo puede ser leído, listado, creado, actualizado o eliminado por el usuario autenticado cuyo `uid` coincide con `userId` y con `data.userId`.
3. Todas las escrituras requieren `request.auth.token.email_verified == true`.
4. Los campos `id`, `ownerId`, `createdAt` (en `syllabi`) y `userId`, `syllabusId` (en `progress`) son inmutables tras la creación.
5. Las marcas temporales `createdAt` y `updatedAt` deben coincidir estrictamente con `request.time`.
6. Todo `string` y `list` está acotado por longitud máxima y `id` sigue `^[a-zA-Z0-9_\-]+$`.

## 2. Payloads de ataque ("Dirty Dozen")
1. **Identity Spoofing (Syllabus)**: Crear un temario con `ownerId: "otro_usuario"` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection (Syllabus)**: Crear o actualizar con un campo fantasma `isAdmin: true` -> `PERMISSION_DENIED`.
3. **ID Poisoning**: Usar un `syllabusId` de 200 caracteres o con espacios/símbolos -> `PERMISSION_DENIED`.
4. **Timestamp Forgery**: Enviar `createdAt` o `updatedAt` falsificado por el cliente -> `PERMISSION_DENIED`.
5. **Cross-User Read**: Leer `/syllabi/{idAjeno}` o listar sin filtrar por `ownerId == uid` -> `PERMISSION_DENIED`.
6. **Cross-User Progress Read**: Leer `/users/{otroUid}/progress/{syllabusId}` -> `PERMISSION_DENIED`.
7. **Unverified Email Write**: Intentar crear o actualizar con `email_verified: false` -> `PERMISSION_DENIED`.
8. **Immutable Field Swap**: Actualizar `ownerId` o `createdAt` en un temario existente -> `PERMISSION_DENIED`.
9. **Oversized Markdown DoS**: Enviar `rawMarkdown` > 45.000 caracteres -> `PERMISSION_DENIED`.
10. **Invalid Enum**: Enviar `themeColor: "neon-purple"` -> `PERMISSION_DENIED`.
11. **Value Poisoning (Progress)**: Actualizar `xp` con un string o un número negativo -> `PERMISSION_DENIED`.
12. **Unbounded Array**: Enviar `completedBlocks` con más de 100 elementos -> `PERMISSION_DENIED`.

## 3. Resumen de Auditoría Red Team
- Ninguna regla usa `allow read: if isSignedIn();` ni delega el filtrado de `list` al cliente.
- Todos los bloques `allow update` ejecutan el validador `isValid*` primero, comprueban inmutabilidad y limitan las claves con `affectedKeys().hasOnly(...)`.
- Ninguna regla almacena ni expone PII (email, teléfono o dirección) en documentos legibles por terceros.
