const test = require('node:test')
const assert = require('node:assert')
const FeatureModel = require('../models/feature')

test('FeatureModel.validateFlag should validate correct flag', (t) => {
    const validFlag = {
        name: 'new-ui',
        enabled: true,
        tenantId: 'tenant_abc'
    }
    assert.strictEqual(FeatureModel.validateFlag(validFlag), true)
})

test('FeatureModel.validateFlag should throw if missing fields', (t) => {
    const invalidFlag = {
        name: 'new-ui'
    }
    assert.throws(() => FeatureModel.validateFlag(invalidFlag), /Missing required field/)
})
