# FlowDesk - Tenant Isolation Strategy

## Overview

Tenant isolation is the foundation of the multi-tenant architecture. Every layer enforces isolation to prevent data leakage.

## Database Layer Isolation

### Design Pattern: Tenant Partition Key

Every table has `tenant_id` as the partition key:

```
Tasks Table:
├── Partition Key: tenant_id
├── Sort Key: task_id
└── GSI: Created Date (partition: tenant_id)

Example Query (CORRECT):
SELECT * FROM tasks 
WHERE tenant_id = 'tenant_abc' 
AND task_id = 'task_123'

Example Query (WRONG - Would Fail):
SELECT * FROM tasks 
WHERE task_id = 'task_123'
-- This would fail because tenant_id is required
```

### Query Patterns

All queries must filter by `tenant_id`:

```javascript
// CORRECT - Includes tenant filter
const result = await dynamodb.query({
  TableName: 'tasks',
  KeyConditionExpression: 'tenant_id = :tid AND task_id = :taskId',
  ExpressionAttributeValues: {
    ':tid': tenantId,      // From context
    ':taskId': taskId
  }
});

// WRONG - Missing tenant filter
const result = await dynamodb.scan({
  TableName: 'tasks',
  FilterExpression: 'task_id = :taskId'  // ❌ Would scan all tasks!
});
```

### Global Secondary Index (GSI) Filtering

GSIs also partition by tenant:

```
Files Table:
├── Partition Key: tenant_id
├── Sort Key: file_id
└── GSI: Created Date
    ├── Partition Key: tenant_id
    ├── Sort Key: created_at

Query on GSI (CORRECT):
SELECT * FROM files
WHERE tenant_id = 'tenant_abc'
AND created_at > '2024-01-01'
```

### DynamoDB Table Schema

```javascript
// tenants table
{
  tenant_id: String (PK),
  name: String,
  plan: String,
  status: String
}

// users table
{
  tenant_id: String (PK),
  user_id: String (SK),
  email: String,
  role: String
}

// tasks table
{
  tenant_id: String (PK),
  task_id: String (SK),
  title: String,
  // ... other fields
  
  // GSIs:
  GSI1: {
    PK: tenant_id,
    SK: created_at
  }
}

// files table
{
  tenant_id: String (PK),
  file_id: String (SK),
  s3_key: String,
  // ... other fields
  
  GSI1: {
    PK: tenant_id,
    SK: project_id
  }
}
```

## API Layer Isolation

### Request Flow

```
Request with JWT
  │
  ├─► Extract token
  │
  ├─► Decode JWT
  │   └─► Get custom:tenant_id from token
  │
  ├─► Middleware validates
  │   └─► Extracts tenant_id
  │
  ├─► Check tenant exists
  │   └─► Validates tenant_id is real
  │
  └─► Route handler receives context
      └─► All queries include tenant_id
```

### Middleware Implementation

```javascript
// shared/middleware/tenantMiddleware.js

function extractTenant(event) {
  // JWT already validated by API Gateway/ALB
  const token = event.headers.authorization?.replace('Bearer ', '');
  const decoded = jwt.decode(token);
  
  const tenantId = decoded['custom:tenant_id'];
  const userId = decoded['sub'];
  const role = decoded['custom:role'];
  
  if (!tenantId) {
    throw new Error('Missing tenant_id in token');
  }
  
  // Verify tenant exists in database
  const tenant = await getTenant(tenantId);
  if (!tenant || tenant.status === 'deleted') {
    throw new Error('Tenant not found or deleted');
  }
  
  return { tenantId, userId, role };
}

// In handler
const { tenantId, userId } = extractTenant(event);

// All database operations must use tenantId
const tasks = await getTasks(tenantId);  // ✓ Correct
const tasks = await getTasks();          // ✗ Would fail
```

### Cognito Pre-Token Lambda

