# FlowDesk - Troubleshooting Guide

## Common Issues & Solutions

### Issue 1: Services Won't Start

**Symptoms:** Docker containers keep restarting

**Diagnosis:**
```bash
# Check logs
docker logs flowdesk-task-service

# Check Docker health
docker ps | grep flowdesk

# Check ports
lsof -i :3010
```

**Solutions:**

```bash
# 1. Check .env.local
cat .env.local | head -20

# 2. Restart containers
docker-compose restart

# 3. Full reset
docker-compose down -v
docker-compose up -d

# 4. Check LocalStack
docker logs flowdesk-localstack

# 5. If still failing, rebuild
docker-compose build --no-cache
docker-compose up -d
```

### Issue 2: Database Connection Errors

**Symptoms:**
```
Error: DynamoDB: unable to connect
Error: Invalid credentials
```

**Diagnosis:**
```bash
# Check AWS credentials
aws sts get-caller-identity

# Check DynamoDB connectivity
aws dynamodb list-tables

# Check table exists
aws dynamodb describe-table --table-name flowdesk-tasks
```

**Solutions:**
```bash
# 1. Reconfigure AWS credentials
aws configure --profile flowdesk

# 2. Create missing tables
bash scripts/create_dynamodb_tables.sh

# 3. Check environment variables
echo $AWS_REGION
echo $AWS_ACCESS_KEY_ID | head -5

# 4. For LocalStack, restart
docker restart flowdesk-localstack
sleep 10
```

### Issue 3: API Returns 401 Unauthorized

**Symptoms:**
```
{"error": "Unauthorized", "statusCode": 401}
```

**Diagnosis:**
```bash
# 1. Check JWT token
echo $TOKEN | jq -R 'split(".")[1] | @base64d | fromjson'

# 2. Check token expiration
TOKEN_EXP=$(echo $TOKEN | jq -R 'split(".")[1] | @base64d | fromjson | .exp')
DATE_NOW=$(date +%s)
echo "Token expires in $((TOKEN_EXP - DATE_NOW)) seconds"

# 3. Verify Cognito configuration
aws cognito-idp describe-user-pool --user-pool-id $COGNITO_POOL_ID
```

**Solutions:**
```bash
# 1. Get new token
TOKEN=$(aws cognito-idp initiate-auth \
  --auth-flow USER_PASSWORD_AUTH \
  --client-id $COGNITO_CLIENT \
  --auth-parameters USERNAME=user@example.com,PASSWORD=password \
  | jq -r '.AuthenticationResult.AccessToken')

# 2. Verify token is in request
curl -H "Authorization: Bearer $TOKEN" https://api.flowdesk.com/tasks

# 3. Check user exists in Cognito
aws cognito-idp admin-get-user \
  --user-pool-id $COGNITO_POOL_ID \
  --username user@example.com

# 4. Reset user password if needed
aws cognito-idp admin-set-user-password \
  --user-pool-id $COGNITO_POOL_ID \
  --username user@example.com \
  --password NewPassword123! \
  --permanent
```

### Issue 4: Tenant Isolation Broken

**Symptoms:**
```
Tenant A can see Tenant B's data
Cross-tenant queries returning results
```

**Diagnosis:**
```bash
# 1. Check query result
curl -X GET https://api.flowdesk.com/tasks \
  -H "Authorization: Bearer $TENANT_A_TOKEN" \
  -H "x-tenant-id: tenant_a"

# Should only return Tenant A's tasks

# 2. Check database directly
aws dynamodb query \
  --table-name flowdesk-tasks \
  --key-condition-expression "tenant_id = :tid" \
  --expression-attribute-values "{\":tid\": {\"S\": \"tenant_a\"}}"

# 3. Check middleware
grep -n "tenant_id" data-plane/task-service/handler.js
```

**Solutions:**
```bash
# 1. Review handler code
# Ensure ALL queries include tenant_id filter

# 2. Check middleware is being called
# Add logging to tenantMiddleware.js

// Add this line
console.log('Extracted tenant:', tenantId);

# 3. Restart service with changes
docker-compose restart task-service

# 4. Retest isolation
bash tests/isolation-test.sh
```

