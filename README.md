# FlowDesk

**Modern, Serverless, Multi-Tenant SaaS for Project Management & Team Collaboration**

FlowDesk is a high-performance collaboration platform built on a cloud-native, serverless architecture. It offers seamless project management, secure file sharing, and powerful extensibility via a plugin system, all while ensuring strict data isolation for every tenant.

## 🏗️ High-Level Architecture

FlowDesk follows a strict separation between the **Control Plane** (platform management) and the **Data Plane** (tenant workloads).

```mermaid
graph TD
    User((User)) --> FE[Frontend - React/Next.js]
    FE --> CP[Control Plane API - API Gateway]
    FE --> DP[Data Plane API - ALB/ECS]
    
    CP --> CPS[Control Plane Services - Lambda]
    CPS --> TenantsDB[(Tenants DynamoDB)]
    CPS --> Billing[Billing Service]
    
    DP --> DPS[Data Plane Services - ECS Fargate]
    DPS --> TasksDB[(Tasks DynamoDB)]
    DPS --> S3[Tenant-Isolated S3]
    DPS --> Users[(Users/Roles)]
    
    subgraph Shared Infrastructure
        Cognito((Cognito Auth))
        EventBridge((EventBridge))
        Kinesis((Analytics Streaming))
        KMS((KMS Encryption))
    end
```

### Tech Stack
- **Frontend**: React / Next.js
- **Compute**: AWS Lambda (Control Plane), ECS Fargate (Data Plane)
- **Database**: DynamoDB (Multi-table design)
- **Storage**: Amazon S3 (Isolated prefixes)
- **Auth**: Amazon Cognito (JWT-based)
- **Messaging**: EventBridge & Kinesis
- **Infrastructure**: Terraform

---

## ✨ Key Features

- **🛡️ Strict Tenant Isolation**: Data is isolated at the database, storage, and API layers using `tenant_id` partitioning.
- **✅ Task & Project Management**: Robust CRUD operations, filtering, sorting, and pagination for high-scale task tracking.
- **📁 Secure File Sharing**: S3-backed storage with tenant-scoped prefixes and pre-signed URL access.
- **🧩 Extensible Plugin System**: Execute custom logic via sandboxed plugins triggered by platform hooks.
- **🔗 Webhook Integrations**: Real-time event notifications for task updates, file uploads, and user actions.
- **📊 Advanced Analytics**: Usage metering and real-time business metrics aggregation.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.17.1+
- Docker & Docker Compose
- AWS CLI (configured)
- Terraform 1.0+

### Quick Local Start
1. Clone the repository and enter the directory.
2. Copy the environment variables: `cp .env.example .env.local`
3. Run the automated setup: `bash setup.sh`
4. Access the API at `localhost:3010`.

*For detailed cloud deployment steps, see [SETUP.md](docs/SETUP.md).*

---

## 🔐 Core Concepts

### Tenant Isolation Strategy
Every database table uses `tenant_id` as the **Partition Key**. This design makes cross-tenant data leakage impossible at the query level.
*   **API Level**: Middleware extracts `tenant_id` from trusted Cognito JWT claims.
*   **S3 Level**: Path prefixing ensures users only access `s3://bucket/tenant_id/*`.

### API Usage
All requests require a JWT token and (for data plane operations) a tenant ID header.

```bash
curl -X POST https://api.flowdesk.com/tasks \
  -H "Authorization: Bearer <JWT_TOKEN>" \
  -H "x-tenant-id: tenant_abc123" \
  -d '{"title": "Implement authentication", "projectId": "p_001"}'
```

---

## 🛠️ Development & Operations

- **CI/CD**: Fully automated pipeline via GitHub Actions, AWS CodePipeline, and Blue/Green deployments on ECS.
- **Monitoring**: Comprehensive observability using CloudWatch Logs (JSON format), Alarms, and X-Ray distributed tracing.
- **Scaling**: Auto-scaling ECS tasks and DynamoDB (On-Demand for Dev, Provisioned for Prod).
- **Cost**: Optimized infrastructure using VPC Endpoints, S3 Lifecycle policies, and ECS Spot instances.

---

## 📑 Documentation Index

The `docs/` directory contains detailed guides for every aspect of the platform:

| File | Description |
| :--- | :--- |
| [API.md](docs/API.md) | Comprehensive API reference for Control and Data planes. |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Deep dive into system components and data flow. |
| [DATABASE.md](docs/DATABASE.md) | DynamoDB schema design, GSIs, and query patterns. |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | CI/CD pipelines and Blue/Green deployment procedures. |
| [SECURITY.md](docs/SECURITY.md) | Authentication, RBAC, and encryption standards. |
| [TENANT-ISOLATION.md](docs/TENANT-ISOLATION.md) | Technical implementation of multi-tenant security. |
| [SETUP.md](docs/SETUP.md) | Step-by-step local and AWS cloud environment setup. |
| [MONITORING.md](docs/MONITORING.md) | Observability, metrics, alarms, and dashboards. |
| [COST_OPTIMIZATION.md](docs/COST_OPTIMIZATION.md) | Strategies for reducing AWS spend. |
| [TESTING.md](docs/TESTING.md) | Strategy for unit, integration, and load testing. |
| [PLUGIN_DEVELOPMENT.md](docs/PLUGIN_DEVELOPMENT.md) | Guide for creating and registering custom plugins. |
| [WEBHOOK_GUIDE.md](docs/WEBHOOK_GUIDE.md) | Webhook events, payloads, and signing verification. |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) | Solutions for common setup and runtime issues. |
| [SCALING.md](docs/SCALING.md) | Capacity planning and auto-scaling configurations. |
| [MIGRATION.md](docs/MIGRATION.md) | Data migration procedures and rollback plans. |
| [PHASES.md](docs/PHASES.md) | Detailed implementation roadmap from scratch. |
| [IMPLEMENTATION_CHECKLIST.md](docs/IMPLEMENTATION_CHECKLIST.md) | Comprehensive production-readiness tracker. |

---

## ⚖️ License
[Insert License Information Here]
