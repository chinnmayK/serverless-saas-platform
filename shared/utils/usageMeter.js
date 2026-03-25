const { UpdateCommand, GetCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("./dynamodb")

/**
 * Increment usage counter for a tenant.
 * Uses DynamoDB atomic ADD to avoid race conditions.
 * period_api = "2024-01#create_task" (month + api name)
 */
async function recordUsage(tenantId, apiName, count = 1) {
    const now = new Date()
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const periodApi = `${period}#${apiName}`

    try {
        await db.send(new UpdateCommand({
            TableName: "flowdesk-usage",
            Key: { tenant_id: tenantId, period_api: periodApi },
            UpdateExpression: "ADD #cnt :inc SET last_updated = :ts",
            ExpressionAttributeNames: { "#cnt": "count" },
            ExpressionAttributeValues: {
                ":inc": count,
                ":ts": new Date().toISOString()
            }
        }))
    } catch (err) {
        // Non-blocking — usage tracking failure should never break the main request
        console.error("Usage tracking failed:", err.message)
    }
}

/**
 * Get current usage for a tenant.
 */
async function getUsage(tenantId, apiName) {
    const now = new Date()
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const periodApi = `${period}#${apiName}`

    try {
        const { Item } = await db.send(new GetCommand({
            TableName: "flowdesk-usage",
            Key: { tenant_id: tenantId, period_api: periodApi }
        }))
        return Item ? Item.count : 0
    } catch (err) {
        console.error("Failed to fetch usage:", err.message)
        return 0
    }
}

module.exports = { recordUsage, getUsage }