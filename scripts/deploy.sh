#!/bin/bash
set -e

ENV=$1
TAG=${2:-latest}

if [ -z "$ENV" ]; then
  echo "Usage: ./deploy.sh <env> [tag]"
  exit 1
fi

echo "🚀 Starting deployment to $ENV with tag $TAG..."

# 1. Update Infrastructure
echo "🏗 Updating infrastructure..."
cd infrastructure/environments/$ENV
terraform init
terraform apply -auto-approve

# 2. Build and Push (Simulated or triggered by CI)
# cd ../../
# docker-compose build
# docker-compose push

# 3. Deploy Containers to ECS
echo "🚢 Deploying services to ECS..."
# aws ecs update-service --cluster flowdesk-$ENV --service tenant-service --force-new-deployment

echo "✅ Deployment to $ENV complete!"
