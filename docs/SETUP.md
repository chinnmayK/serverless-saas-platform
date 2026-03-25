# FlowDesk - Setup Guide

## Prerequisites

- Node.js 18.17.1+
- npm 9.0+
- Docker & Docker Compose
- AWS CLI configured with credentials
- Terraform 1.0+
- Git

## Step 1: Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/flowdesk.git
cd flowdesk
```

## Step 2: Local Development Setup

### Option A: Using Docker (Recommended)

```bash
# Copy environment template
cp .env.example .env.local

# Edit with your values
vim .env.local

# Run setup script
bash setup.sh

# Expected output:
# [SUCCESS] Setup complete! Services are running.
```

### Option B: Manual Setup

```bash
# Install Node version
nvm install 18.17.1
nvm use

# Install dependencies
npm ci

# For each service:
cd control-plane/tenant-service
npm ci
cd ../..

# Start LocalStack for AWS emulation
docker-compose up localstack

# In another terminal, start services
docker-compose up task-service file-service user-service analytics-service
```

## Step 3: AWS Infrastructure Setup

### Phase 1: Create AWS Terraform User

```bash
# Using AWS Console or CLI:
aws iam create-user --user-name flowdesk-terraform

# Create access keys:
aws iam create-access-key --user-name flowdesk-terraform

# Attach permissions (use managed policy):
aws iam attach-user-policy \
  --user-name flowdesk-terraform \
  --policy-arn arn:aws:iam::aws:policy/AdministratorAccess
```

### Phase 2: Configure AWS CLI

```bash
aws configure --profile flowdesk
# Enter Access Key ID
# Enter Secret Access Key
# Default region: us-east-1
# Default output format: json
```

### Phase 3: Initialize Terraform Backend

```bash
cd infrastructure/backend

# Edit terraform.tfvars
# Update: aws_account_id = "YOUR_ACCOUNT_ID"

# Initialize
terraform init

# Create backend
terraform apply

# This creates:
# - S3 bucket for state
# - DynamoDB table for locking
```

### Phase 4: Deploy Development Infrastructure

```bash
cd infrastructure/environments/dev

# Edit terraform.tfvars
# Update: aws_account_id = "YOUR_ACCOUNT_ID"

# Initialize
terraform init -migrate-state

# Plan
terraform plan -out=tfplan

# Review the output

# Apply
terraform apply tfplan

# Save outputs:
terraform output > /tmp/dev-outputs.txt
```

### Phase 5: Extract Terraform Outputs

```bash
# Retrieve important values:
CONTROL_API=$(terraform output -raw control_plane_api_url)
DATA_API=$(terraform output -raw data_plane_api_url)
COGNITO_POOL=$(terraform output -raw cognito_user_pool_id)
COGNITO_CLIENT=$(terraform output -raw cognito_client_id)

# Save to .env.local:
cat >> .env.local << EOF

CONTROL_PLANE_API_URL=$CONTROL_API
DATA_PLANE_API_URL=$DATA_API
COGNITO_USER_POOL_ID=$COGNITO_POOL
COGNITO_CLIENT_ID=$COGNITO_CLIENT
EOF
```

## Step 4: Database Setup

### Create DynamoDB Tables

```bash
aws dynamodb create-table \
  --table-name flowdesk-tenants \
  --attribute-definitions AttributeName=tenant_id,AttributeType=S \
  --key-schema AttributeName=tenant_id,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST

aws dynamodb create-table \
  --table-name flowdesk-users \
  --attribute-definitions AttributeName=tenant_id,AttributeType=S AttributeName=user_id,AttributeType=S \
  --key-schema AttributeName=tenant_id,KeyType=HASH AttributeName=user_id,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST

# Repeat for: tasks, files, usage, features, subscriptions, webhooks, plugins
```

### Create Cognito User Pool

```bash
# Already created by Terraform, but verify:
aws cognito-idp describe-user-pool \
  --user-pool-id us-east-1_XXXXXXXXX

# Create app client if needed:
aws cognito-idp create-user-pool-client \
  --user-pool-id us-east-1_XXXXXXXXX \
  --client-name flowdesk-web \
  --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH
```

## Step 5: Seed Initial Data

```bash
# Create test tenant
curl -X POST $CONTROL_API/tenants \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Corp",
    "adminEmail": "admin@acme.com",
    "plan": "pro"
  }'

# Note the tenant_id from response

# Create test admin user in Cognito
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_XXXXXXXXX \
  --username admin@acme.com \
  --message-action SUPPRESS

# Set permanent password
aws cognito-idp admin-set-user-password \
  --user-pool-id us-east-1_XXXXXXXXX \
  --username admin@acme.com \
  --password TestPassword123! \
  --permanent
```

## Step 6: Deploy Control Plane Services (Lambda)

```bash
cd infrastructure/environments/dev

# Package Lambda functions
# bash scripts/package_lambdas.sh

