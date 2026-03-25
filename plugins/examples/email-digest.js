/**
 * Email Usage Digest Example
 * Sends a summary of tenant usage via SES or similar.
 */
module.exports = {
    supportsEvent: (eventType) => eventType === "billing.period_ended",

    execute: async ({ eventType, payload, config }) => {
        const { adminEmail, tenantName } = payload
        const { includeBreakdown = true } = config

        console.log(`Preparing email digest for ${adminEmail}`)

        const htmlBody = `
            <h1>${tenantName} Usage Digest</h1>
            <p>Your billing period has ended. Here is your summary:</p>
            <ul>
                <li>Total API Calls: ${payload.totalCalls}</li>
                <li>Plan: ${payload.plan}</li>
            </ul>
        `

        // Implementation would use AWS SES or similar here
        // await ses.sendEmail(...)

        return { status: "digest_queued", recipient: adminEmail }
    }
}
