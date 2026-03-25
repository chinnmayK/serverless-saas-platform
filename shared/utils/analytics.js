// require('@aws-sdk/client-kinesis')

async function trackEvent(tenantId, eventName, properties = {}) {
    const record = {
        tenantId,
        event: eventName,
        properties,
        timestamp: new Date().toISOString(),
        // Partition key = tenantId ensures ordering per tenant
    }

    try {
        // Kinesis disabled - events logged locally only
        console.log('Analytics event (Kinesis disabled):', record)
    } catch { /* non-blocking */ }
}

module.exports = { trackEvent }