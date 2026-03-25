const { docClient } = require('../../shared/utils/dynamodb');
const { PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

async function createTask({ tenantId, title, priority }) {
  const taskId = uuidv4();

  const item = {
    tenant_id: tenantId,
    task_id: taskId,
    title,
    priority,
    status: 'open',
    created_at: new Date().toISOString(),
  };

  await docClient.send(
    new PutCommand({
      TableName: 'flowdesk-tasks',
      Item: item,
    })
  );

  return item; // ✅ return what you inserted
}

module.exports = { createTask };
