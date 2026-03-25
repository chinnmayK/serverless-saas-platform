# FlowDesk - Scaling Guide

## Capacity Planning

### Development Environment
- DynamoDB: On-demand billing (autoscale)
- ECS: 1-2 tasks
- RDS: t3.micro (1 GB RAM)
- Cost: ~$250/month

### Staging Environment
- DynamoDB: Provisioned 25 RCU/25 WCU
- ECS: 2 tasks
- RDS: t3.small (2 GB RAM)
- Cost: ~$600/month

### Production Environment
- DynamoDB: Provisioned 100+ RCU/100+ WCU
- ECS: 3-20 tasks (auto-scaling)
- RDS: r6g.xlarge (32 GB RAM) multi-AZ
- Cost: ~$2500-5000/month

## DynamoDB Scaling

### On-Demand (for dev)
- Automatically scales
- Charged per request
- Good for unpredictable load
- Cost: $1.25 per million reads, $6.25 per million writes

### Provisioned (for production)
- Set fixed capacity
- Cheaper for predictable high load
- Requires capacity planning
- Cost: $0.00013 per read unit, $0.00065 per write unit

### Scaling Limits

```
Tasks Table (heavy write table)
├── Peak writes: 1000/sec → Need 1000 WCU
├── Peak reads: 5000/sec → Need 5000 RCU
└── Auto-scaling: Up 5 min, Down 15 min

Users Table (light write table)
├── Peak writes: 100/sec → Need 100 WCU
├── Peak reads: 1000/sec → Need 1000 RCU
└── Auto-scaling: Up 5 min, Down 15 min

Files Table (heavy read table)
├── Peak writes: 200/sec → Need 200 WCU
├── Peak reads: 10000/sec → Need 10000 RCU
└── Auto-scaling: Up 5 min, Down 15 min
```

## ECS Scaling

### Target Tracking Scaling

```
Scale Based On:
├── CPU Utilization: Scale when avg > 70%
├── Memory Utilization: Scale when avg > 80%
└── Request Count per Target: Scale when > 1000 req/min

Example Config:
├── Min Tasks: 3
├── Max Tasks: 20
├── Target CPU: 70%
└── Scale-down cooldown: 5 minutes
```

### Manual Scaling

```bash
# Set desired count to 5 tasks
aws ecs update-service \
  --cluster flowdesk-prod \
  --service flowdesk-task-service-prod \
  --desired-count 5
```

## Database Connection Pooling

### RDS Max Connections
- Default: max_connections = 100 × (RAM GB) / 4
- t3.micro (1 GB): ~25 connections
- r6g.xlarge (256 GB): ~6400 connections

### Connection Pool Configuration

```javascript
// pg pool (PostgreSQL)
const pool = new Pool({
  max: 20,              // Max connections in pool
  idleTimeoutMillis: 30000,  // Close idle after 30s
  connectionTimeoutMillis: 2000
});

// DynamoDB (no connection pooling)
// Built-in connection reuse via SDK
```

## Lambda Scaling

### Concurrent Executions

```
Soft limit: 1000 concurrent
Hard limit: 10000 concurrent (can request increase)

For heavy workload:
├── Set reserved concurrency: 500
├── Allocate 500 out of 1000
├── Prevents throttling
└── Cost: $0.015 per provisioned concurrency
```

### Configuration

```bash
aws lambda put-function-concurrency \
  --function-name flowdesk-billing-service-prod \
  --reserved-concurrent-executions 500
```

## CloudFront Caching

### Cache Optimization
- Static assets: 1 year TTL
- API responses: 1 minute TTL
- HTML: 5 minute TTL

### Regional Edge Caches
- 13 CloudFront edge locations
- 210 cache endpoints
- 99.99% availability

## Auto-Scaling Policies

### Metrics for Scaling

```
CPU-based:
├── Target: 70% average CPU
├── Scale up threshold: 75% for 2 minutes
└── Scale down threshold: 40% for 5 minutes

Request-based:
├── Target: 1000 requests/minute per task
├── Scale up: > 1200 req/min
└── Scale down: < 800 req/min

Memory-based:
├── Target: 80% average memory
├── Scale up: > 85%
└── Scale down: < 50%
```

## Cost Optimization

### Reserved Capacity
- RDS: 35% savings vs on-demand
- ECS Spot: 70% savings vs on-demand
- DynamoDB: 28% savings with annual commitment

### Right-sizing
```
Current: t3.large RDS → $200/month
Optimized: t3.small RDS → $80/month
Savings: $120/month = $1440/year
```

### Data Lifecycle
```
S3:
├── Current (0-30 days): Standard ($0.023/GB)
├── Recent (30-90 days): Standard-IA ($0.0125/GB)
├── Archive (90+ days): Glacier ($0.004/GB)
└── Example: 1TB files → $23 → $12.50 → $4/month
```

## Load Testing

### Load Test Configuration

```bash
# Using k6
import http from 'k3/http';
import { check, sleep } from 'k6';

export let options = {
  vus: 100,      // 100 virtual users
  duration: '5m' // 5 minutes
};

export default function() {
  let res = http.get('https://api.flowdesk.com/tasks');
  check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500
  });
  sleep(1);
}
```

### Load Test Results

```
Results:
├── 100 VUs × 60 sec = 6000 requests/min
├── Response time: avg 150ms, p95 350ms
├── Error rate: 0%
├── Throughput: 100 req/sec sustained
└── Conclusion: Can handle 3x current load
```

## Monitoring Scaling Events

```bash
# Watch auto-scaling activity
aws autoscaling describe-scaling-activities \
  --auto-scaling-group-name flowdesk-ecs-asg-prod \
  --max-records 20

# Typical output:
# Activity: Launched 2 instances
# Cause: Target Tracking Scaling policy ECSTargetTrackingScalingPolicy evaluating metric
# Time: 2024-03-17 10:30 UTC
```

## Disaster Recovery Scaling

### Failover to DR Region

```bash
# If us-east-1 goes down, failover to us-west-2

# 1. Promote read replica to primary
aws rds promote-read-replica \
  --db-instance-identifier flowdesk-db-prod-us-west-2

# 2. Update Route 53 DNS
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123 \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "api.flowdesk.com",
        "Type": "A",
        "AliasTarget": {
          "DNSName": "us-west-2-alb.elb.amazonaws.com"
        }
      }
    }]
  }'

# 3. Scale up US-West-2 ECS cluster
aws autoscaling set-desired-capacity \
  --auto-scaling-group-name flowdesk-ecs-us-west-2 \
  --desired-capacity 20
```
