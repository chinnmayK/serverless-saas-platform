# FlowDesk - Database Design

## DynamoDB Tables

### tenants Table

```
Primary Key:
├── Partition Key: tenant_id (String)

Attributes:
├── name (String)
├── plan (String): free|pro|enterprise
├── status (String): active|suspended|deleted
├── created_at (Number): epoch timestamp
├── updated_at (Number): epoch timestamp
├── settings (Map): JSON settings
├── owner_email (String)
├── features_enabled (List): list of enabled features
└── usage_limits (Map): per-feature limits

GSI1:
├── Partition Key: status
├── Sort Key: created_at
└── Use: List all active tenants

Sample Item:
{
  "tenant_id": "tenant_abc123",
  "name": "Acme Corp",
  "plan": "pro",
  "status": "active",
  "created_at": 1710752400,
  "updated_at": 1710752400,
  "owner_email": "admin@acme.com",
  "settings": {
    "timezone": "UTC",
    "language": "en"
  }
}
```

### users Table

```
Primary Key:
├── Partition Key: tenant_id (String)
├── Sort Key: user_id (String)

Attributes:
├── email (String)
├── role (String): admin|editor|member
├── status (String): active|invited|disabled
├── created_at (Number)
├── updated_at (Number)
├── last_login (Number)
├── invited_by (String): email
└── attributes (Map): custom attributes

GSI1:
├── Partition Key: tenant_id
├── Sort Key: email
└── Use: Find user by email

Sample Item:
{
  "tenant_id": "tenant_abc123",
  "user_id": "user_xyz789",
  "email": "dev@acme.com",
  "role": "editor",
  "status": "active",
  "created_at": 1710752400
}
```

### tasks Table

```
Primary Key:
├── Partition Key: tenant_id (String)
├── Sort Key: task_id (String)

Attributes:
├── title (String)
├── description (String)
├── status (String): open|in_progress|completed|cancelled
├── project_id (String)
├── assigned_to (String): user_id
├── created_by (String): user_id
├── created_at (Number)
├── updated_at (Number)
├── due_date (Number): epoch
├── priority (Number): 1-5
├── tags (List): string tags
└── attachments (List): file IDs

GSI1: By Created Date
├── Partition Key: tenant_id
├── Sort Key: created_at
└── Use: List tasks by creation date

GSI2: By Project
├── Partition Key: tenant_id
├── Sort Key: project_id
└── Use: Get all tasks for a project

GSI3: By Assigned User
├── Partition Key: tenant_id
├── Sort Key: assigned_to
└── Use: Get tasks assigned to user

Sample Item:
{
  "tenant_id": "tenant_abc123",
  "task_id": "task_001",
  "title": "Build API endpoint",
  "status": "in_progress",
  "project_id": "proj_123",
  "assigned_to": "user_xyz789",
  "created_at": 1710752400,
  "due_date": 1710838800
}
```

### files Table

```
Primary Key:
├── Partition Key: tenant_id (String)
├── Sort Key: file_id (String)

Attributes:
├── filename (String)
├── s3_key (String): tenant_id/project_id/file_id/filename
├── content_type (String): MIME type
├── size (Number): bytes
├── project_id (String)
├── uploaded_by (String): user_id
├── created_at (Number)
├── version (Number)
└── metadata (Map)

GSI1: By Project
├── Partition Key: tenant_id
├── Sort Key: project_id
└── Use: List files in project

GSI2: By Created Date
├── Partition Key: tenant_id
├── Sort Key: created_at
└── Use: List files by date

Sample Item:
{
  "tenant_id": "tenant_abc123",
  "file_id": "file_abc123",
  "filename": "proposal.pdf",
  "s3_key": "tenant_abc123/proj_123/file_abc123/proposal.pdf",
  "content_type": "application/pdf",
  "size": 1024000,
  "project_id": "proj_123",
  "uploaded_by": "user_xyz789",
  "created_at": 1710752400
}
```

### usage Table

```
Primary Key:
├── Partition Key: tenant_id (String)
├── Sort Key: period_api (String)
│   └── Format: "2024-03#create_task" or "2024-03-17#10#create_task"

Attributes:
├── count (Number): request count
├── last_updated (Number): timestamp
└── metadata (Map)

Sample Items:
{
  "tenant_id": "tenant_abc123",
  "period_api": "2024-03#create_task",
  "count": 234,
  "last_updated": 1710752400
}

{
  "tenant_id": "tenant_abc123",
  "period_api": "2024-03#list_tasks",
  "count": 1500,
  "last_updated": 1710752400
}
```

