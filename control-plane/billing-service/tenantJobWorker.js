const { ScanCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")
const { publish } = require("../../shared/utils/eventPublisher")

/**
 * Triggered by EventBridge schedules (hourly/daily).
 * Iterates all active tenants and publishes a job trigger event for each.
 */
exports.handler = async (event) => {
    const jobType = event.jobType || "tenant_sync"
    console.log(`Processing ${jobType} for all active tenants`)

    try {
        // Fetch all active tenants
        // Note: For very large numbers of tenants, this should use pagination (LastEvaluatedKey)
        const { Items: tenants } = await db.send(new ScanCommand({
            TableName: "flowdesk-tenants",
            FilterExpression: "#s = :active",
            ExpressionAttributeNames: { "#s": "status" },
            ExpressionAttributeValues: { ":active": "active" }
        }))

        console.log(`Found ${tenants.length} active tenants`)

        const results = await Promise.allSettled(
            tenants.map(tenant => 
                publish(`tenant.${jobType}`, tenant.tenant_id, {
                    jobType,
                    triggeredAt: new Date().toISOString()
                })
            )
        )

        const succeeded = results.filter(r => r.status === "fulfilled").length
        const failed = results.filter(r => r.status === "rejected").length

        console.log(`Successfully triggered ${succeeded} jobs, ${failed} failed`)

        return {
            jobType,
            totalTenants: tenants.length,
            triggered: succeeded,
            failed
        }
    } catch (err) {
        console.error("Failed to process tenant jobs:", err)
        throw err
    }
}
