const { docClient } = require('../../shared/utils/dynamodb');
const { PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

async function signup({ name, plan, adminEmail }) {
  const tenantId = `tenant_${uuidv4()}`;

  await docClient.send(
    new PutCommand({
      TableName: 'flowdesk-tenants',
      Item: {
        tenant_id: tenantId,
        name,
        plan,
        admin_email: adminEmail,
        status: 'provisioning',
        created_at: new Date().toISOString(),
      },
    })
  );

  return {
    tenantId,
    status: 'provisioning',
  };
}

module.exports = { signup };
