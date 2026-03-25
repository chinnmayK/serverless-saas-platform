const { PutCommand } = require("@aws-sdk/lib-dynamodb")
const { v4: uuidv4 } = require("uuid")
const db = require("../../shared/utils/dynamodb")
const { log } = require("../../shared/utils/logger")

const API_KEYS_TABLE = process.env.API_KEYS_TABLE || "flowdesk-api-keys"
const TENANT_FEATURES_TABLE = process.env.TENANT_FEATURES_TABLE || "flowdesk-tenant-features"

// Called by Step Functions — event comes from state machine, NOT API Gateway
exports.handler = async (event) => {
  // event shape from onboard-user.json state machine:
  // { tenantId, name, plan, adminEmail }
  const { tenantId, plan = "free" } = event

  if (!tenantId) {
    throw new Error("tenantId is required")
  }

  log("info", "provisioning-service", "provisionTenant", { tenantId, plan })

  // 1. Generate and STORE API key
  const apiKey = `fd_${plan}_${uuidv4().replace(/-/g, "").slice(0, 24)}`
  const now = new Date().toISOString()

  await db.send(new PutCommand({
    TableName: API_KEYS_TABLE,
    Item: {
      tenant_id: tenantId,
      api_key: apiKey,
      plan,
      status: "active",
      created_at: now,
    },
  }))

  // 2. Enable default features based on plan
  const defaultFeatures = getDefaultFeatures(plan)

  for (const feature of defaultFeatures) {
    await db.send(new PutCommand({
      TableName: TENANT_FEATURES_TABLE,
      Item: {
        tenant_id: tenantId,
        feature,
        enabled: true,
        created_at: now,
      },
    }))
  }

  log("info", "provisioning-service", "provisionTenant", {
    tenantId,
    apiKey: `${apiKey.slice(0, 12)}...`, // never log full key
    featuresEnabled: defaultFeatures,
  })

  // Return values are passed to next Step Functions state
  return {
    tenantId,
    apiKey,
    plan,
    featuresEnabled: defaultFeatures,
    provisionedAt: now,
  }
}

function getDefaultFeatures(plan) {
  const base = ["task_management", "file_uploads"]
  const pro = [...base, "analytics", "webhooks"]
  const enterprise = [...pro, "custom_plugins", "audit_logs", "sso"]

  switch (plan) {
    case "enterprise": return enterprise
    case "pro": return pro
    default: return base
  }
}