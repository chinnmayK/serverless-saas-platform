const test = require('node:test')
const assert = require('node:assert')
const TenantModel = require('../models/tenant')

test('TenantModel.validateTenant should validate correct tenant', (t) => {
    const validTenant = {
        tenant_id: 'tenant_1',
        name: 'Test Tenant',
        plan: 'free',
        status: 'active'
    }
    assert.strictEqual(TenantModel.validateTenant(validTenant), true)
})

test('TenantModel.validateTenant should throw if missing fields', (t) => {
    const invalidTenant = {
        name: 'Test Tenant'
    }
    assert.throws(() => TenantModel.validateTenant(invalidTenant), /Missing required field/)
})
