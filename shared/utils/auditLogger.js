const { EventBridgeClient, PutEventsCommand } = require("@aws-sdk/client-eventbridge")
const eb = new EventBridgeClient({ region: process.env.AWS_REGION })

/**
 * Log every sensitive action: create/delete/update operations,
 * admin actions, plan changes, file deletions, user invites.
 * Logs flow to EventBridge → Kinesis Firehose → S3 data lake
 */
async function auditLog({ tenantId, userId, action, resourceType, resourceId, metadata = {} }) {
    const entry = {
        tenantId,
        userId,
        action,          // "create_task" | "delete_file" | "invite_user" | "upgrade_plan"
        resourceType,    // "task" | "file" | "user" | "subscription"
        resourceId,
        metadata,
        ip: metadata.ip || "unknown",
        timestamp: new Date().toISOString(),
        version: "1"
    }

    // Structured log for CloudWatch — also picked up by Kinesis
    console.log(JSON.stringify({ _type: "AUDIT", ...entry }))

    // Also publish to EventBridge for real-time alerting
    try {
        await eb.send(new PutEventsCommand({
            Entries: [{
                EventBusName: process.env.EVENT_BUS_NAME,
                Source: "flowdesk.audit",
                DetailType: "audit.log",
                Detail: JSON.stringify(entry)
            }]
        }))
    } catch { /* non-blocking */ }
}

module.exports = { auditLog }