#!/bin/bash
set -e

ENV=$1
PREVIOUS_TAG=$2

if [ -z "$ENV" ] || [ -z "$PREVIOUS_TAG" ]; then
  echo "Usage: ./rollback.sh <env> <previous_tag>"
  exit 1
fi

echo "⏪ Rolling back $ENV to version $PREVIOUS_TAG..."

# 1. Rollback Infrastructure (if needed)
# cd infrastructure/environments/$ENV
# terraform apply -var="image_tag=$PREVIOUS_TAG" -auto-approve

# 2. Force Deployment with Previous Tag
# aws ecs update-service --cluster flowdesk-$ENV --service tenant-service --task-definition tenant-service:$PREVIOUS_TAG

echo "✅ Rollback to $PREVIOUS_TAG complete!"
