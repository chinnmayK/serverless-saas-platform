# FlowDesk - System Architecture

## Overview

FlowDesk is a serverless multi-tenant SaaS platform for team collaboration, project management, and file sharing. The architecture separates concerns into control plane (tenant management) and data plane (customer data), with strict tenant isolation at every layer.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                             │
│                   (React/Next.js)                           │
└────────────────────────────┬────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    │                 │
        ┌───────────▼──────────┐  ┌──▼───────────────┐
        │   Control Plane API  │  │  Data Plane API  │
        │   (API Gateway)      │  │  (ALB/ECS)       │
        └───────────┬──────────┘  └──┬───────────────┘
                    │                 │
        ┌───────────▼──────────┐  ┌──▼───────────────┐
        │ Control Plane        │  │ Data Plane       │
        │ Services (Lambda)    │  │ Services (ECS)   │
        │ - Tenant Mgmt        │  │ - Tasks          │
        │ - Billing            │  │ - Files          │
        │ - Features           │  │ - Users          │
        │ - Plugins            │  │ - Analytics      │
        └───────────┬──────────┘  └──┬───────────────┘
                    │                 │
        ┌───────────▼─────────────────▼──────────┐
        │         Shared Infrastructure         │
        │  - DynamoDB (multi-table)             │
        │  - S3 (tenant-isolated buckets)       │
        │  - Cognito (authentication)           │
        │  - EventBridge (async events)         │
        │  - Kinesis (analytics streaming)      │
        │  - Step Functions (workflows)         │
        │  - KMS (encryption)                   │
        │  - CloudWatch (monitoring)            │
        └────────────────────────────────────────┘
```

## Control Plane (Management Layer)

The control plane handles tenant lifecycle, billing, configuration, and platform management.

### Services

#### Tenant Service
- Tenant registration and provisioning
- Tenant configuration management
- Tenant deprovisioning
- Workspace creation
- Environment setup

**Technology:**
- Lambda functions
- DynamoDB (tenants table)
- Cognito integration
- Step Functions for provisioning workflows

#### Billing Service
- Usage metering
- Invoice generation
- Subscription management
- Payment processing
- Usage-based billing

**Technology:**
- Lambda functions
- DynamoDB (subscriptions, usage tables)
- EventBridge for scheduled jobs
- Stripe/Razorpay integration

#### Feature Service
- Feature flag management
- Plan-based features
- Tenant feature assignments
- A/B testing support

**Technology:**
- Lambda functions
- DynamoDB (features table)
- In-memory caching

#### Plugin Service
- Plugin registration
- Plugin execution
- Plugin dependency management
- Built-in integrations (Slack, GitHub, Email)

**Technology:**
- Lambda functions
- DynamoDB (plugins table)
- Sandboxed execution environment

#### Provisioning Service
- Infrastructure provisioning
- Resource allocation
- Quota management
- Scale-up/down workflows

**Technology:**
- Lambda functions
- Step Functions
- Terraform (for dynamic provisioning)

#### User Service
- User management
- Role-based access control
- User lifecycle management
- Authentication coordination

**Technology:**
- Lambda functions
- Cognito User Pools
- DynamoDB (users table)

### Data Model

```
Tenants Table
├── tenant_id (PK)
├── name
├── plan (free/pro/enterprise)
├── status (active/suspended/deleted)
├── created_at
├── settings (JSON)
└── usage_limits

Subscriptions Table
├── subscription_id (PK)
├── tenant_id (GSI)
├── plan
├── billing_cycle
├── amount
├── status
└── renewal_date

