# FlowDesk - Testing Strategy

## Testing Pyramid

```
         ▲
        / \
       /   \ E2E Tests (10%)
      /     \  - Full user workflows
     /───────\
    /         \ Integration Tests (30%)
   /           \ - Services + databases
  /─────────────\
 /               \ Unit Tests (60%)
/                 \ - Functions, utilities
───────────────────
```

## Unit Tests

### Task Service Unit Tests

```javascript
// control-plane/task-service/__tests__/service.test.js
const { createTask, updateTask, deleteTask } = require('../service');

describe('Task Service', () => {
  it('should create task with valid input', async () => {
    const input = {
      tenantId: 'tenant_abc',
      title: 'Test Task',
      projectId: 'proj_001'
    };
    
    const result = await createTask(input);
    
    expect(result).toHaveProperty('taskId');
    expect(result.title).toBe('Test Task');
    expect(result.tenantId).toBe('tenant_abc');
  });
  
  it('should reject task without title', async () => {
    const input = {
      tenantId: 'tenant_abc',
      projectId: 'proj_001'
      // Missing title
    };
    
    await expect(createTask(input)).rejects.toThrow('Title required');
  });
  
  it('should reject cross-tenant access', async () => {
    // Create task in tenant_abc
    const task = await createTask({
      tenantId: 'tenant_abc',
      title: 'Secret Task'
    });
    
    // Try to update as tenant_xyz
    await expect(updateTask({
      tenantId: 'tenant_xyz',
      taskId: task.taskId,
      updates: { title: 'Hacked' }
    })).rejects.toThrow('Not found');
  });
});
```

### Isolation Tests

```javascript
// tests/isolation.test.js
describe('Tenant Isolation', () => {
  it('prevents tenant A from reading tenant B data', async () => {
    // Setup
    const tenantA = await createTenant('Company A');
    const tenantB = await createTenant('Company B');
    
    // Create task in tenant A
    const task = await createTask({
      tenantId: tenantA.id,
      title: 'Secret'
    });
    
    // Try to read as tenant B
    const result = await getTask({
      tenantId: tenantB.id,
      taskId: task.id
    });
    
    // Should not find task
    expect(result).toBeNull();
  });
  
  it('prevents querying across tenants', async () => {
    const tenantA = await createTenant('A');
    const tenantB = await createTenant('B');
    
    // Create 5 tasks in each
    for (let i = 0; i < 5; i++) {
      await createTask({ tenantId: tenantA.id, title: `A-${i}` });
      await createTask({ tenantId: tenantB.id, title: `B-${i}` });
    }
    
    // Query as tenant A
    const results = await listTasks({ tenantId: tenantA.id });
    
    // Should only see tenant A tasks
    expect(results).toHaveLength(5);
    results.forEach(t => expect(t.title).toMatch(/^A-/));
  });
});
```

## Integration Tests

### API Integration Tests

```javascript
// tests/integration/api.test.js
describe('API Integration', () => {
  let tenant, token, userId;
  
  beforeAll(async () => {
    // Create test tenant
    tenant = await createTenant('Test Corp', 'admin@test.com');
    
    // Get auth token
    token = await getAuthToken('admin@test.com', 'password');
    
    // Create user
    const user = await createUser({
      tenantId: tenant.id,
      email: 'user@test.com',
      role: 'editor'
    });
    userId = user.id;
  });
  
  afterAll(async () => {
    // Cleanup
    await deleteTenant(tenant.id);
  });
  
  it('creates task via API', async () => {
    const response = await fetch('http://localhost:3010/tasks', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'x-tenant-id': tenant.id,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Build feature',
        projectId: 'proj_001'
      })
    });
    
    expect(response.status).toBe(201);
    const data = await response.json();
    expect(data.data).toHaveProperty('taskId');
  });
  
  it('prevents unauthorized access', async () => {
    const response = await fetch('http://localhost:3010/tasks', {
      method: 'GET',
      headers: {
        // Missing Authorization header
        'x-tenant-id': tenant.id
      }
    });
    
    expect(response.status).toBe(401);
  });
});
```

## End-to-End Tests

### User Workflow