```javascript
// control-plane/tenant-service/preTokenHandler.js

exports.handler = async (event) => {
  event.response = {
    claimsOverrideDetails: {
      claimsToAddOrOverride: {
        'custom:tenant_id': event.request.userAttributes['custom:tenant_id'],
        'custom:role': event.request.userAttributes['custom:role']
      }
    }
  };
  return event;
};
```

This ensures every JWT contains the tenant ID.

## S3 Layer Isolation

### Bucket Key Structure

All files stored under tenant prefix:

```
s3://flowdesk-files-dev/
├── tenant_abc/
│   ├── project_001/
│   │   ├── file_uuid/document.pdf
│   │   └── file_uuid/image.jpg
│   └── project_002/
│       └── file_uuid/data.csv
│
└── tenant_xyz/
    ├── project_001/
    │   └── file_uuid/report.pdf
    └── ...
```

### Key Generation

```javascript
function buildS3Key(tenantId, projectId, fileId, filename) {
  return `${tenantId}/${projectId}/${fileId}/${filename}`;
  // Result: tenant_abc/project_001/uuid/file.pdf
}

function assertTenantKey(tenantId, s3Key) {
  if (!s3Key.startsWith(tenantId + '/')) {
    throw new Error('Unauthorized: S3 key does not belong to tenant');
  }
}
```

### Bucket Policy

```json
{
  "Statement": [
    {
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": [
        "arn:aws:s3:::flowdesk-files/*"
      ],
      "Condition": {
        "StringNotLike": {
          "s3:prefix": "${aws:userid}/*"
        }
      }
    }
  ]
}
```

### Pre-Signed URL Generation

```javascript
// Only allow download from tenant's prefix
const downloadUrl = await getSignedUrl(s3, new GetObjectCommand({
  Bucket: bucket,
  Key: s3Key,  // Must start with tenantId
}), { expiresIn: 300 });

// Verify tenant owns the key
if (!s3Key.startsWith(tenantId)) {
  throw new Error('Unauthorized');
}
```

## Caching Layer Isolation

### Cache Key Pattern

```javascript
const cacheKey = `${tenantId}:${resourceType}:${resourceId}`;
// Example: tenant_abc:task:task_123

// Read from cache
const cached = await redis.get(cacheKey);

// Write to cache
await redis.set(cacheKey, data, 'EX', 3600);

// Purge tenant cache
await redis.del(`${tenantId}:*`);
```

### Cache Invalidation

```javascript
// When task is updated
async function updateTask(tenantId, taskId, updates) {
  // Update database
  await db.update(tenantId, taskId, updates);
  
  // Invalidate cache
  await cache.del(`${tenantId}:task:${taskId}`);
}
```

## Testing Isolation

### Test Case: Cross-Tenant Access Prevention

```javascript
describe('Tenant Isolation', () => {
  it('should prevent tenant A from reading tenant B data', async () => {
    // Create two tenants
    const tenant_a = await createTenant('Acme');
    const tenant_b = await createTenant('TechCorp');
    
    // Create task in tenant_a
    const task = await createTask(tenant_a.id, { title: 'Secret' });
    
    // Try to read as tenant_b (should fail)
    const result = await getTask(tenant_b.id, task.id);
    
    expect(result).toBeNull();
    expect(result.error).toContain('Not found');
  });
  
  it('should prevent scanning across tenants', async () => {
    const tenant_a = await createTenant('Acme');
    const tenant_b = await createTenant('TechCorp');
    
    // Create 5 tasks in each tenant
    for (let i = 0; i < 5; i++) {
      await createTask(tenant_a.id, { title: `A Task ${i}` });
      await createTask(tenant_b.id, { title: `B Task ${i}` });
    }
    
    // List tasks as tenant_a
    const result = await listTasks(tenant_a.id);
    
    expect(result.length).toBe(5);
    result.forEach(t => {
      expect(t.title).toMatch(/^A Task/);
    });
  });
});
```

## Runtime Isolation

### Tenant Context Injection

