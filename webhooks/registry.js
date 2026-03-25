const { PutCommand, QueryCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../shared/utils/dynamodb")
const { v4: uuidv4 } = require("uuid")

const TABLE_NAME = "flowdesk-webhooks"

class WebhookRegistry {
    /**
     * Register a new webhook endpoint for a tenant
     */
    static async registerEndpoint(tenantId, { url, events, secret }) {
        const webhookId = `wh_${uuidv4()}`
        const item = {
            tenant_id: tenantId,
            webhook_id: webhookId,
            url,
            events: events || ["*"],
            secret: secret || uuidv4(),
            status: "active",
            created_at: new Date().toISOString()
        }

        await db.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: item
        }))

        return item
    }

    /**
     * List all webhooks for a tenant
     */
    static async listEndpoints(tenantId) {
        const { Items } = await db.send(new QueryCommand({
            TableName: TABLE_NAME,
            KeyConditionExpression: "tenant_id = :tid",
            ExpressionAttributeValues: { ":tid": tenantId }
        }))
        return Items || []
    }

    /**
     * Delete a webhook registration
     */
    static async deleteEndpoint(tenantId, webhookId) {
        await db.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: {
                tenant_id: tenantId,
                webhook_id: webhookId
            }
        }))
        return { success: true }
    }
}

module.exports = WebhookRegistry