```javascript
// tests/e2e/user-workflow.test.js
describe('End-to-End: Task Management Workflow', () => {
  it('user can create, assign, and complete a task', async () => {
    // 1. Create tenant
    const tenant = await createTestTenant();
    const adminToken = await getAdminToken(tenant.id);
    
    // 2. Create project
    const projectRes = await fetch('http://localhost:3010/projects', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'x-tenant-id': tenant.id,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: 'Website Redesign',
        description: 'New landing page'
      })
    });
    const project = await projectRes.json();
    
    // 3. Create task
    const taskRes = await fetch('http://localhost:3010/tasks', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'x-tenant-id': tenant.id,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Design homepage',
        projectId: project.data.projectId,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      })
    });
    const task = await taskRes.json();
    expect(taskRes.status).toBe(201);
    
    // 4. Assign task
    const assignRes = await fetch(
      `http://localhost:3010/tasks/${task.data.taskId}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'x-tenant-id': tenant.id,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          assignedTo: 'user_123'
        })
      }
    );
    expect(assignRes.status).toBe(200);
    
    // 5. Mark complete
    const completeRes = await fetch(
      `http://localhost:3010/tasks/${task.data.taskId}`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'x-tenant-id': tenant.id,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'completed'
        })
      }
    );
    expect(completeRes.status).toBe(200);
  });
});
```

## Load Testing

### k6 Load Test Script

```javascript
// tests/load/task-api.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export let options = {
  vus: 100,           // 100 virtual users
  duration: '5m',     // 5 minute test
  rps: 1000,          // 1000 requests per second max
  thresholds: {
    'http_req_duration': ['p(95)<500', 'p(99)<1000'],
    'http_req_failed': ['rate<0.1']  // <10% failure rate
  }
};

export default function() {
  // Setup auth token
  const token = 'your_token_here';
  const tenantId = 'tenant_abc123';
  
  // List tasks
  let listRes = http.get('https://api.flowdesk.com/tasks', {
    headers: {
      'Authorization': `Bearer ${token}`,
      'x-tenant-id': tenantId
    }
  });
  
  check(listRes, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500
  });
  
  // Create task
  let createRes = http.post('https://api.flowdesk.com/tasks', JSON.stringify({
    title: 'Test task ' + __VU + '-' + __ITER,
    projectId: 'proj_001'
  }), {
    headers: {
      'Authorization': `Bearer ${token}`,
      'x-tenant-id': tenantId,
      'Content-Type': 'application/json'
    }
  });
  
  check(createRes, {
    'create status is 201': (r) => r.status === 201,
    'response time < 1000ms': (r) => r.timings.duration < 1000
  });
  
  sleep(1);
}
```

### Run Load Test

```bash
# Install k6
brew install k6  # macOS
apt-get install k6  # Linux

# Run test
k6 run tests/load/task-api.js

# Expected output:
# 100 VU × 5 minutes = 30,000 requests
# p95 < 500ms, p99 < 1000ms
# Error rate < 10%
```

## Test Coverage

### Coverage Targets

```
Overall: 80% coverage
├── Critical paths: 100% (authentication, isolation, payments)
├── API routes: 90% (all endpoints)
├── Services: 85% (business logic)
├── Utilities: 75% (helpers, formatters)
└── UI components: 70% (visual components)
```

### Check Coverage

```bash
# Run tests with coverage
npm test -- --coverage

# Output:
# File                    | % Stmts | % Branch | % Funcs | % Lines |
# task-service/index.js   |  95    |   88     |   100   |   95    |
# user-service/index.js   |  92    |   85     |   98    |   92    |
# Overall                 |  89    |   82     |   96    |   89    |
```

## Testing Checklist

- [ ] Unit tests for all business logic
- [ ] Integration tests for all API endpoints
- [ ] Isolation tests (cross-tenant prevention)
- [ ] E2E tests for critical workflows
- [ ] Load testing (1000 RPS sustained)
- [ ] Security testing (OWASP Top 10)
- [ ] Performance testing (response times)
- [ ] Database testing (query optimization)
- [ ] Rollback testing (can we revert?)
- [ ] Disaster recovery testing (DR works?)
