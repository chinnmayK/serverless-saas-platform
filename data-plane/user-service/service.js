const { PutCommand } = require("@aws-sdk/lib-dynamodb")
const { v4: uuidv4 } = require("uuid")
const db   = require("../../shared/utils/dynamodb")
const repo = require("./repository")

async function listUsers(tenantId) {
  return repo.list(tenantId)
}

async function inviteUser(tenantId, { email, role = "member" }, invitedBy) {
  const userId = `user_${uuidv4()}`
  const item = {
    tenant_id:  tenantId,
    user_id:    userId,
    email,
    role,
    status:     "invited",
    invited_by: invitedBy,
    created_at: new Date().toISOString()
  }
  await db.send(new PutCommand({ TableName: "flowdesk-users", Item: item }))
  return item
}

module.exports = { listUsers, inviteUser }
