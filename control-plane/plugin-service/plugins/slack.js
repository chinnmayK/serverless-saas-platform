module.exports = {
    supportsEvent: (evt) => ["task.created", "task.completed", "file.uploaded"].includes(evt),

    execute: async ({ eventType, payload, config }) => {
        const { webhookUrl } = config
        const messages = {
            "task.created": `New task created: "${payload.title}"`,
            "task.completed": `Task completed: "${payload.title}" by ${payload.completedBy}`,
            "file.uploaded": `New file uploaded: ${payload.filename}`
        }
        await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: messages[eventType] })
        })
    }
}