const { QueryCommand } = require("@aws-sdk/lib-dynamodb")
const db = require("../../shared/utils/dynamodb")
const RetryHandler = require("../../webhooks/retryHandler")

/**
 * Lambda handler to dispatch events to tenant webhooks
 */
exports.handler = async (event) => {
    const { tenantId, ...payload } = event.detail
    const eventType = event["detail-type"]

    console.log(`[Webhook] Processing ${eventType} for tenant ${tenantId}`)

    // 1. Fetch webhook registrations for this tenant
    // Filter for specific event types or the wildcard "*"
    const { Items: webhooks } = await db.send(new QueryCommand({
        TableName: "flowdesk-webhooks",
        KeyConditionExpression: "tenant_id = :tid",
        FilterExpression: "attribute_exists(webhook_id) AND (contains(events, :evt) OR contains(events, :all))",
        ExpressionAttributeValues: {
            ":tid": tenantId,
            ":evt": eventType,
            ":all": "*"
        }
    }))

    if (!webhooks || webhooks.length === 0) {
        console.log(`[Webhook] No active webhooks found for tenant ${tenantId}`)
        return
    }

    // 2. Prepare standardized event envelope
    const webhookPayload = {
        id: `evt_${require("crypto").randomBytes(8).toString("hex")}`,
        type: eventType,
        created: Math.floor(Date.now() / 1000),
        tenantId,
        data: payload
    }

    // 3. Dispatch to all matching endpoints with retries
    const deliveries = webhooks.map(webhook => 
        RetryHandler.deliverWithRetry({
            url: webhook.url,
            secret: webhook.secret
        }, webhookPayload)
    )

    const results = await Promise.allSettled(deliveries)
    
    const succeeded = results.filter(r => r.status === "fulfilled" && r.value.success).length
    const failed = results.filter(r => r.status === "rejected" || (r.status === "fulfilled" && !r.value.success)).length

    console.log(`[Webhook] Dispatch complete: ${succeeded} succeeded, ${failed} failed`)
    
    return {
        tenantId,
        eventType,
        deliveries: results.length,
        succeeded,
        failed
    }
}