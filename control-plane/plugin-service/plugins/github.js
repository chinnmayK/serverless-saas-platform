exports.supportsEvent = (eventType) => {
    return ["flowdesk.task.created", "flowdesk.task.completed"].includes(eventType)
}

exports.execute = async ({ tenantId, eventType, payload, config }) => {
    console.log(`GitHub Sync for tenant ${tenantId}: ${eventType}`)
    // Simulation of GitHub API call
    // await fetch(config.webhookUrl, { method: 'POST', body: JSON.stringify(payload) })
}
