FROM node:18-alpine AS builder

WORKDIR /app
COPY shared/ ./shared/
COPY data-plane/user-service/package*.json ./data-plane/user-service/
COPY data-plane/user-service/ ./data-plane/user-service/

WORKDIR /app/data-plane/user-service
RUN npm ci --only=production

FROM node:18-alpine AS runtime

RUN addgroup -g 1001 -S appuser && adduser -S appuser -G appuser

WORKDIR /app
COPY --from=builder --chown=appuser:appuser /app ./

WORKDIR /app/data-plane/user-service
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

USER appuser
CMD ["node", "server.js"]
