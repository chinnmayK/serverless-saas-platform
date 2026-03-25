// control-plane/billing-service/billing.js
const { PutCommand, QueryCommand, GetCommand } = require("@aws-sdk/lib-dynamodb")
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3")
const { v4: uuidv4 } = require("uuid")
const db = require("../../shared/utils/dynamodb")
const { log } = require("../../shared/utils/logger")

const USAGE_TABLE = process.env.USAGE_TABLE || "flowdesk-usage"
const FILES_BUCKET = process.env.FILES_BUCKET || "flowdesk-files-local"

// ── S3 client with LocalStack support ────────────────────────────────────────
const s3Config = { region: process.env.AWS_REGION || "us-east-1" }
if (process.env.USE_LOCALSTACK === "true") {
  s3Config.endpoint = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566"
  s3Config.credentials = { accessKeyId: "test", secretAccessKey: "test" }
  s3Config.forcePathStyle = true
}
const s3 = new S3Client(s3Config)

// ── Lambda handler (required by Terraform handler = "billing.handler") ────────
exports.handler = async (event) => {
  // Supports both direct Lambda invoke (from Step Functions) and API Gateway
  let action, tenantId, payload

  if (event.action) {
    // Direct invocation (e.g. from Step Functions or EventBridge)
    ;({ action, tenantId, ...payload } = event)
  } else {
    // API Gateway v2
    const body = JSON.parse(event.body || "{}")
    ;({ action, tenantId, ...payload } = body)
  }

  log("info", "billing-service", "handler", { action, tenantId })

  switch (action) {
    case "calculate":
      return calculateUsage(tenantId, payload)
    case "invoice":
      return generateInvoice(tenantId, payload)
    case "record":
      return createBillingRecord(tenantId, payload)
    default:
      return { statusCode: 400, body: JSON.stringify({ error: "Unknown action" }) }
  }
}

// ── createBillingRecord ───────────────────────────────────────────────────────
async function createBillingRecord(tenantId, { apiCalls = 0, storageBytes = 0, period }) {
  const recordId = uuidv4()
  const now = new Date().toISOString()

  await db.send(new PutCommand({
    TableName: USAGE_TABLE,
    Item: {
      tenant_id: tenantId,
      record_id: recordId,
      api_calls: apiCalls,
      storage_bytes: storageBytes,
      period: period || now.slice(0, 7), // YYYY-MM
      created_at: now,
    },
  }))

  log("info", "billing-service", "createBillingRecord", { tenantId, recordId })
  return { statusCode: 200, body: JSON.stringify({ recordId }) }
}

// ── calculateUsage ────────────────────────────────────────────────────────────
async function calculateUsage(tenantId, { period }) {
  const targetPeriod = period || new Date().toISOString().slice(0, 7)

  const result = await db.send(new QueryCommand({
    TableName: USAGE_TABLE,
    KeyConditionExpression: "tenant_id = :tid",
    FilterExpression: "#period = :period",
    ExpressionAttributeNames: { "#period": "period" },
    ExpressionAttributeValues: {
      ":tid": tenantId,
      ":period": targetPeriod,
    },
  }))

  const totals = (result.Items || []).reduce(
    (acc, item) => {
      acc.apiCalls += item.api_calls || 0
      acc.storageBytes += item.storage_bytes || 0
      return acc
    },
    { apiCalls: 0, storageBytes: 0 }
  )

  log("info", "billing-service", "calculateUsage", { tenantId, period: targetPeriod, totals })
  return { statusCode: 200, body: JSON.stringify({ tenantId, period: targetPeriod, ...totals }) }
}

// ── generateInvoice ───────────────────────────────────────────────────────────
async function generateInvoice(tenantId, { period }) {
  const usageResult = JSON.parse((await calculateUsage(tenantId, { period })).body)

  const invoice = {
    invoiceId: `inv_${uuidv4().slice(0, 12)}`,
    tenantId,
    period: usageResult.period,
    apiCalls: usageResult.apiCalls,
    storageBytes: usageResult.storageBytes,
    generatedAt: new Date().toISOString(),
    // Simplified pricing: $0.001 per API call over free tier
    amount: Math.max(0, (usageResult.apiCalls - 1000) * 0.001).toFixed(2),
  }

  const key = `${tenantId}/invoices/${invoice.period}/${invoice.invoiceId}.json`

  await s3.send(new PutObjectCommand({
    Bucket: FILES_BUCKET,
    Key: key,
    Body: JSON.stringify(invoice),
    ContentType: "application/json",
  }))

  log("info", "billing-service", "generateInvoice", { tenantId, invoiceId: invoice.invoiceId })
  return { statusCode: 200, body: JSON.stringify(invoice) }
}

module.exports = { createBillingRecord, calculateUsage, generateInvoice }