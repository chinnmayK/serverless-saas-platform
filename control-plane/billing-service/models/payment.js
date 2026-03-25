class PaymentModel {
    /**
     * Minimal validation for payment/invoice objects
     * @param {Object} invoice 
     */
    static validateInvoice(invoice) {
        const required = ['tenantId', 'amount', 'period']
        for (const field of required) {
            if (!invoice[field]) {
                throw new Error(`Missing required field: ${field}`)
            }
        }
        if (isNaN(parseFloat(invoice.amount))) {
            throw new Error('Invalid amount')
        }
        return true
    }

    /**
     * Map tenant data to billing period usage
     */
    static formatInvoice(tenantId, period, plan, usage, amount) {
        return {
            tenantId,
            period,
            plan,
            totalCalls: usage,
            amount: amount.toFixed(2),
            generatedAt: new Date().toISOString(),
            status: 'draft'
        }
    }
}

module.exports = PaymentModel