Features Table
├── tenant_id (PK)
├── feature_name (SK)
├── enabled (BOOL)
├── config (JSON)
└── enabled_at
```

## Data Plane (Customer Data Layer)

The data plane handles customer-facing operations with strict tenant isolation.

### Services

#### Task Service
- Create, read, update, delete tasks
- Task status management
- Task assignment and notifications
- Task filtering and search
- Subtasks and dependencies

**Technology:**
- ECS Fargate containers
- DynamoDB (tasks table)
- Express.js HTTP server
- Application Load Balancer

#### File Service
- File upload/download
- File metadata management
- Pre-signed URLs for direct S3 access
- File sharing and permissions
- Virus scanning integration

**Technology:**
- ECS Fargate containers
- S3 (with tenant-isolation prefixes)
- DynamoDB (files metadata table)
- Express.js HTTP server

#### User Service
- Tenant member management
- User invitations
- Permission management
- User role assignment
- Activity tracking

**Technology:**
- ECS Fargate containers
- DynamoDB (users table)
- Cognito User Pool management
- Express.js HTTP server

#### Analytics Service
- Usage metrics aggregation
- Custom report generation
- Tenant analytics dashboard
- Feature usage tracking
- Performance metrics

**Technology:**
- ECS Fargate containers
- DynamoDB (usage table)
- Kinesis (real-time streaming)
- CloudWatch (metrics storage)
- Express.js HTTP server

### Data Model

```
Tasks Table
├── tenant_id (PK)
├── task_id (SK)
├── title
├── description
├── status
├── assigned_to
├── project_id
├── created_by
├── created_at
├── updated_at
└── due_date

Files Table
├── tenant_id (PK)
├── file_id (SK)
├── filename
├── s3_key
├── content_type
├── size
├── uploaded_by
├── created_at
└── mime_type

Users Table
├── tenant_id (PK)
├── user_id (SK)
├── email
├── role
├── status
├── invited_by
└── created_at

Usage Table
├── tenant_id (PK)
├── period_api (SK)
│   └── Format: "2024-01#create_task"
├── count
└── last_updated_at
```

## Authentication & Authorization

### Flow

1. **User Login** → Cognito User Pool
2. **JWT Token** → Contains custom claims (tenant_id, role)
3. **Pre-Token Lambda** → Enriches JWT with tenant context
4. **API Request** → Token validated by API Gateway
5. **Tenant Context** → Extracted in middleware
6. **Data Access** → Filtered by tenant_id at database layer

### Tenant Context Propagation

```
Request Headers
├── Authorization: Bearer <JWT>
├── x-tenant-id (derived from JWT)
└── x-user-id (derived from JWT)
            │
            ▼
    tenantMiddleware.js
    ├── Validates JWT
    ├── Extracts tenant_id
    ├── Verifies tenant exists
    └── Injects context
            │
            ▼
    Service Code
    ├── Uses context.tenantId
    └── Filters all queries by tenant
```

## Tenant Isolation Strategy

### Database Level
- Every table has `tenant_id` as partition key or included in composite key
- All queries must include `tenant_id` condition
- Global Secondary Indexes filtered by tenant
- Cross-tenant queries impossible by design

### API Level
- JWT claims include `custom:tenant_id`
- Middleware validates tenant context
- All routes protected by tenant check
- Request rejected if no valid tenant

### S3 Level
- Files stored under `s3://bucket/tenant_id/...`
- Bucket policies restrict access by tenant prefix
- Pre-signed URLs scoped to tenant prefix
- Cross-tenant S3 key access prevented

### Application Level
- All service code receives tenant context
- Every database operation includes tenant filter
- No queries without tenant filter allowed
- Testing validates cross-tenant isolation

## Event Flow

### Async Workflows

```
User Action (e.g., Create Task)
        │
        ▼
    HTTP Request
        │
        ▼
    Lambda Function
        │
        ├─► DynamoDB (synchronous)
        │
        ├─► EventBridge (async)
        │       │
        │       ├─► Send Notifications
        │       ├─► Update Analytics
        │       ├─► Trigger Webhooks
        │       └─► Send Emails
        │
        └─► Return Response to Client
```

### Example: Task Creation Workflow

1. User submits task creation request
2. Task Service validates input
3. Task stored in DynamoDB
4. Event published to EventBridge
5. Notification service triggered
6. Analytics updated asynchronously
7. Webhooks fired if configured
8. Response returned immediately

