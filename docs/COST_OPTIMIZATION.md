# FlowDesk - Cost Optimization Guide

## Cost Breakdown

### Development (Current Monthly)

```
Service          | Cost  | Optimization
─────────────────┼───────┼──────────────
EC2 (if used)    | $0    | Using Lambda instead
RDS t3.micro     | $10   | Downsize to no DB (use DynamoDB only)
DynamoDB (OD)    | $40   | On-demand is cheapest for dev
S3               | $3    | Minimal storage
Data Transfer    | $5    | Internal only
CloudWatch Logs  | $5    | 7-day retention
NAT Gateway      | $0    | Disabled in dev
─────────────────┼───────┼──────────────
TOTAL            | $63   | ~$750/year
```

### Staging (Current Monthly)

```
Service          | Cost   | Optimization
─────────────────┼────────┼──────────────
RDS t3.small     | $35    | Right-size to t3.micro
DynamoDB (Prov)  | $150   | Use on-demand instead
ECS Fargate      | $200   | Use Spot instances
S3               | $10    | Implement lifecycle policies
Data Transfer    | $50    | Minimize cross-region
CloudWatch Logs  | $20    | 14-day retention
NAT Gateway      | $45    | Optimize data transfer
─────────────────┼────────┼──────────────
TOTAL            | $510   | ~$6100/year (save 40% = $2400/year)
```

### Production (Current Monthly)

```
Service          | Cost    | Optimization
─────────────────┼─────────┼──────────────
RDS r6g.xlarge   | $1200   | Use r6g.large instead
DynamoDB (Prov)  | $1000   | Buy annual commitment
Lambda           | $800    | Optimize function runtime
ECS Fargate      | $1500   | Use mix of On-Demand + Spot
S3               | $200    | Lifecycle → Glacier
Data Transfer    | $400    | CloudFront caching
CloudWatch Logs  | $100    | 90-day retention (GDPR)
NAT Gateway      | $90     | VPC endpoint for S3/DynamoDB
─────────────────┼─────────┼──────────────
TOTAL            | $5290   | ~$63,480/year (save 25% = $15,870/year)
```

## Optimization Strategies

### 1. DynamoDB Optimization

#### Option A: On-Demand (for unpredictable load)

```
Cost: $1.25 per 1M reads + $6.25 per 1M writes
Sweet spot: < 1M reads/day or < 200K writes/day
Example: 50M reads/month = $62.50
```

#### Option B: Provisioned (for predictable load)

```
Cost: $0.00013 per RCU-hour + $0.00065 per WCU-hour
Sweet spot: > 1M reads/day or > 200K writes/day
Example: 100 RCU, 100 WCU = $57/month

Annual commitment:
├── 1-year: 28% discount
├── 3-year: 40% discount
└── Example: $57 × 0.72 = $41/month
```

**Recommendation for Production:**
```
Use provisioned with annual commitment:
├── Baseline: 100 RCU / 100 WCU
├── Auto-scaling: +500% during peak hours
├── Cost: $41/month (with 1-year commitment)
└── Savings: 50% vs on-demand
```

### 2. RDS Optimization

#### Downsize Instance

```
Current: r6g.xlarge ($1200/month)
├── CPU: 4 cores
├── RAM: 32 GB
└── Connections: 6400

Optimized: r6g.large ($600/month)
├── CPU: 2 cores
├── RAM: 16 GB
└── Connections: 3200

Savings: $600/month = $7,200/year (50% reduction)

Use case: Works if connection pool < 1500
Risk: Need load testing to verify
```

#### Use Read Replicas

```
Cost:
├── Primary: r6g.xlarge ($1200/month)
├── Read Replica in same region: r6g.large ($600/month)
└── Total: $1800/month

Benefit:
├── Distribute read traffic
├── Enable failover to replica
├── Add second region for DR

When to use:
├── Read traffic > 5000 req/sec
├── Multiple regions needed
└── Can afford extra $600/month
```

#### Reserved Instances

```
On-Demand: $1200/month
├── 1-year reserved: $14,400/year
├── 3-year reserved: $10,800/year
└── Savings: 28-40%

Example purchase:
├── 1-year reserved r6g.xlarge: $864/month
├── On-demand overage: $300/month
└── Total: $1164/month (3% savings)
```

### 3. Lambda Optimization

#### Increase Memory → Faster CPU

```
Cost/duration:
├── 128 MB: $0.0000002083/ms × 1000ms = $0.0002083 (slow)
├── 512 MB: $0.0000008333/ms × 100ms = $0.00008333 (4x faster, 60% cheaper)
└── 1769 MB: $0.0000029167/ms × 50ms = $0.000145835 (8x faster, breaks even)

Recommendation:
├── Set memory to 1024 MB minimum
├── Measure actual duration
├── Optimize if > 200ms still
```

#### Provisioned Concurrency (for predictable load)