### subscriptions Table

```
Primary Key:
├── Partition Key: subscription_id (String)

Attributes:
├── tenant_id (String)
├── plan (String): free|pro|enterprise
├── status (String): active|cancelled|suspended
├── billing_cycle (String): monthly|annual
├── amount (Number): cents
├── created_at (Number)
├── renewal_date (Number)
├── payment_method (String)
└── auto_renew (Boolean)

GSI1: By Tenant
├── Partition Key: tenant_id
├── Sort Key: created_at
└── Use: Get subscription for tenant

Sample Item:
{
  "subscription_id": "sub_xyz789",
  "tenant_id": "tenant_abc123",
  "plan": "pro",
  "status": "active",
  "billing_cycle": "monthly",
  "amount": 9999,  // $99.99
  "created_at": 1710752400,
  "renewal_date": 1713431200
}
```

### features Table

```
Primary Key:
├── Partition Key: tenant_id (String)
├── Sort Key: feature_name (String)

Attributes:
├── enabled (Boolean)
├── config (Map): feature-specific configuration
└── enabled_at (Number)

Sample Items:
{
  "tenant_id": "tenant_abc123",
  "feature_name": "analytics_dashboard",
  "enabled": true,
  "config": {},
  "enabled_at": 1710752400
}

{
  "tenant_id": "tenant_abc123",
  "feature_name": "webhooks",
  "enabled": true,
  "config": {
    "max_webhooks": 100
  },
  "enabled_at": 1710752400
}
```

## Query Patterns

### Get Task by ID
```javascript
const result = await dynamodb.query({
  TableName: 'tasks',
  KeyConditionExpression: 'tenant_id = :tid AND task_id = :taskId',
  ExpressionAttributeValues: {
    ':tid': tenantId,
    ':taskId': taskId
  }
});
```

### List Tasks for Tenant
```javascript
const result = await dynamodb.query({
  TableName: 'tasks',
  KeyConditionExpression: 'tenant_id = :tid',
  ExpressionAttributeValues: {
    ':tid': tenantId
  },
  Limit: 50
});
```

### List Tasks for Project
```javascript
const result = await dynamodb.query({
  TableName: 'tasks',
  IndexName: 'project_id-index',
  KeyConditionExpression: 'tenant_id = :tid AND project_id = :projId',
  ExpressionAttributeValues: {
    ':tid': tenantId,
    ':projId': projectId
  }
});
```

### Find User by Email
```javascript
const result = await dynamodb.query({
  TableName: 'users',
  IndexName: 'email-index',
  KeyConditionExpression: 'tenant_id = :tid AND email = :email',
  ExpressionAttributeValues: {
    ':tid': tenantId,
    ':email': email
  }
});
```

## Capacity Planning

### On-Demand Billing (Development)
```
Cost = (0.25 / 1M) × read_units + (1.25 / 1M) × write_units
Example: 1M reads + 100K writes = $0.25 + $0.125 = $0.375
```

### Provisioned Capacity (Production)
```
RCU Cost = 0.00013 × hours × RCU count
WCU Cost = 0.00065 × hours × WCU count

Example for 100 RCU, 100 WCU, 730 hours:
RCU: 0.00013 × 730 × 100 = $9.49
WCU: 0.00065 × 730 × 100 = $47.45
Total: ~$57/month per table
```

## TTL for Automatic Cleanup

```
invitations Table:
├── Expires after 7 days if not accepted
├── TTL Attribute: ttl
├── Value: created_at + 604800 (7 days in seconds)

sessions Table:
├── Expires after 24 hours
├── TTL Attribute: ttl
├── Value: created_at + 86400
```

## Backup Strategy

### Point-in-Time Recovery
```bash
# Enabled on all production tables
# Keeps 35 days of backups
# Can restore to any point in time
```

### On-Demand Backups
```bash
# Before major changes
aws dynamodb create-backup \
  --table-name flowdesk-tasks \
  --backup-name "pre-migration-backup"
```