```javascript
// Handler receives context
async function handler(event, tenantId) {
  const context = {
    tenantId,      // Injected, cannot be changed
    userId: extractUserId(event),
    timestamp: Date.now()
  };
  
  // All operations use context
  const tasks = await repository.getTasks(context);
}

// Repository enforces tenant filtering
class TaskRepository {
  async getTasks({ tenantId }) {
    // tenantId is mandatory, hardcoded in method
    return await db.query(tenantId);  // Cannot bypass
  }
}
```

## Audit & Compliance

### Audit Logging

```javascript
async function auditLog(event) {
  // Every action is logged
  const log = {
    timestamp: new Date().toISOString(),
    tenantId,      // Always included
    userId,
    action: 'create_task',
    resource: 'task',
    resourceId: 'task_123',
    result: 'success'
  };
  
  // Log to CloudWatch Logs (searchable by tenant)
  console.log(JSON.stringify(log));
}
```

### Access Logs

```
Tenant A access log:
├── 2024-03-17 10:30 - User admin@acme.com created task_123
├── 2024-03-17 10:31 - User dev@acme.com listed 5 tasks
└── 2024-03-17 10:32 - User admin@acme.com updated task_123

Tenant B access log:
├── 2024-03-17 10:35 - User cto@techcorp.com listed 0 tasks
└── 2024-03-17 10:36 - User cto@techcorp.com created file_xyz
```

## Disaster Recovery

### Tenant-Level Recovery

```bash
# If tenant A is compromised, recover without affecting tenant B

# 1. Stop operations for tenant A
aws dynamodb update-item \
  --table-name flowdesk-tenants \
  --key "{'tenant_id': {'S': 'tenant_a'}}" \
  --update-expression "SET #status = :status" \
  --expression-attribute-names "{'#status': 'status'}" \
  --expression-attribute-values "{':status': {'S': 'suspended'}}"

# 2. Restore from backup (tenant A only)
aws dynamodb create-backup \
  --table-name flowdesk-tasks \
  --backup-name "tenant_a_recovery"

# 3. Restore point-in-time to specific time
aws dynamodb restore-table-to-point-in-time \
  --source-table-name flowdesk-tasks \
  --target-table-name flowdesk-tasks-restore \
  --restore-date-time <timestamp> \
  --restore-summary RestoreSummary={...}

# 4. Migrate tenant A data from restore table
# 5. Verify isolation
# 6. Restore service for tenant A
```

## Best Practices

1. **Always include tenant_id in queries** - Make it impossible to accidentally skip
2. **Use typed/structured data** - Prevents injection attacks
3. **Validate tenant ownership** - Check S3 keys, resource ownership
4. **Audit all access** - Log every action with tenant ID
5. **Test isolation regularly** - Automated tests for cross-tenant prevention
6. **Use encryption** - Minimize damage if database is breached
7. **Rotate credentials** - Refresh database credentials regularly
8. **Monitor anomalies** - Alert on unusual access patterns

## Common Pitfalls

### ❌ Pitfall 1: Forgetting Tenant Filter

```javascript
// WRONG - Would return all tasks
const result = await db.query({
  TableName: 'tasks',
  FilterExpression: 'status = :status'
});

// CORRECT
const result = await db.query({
  TableName: 'tasks',
  KeyConditionExpression: 'tenant_id = :tid',
  FilterExpression: 'status = :status'
});
```

### ❌ Pitfall 2: Using User Input as Filter

```javascript
// WRONG - User could pass different tenant_id
const tenantId = req.query.tenant_id;  // From user input!
const tasks = await getTasks(tenantId);

// CORRECT - Extract from trusted JWT
const { tenantId } = extractTenant(event);
const tasks = await getTasks(tenantId);
```

### ❌ Pitfall 3: Client-Side Isolation

```javascript
// WRONG - Client can change this
const tenantId = localStorage.getItem('tenantId');

// CORRECT - Server extracts from JWT
const { tenantId } = extractTenant(event);
```

---

See also:
- `docs/SECURITY.md` - Authentication & encryption
- `docs/ARCHITECTURE.md` - System design
- `docs/TESTING.md` - How to test isolation