# Deploy via Terraform
terraform apply

# Verify Lambda functions created:
aws lambda list-functions --query 'Functions[?starts_with(FunctionName, `flowdesk`)].FunctionName'
```

## Step 7: Deploy Data Plane Services (ECS)

```bash
# Build Docker images
docker-compose build

# Tag for ECR
aws ecr create-repository --repository-name flowdesk/task-service

AWS_ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
docker tag flowdesk-task-service:latest $AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/flowdesk/task-service:latest

# Push to ECR
aws ecr get-login-password | docker login --username AWS --password-stdin $AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com
docker push $AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/flowdesk/task-service:latest

# Deploy via Terraform
cd infrastructure/environments/dev
terraform apply
```

## Step 8: Setup CI/CD Pipeline

```bash
# Create GitHub personal access token:
# GitHub Settings → Developer settings → Personal access tokens

# Create AWS CodeStar connection:
aws codestarconnections create-connection \
  --provider-type GitHub \
  --connection-name flowdesk-github

# Authorize in AWS Console:
# Developer Tools → Connections → flowdesk-github → Authorize

# Deploy pipeline:
cd infrastructure/environments/dev
terraform apply -target=aws_codepipeline.flowdesk
```

## Step 9: Test the System

### Test Tenant Creation

```bash
curl -X POST $CONTROL_API/tenants \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Company",
    "adminEmail": "admin@test.com",
    "plan": "free"
  }'
```

### Test Authentication

```bash
# Get JWT token
aws cognito-idp initiate-auth \
  --auth-flow USER_PASSWORD_AUTH \
  --client-id $COGNITO_CLIENT \
  --auth-parameters USERNAME=admin@acme.com,PASSWORD=TestPassword123!

# Save token
# TOKEN=$(aws cognito-idp initiate-auth ... | jq -r '.AuthenticationResult.AccessToken')
```

### Test API Call

```bash
curl -X POST $DATA_API/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-tenant-id: tenant_ABC123" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Task",
    "projectId": "project_001"
  }'
```

## Step 10: Verify Tenant Isolation

```bash
# Create two tenants
TENANT_1_ID="tenant_ABC"
TENANT_2_ID="tenant_XYZ"

# Create tasks in Tenant 1
curl -X POST $DATA_API/tasks \
  -H "Authorization: Bearer $TOKEN1" \
  -H "x-tenant-id: $TENANT_1_ID" \
  -H "Content-Type: application/json" \
  -d '{"title": "Tenant 1 Task"}'

# Try to access Tenant 1 tasks as Tenant 2 (should fail)
curl -X GET $DATA_API/tasks \
  -H "Authorization: Bearer $TOKEN2" \
  -H "x-tenant-id: $TENANT_2_ID"

# Should return empty array, not Tenant 1's tasks
```

## Troubleshooting

### Services Won't Start

```bash
# Check Docker daemon
docker ps

# Check logs
docker logs flowdesk-task-service

# Restart
docker-compose restart

# Full reset
# bash setup.sh reset
```

### Cognito Errors

```bash
# Verify user pool exists
aws cognito-idp describe-user-pool --user-pool-id us-east-1_XXXXXXXXX

# Check user status
aws cognito-idp admin-get-user \
  --user-pool-id us-east-1_XXXXXXXXX \
  --username admin@acme.com

# Reset password
aws cognito-idp admin-set-user-password \
  --user-pool-id us-east-1_XXXXXXXXX \
  --username admin@acme.com \
  --password NewPassword123! \
  --permanent
```

### DynamoDB Issues

```bash
# List tables
aws dynamodb list-tables

# Check table status
aws dynamodb describe-table --table-name flowdesk-tasks

# Query test
aws dynamodb query \
  --table-name flowdesk-tasks \
  --key-condition-expression "tenant_id = :tid" \
  --expression-attribute-values "{\":tid\": {\"S\": \"tenant_test\"}}"
```

### Lambda Deployment Issues

```bash
# Check Lambda function
aws lambda get-function --function-name flowdesk-tenant-service-dev

# View logs
aws logs tail /aws/lambda/flowdesk-tenant-service-dev --follow

# Invoke test
aws lambda invoke \
  --function-name flowdesk-tenant-service-dev \
  --payload '{"test": true}' \
  /tmp/lambda-response.json

cat /tmp/lambda-response.json
```

## Next Steps

1. **Read Architecture**: `docs/ARCHITECTURE.md`
2. **Review Security**: `docs/SECURITY.md`
3. **Plan Deployment**: `docs/DEPLOYMENT.md`
4. **Monitor System**: `docs/MONITORING.md`
5. **Optimize Costs**: `docs/COST_OPTIMIZATION.md`

## Support

For issues, check:
- `docs/TROUBLESHOOTING.md`
- CloudWatch Logs
- AWS Console
- Application logs in Docker
