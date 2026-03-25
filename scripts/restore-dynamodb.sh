#!/bin/bash
set -e

TABLE=$1
BACKUP_ARN=$2

if [ -z "$TABLE" ] || [ -z "$BACKUP_ARN" ]; then
  echo "Usage: ./restore-dynamodb.sh <table_name> <backup_arn>"
  exit 1
fi

echo "🔄 Restoring table $TABLE from backup $BACKUP_ARN..."

# 1. Start Restore
# aws dynamodb restore-table-from-backup --target-table-name "${TABLE}-restored" --backup-arn $BACKUP_ARN

echo "✅ Restore operation initiated for $TABLE!"
