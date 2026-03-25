const { CognitoIdentityProviderClient, AdminCreateUserCommand, AdminUpdateUserAttributesCommand } = require("@aws-sdk/client-cognito-identity-provider")
const { PutCommand } = require("@aws-sdk/lib-dynamodb")
const { v4: uuidv4 } = require("uuid")
const db = require("../../shared/utils/dynamodb")

const cognito        = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION })
const USER_POOL_ID   = process.env.COGNITO_USER_POOL_ID
const USERS_TABLE    = process.env.USERS_TABLE || "flowdesk-users"

async function createAdminUser(tenantId, email, name) {
  const userId = `user_${uuidv4()}`

  // Create user in Cognito with temporary password
  await cognito.send(new AdminCreateUserCommand({
    UserPoolId:        USER_POOL_ID,
    Username:          email,
    TemporaryPassword: `Temp${uuidv4().slice(0,8)}!`,
    MessageAction:     "SUPPRESS",  // Don't send Cognito welcome email — we send our own
    UserAttributes: [
      { Name: "email",              Value: email },
      { Name: "email_verified",     Value: "true" },
      { Name: "name",               Value: name  },
      { Name: "custom:tenant_id",   Value: tenantId },
      { Name: "custom:role",        Value: "admin" }
    ]
  }))

  // Record user in DynamoDB
  const item = {
    tenant_id:  tenantId,
    user_id:    userId,
    email,
    role:       "admin",
    status:     "active",
    created_at: new Date().toISOString()
  }
  await db.send(new PutCommand({ TableName: USERS_TABLE, Item: item }))

  return { userId, email, role: "admin" }
}

module.exports = { createAdminUser }
