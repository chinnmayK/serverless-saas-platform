/**
 * Slack Integration Example
 * Sends notifications to a Slack webhook on specific events.
 */
module.exports = {
    supportsEvent: (eventType) => [
        "task.created", 
        "task.completed", 
        "system.alert"
    ].includes(eventType),

    execute: async ({ eventType, payload, config }) => {
        const { webhookUrl, channel = "#notifications" } = config

        if (!webhookUrl) {
            throw new Error("Slack webhookUrl is required in plugin config")
        }

        const messages = {
            "task.created": `🆕 *Task Created*: "${payload.title}"`,
            "task.completed": `✅ *Task Completed*: "${payload.title}"`,
            "system.alert": `🚨 *System Alert*: ${payload.message}`
        }

        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                channel: channel,
                username: "FlowDesk Bot",
                text: messages[eventType] || `Event: ${eventType}`,
                icon_emoji: ":rocket:"
            })
        })

        if (!response.ok) {
            throw new Error(`Slack API error: ${response.statusText}`)
        }

        return { status: "sent" }
    }
}
