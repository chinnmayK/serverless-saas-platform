const { QueryCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")
const config = require("./config")

class UsageCalculator {
    /**
     * Calculate usage for a specific tenant and period
     */
    static async calculateUsage(tenantId, planName, period) {
        const { Items: usageRecords } = await db.send(new QueryCommand({
            TableName: config.TABLES.USAGE,
            KeyConditionExpression: "tenant_id = :tid AND begins_with(period_api, :period)",
            ExpressionAttributeValues: {
                ":tid": tenantId,
                ":period": period
            }
        }))

        const totalCalls = usageRecords.reduce((sum, r) => sum + (r.count || 0), 0)
        const plan = config.PLANS[planName] || config.PLANS.free
        const baseAmount = plan.base || 0
        const overageAmount = totalCalls * (plan.overagePerCall || 0)
        const totalAmount = baseAmount + overageAmount

        return {
            totalCalls,
            baseAmount,
            overageAmount,
            totalAmount,
            plan: planName
        }
    }
}

module.exports = UsageCalculator
