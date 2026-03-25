# FlowDesk - Plugin Development Guide

## Plugin Architecture

```
Plugin System
├── Registry (DynamoDB plugins table)
├── Plugin Executor (sandboxed execution)
├── Plugin SDK (JavaScript library)
└── Built-in Plugins
    ├── Slack Integration
    ├── GitHub Integration
    └── Email Digest
```

## Creating a Plugin

### 1. Plugin Manifest

```javascript
// my-plugin.js
module.exports = {
  name: "My Custom Plugin",
  version: "1.0.0",
  description: "Does something awesome",
  author: "Your Name",
  
  // Triggered events
  hooks: [
    "task.created",
    "task.completed",
    "file.uploaded"
  ],
  
  // Configuration schema
  config: {
    webhook_url: { type: "string", required: true },
    notify_on: { type: "array", required: false }
  }
};
```

### 2. Implement Hooks

```javascript
// task.created hook
exports.onTaskCreated = async (context, task) => {
  const { tenantId, config } = context;
  
  // Your logic here
  console.log(`New task in tenant ${tenantId}:`, task.title);
  
  // Call external service
  await fetch(config.webhook_url, {
    method: 'POST',
    body: JSON.stringify(task)
  });
};
```

### 3. Register Plugin

```bash
curl -X POST https://api.flowdesk.com/plugins \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-tenant-id: tenant_abc123" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Plugin",
    "code": "...plugin code...",
    "config": {
      "webhook_url": "https://example.com/webhook"
    }
  }'
```

## Plugin SDK

```javascript
// Available in plugin context
const sdk = {
  // DynamoDB access (tenant-scoped)
  db: {
    get(table, key),
    put(table, item),
    query(table, keyCondition),
    update(table, key, updates)
  },
  
  // HTTP requests
  http: {
    get(url, options),
    post(url, data, options)
  },
  
  // Logging
  logger: {
    info(message),
    error(error),
    warn(message)
  },
  
  // Secrets (read-only)
  secrets: {
    get(secretName)
  }
};
```

## Example: Slack Notification Plugin

```javascript
module.exports = {
  name: "Slack Notifications",
  version: "1.0.0",
  hooks: ["task.created", "task.completed"],
  config: {
    slack_webhook: { type: "string", required: true },
    channel: { type: "string", default: "#tasks" }
  }
};

exports.onTaskCreated = async (context, task) => {
  const message = {
    text: `New task: ${task.title}`,
    channel: context.config.channel,
    attachments: [{
      color: "good",
      fields: [{
        title: "Assigned to",
        value: task.assigned_to || "Unassigned",
        short: true
      }]
    }]
  };
  
  await context.sdk.http.post(
    context.config.slack_webhook,
    message
  );
};
```