### Issue 5: High Memory Usage

**Symptoms:**
```
ECS task memory at 90%
OOM errors in logs
Task keeps restarting
```

**Diagnosis:**
```bash
# Check ECS task memory
aws ecs describe-tasks \
  --cluster flowdesk-prod \
  --tasks arn:aws:ecs:... \
  --query 'tasks[0].containers[0].memory'

# Check Lambda memory
aws lambda get-function-configuration \
  --function-name flowdesk-task-service-prod \
  | jq '.MemorySize'

# Monitor memory usage
docker stats flowdesk-task-service --no-stream
```

**Solutions:**
```bash
# 1. Increase ECS task memory
aws ecs register-task-definition \
  --family flowdesk-task-service-prod \
  --memory 2048  # Increase from 1024

# 2. Increase Lambda memory
aws lambda update-function-configuration \
  --function-name flowdesk-task-service-prod \
  --memory-size 2048  # Increase from 1024

# 3. Check for memory leaks
# Add memory monitoring to application

# 4. Optimize queries
# Reduce batch sizes, add pagination

# 5. Restart services
docker-compose restart task-service
```

### Issue 6: Slow API Responses

**Symptoms:**
```
API response time > 1000ms
Customer complaints about lag
```

**Diagnosis:**
```bash
# Check Lambda duration
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Duration \
  --dimensions Name=FunctionName,Value=flowdesk-task-service-prod \
  --start-time $(date -u -d '1 hour ago' +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 60 \
  --statistics Average,Maximum

# Check database performance
aws dynamodb describe-table \
  --table-name flowdesk-tasks \
  | jq '.Table.BillingModeSummary'

# Check concurrent connections
aws rds describe-db-instances \
  --db-instance-identifier flowdesk-db-prod \
  | jq '.DBInstances[0].DBInstanceStatus'
```

**Solutions:**
```bash
# 1. Increase provisioned capacity
aws dynamodb update-table \
  --table-name flowdesk-tasks \
  --billing-mode PROVISIONED \
  --provisioned-throughput ReadCapacityUnits=100,WriteCapacityUnits=100

# 2. Add DynamoDB global secondary index
# Faster queries on frequently searched fields

# 3. Enable DynamoDB DAX caching
# In-memory cache layer

# 4. Increase Lambda memory (faster CPU)
aws lambda update-function-configuration \
  --function-name flowdesk-task-service-prod \
  --memory-size 3008  # Max = faster CPU

# 5. Optimize queries
# Remove N+1 queries
# Use batch operations
# Add database indexes
```

### Issue 7: Terraform State Locked

**Symptoms:**
```
Error: Error acquiring the lock: ConditionalCheckFailedException
```

**Diagnosis:**
```bash
# Check lock in DynamoDB
aws dynamodb scan \
  --table-name flowdesk-terraform-lock

# Should show lock entry for current user
```

**Solutions:**
```bash
# 1. Wait for lock to expire (default 30s)
sleep 30
terraform plan

# 2. Force unlock (use with caution!)
LOCK_ID=$(aws dynamodb scan \
  --table-name flowdesk-terraform-lock \
  --query 'Items[0].LockID.S' \
  --output text)

terraform force-unlock $LOCK_ID

# 3. If still stuck, delete lock manually
aws dynamodb delete-item \
  --table-name flowdesk-terraform-lock \
  --key '{"LockID": {"S": "your-bucket-key"}}'

# 4. Retry Terraform
terraform plan
```

### Issue 8: Deployment Failures

**Symptoms:**
```
CodeDeploy task fails
Rollback triggered
Green tasks won't start
```

