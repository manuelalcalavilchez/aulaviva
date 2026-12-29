# Stage 1: Build static SPA
FROM node:24-alpine AS builder
WORKDIR /app

# Copy package manifests first for better Docker layer caching
COPY package.json package-lock.json* ./

RUN if [ -f package-lock.json ]; then \
      npm ci --no-audit --no-fund; \
    else \
      npm install --no-audit --no-fund; \
    fi

# Optional build-time variables for teacher mode
ARG VITE_TEACHER_PIN=""
ARG VITE_TEACHER_EMAIL=""
ENV VITE_TEACHER_PIN=$VITE_TEACHER_PIN
ENV VITE_TEACHER_EMAIL=$VITE_TEACHER_EMAIL

# Copy application source and build
COPY . .
RUN npm run build

# Stage 2: Serve production build with Nginx
FROM nginx:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
