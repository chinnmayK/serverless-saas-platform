# FlowDesk - API Documentation

## Base URLs

- Control Plane: `https://{control_plane_api_url}`
- Data Plane: `https://{data_plane_api_url}`

## Authentication

All requests require JWT token in Authorization header:

```
Authorization: Bearer <JWT_TOKEN>
```

Get token:
```bash
aws cognito-idp initiate-auth \
  --auth-flow USER_PASSWORD_AUTH \
  --client-id $COGNITO_CLIENT \
  --auth-parameters USERNAME=user@example.com,PASSWORD=password
```

## Control Plane API

### Tenants

#### POST /tenants - Create Tenant

```
POST /tenants
Content-Type: application/json

{
  "name": "Acme Corp",
  "adminEmail": "admin@acme.com",
  "plan": "pro"  // free|pro|enterprise
}

Response 201:
{
  "success": true,
  "data": {
    "tenantId": "tenant_abc123",
    "name": "Acme Corp",
    "plan": "pro",
    "status": "provisioning",
    "createdAt": "2024-03-17T10:30:00Z"
  }
}
```

#### GET /tenants/:tenantId - Get Tenant

```
GET /tenants/tenant_abc123
Authorization: Bearer <JWT>

Response 200:
{
  "success": true,
  "data": {
    "tenantId": "tenant_abc123",
    "name": "Acme Corp",
    "plan": "pro",
    "status": "active",
    "createdAt": "2024-03-17T10:30:00Z",
    "settings": {}
  }
}
```

#### PUT /tenants/:tenantId - Update Tenant

```
PUT /tenants/tenant_abc123
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "name": "Acme Corporation",
  "settings": {
    "timezone": "UTC"
  }
}

Response 200: Updated tenant object
```

### Subscriptions

#### GET /subscriptions/:tenantId - Get Subscription

```
GET /subscriptions/tenant_abc123
Authorization: Bearer <JWT>

Response 200:
{
  "success": true,
  "data": {
    "subscriptionId": "sub_xyz",
    "tenantId": "tenant_abc123",
    "plan": "pro",
    "billingCycle": "monthly",
    "amount": 99.99,
    "status": "active",
    "renewalDate": "2024-04-17"
  }
}
```

#### PUT /subscriptions/:subscriptionId - Update Plan

```
PUT /subscriptions/sub_xyz
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "plan": "enterprise",
  "billingCycle": "annual"
}

Response 200: Updated subscription object
```

### Billing

#### GET /billing/invoices/:tenantId - List Invoices

```
GET /billing/invoices/tenant_abc123
Authorization: Bearer <JWT>

Response 200:
{
  "success": true,
  "data": [
    {
      "invoiceId": "inv_123",
      "tenantId": "tenant_abc123",
      "amount": 99.99,
      "status": "paid",
      "date": "2024-03-17",
      "dueDate": "2024-03-24",
      "pdfUrl": "https://..."
    }
  ]
}
```

#### GET /billing/usage/:tenantId - Get Usage

```
GET /billing/usage/tenant_abc123?month=2024-03
Authorization: Bearer <JWT>

Response 200:
{
  "success": true,
  "data": {
    "period": "2024-03",
    "totalCalls": 15234,
    "breakdown": {
      "create_task": 2340,
      "list_tasks": 5600,
      "file_upload": 340,
      "query_analytics": 6954
    },
    "overages": 234  // Calls over free limit
  }
}
```

### Features

#### GET /features/:tenantId - List Features

```
GET /features/tenant_abc123
Authorization: Bearer <JWT>

Response 200:
{
  "success": true,
  "data": [
    {
      "featureName": "analytics_dashboard",
      "enabled": true,
      "config": {}
    },
    {
      "featureName": "webhooks",
      "enabled": true,
      "config": {}
    }
  ]
}
```

#### POST /features/:tenantId - Enable Feature

```
POST /features/tenant_abc123
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "featureName": "webhooks",
  "config": {
    "maxWebhooks": 100
  }
}

Response 201: Feature object
```

## Data Plane API

### Tasks

#### POST /tasks - Create Task

```
POST /tasks
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123
Content-Type: application/json

{
  "title": "Build login flow",
  "description": "Implement OAuth integration",
  "projectId": "project_001",
  "assigneeId": "user_xyz",
  "dueDate": "2024-03-24T23:59:59Z"
}

Response 201:
{
  "success": true,
  "data": {
    "taskId": "task_123",
    "tenantId": "tenant_abc123",
    "title": "Build login flow",
    "status": "open",
    "createdAt": "2024-03-17T10:30:00Z"
  }
}
```

#### GET /tasks - List Tasks

```
GET /tasks?status=open&projectId=project_001&page=1&limit=50
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 200:
{
  "success": true,
  "data": [
    {
      "taskId": "task_123",
      "title": "Build login flow",
      "status": "open",
      "assigneeId": "user_xyz"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 234
  }
}
```

#### PUT /tasks/:taskId - Update Task

```
PUT /tasks/task_123
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123
Content-Type: application/json

{
  "status": "in_progress",
  "assigneeId": "user_abc"
}

Response 200: Updated task object
```

