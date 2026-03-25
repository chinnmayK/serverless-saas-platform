#!/usr/bin/env node
// scripts/init-aws-resources.js
// Creates all DynamoDB tables, S3 buckets, and EventBridge bus in LocalStack
// Uses AWS SDK directly — no awslocal CLI, no aws CLI needed at all.

const { DynamoDBClient, CreateTableCommand, ListTablesCommand } = require("@aws-sdk/client-dynamodb")
const { S3Client, CreateBucketCommand, HeadBucketCommand } = require("@aws-sdk/client-s3")
const { EventBridgeClient, CreateEventBusCommand, DescribeEventBusCommand } = require("@aws-sdk/client-eventbridge")

const ENDPOINT = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566"
const REGION   = "us-east-1"
const CREDS    = { accessKeyId: "test", secretAccessKey: "test" }

const dynamo = new DynamoDBClient({ endpoint: ENDPOINT, region: REGION, credentials: CREDS })
const s3     = new S3Client({ endpoint: ENDPOINT, region: REGION, credentials: CREDS, forcePathStyle: true })
const eb     = new EventBridgeClient({ endpoint: ENDPOINT, region: REGION, credentials: CREDS })

// ── Colour helpers ────────────────────────────────────────────────────────────
const green  = (s) => `\x1b[32m${s}\x1b[0m`
const yellow = (s) => `\x1b[33m${s}\x1b[0m`
const red    = (s) => `\x1b[31m${s}\x1b[0m`
const bold   = (s) => `\x1b[1m${s}\x1b[0m`

// ── DynamoDB table definitions ────────────────────────────────────────────────
const TABLES = [
  {
    TableName: "flowdesk-tenants",
    AttributeDefinitions: [{ AttributeName: "tenant_id", AttributeType: "S" }],
    KeySchema:            [{ AttributeName: "tenant_id", KeyType: "HASH" }],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-users",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "user_id",   AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "user_id",   KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-tasks",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "task_id",   AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "task_id",   KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-files",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "file_id",   AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "file_id",   KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-usage",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "record_id", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "record_id", KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-api-keys",
    AttributeDefinitions: [{ AttributeName: "tenant_id", AttributeType: "S" }],
    KeySchema:            [{ AttributeName: "tenant_id", KeyType: "HASH" }],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-tenant-features",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "feature",   AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "feature",   KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-tenant-plugins",
    AttributeDefinitions: [
      { AttributeName: "tenant_id",   AttributeType: "S" },
      { AttributeName: "plugin_name", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id",   KeyType: "HASH" },
      { AttributeName: "plugin_name", KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-webhooks",
    AttributeDefinitions: [
      { AttributeName: "tenant_id",  AttributeType: "S" },
      { AttributeName: "webhook_id", AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id",  KeyType: "HASH" },
      { AttributeName: "webhook_id", KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "flowdesk-audit-logs",
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "log_id",    AttributeType: "S" },
    ],
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "log_id",    KeyType: "RANGE" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
]

const BUCKETS = ["flowdesk-files-local", "flowdesk-audit-logs-local"]
const EVENT_BUS = "flowdesk-events"

// ── Helpers ───────────────────────────────────────────────────────────────────
async function tableExists(name) {
  try {
    const { TableNames } = await dynamo.send(new ListTablesCommand({}))
    return TableNames.includes(name)
  } catch { return false }
}

async function bucketExists(name) {
  try {
    await s3.send(new HeadBucketCommand({ Bucket: name }))
    return true
  } catch { return false }
}

async function eventBusExists(name) {
  try {
    await eb.send(new DescribeEventBusCommand({ Name: name }))
    return true
  } catch { return false }
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(bold("\n🚀 FlowDesk — LocalStack Resource Init\n"))
  console.log(`   Endpoint : ${ENDPOINT}`)
  console.log(`   Region   : ${REGION}\n`)

  // ── DynamoDB tables ─────────────────────────────────────────────────────────
  console.log(bold("── DynamoDB Tables ──────────────────────────────"))
  for (const def of TABLES) {
    const exists = await tableExists(def.TableName)
    if (exists) {
      console.log(`  ${yellow("skip")}  ${def.TableName}  (already exists)`)
      continue
    }
    try {
      await dynamo.send(new CreateTableCommand(def))
      console.log(`  ${green("created")}  ${def.TableName}`)
    } catch (err) {
      console.log(`  ${red("error")}   ${def.TableName}  — ${err.message}`)
      process.exit(1)
    }
  }

  // ── S3 buckets ──────────────────────────────────────────────────────────────
  console.log(bold("\n── S3 Buckets ───────────────────────────────────"))
  for (const bucket of BUCKETS) {
    const exists = await bucketExists(bucket)
    if (exists) {
      console.log(`  ${yellow("skip")}  ${bucket}  (already exists)`)
      continue
    }
    try {
      await s3.send(new CreateBucketCommand({ Bucket: bucket }))
      console.log(`  ${green("created")}  ${bucket}`)
    } catch (err) {
      console.log(`  ${red("error")}   ${bucket}  — ${err.message}`)
      process.exit(1)
    }
  }

  // ── EventBridge bus ─────────────────────────────────────────────────────────
  console.log(bold("\n── EventBridge ──────────────────────────────────"))
  const busExists = await eventBusExists(EVENT_BUS)
  if (busExists) {
    console.log(`  ${yellow("skip")}  ${EVENT_BUS}  (already exists)`)
  } else {
    try {
      await eb.send(new CreateEventBusCommand({ Name: EVENT_BUS }))
      console.log(`  ${green("created")}  ${EVENT_BUS}`)
    } catch (err) {
      console.log(`  ${red("error")}   ${EVENT_BUS}  — ${err.message}`)
      process.exit(1)
    }
  }

  console.log(bold("\n✅  All resources ready.\n"))
}

main().catch((err) => {
  console.error(red("\n❌  Init failed: " + err.message))
  console.error(err.stack)
  process.exit(1)
})