```
Cost:
├── Provisioned: $0.015/concurrent-execution-hour
├── Example: 100 concurrent × $0.015 × 730 = $1,095/month
└── Break-even: ~400 invocations/second

When to use:
├── API Gateway with predictable traffic
├── Scheduled jobs that need fast cold start
├── NOT for bursty traffic (use auto-scaling instead)
```

### 4. ECS Fargate Optimization

#### Use Spot Instances

```
Cost:
├── On-Demand: 1 vCPU × 4GB = $0.04288/hour
├── Spot (70% discount): $0.01286/hour
└── Monthly: $28 vs $98 (70% savings)

Risk:
├── Spot instances can be interrupted
├── 2-minute warning to migrate
├── Auto-scaling handles interruption

Strategy:
├── 70% on Spot (cheap)
├── 30% on On-Demand (stable)
└── Blue/Green deployment handles interruptions
```

#### Right-Size Task Resources

```
Current: 2 vCPU, 8GB RAM = $0.14352/hour
├── CPU: Only using 40% on average
├── Memory: Only using 60% on average

Optimized: 1 vCPU, 4GB RAM = $0.04288/hour
├── Monitor for 1 week
├── If performance OK, keep it
└── Savings: $71/month = $850/year
```

### 5. S3 Optimization

#### Lifecycle Policies

```
Policy:
├── Days 0-30: Standard ($0.023/GB)
├── Days 31-90: Standard-IA ($0.0125/GB)
├── Days 91+: Glacier ($0.004/GB)

Example: 100 GB files
├── Current: 100 × $0.023 = $2.30
├── Optimized (30d Standard): $0.69
├── Savings: $1.61/month = $19.32/year per 100GB
```

#### CloudFront Caching

```
Cost:
├── S3 bandwidth: $0.09/GB (expensive)
├── CloudFront: $0.085/GB (similar)
├── Benefit: Faster, global distribution

When to use:
├── Static assets (JS, CSS, images)
├── Frequently accessed files
├── Geographic distribution matters
```

### 6. Data Transfer Optimization

#### VPC Endpoints

```
Cost:
├── NAT Gateway: $0.045/hour = $32.40/month
├── Data transfer: $0.045/GB

VPC Endpoint:
├── Hourly: $0.01/hour = $7.20/month
├── Data: Free! (same AZ)

Savings: $25/month for typical usage = $300/year
```

#### CloudFront Regional Edge Cache

```
Bandwidth costs:
├── Direct from origin: $0.09/GB
├── Via CloudFront: $0.085/GB
└── Savings: $0.005/GB (marginal)

Real benefit:
├── Lower origin load
├── Faster user experience
├── Can reduce origin instance size
```

## Cost Monitoring

### CloudWatch Cost Dashboard

```bash
# Setup Cost Explorer queries
aws ce get-cost-and-usage \
  --time-period Start=2024-03-01,End=2024-03-31 \
  --granularity MONTHLY \
  --metrics BlendedCost \
  --group-by Type=DIMENSION,Key=SERVICE

# Results:
# Service          | Cost
# ─────────────────┼──────
# DynamoDB         | $1000
# RDS              | $1200
# Lambda           | $800
# ECS              | $1500
# S3               | $200
# Data Transfer    | $400
# CloudWatch       | $100
# Total            | $5290
```

### Alert on Spending

```bash
# Setup alert for cost overrun
aws budgets create-budget \
  --account-id 123456789 \
  --budget file://budget.json

# budget.json
{
  "BudgetName": "Monthly-AWS",
  "BudgetLimit": {
    "Amount": "5000",
    "Unit": "USD"
  },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}

# Notification
{
  "NotificationWithSubscribers": [{
    "Notification": {
      "NotificationType": "FORECASTED",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [{
      "SubscriptionType": "EMAIL",
      "Address": "ops@example.com"
    }]
  }]
}
```

## Cost Optimization Checklist

- [ ] Review DynamoDB billing mode (on-demand vs provisioned)
- [ ] Right-size RDS instance (measure CPU/memory usage)
- [ ] Enable RDS auto-scaling for read replicas
- [ ] Configure S3 lifecycle policies
- [ ] Enable CloudFront for static assets
- [ ] Setup VPC endpoints for AWS services
- [ ] Use ECS Spot instances (70% discount)
- [ ] Increase Lambda memory if CPU-bound (faster = cheaper)
- [ ] Buy Reserved Instances (1-3 year commitment)
- [ ] Setup cost monitoring dashboards
- [ ] Monthly cost review and optimization

## Estimated Annual Savings

```
Quick wins (Month 1):
├── S3 lifecycle policies: -$100/year
├── DynamoDB annual commitment: -$500/year
└── Subtotal: -$600/year (11% savings)

Medium effort (Month 2):
├── RDS downsize to large: -$7,200/year
├── VPC endpoints: -$300/year
└── Subtotal: -$7,500/year (12% savings)

Advanced (Month 3):
├── ECS Spot instances (70%): -$12,600/year
├── Lambda memory tuning: -$150/year
└── Subtotal: -$12,750/year (20% savings)

TOTAL POTENTIAL SAVINGS: -$20,850/year (33% reduction)
```
