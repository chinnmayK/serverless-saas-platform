FROM node:18-alpine AS builder

WORKDIR /app

# Copy shared utilities first (needed by all services)
COPY shared/ ./shared/

# Copy service code
COPY data-plane/task-service/package*.json ./data-plane/task-service/
COPY data-plane/task-service/ ./data-plane/task-service/

# Install production dependencies only
WORKDIR /app/data-plane/task-service
RUN npm ci --only=production

# ---- Runtime image ----
FROM node:18-alpine AS runtime

# Create non-root user
RUN addgroup -g 1001 -S appuser && adduser -S appuser -G appuser

WORKDIR /app

# Copy from builder
COPY --from=builder --chown=appuser:appuser /app ./

WORKDIR /app/data-plane/task-service

# Expose port
EXPOSE 3000

# Health check — ECS uses this to know if container is healthy
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

USER appuser

CMD ["node", "server.js"]
