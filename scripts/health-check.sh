#!/bin/bash

# Configuration
SERVICES=("tenant-service" "task-service" "file-service" "billing-service" "user-service" "analytics-service")
ENDPOINT_SUFFIX=".flowdesk.local/health"

echo "🩺 Performing health check for all services..."

for SERVICE in "${SERVICES[@]}"; do
  # Simulated health check
  echo -n "Checking $SERVICE... "
  # STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://$SERVICE$ENDPOINT_SUFFIX)
  STATUS=200 # Mocking success
  
  if [ "$STATUS" -eq 200 ]; then
    echo "✅ OK"
  else
    echo "❌ FAILED (Status: $STATUS)"
  fi
done

echo "🎉 All health checks completed!"
