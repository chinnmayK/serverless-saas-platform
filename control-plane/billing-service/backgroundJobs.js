const { ScanCommand } = require("@aws-sdk/lib-dynamodb")
const { SFNClient, StartExecutionCommand } = require("@aws-sdk/client-sfn")
const db = require("../../shared/utils/dynamodb")
const sfn = new SFNClient({ region: process.env.AWS_REGION })

/**
 * Runs nightly. Gets all active tenants and kicks off
 * a per-tenant job workflow in Step Functions.
 * This pattern prevents one tenant's failure from blocking others.
 */
exports.handler = async (event) => {
    const jobType = event.jobType || "daily_digest"

    const { Items: tenants } = await db.send(new ScanCommand({
        TableName: "flowdesk-tenants",
        FilterExpression: "#s = :active",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":active": "active" }
    }))

    console.log(`Starting ${jobType} for ${tenants.length} tenants`)

    // Start a separate execution per tenant — isolated failures
    const executions = tenants.map(tenant =>
        sfn.send(new StartExecutionCommand({
            stateMachineArn: process.env.BACKGROUND_JOB_SFN_ARN,
            name: `${jobType}-${tenant.tenant_id}-${Date.now()}`,
            input: JSON.stringify({ tenantId: tenant.tenant_id, jobType })
        }))
    )

    // Fire all in parallel — don't await serially
    const results = await Promise.allSettled(executions)
    const failed = results.filter(r => r.status === "rejected")

    if (failed.length > 0) {
        console.error(`${failed.length} tenant jobs failed to start`)
    }

    return { total: tenants.length, failed: failed.length }
}