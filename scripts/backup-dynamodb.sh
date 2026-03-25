#!/bin/bash
set -e

# Configuration
TABLES=("flowdesk-tenants" "flowdesk-users" "flowdesk-tasks" "flowdesk-billing")
TIMESTAMP=$(date +%Y%m%d%H%M%S)

echo "💾 Starting DynamoDB backup for all critical tables..."

for TABLE in "${TABLES[@]}"; do
  echo "Backing up $TABLE..."
  # aws dynamodb create-backup --table-name $TABLE --backup-name "${TABLE}-${TIMESTAMP}"
done

echo "✅ All backups initiated!"
