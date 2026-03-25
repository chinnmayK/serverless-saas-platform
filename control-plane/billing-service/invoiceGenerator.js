const { PutObjectCommand, S3Client } = require("@aws-sdk/client-s3")
const config = require("./config")
const PaymentModel = require("./models/payment")

const s3 = new S3Client({ region: config.REGION })

class InvoiceGenerator {
    /**
     * Generate and save invoice for a tenant
     */
    static async generateInvoice(tenantId, usageSummary, period) {
        const invoice = PaymentModel.formatInvoice(
            tenantId,
            period,
            usageSummary.plan,
            usageSummary.totalCalls,
            usageSummary.totalAmount
        )

        // Add detailed breakdown for richer reporting
        invoice.breakdown = {
            baseCharge: usageSummary.baseAmount.toFixed(2),
            overageCharge: usageSummary.overageAmount.toFixed(2)
        }

        PaymentModel.validateInvoice(invoice)

        await s3.send(new PutObjectCommand({
            Bucket: config.S3.BUCKET,
            Key: `${tenantId}/invoices/${period}.json`,
            Body: JSON.stringify(invoice),
            ContentType: "application/json"
        }))

        return invoice
    }
}

module.exports = InvoiceGenerator
