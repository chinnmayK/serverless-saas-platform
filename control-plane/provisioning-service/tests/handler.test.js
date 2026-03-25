const test = require('node:test')
const assert = require('node:assert')
const ProvisioningModel = require('../models/provisioning')

test('ProvisioningModel.validateOnboarding should validate correct data', (t) => {
    const validData = {
        tenantId: 'tenant_xyz',
        name: 'XYZ Corp',
        adminEmail: 'admin@xyz.com'
    }
    assert.strictEqual(ProvisioningModel.validateOnboarding(validData), true)
})

test('ProvisioningModel.validateOnboarding should throw if missing fields', (t) => {
    const invalidData = {
        tenantId: 'tenant_xyz'
    }
    assert.throws(() => ProvisioningModel.validateOnboarding(invalidData), /Missing required field/)
})
