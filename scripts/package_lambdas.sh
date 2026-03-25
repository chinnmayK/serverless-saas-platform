#!/bin/bash
SERVICES=(
  "control-plane/tenant-service"
  "control-plane/billing-service"
  "control-plane/feature-service"
  "control-plane/provisioning-service"
  "control-plane/user-service"
  "control-plane/plugin-service"
  "data-plane/task-service"
  "data-plane/file-service"
  "data-plane/user-service"
  "data-plane/analytics-service"
)

for SERVICE in "${SERVICES[@]}"; do
  NAME=$(basename $SERVICE)
  echo "Packaging $NAME..."
  cd $SERVICE
  if [ -f "package.json" ]; then
    npm install --omit=dev
  fi
  # Using 7z as in original script, assuming it's in PATH
  7z a "../../infrastructure/environments/dev/${NAME}.zip" . -xr!*.test.js -xr!node_modules
  cd ../../
done

echo "All services packaged."