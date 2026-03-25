#!/usr/bin/env bash
# scripts/localstack-init.sh
# Run automatically when LocalStack reaches ready state
# Also runnable manually: bash scripts/localstack-init.sh

set -e

ENDPOINT=http://localhost:4566
REGION=us-east-1

echo ">>> [localstack-init] Creating DynamoDB tables..."

# ── flowdesk-tenants ──────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-tenants \
  --attribute-definitions AttributeName=tenant_id,AttributeType=S \
  --key-schema AttributeName=tenant_id,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-tenants already exists"

# ── flowdesk-users ────────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-users \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=user_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=user_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-users already exists"

# ── flowdesk-tasks ────────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-tasks \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=task_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=task_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-tasks already exists"

# ── flowdesk-files ────────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-files \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=file_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=file_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-files already exists"

# ── flowdesk-usage ────────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-usage \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=record_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=record_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-usage already exists"

# ── flowdesk-api-keys ─────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-api-keys \
  --attribute-definitions AttributeName=tenant_id,AttributeType=S \
  --key-schema AttributeName=tenant_id,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-api-keys already exists"

# ── flowdesk-tenant-features ──────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-tenant-features \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=feature,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=feature,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-tenant-features already exists"

# ── flowdesk-tenant-plugins ───────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-tenant-plugins \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=plugin_name,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=plugin_name,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-tenant-plugins already exists"

# ── flowdesk-webhooks ─────────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-webhooks \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=webhook_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=webhook_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-webhooks already exists"

# ── flowdesk-audit-logs ───────────────────────────────────────────────────────
awslocal dynamodb create-table \
  --table-name flowdesk-audit-logs \
  --attribute-definitions \
    AttributeName=tenant_id,AttributeType=S \
    AttributeName=log_id,AttributeType=S \
  --key-schema \
    AttributeName=tenant_id,KeyType=HASH \
    AttributeName=log_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST \
  --region $REGION 2>/dev/null || echo "  flowdesk-audit-logs already exists"

echo ">>> [localstack-init] Creating S3 buckets..."

awslocal s3 mb s3://flowdesk-files-local --region $REGION 2>/dev/null || echo "  flowdesk-files-local already exists"
awslocal s3 mb s3://flowdesk-audit-logs-local --region $REGION 2>/dev/null || echo "  flowdesk-audit-logs-local already exists"

echo ">>> [localstack-init] Creating EventBridge event bus..."

awslocal events create-event-bus \
  --name flowdesk-events \
  --region $REGION 2>/dev/null || echo "  flowdesk-events already exists"

echo ">>> [localstack-init] All resources ready!"
