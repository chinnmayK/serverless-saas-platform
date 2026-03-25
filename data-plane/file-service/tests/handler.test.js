const test = require('node:test')
const assert = require('node:assert')
const FileModel = require('../models/file')

test('FileModel.validateUpload should validate correct parameters', (t) => {
    const validParams = {
        filename: 'report.pdf',
        contentType: 'application/pdf'
    }
    assert.strictEqual(FileModel.validateUpload(validParams), true)
})

test('FileModel.validateUpload should throw if missing fields', (t) => {
    const invalidParams = {
        filename: 'report.pdf'
    }
    assert.throws(() => FileModel.validateUpload(invalidParams), /filename and contentType required/)
})

test('FileModel.formatMetadata should return correct object structure', (t) => {
    const meta = FileModel.formatMetadata('t1', 'u1', 'f1', 'k1', 'name', 'type')
    assert.strictEqual(meta.tenant_id, 't1')
    assert.strictEqual(meta.file_id, 'f1')
    assert.strictEqual(meta.status, 'pending')
    assert.ok(meta.created_at)
})
