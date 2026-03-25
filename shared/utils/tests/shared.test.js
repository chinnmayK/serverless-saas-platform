const test = require('node:test')
const assert = require('node:assert')
const validators = require('../validators')
const { isolateQuery } = require('../tenantIsolation')
const errorCodes = require('../errorCodes')

test('Validators work correctly', (t) => {
    assert.ok(validators.isEmail('test@example.com'))
    assert.ok(!validators.isEmail('invalid-email'))
    assert.ok(validators.isNotEmpty('hello'))
})

test('Tenant isolation query helper works', (t) => {
    const params = isolateQuery('tenant_1', { KeyConditionExpression: 'id = :id', ExpressionAttributeValues: { ':id': '123' } })
    assert.strictEqual(params.ExpressionAttributeValues[':tid'], 'tenant_1')
    assert.ok(params.KeyConditionExpression.includes('tenant_id = :tid'))
})

test('Error codes are defined', (t) => {
    assert.ok(errorCodes.AUTH_ERROR)
    assert.ok(errorCodes.INTERNAL_SERVER_ERROR)
})
