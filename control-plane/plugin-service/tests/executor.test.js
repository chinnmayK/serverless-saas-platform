const test = require('node:test')
const assert = require('node:assert')
const config = require('../config')

test('Plugin config should have defaults', (t) => {
    assert.strictEqual(typeof config.EXECUTOR.TIMEOUT_MS, 'number')
    assert.strictEqual(typeof config.EXECUTOR.MEMORY_MB, 'number')
    assert.ok(config.TABLES.PLUGINS)
})
