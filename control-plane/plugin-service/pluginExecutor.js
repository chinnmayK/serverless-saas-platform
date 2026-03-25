const { QueryCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")

// Plugin implementations
const PLUGINS = {
    slack_notifications: require("./plugins/slack"),
    github_integration: require("./plugins/github"),
    email_digest: require("./plugins/emailDigest")
}

/**
 * Triggered by EventBridge when events occur.
 * Checks which plugins the tenant has installed
 * and executes each relevant one.
 */
exports.handler = async (event) => {
    const { tenantId, ...payload } = event.detail
    const eventType = event["detail-type"]

    const { Items: installedPlugins } = await db.send(new QueryCommand({
        TableName: "flowdesk-plugins",
        KeyConditionExpression: "tenant_id = :tid",
        FilterExpression: "#s = :active",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":tid": tenantId, ":active": "active" }
    }))

    for (const installed of installedPlugins) {
        const plugin = PLUGINS[installed.plugin_name]
        if (!plugin) continue

        if (!plugin.supportsEvent(eventType)) continue

        try {
            await plugin.execute({
                tenantId,
                eventType,
                payload,
                config: installed.config   // tenant-specific plugin config
            })
        } catch (err) {
            console.error(`Plugin ${installed.plugin_name} failed:`, err.message)
        }
    }
}