FROM node:18-alpine AS builder

WORKDIR /app

COPY shared/ ./shared/
COPY control-plane/tenant-service/package*.json ./control-plane/tenant-service/
COPY control-plane/tenant-service/ ./control-plane/tenant-service/

WORKDIR /app/control-plane/tenant-service
RUN npm ci --only=production

# ---- Runtime image ----
FROM node:18-alpine AS runtime

RUN addgroup -g 1001 -S appuser && adduser -S appuser -G appuser

WORKDIR /app
COPY --from=builder --chown=appuser:appuser /app ./

WORKDIR /app/control-plane/tenant-service

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

USER appuser
CMD ["node", "server.js"]
