const { QueryCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")
const UsageModel = require("./models/usage")

const USAGE_TABLE = process.env.USAGE_TABLE || "flowdesk-usage"
const FILES_TABLE = process.env.FILES_TABLE || "flowdesk-files"

class AnalyticsService {
    /**
     * Get aggregated API usage for a tenant and month
     */
    static async getTenantApiUsage(tenantId, month) {
        const period = month || UsageModel.formatPeriod(new Date())
        
        const { Items } = await db.send(new QueryCommand({
            TableName: USAGE_TABLE,
            KeyConditionExpression: "tenant_id = :tid AND begins_with(period_api, :period)",
            ExpressionAttributeValues: {
                ":tid": tenantId,
                ":period": period
            }
        }))

        return UsageModel.aggregateUsage(Items)
    }

    /**
     * Get total storage usage for a tenant
     */
    static async getTenantStorageUsage(tenantId) {
        const { Items } = await db.send(new QueryCommand({
            TableName: FILES_TABLE,
            KeyConditionExpression: "tenant_id = :tid",
            ExpressionAttributeValues: { ":tid": tenantId }
        }))

        let totalSizeBytes = 0
        let fileCount = 0

        for (const file of (Items || [])) {
            totalSizeBytes += (file.size || 0)
            fileCount++
        }

        return {
            totalSizeBytes,
            totalSizeMB: (totalSizeBytes / (1024 * 1024)).toFixed(2),
            fileCount
        }
    }

    /**
     * Get a comprehensive summary of tenant usage
     */
    static async getTenantSummary(tenantId, month) {
        const apiUsage = await this.getTenantApiUsage(tenantId, month)
        const storageUsage = await this.getTenantStorageUsage(tenantId)

        return {
            tenantId,
            period: month || UsageModel.formatPeriod(new Date()),
            api: apiUsage,
            storage: storageUsage,
            generatedAt: new Date().toISOString()
        }
    }
}

module.exports = AnalyticsService
