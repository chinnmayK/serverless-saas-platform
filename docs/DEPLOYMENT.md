# FlowDesk - Deployment Guide

## Deployment Environments

### Development
- **Purpose:** Local development and testing
- **Infrastructure:** Minimal, cost-optimized
- **Update frequency:** Continuous
- **Risk level:** Low (internal only)

### Staging
- **Purpose:** Pre-production validation
- **Infrastructure:** Production-like
- **Update frequency:** Weekly
- **Risk level:** Medium (internal testing)

### Production
- **Purpose:** Live customer workloads
- **Infrastructure:** HA, multi-region
- **Update frequency:** Planned releases
- **Risk level:** High (customer-facing)

## CI/CD Pipeline

### GitHub Actions → CodePipeline → CodeDeploy → ECS

```
1. Developer pushes to main branch
2. GitHub Actions runs:
   - Lint code (ESLint)
   - Run tests (Jest)
   - Build Docker images
   - Push to ECR
3. CodePipeline triggered:
   - Stage 1: Source (GitHub)
   - Stage 2: Build (CodeBuild)
   - Stage 3: Deploy (CodeDeploy)
4. CodeDeploy performs:
   - Blue/Green deployment
   - Health checks
   - Auto-rollback on failure
5. ECS receives new task definition
6. Service auto-scales based on metrics
```

## Blue/Green Deployment

### How It Works

```
Before:
  ALB → Blue Tasks (v1.0) ← receiving 100% traffic

During:
  ALB → Blue Tasks (v1.0) + Green Tasks (v1.1)
        ↓
        Health checks run on green
        
After:
  ALB → Green Tasks (v1.1) ← receiving 100% traffic
  
  Blue tasks terminated after 5 minutes (configurable)
  
If failures detected:
  ALB → Blue Tasks (v1.0) ← traffic shifted back
  Green tasks terminated
```

### Rollback Procedure

```
1. Automatic rollback on 5xx errors or health check failure
2. Manual rollback:
   - Revert Terraform code
   - Run: terraform apply
   - New version deployed
```

## Manual Deployment Steps

### Deploy to Staging

```bash
# 1. Create deployment plan
cd infrastructure/environments/staging
terraform plan -out=tfplan

# 2. Review changes
terraform show tfplan

# 3. Apply infrastructure
terraform apply tfplan

# 4. Update ECS task definitions
aws ecs register-task-definition --cli-input-json file://task-def.json

# 5. Update ECS service
aws ecs update-service \
  --cluster flowdesk-staging \
  --service flowdesk-task-service-staging \
  --task-definition flowdesk-task-service-staging:LATEST \
  --force-new-deployment
```

### Deploy to Production

```bash
# 1. Create backup of current state
bash scripts/backup_dynamodb.sh prod

# 2. Plan changes
cd infrastructure/environments/prod
terraform plan -out=tfplan

# 3. Require approval from 2 people
# - Send Slack notification
# - Wait for approvals
# - Document reason for change

# 4. Apply infrastructure
terraform apply tfplan

# 5. Monitor deployment
aws cloudwatch get-metric-statistics \
  --namespace AWS/ApplicationELB \
  --metric-name TargetResponseTime \
  --dimensions Name=LoadBalancer,Value=... \
  --start-time $(date -u -d '5 minutes ago' +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 60 \
  --statistics Average
```

## Monitoring Deployments

### CloudWatch Metrics to Watch

- **ALB Response Time:** Should not spike
- **Lambda Duration:** Monitor for timeouts
- **ECS Task Count:** Should match desired count
- **Error Rate:** Should stay near zero
- **Invocations:** Traffic should shift smoothly

### Health Checks

```bash
# Check ALB target health
aws elbv2 describe-target-health \
  --target-group-arn arn:aws:elasticloadbalancing:...

# Check ECS service status
aws ecs describe-services \
  --cluster flowdesk-prod \
  --services flowdesk-task-service-prod

# Check Lambda function
aws lambda get-function-concurrency \
  --function-name flowdesk-task-service-prod
```

## Rollback Procedure

### Automatic Rollback

CodeDeploy automatically rolls back if:
- 5xx error rate > 10% for 2 minutes
- Health check failures on green tasks
- Custom alarms trigger

### Manual Rollback

```bash
# 1. Identify previous version
aws ecs describe-task-definition \
  --task-definition flowdesk-task-service-prod:PREVIOUS

# 2. Revert to previous version
aws ecs update-service \
  --cluster flowdesk-prod \
  --service flowdesk-task-service-prod \
  --task-definition flowdesk-task-service-prod:PREVIOUS \
  --force-new-deployment

# 3. Verify rollback
aws ecs describe-services \
  --cluster flowdesk-prod \
  --services flowdesk-task-service-prod | \
  jq '.services[0].deployments'
```

## Database Migrations

### Strategy: Backwards Compatible Changes

 All database changes must support both old and new code during deployment:

```
1. Add new column/table (backwards compatible)
2. Deploy new code (reads from new column, writes to both)
3. Deploy cleanup (removes old column)
4. Cleanup can rollback safely since new code uses new column
```

### Example: Adding New Field

```javascript
// Version 1.0 code - Only uses 'email'
const user = { email: 'user@example.com' };

// Migration: Add 'emailVerified' field
// DynamoDB: Add emailVerified column with default false

// Version 1.1 code (being deployed)
const user = {
  email: 'user@example.com',
  emailVerified: false  // New field
};

// If rollback happens, code still works because emailVerified has default

// Later: Version 1.2 removes old code path if email field exists
```

## Safety Checklist

Before deploying to production:

- [ ] Code reviewed and approved
- [ ] Tests passing (100% coverage for changes)
- [ ] Staging deployment verified
- [ ] Data backup created
- [ ] Rollback plan documented
- [ ] Monitoring configured
- [ ] Incident response plan ready
- [ ] Team notified
- [ ] Change log updated

## Post-Deployment Validation

```bash
#!/bin/bash

# 1. Check API responses
curl -X GET https://api.flowdesk.com/health

# 2. Verify database connections
aws dynamodb describe-table --table-name flowdesk-tenants

# 3. Test end-to-end flow
bash tests/e2e-test.sh

# 4. Monitor error rates
aws cloudwatch get-metric-statistics \
  --namespace AWS/Lambda \
  --metric-name Errors \
  --start-time $(date -u -d '30 minutes ago' +%Y-%m-%dT%H:%M:%SZ) \
  --end-time $(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --period 300 \
  --statistics Sum

# 5. Check logs for errors
aws logs filter-log-events \
  --log-group-name /aws/lambda/flowdesk-task-service-prod \
  --filter-pattern "ERROR"

echo "✓ Deployment validation complete"
```
