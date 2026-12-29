# Aula Viva

Plataforma didáctica e interactiva para explorar logaritmos, radicales y cualquier nuevo temario en formato Markdown. **Contenido generado por Manuel Alcalá.**

## Características

- **Separación Alumno / Profesor**:
  - **Vista alumno (por defecto)**: teoría, ejemplos, laboratorio interactivo, retos de práctica y ejercicios guiados con revelación paso a paso, sin mostrar notas docentes ni el guion de clase.
  - **Modo profesor** (acceso discreto desde `Acceso profesor` en el pie de página o usando `?modo=profesor`): añade la pestaña **Sesión** (cronómetro, escaleta completa/exprés, cómo darla bien, tarea pactada y material), el **Diagnóstico de 5 minutos**, las **notas docentes** en bloques/ejercicios/ejemplos, y la gestión de temarios (**Añadir / Editar / Eliminar** y sincronización con Google).
- **Autoría visible**: atribución *«Contenido generado por Manuel Alcalá»* en el pie de página y en la cabecera de cada temario.
- **Persistencia local inmediata** (`localStorage`) con sincronización opcional en la nube mediante **Firebase Auth + Cloud Firestore**.
- **SPA estática** optimizada con React 19, Vite, Tailwind CSS v4 y TypeScript.

## Desarrollo local

Requisitos: Node.js 24+ y npm.

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

### Comprobaciones y build de producción

```bash
npm run lint
npm run build
npm run preview
```

## Variables opcionales del Modo Profesor

La app funciona sin variables obligatorias. Si quieres personalizar el acceso al modo profesor (recomendado en producción):

| Variable | Descripción |
|---|---|
| `VITE_TEACHER_PIN` | PIN para entrar al modo profesor (si no se define, se usa `2468`). |
| `VITE_TEACHER_EMAIL` | (Opcional) Correo de Google autorizado para desbloquear el modo profesor tras iniciar sesión. |

> **Nota**: Como Aula Viva es una SPA estática (sin backend propio), el PIN se compila en el build de Vite y sirve para evitar accesos accidentales o curiosos en clase, no como cifrado de servidor.

## Despliegue en Easypanel desde GitHub

1. En **Easypanel**, crea un servicio de tipo **App**.
2. En **Source**, conecta `manuelalcalavilchez/aulaviva` (rama `main`, Build Path `/`).
3. En **Build**, elige **Dockerfile** (usa [Dockerfile](Dockerfile) y [nginx.conf](nginx.conf)).
4. *(Opcional)* Si quieres definir tu propio PIN o correo docente, pásalos como **Build Args** (`VITE_TEACHER_PIN`, `VITE_TEACHER_EMAIL`) antes de compilar.
5. En **Domains / Port**, configura tu dominio con HTTPS y apunta al puerto interno **`80`**.
6. Haz clic en **Deploy** (healthcheck disponible en `/health`).
7. Si usas **Sincronizar con Google**, añade tu dominio en **Firebase Console → Authentication → Settings → Authorized domains**.
