const { FirehoseClient, PutRecordCommand } = require("@aws-sdk/client-firehose")
const AuditModel = require("./models/audit")

const firehose = new FirehoseClient({ region: process.env.AWS_REGION || "us-east-1" })
const DELIVERY_STREAM_NAME = "flowdesk-audit-logs"

class AuditStreamer {
    /**
     * Streams an audit entry to Kinesis Firehose
     * @param {Object} entry - Raw audit log entry
     */
    static async stream(entry) {
        try {
            // Ensure data is valid and formatted
            AuditModel.validate(entry)
            const formatted = AuditModel.format(entry)

            // Firehose expects data with a newline for Athena/S3 processing
            const data = Buffer.from(JSON.stringify(formatted) + "\n")

            await firehose.send(new PutRecordCommand({
                DeliveryStreamName: DELIVERY_STREAM_NAME,
                Record: { Data: data }
            }))

            console.log(`[AuditStreamer] Successfully streamed ${formatted.action} for tenant ${formatted.tenant_id}`)
        } catch (err) {
            console.error("[AuditStreamer] Failed to stream audit event:", err.message)
            // In a production app, we might want to fallback to a secondary storage or DLQ
        }
    }
}

module.exports = AuditStreamer
