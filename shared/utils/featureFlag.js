const { GetCommand, BatchWriteCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("./dynamodb")

const PLAN_DEFAULTS = {
    free: ["task_management", "file_upload"],
    pro: ["task_management", "file_upload", "analytics_dashboard", "csv_export"],
    enterprise: ["task_management", "file_upload", "analytics_dashboard",
        "csv_export", "ai_task_suggestions", "custom_branding",
        "webhook_platform", "plugin_ecosystem"]
}

/**
 * Check if a tenant has a specific feature enabled.
 * Returns false if not found (safe default = feature off)
 */
async function hasFeature(tenantId, featureName) {
    try {
        const { Item } = await db.send(new GetCommand({
            TableName: "flowdesk-features",
            Key: { tenant_id: tenantId, feature_name: featureName }
        }))
        return !!(Item && Item.enabled)
    } catch {
        return false
    }
}

/**
 * Called during tenant onboarding — enables all features for their plan
 */
async function enablePlanFeatures(tenantId, plan) {
    const features = PLAN_DEFAULTS[plan] || PLAN_DEFAULTS.free
    const writes = features.map(feature => ({
        PutRequest: {
            Item: {
                tenant_id: tenantId,
                feature_name: feature,
                enabled: true,
                enabled_at: new Date().toISOString()
            }
        }
    }))

    await db.send(new BatchWriteCommand({
        RequestItems: { "flowdesk-features": writes }
    }))
}

module.exports = { hasFeature, enablePlanFeatures }