const test = require('node:test')
const assert = require('node:assert')
const TaskModel = require('../models/task')

test('TaskModel.validateTask should validate title presence', (t) => {
    assert.strictEqual(TaskModel.validateTask({ title: 'Finish work' }), true)
    assert.throws(() => TaskModel.validateTask({}), /Task title is required/)
})

test('TaskModel.validateStatus should only allow valid statuses', (t) => {
    assert.strictEqual(TaskModel.validateStatus('in-progress'), true)
    assert.throws(() => TaskModel.validateStatus('invalid'), /Invalid status/)
})
