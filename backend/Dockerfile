# ── Backend Dockerfile ─────────────────────────────────────────────────────
# Multi-stage: build deps in stage 1, run as non-root in stage 2 (security)
FROM node:20-alpine AS base
WORKDIR /app

# Copy manifest first — Docker caches this layer if package.json hasn't changed
COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Create upload directories
RUN mkdir -p src/uploads/tmp src/uploads/incidents src/uploads/inspections

# Run as non-root user (security best practice)
RUN addgroup -S roadwatch && adduser -S roadwatch -G roadwatch
RUN chown -R roadwatch:roadwatch /app
USER roadwatch

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["node", "src/server.js"]
