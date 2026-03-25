# FlowDesk - Webhook Integration Guide

## Webhook Setup

```bash
# Create webhook
curl -X POST https://api.flowdesk.com/webhooks \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-tenant-id: tenant_abc123" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/webhook",
    "events": ["task.created", "file.uploaded"],
    "active": true
  }'
```

## Webhook Events

```
task.created
task.updated
task.deleted
task.assigned
task.completed

file.uploaded
file.deleted
file.shared

user.invited
user.removed
user.role_changed

tenant.created
tenant.updated
tenant.deleted
```

## Webhook Payload

```json
{
  "id": "evt_123",
  "timestamp": "2024-03-17T10:30:00Z",
  "event": "task.created",
  "tenantId": "tenant_abc123",
  "data": {
    "taskId": "task_001",
    "title": "New task",
    "createdBy": "user_xyz",
    "createdAt": "2024-03-17T10:30:00Z"
  }
}
```

## Webhook Signing

```
All webhooks are signed with HMAC-SHA256:

Signature = HMAC-SHA256(webhook_secret, request_body)

Verify:
1. Get X-Signature header from request
2. Compute HMAC-SHA256(your_secret, body)
3. Compare signatures (timing-safe comparison)
```

## Retry Logic

```
Retry after:
├── 1st failure: 1 minute
├── 2nd failure: 5 minutes
├── 3rd failure: 15 minutes
├── 4th failure: 1 hour
└── 5th failure: Disabled

Success:
├── 2xx status code → Success
└── Delivery logged

Failure:
├── 4xx status code → Disable permanently
├── 5xx status code → Retry
└── Timeout (>30s) → Retry
```
