# FlowDesk - Monitoring & Observability

## Metrics

### Application Metrics

```
CloudWatch Namespaces:
├── AWS/Lambda
│   ├── Duration (avg, max, p99)
│   ├── Errors (count, rate)
│   ├── Throttles (count)
│   └── Invocations (count)
├── AWS/DynamoDB
│   ├── ConsumedReadCapacityUnits
│   ├── ConsumedWriteCapacityUnits
│   ├── UserErrors
│   └── SystemErrors
└── Custom/FlowDesk
    ├── TenantCreations (per hour)
    ├── TaskCreations (per hour)
    ├── FileUploads (per hour)
    └── ActiveUsers (gauge)
```

### Business Metrics

```
Dashboards:
├── Revenue
│   ├── MRR (Monthly Recurring Revenue)
│   ├── ARPU (Average Revenue Per User)
│   └── Churn Rate
├── Usage
│   ├── Active Tenants (daily)
│   ├── Active Users (daily)
│   ├── Tasks Created (daily)
│   └── Files Uploaded (daily)
└── Performance
    ├── API Latency (p50, p95, p99)
    ├── Error Rate (%)
    ├── Success Rate (%)
    └── Availability (%)
```

## Logging

### CloudWatch Logs

```
Log Groups:
├── /aws/lambda/flowdesk-task-service-prod
├── /aws/lambda/flowdesk-file-service-prod
├── /aws/lambda/flowdesk-user-service-prod
├── /aws/ecs/flowdesk-task-service-prod
└── /aws/ecs/flowdesk-file-service-prod

Log Format (JSON):
{
  "timestamp": "2024-03-17T10:30:00Z",
  "level": "INFO",
  "service": "task-service",
  "tenantId": "tenant_abc123",
  "userId": "user_xyz",
  "requestId": "req_123",
  "action": "create_task",
  "duration_ms": 145,
  "message": "Task created successfully"
}
```

### Log Queries

```
# Find errors for tenant
fields @timestamp, @message
| filter tenantId = "tenant_abc123"
| filter level = "ERROR"
| stats count() by @message

# Find slow requests
fields @timestamp, @message, duration_ms
| filter duration_ms > 1000
| stats avg(duration_ms), max(duration_ms), pct(duration_ms, 99)

# Find failed requests
fields @timestamp, service, requestId, error
| filter status = "error"
| stats count() by service
```

## Alarms

### Critical Alarms

```
Lambda Error Rate
├── Metric: Errors / Invocations
├── Threshold: > 5%
├── Duration: 2 minutes
└── Action: Page on-call engineer

API Latency (p99)
├── Metric: Duration
├── Threshold: > 5000ms
├── Duration: 5 minutes
└── Action: Page on-call engineer

Database Errors
├── Metric: SystemErrors
├── Threshold: > 0
├── Duration: 1 minute
└── Action: Page on-call engineer
```

### Warning Alarms

```
DynamoDB Throttling
├── Metric: ConsumedCapacityUnits > Provisioned
├── Threshold: > 80%
├── Duration: 5 minutes
└── Action: Send Slack notification

High Memory Usage
├── Metric: ECS task memory
├── Threshold: > 85%
├── Duration: 5 minutes
└── Action: Send Slack notification

Database Connection Pool
├── Metric: Active connections
├── Threshold: > 80 of 100
├── Duration: 5 minutes
└── Action: Send Slack notification
```

## Tracing

### X-Ray Integration

```
Service Map:
Frontend
  ↓
API Gateway
  ↓
Lambda (Task Service)
  ├─ DynamoDB (tasks table)
  ├─ S3 (pre-signed URL)
  └─ EventBridge (emit event)

Trace Details:
├── Request ID
├── Service latencies
├── Database queries
├── External API calls
└── Error tracking
```

### Sample Trace

```
Request: Create Task
├── Lambda invoked (100ms)
│   ├── Extract tenant context (5ms)
│   ├── Validate input (10ms)
│   ├── DynamoDB PutItem (40ms)
│   ├── Emit event to EventBridge (20ms)
│   └── Return response (25ms)
└── Total: 100ms
```

## Dashboards

### Operations Dashboard

```
Metrics:
├── Lambda Error Rate (real-time)
├── API Latency p99 (real-time)
├── DynamoDB Throttles (real-time)
├── ECS Task Health (real-time)
├── Database CPU (real-time)
└── Network Throughput (real-time)
```

### Business Dashboard

```
Metrics:
├── Daily Active Tenants
├── Daily Active Users
├── Revenue (daily)
├── Churn Rate (monthly)
├── New Tenants (daily)
└── Feature Adoption (%)
```

### Cost Dashboard

```
Metrics:
├── AWS Spend (daily)
├── Spend by Service:
│   ├── Lambda
│   ├── DynamoDB
│   ├── S3
│   ├── RDS
│   └── Data Transfer
├── Cost per Tenant
└── Cost Trend (weekly)
```

## Health Checks

### Synthetic Monitoring

```
Endpoint: /health
Response Time: < 100ms
Status Code: 200
Response Body:
{
  "status": "healthy",
  "service": "task-service",
  "timestamp": "2024-03-17T10:30:00Z"
}
```

### Canary Tests

```bash
# Test critical path every 5 minutes
1. Create task (should return 201)
2. List tasks (should return 200, count >= 1)
3. Update task (should return 200)
4. Delete task (should return 204)

If any fail → Trigger alarm
```

## Observability Best Practices

```
Logging:
├── Log all requests/responses
├── Include request ID (for tracing)
├── Include tenant ID (for tenant-specific queries)
├── Use structured JSON format
└── Never log passwords/secrets

Metrics:
├── Instrument every critical path
├── Use consistent metric names
├── Tag metrics with tenant/service
├── Alert on meaningful thresholds
└── Review metrics weekly

Tracing:
├── Use X-Ray for distributed tracing
├── Create segments for services
├── Annotate with tenant/user context
├── Sample traces (10% in production)
└── Query traces for debugging
```

## Troubleshooting with Observability

### High API Latency

```
1. Check CloudWatch Logs
   → Look for slow requests (duration_ms > 1000)
2. Check X-Ray Traces
   → Identify which service is slow
3. Check DynamoDB Metrics
   → Check consumed capacity vs provisioned
4. Check RDS Metrics
   → Check CPU, connections, queries/sec
5. Scale accordingly
   → Increase DynamoDB capacity
   → Increase RDS instance size
   → Increase Lambda memory
```

### High Error Rate

```
1. Check CloudWatch Logs
   → Filter for ERROR level
   → Group by error message
2. Check CloudTrail
   → Look for permission changes
   → Look for resource deletions
3. Check X-Ray Traces
   → See failed request details
4. Check DynamoDB
   → Look for throttling (DynamoDB errors)
5. Respond
   → Fix code if bug
   → Increase capacity if throttling
   → Restore from backup if data issue
```