**Diagnosis:**
```bash
# Check CodeDeploy logs
aws codedeploy get-deployment \
  --deployment-id d-XXXXXXXXX \
  --query 'deploymentInfo.errorInformation'

# Check ECS service
aws ecs describe-services \
  --cluster flowdesk-prod \
  --services flowdesk-task-service-prod

# Check task definition
aws ecs describe-task-definition \
  --task-definition flowdesk-task-service-prod:LATEST \
  --query 'taskDefinition.containerDefinitions[0].image'

# Check ECS events
aws ecs describe-services \
  --cluster flowdesk-prod \
  --services flowdesk-task-service-prod \
  --query 'services[0].events[0:5]'
```

**Solutions:**
```bash
# 1. Check Docker image exists in ECR
aws ecr list-images \
  --repository-name flowdesk/task-service \
  --query 'imageIds[-5:]'

# 2. Rebuild and push image
docker-compose build task-service
docker tag flowdesk-task-service:latest $AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/flowdesk/task-service:latest
docker push $AWS_ACCOUNT.dkr.ecr.us-east-1.amazonaws.com/flowdesk/task-service:latest

# 3. Check task definition
aws ecs describe-task-definition \
  --task-definition flowdesk-task-service-prod

# 4. Manual rollback
aws ecs update-service \
  --cluster flowdesk-prod \
  --service flowdesk-task-service-prod \
  --task-definition flowdesk-task-service-prod:PREVIOUS \
  --force-new-deployment

# 5. Retry deployment
aws codepipeline start-pipeline-execution \
  --name flowdesk-pipeline
```

### Issue 9: File Upload Fails

**Symptoms:**
```
{"error": "S3 access denied"}
Upload returns 403 Forbidden
```

**Diagnosis:**
```bash
# Check S3 bucket policy
aws s3api get-bucket-policy --bucket flowdesk-files-dev

# Test S3 access
aws s3 ls s3://flowdesk-files-dev/

# Check pre-signed URL
curl -I "https://s3.amazonaws.com/flowdesk-files-dev/test"
```

**Solutions:**
```bash
# 1. Check bucket exists and is accessible
aws s3api head-bucket --bucket flowdesk-files-dev

# 2. Check IAM role permissions
# Verify Lambda/ECS role has s3:GetObject, s3:PutObject

# 3. Fix S3 block public access
aws s3api put-public-access-block \
  --bucket flowdesk-files-dev \
  --public-access-block-configuration 'BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true'

# 4. Create bucket if missing
aws s3 mb s3://flowdesk-files-dev --region us-east-1

# 5. Update IAM policy
# Add s3:GetObject, s3:PutObject to task role
```

### Issue 10: CloudWatch Logs Empty

**Symptoms:**
```
No logs appearing in CloudWatch
Logs query returns no results
```

**Diagnosis:**
```bash
# Check if log group exists
aws logs describe-log-groups \
  --log-group-name-prefix /aws/lambda

# Check if streams exist
aws logs describe-log-streams \
  --log-group-name /aws/lambda/flowdesk-task-service-prod

# Check log retention
aws logs describe-log-groups \
  --log-group-name-prefix /aws/lambda \
  | jq '.logGroups[] | {name, retentionInDays}'
```

**Solutions:**
```bash
# 1. Create log group if missing
aws logs create-log-group \
  --log-group-name /aws/lambda/flowdesk-task-service-prod

# 2. Set retention policy
aws logs put-retention-policy \
  --log-group-name /aws/lambda/flowdesk-task-service-prod \
  --retention-in-days 30

# 3. Verify IAM role has logs permissions
# Check: logs:CreateLogGroup, logs:CreateLogStream, logs:PutLogEvents

# 4. Check application is logging
# Add console.log() to code
# Restart service

# 5. Query logs
aws logs filter-log-events \
  --log-group-name /aws/lambda/flowdesk-task-service-prod \
  --start-time $(date -d '1 hour ago' +%s)000
```

## Debug Mode

Enable detailed logging:

```bash
# Set log level to debug
export LOG_LEVEL=debug

# Docker
docker-compose up -d
docker logs -f flowdesk-task-service

# AWS CLI
AWS_DEBUG=1 aws s3 ls

# Terraform
TF_LOG=DEBUG terraform plan
```
