const test = require('node:test')
const assert = require('node:assert')
const PaymentModel = require('../models/payment')
const config = require('../config')

test('PaymentModel.validateInvoice should validate correct invoice', (t) => {
    const validInvoice = {
        tenantId: 'tenant_123',
        amount: '49.00',
        period: '2026-03'
    }
    assert.strictEqual(PaymentModel.validateInvoice(validInvoice), true)
})

test('PaymentModel.validateInvoice should throw if missing fields', (t) => {
    const invalidInvoice = {
        tenantId: 'tenant_123'
    }
    assert.throws(() => PaymentModel.validateInvoice(invalidInvoice), /Missing required field/)
})

test('Config should have plans defined', (t) => {
    assert.ok(config.PLANS.free)
    assert.ok(config.PLANS.pro)
    assert.ok(config.PLANS.enterprise)
})
