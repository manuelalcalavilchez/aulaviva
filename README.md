# Aula Viva

Plataforma didáctica e interactiva para explorar logaritmos, radicales y cualquier nuevo temario en formato Markdown.

## Características

- **Biblioteca de temarios** con el curso completo de *Logaritmos y Radicales* incluido y soporte para crear/editar temarios personalizados desde Markdown.
- **Laboratorio interactivo**, **arena de práctica** y **planificador de sesiones**.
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

## Variables de entorno y Firebase

- La app funciona como SPA estática y no requiere `GEMINI_API_KEY` en el frontend para las funciones actuales.
- Nunca subas tu archivo `.env` a GitHub (ya está ignorado en `.gitignore`). Usa `.env.example` como referencia si en el futuro añades un backend o llamadas a la API.
- La configuración pública del cliente de Firebase vive en `firebase-applet-config.json` y la seguridad se aplica mediante `firestore.rules`.
- Si vas a usar el inicio de sesión con Google en producción, añade tu dominio de Easypanel en:
  **Firebase Console → Authentication → Settings → Authorized domains**.

## Despliegue en Easypanel desde GitHub

1. Sube este repositorio a GitHub.
2. En **Easypanel**, crea un nuevo servicio de tipo **App**.
3. En **Source**, conecta tu repositorio de GitHub y selecciona la rama (`main`).
4. En **Build**, elige **Dockerfile** (usa el `Dockerfile` y `nginx.conf` incluidos en la raíz).
5. En **Domains / Port**, configura tu dominio y apunta al puerto interno **`80`**.
6. Haz clic en **Deploy**.

El contenedor compila la aplicación con Vite en Node 24 y sirve los estáticos con Nginx 1.27, incluyendo:
- fallback SPA (`try_files $uri $uri/ /index.html`),
- compresión gzip,
- caché optimizada para `/assets/` y `/src/assets/`,
- cabecera `Cross-Origin-Opener-Policy: same-origin-allow-popups` para compatibilidad con el popup de Google Sign-In,
- endpoint de salud `/health` para `HEALTHCHECK`.

### Probar la imagen Docker en local

```bash
docker build -t aula-viva .
docker run --rm -p 8080:80 aula-viva
```

Después abre `http://localhost:8080` (y `http://localhost:8080/health` debe devolver `ok`).