## Scaling Architecture

### Vertical Scaling
- DynamoDB on-demand billing (auto-scales)
- ECS auto-scaling based on CPU/memory
- Lambda auto-scaling (concurrent executions)
- RDS read replicas for high read throughput

### Horizontal Scaling
- Multi-region deployment (active-active)
- Database replication across regions
- CloudFront global content distribution
- ALB across multiple AZs

### Rate Limiting
- DynamoDB-backed rate limiter
- Per-tenant quotas
- Per-endpoint limits
- Backoff and retry logic

## Monitoring & Observability

### Metrics
- CloudWatch custom metrics
- Lambda execution metrics
- DynamoDB read/write units
- ECS task health
- API latency and errors

### Logging
- CloudWatch Logs for all services
- Structured JSON logging
- Log aggregation and searching
- X-Ray distributed tracing

### Alerting
- CloudWatch alarms
- SNS notifications
- Automatic incident response
- On-call integration (PagerDuty)

## Deployment Architecture

### Environments

#### Development
- Single region, minimal HA
- Cost-optimized instances
- On-demand DynamoDB
- Relaxed configurations

#### Staging
- Production-like setup
- Small instances
- Provisioned DynamoDB
- Full integration testing

#### Production
- Multi-region setup
- Large instances
- Provisioned DynamoDB
- Maximum HA and DR

### Deployment Pipeline

```
Git Push (main branch)
    │
    ▼
GitHub Actions
    │
    ├─► Lint & Test
    ├─► Build Docker Images
    ├─► Push to ECR
    │
    ▼
CodePipeline
    │
    ├─► Source (GitHub)
    ├─► Build (CodeBuild)
    │   └─► Docker build, test, push
    │
    ├─► Deploy (CodeDeploy)
    │   ├─► Blue/Green deployment
    │   ├─► Health checks
    │   └─► Auto-rollback on failure
    │
    ▼
Production (ECS Fargate)
    └─► Automatic scaling based on metrics
```

## Security Architecture

### Encryption
- **In Transit:** TLS 1.2+ for all traffic
- **At Rest:** 
  - DynamoDB: KMS encryption
  - S3: KMS encryption
  - RDS: AWS-managed encryption
  - Secrets: Secrets Manager

### Authentication
- Cognito User Pools (password-based)
- Multi-factor authentication (optional)
- Social login (Google, GitHub, etc.)
- API key management for integrations

### Authorization
- Role-based access control (RBAC)
- Tenant-scoped permissions
- Feature-based entitlements
- Time-limited access tokens

### Network Security
- VPC with public/private subnets
- NAT Gateway for egress filtering
- VPC endpoints for AWS services
- Security groups with least-privilege rules

## Disaster Recovery

### RTO (Recovery Time Objective): 15 minutes
### RPO (Recovery Point Objective): 5 minutes

### Strategy
- Multi-region active-active setup
- DynamoDB global tables
- S3 cross-region replication
- Automated backups to separate region
- Regular DR drills

## Cost Optimization

### Key Cost Drivers
- DynamoDB provisioned capacity
- ECS Fargate tasks
- NAT Gateway usage
- Data transfer costs

### Optimization Strategies
- On-demand DynamoDB for dev
- Reserved capacity for production
- Spot instances for batch jobs
- Data lifecycle policies (S3 Glacier)
- CloudFront caching

## Compliance & Privacy

### Standards
- GDPR compliance
- SOC 2 Type II
- HIPAA ready
- ISO 27001 alignment

### Features
- Data encryption at rest and in transit
- Audit logging of all actions
- Right to be forgotten implementation
- Data residency options
- Consent management

---

**For detailed implementations of each component, see:**
- `docs/DATABASE.md` - DynamoDB schema details
- `docs/SECURITY.md` - Security implementation
- `docs/DEPLOYMENT.md` - Deployment procedures
- `docs/MONITORING.md` - Observability setup
