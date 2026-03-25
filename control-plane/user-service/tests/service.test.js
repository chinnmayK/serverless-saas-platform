const test = require('node:test')
const assert = require('node:assert')
const UserModel = require('../models/user')

test('UserModel.validateUser should validate correct user', (t) => {
    const validUser = {
        email: 'test@example.com',
        tenant_id: 'tenant_1',
        role: 'admin'
    }
    assert.strictEqual(UserModel.validateUser(validUser), true)
})

test('UserModel.validateUser should throw if missing fields', (t) => {
    const invalidUser = {
        email: 'test@example.com'
    }
    assert.throws(() => UserModel.validateUser(invalidUser), /Missing required field/)
})
