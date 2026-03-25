// data-plane/file-service/service.js
const { PutCommand, GetCommand, QueryCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb")
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3")
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner")
const { v4: uuidv4 } = require("uuid")
const db = require("../../shared/utils/dynamodb")
const { assertTenantKey } = require("../../shared/utils/s3Isolation")
const { publishEvent } = require("../../shared/utils/eventPublisher")
const { log } = require("../../shared/utils/logger")

// Use environment variables — NO hardcoded strings
const FILES_TABLE = process.env.FILES_TABLE || "flowdesk-files"
const FILES_BUCKET = process.env.FILES_BUCKET || "flowdesk-files-local"

// ── S3 client with LocalStack support ────────────────────────────────────────
const s3Config = { region: process.env.AWS_REGION || "us-east-1" }
if (process.env.USE_LOCALSTACK === "true") {
  s3Config.endpoint = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566"
  s3Config.credentials = { accessKeyId: "test", secretAccessKey: "test" }
  s3Config.forcePathStyle = true // required for LocalStack
}
const s3 = new S3Client(s3Config)

// ── createUploadUrl ───────────────────────────────────────────────────────────
async function createUploadUrl(tenantId, { fileName, contentType, sizeBytes }) {
  const fileId = uuidv4()
  const s3Key = `${tenantId}/files/${fileId}/${fileName}`

  // Enforce tenant S3 prefix ownership
  assertTenantKey(tenantId, s3Key)

  const now = new Date().toISOString()

  // Write file metadata to DynamoDB first
  await db.send(new PutCommand({
    TableName: FILES_TABLE,
    Item: {
      tenant_id: tenantId,
      file_id: fileId,
      file_name: fileName,
      content_type: contentType,
      size_bytes: sizeBytes || 0,
      s3_key: s3Key,
      status: "pending",
      created_at: now,
    },
  }))

  // Generate presigned upload URL (valid 15 minutes)
  const command = new PutObjectCommand({
    Bucket: FILES_BUCKET,
    Key: s3Key,
    ContentType: contentType,
  })

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 900 })

  log("info", "file-service", "createUploadUrl", { tenantId, fileId, fileName })

  return { fileId, uploadUrl, s3Key }
}

// ── confirmUpload ─────────────────────────────────────────────────────────────
async function confirmUpload(tenantId, fileId) {
  const result = await db.send(new GetCommand({
    TableName: FILES_TABLE,
    Key: { tenant_id: tenantId, file_id: fileId },
  }))

  if (!result.Item) throw new Error("File not found")
  if (result.Item.tenant_id !== tenantId) throw new Error("Forbidden")

  // Mark as uploaded
  await db.send(new PutCommand({
    TableName: FILES_TABLE,
    Item: { ...result.Item, status: "uploaded", updated_at: new Date().toISOString() },
  }))

  // Publish event to EventBridge
  await publishEvent("file.uploaded", {
    tenantId,
    fileId,
    fileName: result.Item.file_name,
    sizeBytes: result.Item.size_bytes,
  })

  return { fileId, status: "uploaded" }
}

// ── getDownloadUrl ────────────────────────────────────────────────────────────
async function getDownloadUrl(tenantId, fileId) {
  const result = await db.send(new GetCommand({
    TableName: FILES_TABLE,
    Key: { tenant_id: tenantId, file_id: fileId },
  }))

  if (!result.Item) throw new Error("File not found")
  if (result.Item.tenant_id !== tenantId) throw new Error("Forbidden")

  assertTenantKey(tenantId, result.Item.s3_key)

  const command = new GetObjectCommand({ Bucket: FILES_BUCKET, Key: result.Item.s3_key })
  const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 })

  return { fileId, downloadUrl, fileName: result.Item.file_name }
}

// ── listFiles ─────────────────────────────────────────────────────────────────
async function listFiles(tenantId) {
  const result = await db.send(new QueryCommand({
    TableName: FILES_TABLE,
    KeyConditionExpression: "tenant_id = :tid",
    ExpressionAttributeValues: { ":tid": tenantId },
  }))

  return result.Items || []
}

// ── deleteFile ────────────────────────────────────────────────────────────────
async function deleteFile(tenantId, fileId) {
  const result = await db.send(new GetCommand({
    TableName: FILES_TABLE,
    Key: { tenant_id: tenantId, file_id: fileId },
  }))

  if (!result.Item) throw new Error("File not found")
  if (result.Item.tenant_id !== tenantId) throw new Error("Forbidden")

  assertTenantKey(tenantId, result.Item.s3_key)

  await s3.send(new DeleteObjectCommand({ Bucket: FILES_BUCKET, Key: result.Item.s3_key }))

  await db.send(new DeleteCommand({
    TableName: FILES_TABLE,
    Key: { tenant_id: tenantId, file_id: fileId },
  }))

  return { fileId, deleted: true }
}

module.exports = { createUploadUrl, confirmUpload, getDownloadUrl, listFiles, deleteFile }
