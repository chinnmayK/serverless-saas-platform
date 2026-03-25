const { enablePlanFeatures, hasFeature } = require("../../shared/utils/featureFlag")
const { PutCommand, DeleteCommand }      = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")

async function enableFeature(tenantId, featureName, config = {}) {
  await db.send(new PutCommand({
    TableName: "flowdesk-features",
    Item: {
      tenant_id:    tenantId,
      feature_name: featureName,
      enabled:      true,
      config,
      enabled_at:   new Date().toISOString()
    }
  }))
  return { tenantId, featureName, enabled: true }
}

async function disableFeature(tenantId, featureName) {
  await db.send(new DeleteCommand({
    TableName: "flowdesk-features",
    Key: { tenant_id: tenantId, feature_name: featureName }
  }))
  return { tenantId, featureName, enabled: false }
}

async function getFeatures(tenantId) {
  const { QueryCommand } = require("@aws-sdk/lib-dynamodb")
  const { Items } = await db.send(new QueryCommand({
    TableName: "flowdesk-features",
    KeyConditionExpression: "tenant_id = :tid",
    ExpressionAttributeValues: { ":tid": tenantId }
  }))
  return Items || []
}

module.exports = { enableFeature, disableFeature, getFeatures, enablePlanFeatures }
