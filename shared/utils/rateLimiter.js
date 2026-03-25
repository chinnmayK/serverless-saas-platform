const { UpdateCommand, GetCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("./dynamodb")

const LIMITS = {
    free: { rpm: 60, daily: 1000 },
    pro: { rpm: 600, daily: 50000 },
    enterprise: { rpm: 6000, daily: -1 }  // -1 = unlimited
}

async function checkRateLimit(tenantId, plan) {
    const limits = LIMITS[plan] || LIMITS.free
    if (limits.daily === -1) return { allowed: true }

    const now = new Date()
    const minute = `${now.toISOString().slice(0, 16)}` // "2024-01-15T10:30"

    const { Attributes } = await db.send(new UpdateCommand({
        TableName: "flowdesk-usage",
        Key: { tenant_id: tenantId, period_api: `ratelimit#${minute}` },
        UpdateExpression: "ADD #cnt :one SET #ttl = :expire",
        ExpressionAttributeNames: { "#cnt": "count", "#ttl": "ttl" },
        ExpressionAttributeValues: {
            ":one": 1,
            ":expire": Math.floor(Date.now() / 1000) + 120  // DynamoDB TTL = 2 minutes
        },
        ReturnValues: "ALL_NEW"
    }))

    const count = Attributes?.count || 0

    if (count > limits.rpm) {
        return {
            allowed: false,
            retryAfter: 60,
            message: `Rate limit exceeded. Your plan allows ${limits.rpm} requests/minute.`
        }
    }

    return { allowed: true, remaining: limits.rpm - count }
}

module.exports = { checkRateLimit }