#### DELETE /tasks/:taskId - Delete Task

```
DELETE /tasks/task_123
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 204: No content
```

### Files

#### POST /files/upload - Get Upload URL

```
POST /files/upload
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123
Content-Type: application/json

{
  "filename": "project-proposal.pdf",
  "contentType": "application/pdf",
  "projectId": "project_001"
}

Response 200:
{
  "success": true,
  "data": {
    "fileId": "file_xyz",
    "uploadUrl": "https://s3.amazonaws.com/...",
    "expiresIn": 600
  }
}
```

#### GET /files - List Files

```
GET /files?projectId=project_001
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 200:
{
  "success": true,
  "data": [
    {
      "fileId": "file_xyz",
      "filename": "project-proposal.pdf",
      "contentType": "application/pdf",
      "size": 1024000,
      "uploadedAt": "2024-03-17T10:30:00Z",
      "uploadedBy": "user_xyz"
    }
  ]
}
```

#### GET /files/:fileId/download - Get Download URL

```
GET /files/file_xyz/download
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 200:
{
  "success": true,
  "data": {
    "downloadUrl": "https://s3.amazonaws.com/...",
    "expiresIn": 300
  }
}
```

### Users

#### GET /users - List Users

```
GET /users
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 200:
{
  "success": true,
  "data": [
    {
      "userId": "user_xyz",
      "email": "admin@acme.com",
      "role": "admin",
      "status": "active",
      "createdAt": "2024-03-17T10:30:00Z"
    }
  ]
}
```

#### POST /users/invite - Invite User

```
POST /users/invite
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123
Content-Type: application/json

{
  "email": "dev@acme.com",
  "role": "member"  // member|editor|admin
}

Response 201:
{
  "success": true,
  "data": {
    "userId": "user_abc",
    "email": "dev@acme.com",
    "role": "member",
    "status": "invited",
    "invitedAt": "2024-03-17T10:30:00Z"
  }
}
```

#### PUT /users/:userId - Update User

```
PUT /users/user_xyz
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123
Content-Type: application/json

{
  "role": "admin"
}

Response 200: Updated user object
```

### Analytics

#### GET /analytics - Get Usage Analytics

```
GET /analytics?period=2024-03
Authorization: Bearer <JWT>
x-tenant-id: tenant_abc123

Response 200:
{
  "success": true,
  "data": {
    "period": "2024-03",
    "totalCalls": 15234,
    "breakdown": {
      "create_task": 2340,
      "list_tasks": 5600,
      "file_upload": 340
    },
    "topUsers": [
      {
        "userId": "user_xyz",
        "callCount": 3400
      }
    ]
  }
}
```

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "statusCode": 400
}
```

### Common Status Codes

- **200** - OK
- **201** - Created
- **204** - No Content (successful delete)
- **400** - Bad Request (validation error)
- **401** - Unauthorized (invalid/missing token)
- **403** - Forbidden (insufficient permissions)
- **404** - Not Found
- **409** - Conflict (duplicate)
- **429** - Too Many Requests (rate limited)
- **500** - Internal Server Error
- **503** - Service Unavailable

### Common Error Codes

- `INVALID_INPUT` - Validation failed
- `UNAUTHORIZED` - Missing/invalid token
- `FORBIDDEN` - No permission for action
- `NOT_FOUND` - Resource not found
- `TENANT_NOT_FOUND` - Tenant ID invalid
- `RATE_LIMITED` - Too many requests
- `SERVICE_ERROR` - Internal error

## Rate Limiting

Requests are rate limited per tenant:

- **Free**: 60 requests/minute
- **Pro**: 1000 requests/minute
- **Enterprise**: 10000 requests/minute

Rate limit headers in response:

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1710752400
```

## Pagination

List endpoints support pagination:

```
GET /tasks?page=1&limit=50

Response includes:
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 234,
    "totalPages": 5
  }
}
```

## Filtering & Sorting

Filter by parameters:

```
GET /tasks?status=open&projectId=p_001&assigneeId=u_xyz

Sort by:
GET /tasks?sort=createdAt:desc
GET /tasks?sort=title:asc
```

## Testing

### Using cURL

```bash
# TOKEN=$(aws cognito-idp initiate-auth --auth-flow USER_PASSWORD_AUTH \
#  --client-id $CLIENT_ID \
#  --auth-parameters USERNAME=user@example.com,PASSWORD=pass \
#  | jq -r '.AuthenticationResult.AccessToken')

curl -X POST https://api.example.com/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-tenant-id: tenant_123" \
  -H "Content-Type: application/json" \
  -d '{"title": "New Task"}'
```

### Using Postman

1. Set Authorization → Bearer Token → `$TOKEN`
2. Add headers:
   - `x-tenant-id: tenant_123`
   - `Content-Type: application/json`
3. Send requests to base URL + endpoint

## Webhooks

For webhook events, see `docs/WEBHOOK_GUIDE.md`

## SDK Support

- **JavaScript/TypeScript** SDK available
- **Python** SDK available
- **Go** SDK available
- Raw HTTP requests supported
