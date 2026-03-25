const test = require('node:test')
const assert = require('node:assert')
const UserModel = require('../models/user')

test('UserModel.validateInvitation should validate email presence', (t) => {
    assert.strictEqual(UserModel.validateInvitation({ email: 'test@example.com' }), true)
    assert.throws(() => UserModel.validateInvitation({}), /Email is required/)
})

test('UserModel.validateInvitation should validate roles', (t) => {
    assert.strictEqual(UserModel.validateInvitation({ email: 't@e.com', role: 'admin' }), true)
    assert.throws(() => UserModel.validateInvitation({ email: 't@e.com', role: 'root' }), /Invalid role/)
})
