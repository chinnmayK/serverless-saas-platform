exports.supportsEvent = (eventType) => {
    return ["flowdesk.daily.digest"].includes(eventType)
}

exports.execute = async ({ tenantId, eventType, payload, config }) => {
    console.log(`Sending Email Digest for tenant ${tenantId}`)
}
