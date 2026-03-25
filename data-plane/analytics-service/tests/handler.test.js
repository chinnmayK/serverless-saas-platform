const test = require('node:test')
const assert = require('node:assert')
const UsageModel = require('../models/usage')

test('UsageModel.aggregateUsage should aggregate counts correctly', (t) => {
    const items = [
        { period_api: '2026-03#get_tasks', count: 10 },
        { period_api: '2026-03#create_task', count: 5 },
        { period_api: '2026-03#get_tasks', count: 2 }
    ]
    const result = UsageModel.aggregateUsage(items)
    assert.strictEqual(result.totalCalls, 17)
    assert.strictEqual(result.breakdown.get_tasks, 12)
    assert.strictEqual(result.breakdown.create_task, 5)
})

test('UsageModel.formatPeriod should return correct string', (t) => {
    const date = new Date(2026, 2, 17) // March is 2
    assert.strictEqual(UsageModel.formatPeriod(date), '2026-03')
})
