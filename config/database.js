module.exports = {
  dynamodb: {
    tables: {
      tenants: process.env.TENANTS_TABLE || 'flowdesk-tenants',
      users: process.env.USERS_TABLE || 'flowdesk-users',
      tasks: process.env.TASKS_TABLE || 'flowdesk-tasks',
      projects: process.env.PROJECTS_TABLE || 'flowdesk-projects',
      billing: process.env.BILLING_TABLE || 'flowdesk-billing',
      audit: process.env.AUDIT_TABLE || 'flowdesk-audit-logs',
    },
    localEndpoint: process.env.LOCALSTACK_HOSTNAME 
      ? `http://${process.env.LOCALSTACK_HOSTNAME}:4566` 
      : 'http://localhost:4566',
    isLocal: process.env.NODE_ENV === 'development' || !!process.env.LOCALSTACK_HOSTNAME,
  },
};
