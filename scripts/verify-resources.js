#!/usr/bin/env node
// scripts/verify-resources.js
// Checks that every DynamoDB table, S3 bucket, and EventBridge bus
// exists in LocalStack. Prints a clear pass/fail for each.
// No awslocal or aws CLI needed.

const { DynamoDBClient, ListTablesCommand, DescribeTableCommand } = require("@aws-sdk/client-dynamodb")
const { S3Client, ListBucketsCommand } = require("@aws-sdk/client-s3")
const { EventBridgeClient, ListEventBusesCommand } = require("@aws-sdk/client-eventbridge")

const ENDPOINT = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566"
const REGION   = "us-east-1"
const CREDS    = { accessKeyId: "test", secretAccessKey: "test" }

const dynamo = new DynamoDBClient({ endpoint: ENDPOINT, region: REGION, credentials: CREDS })
const s3     = new S3Client({ endpoint: ENDPOINT, region: REGION, credentials: CREDS, forcePathStyle: true })
const eb     = new EventBridgeClient({ endpoint: ENDPOINT, region: REGION, credentials: CREDS })

const green = (s) => `\x1b[32m✔  ${s}\x1b[0m`
const red   = (s) => `\x1b[31m✘  ${s}\x1b[0m`
const bold  = (s) => `\x1b[1m${s}\x1b[0m`

const EXPECTED_TABLES = [
  "flowdesk-tenants",
  "flowdesk-users",
  "flowdesk-tasks",
  "flowdesk-files",
  "flowdesk-usage",
  "flowdesk-api-keys",
  "flowdesk-tenant-features",
  "flowdesk-tenant-plugins",
  "flowdesk-webhooks",
  "flowdesk-audit-logs",
]

const EXPECTED_BUCKETS = [
  "flowdesk-files-local",
  "flowdesk-audit-logs-local",
]

const EXPECTED_BUSES = ["flowdesk-events"]

async function main() {
  console.log(bold("\n🔍  FlowDesk — Resource Verification\n"))

  let allOk = true

  // ── DynamoDB ────────────────────────────────────────────────────────────────
  console.log(bold("── DynamoDB Tables ──────────────────────────────"))
  let existingTables = []
  try {
    const res = await dynamo.send(new ListTablesCommand({}))
    existingTables = res.TableNames || []
  } catch (err) {
    console.log(red("Cannot reach DynamoDB — is LocalStack running on port 4566?"))
    process.exit(1)
  }

  for (const t of EXPECTED_TABLES) {
    if (existingTables.includes(t)) {
      console.log(green(t))
    } else {
      console.log(red(t + "  ← MISSING — run: node scripts/init-aws-resources.js"))
      allOk = false
    }
  }

  // ── S3 ──────────────────────────────────────────────────────────────────────
  console.log(bold("\n── S3 Buckets ───────────────────────────────────"))
  let existingBuckets = []
  try {
    const res = await s3.send(new ListBucketsCommand({}))
    existingBuckets = (res.Buckets || []).map((b) => b.Name)
  } catch (err) {
    console.log(red("Cannot reach S3 — " + err.message))
    allOk = false
  }

  for (const b of EXPECTED_BUCKETS) {
    if (existingBuckets.includes(b)) {
      console.log(green(b))
    } else {
      console.log(red(b + "  ← MISSING"))
      allOk = false
    }
  }

  // ── EventBridge ─────────────────────────────────────────────────────────────
  console.log(bold("\n── EventBridge Buses ────────────────────────────"))
  let existingBuses = []
  try {
    const res = await eb.send(new ListEventBusesCommand({}))
    existingBuses = (res.EventBuses || []).map((b) => b.Name)
  } catch (err) {
    console.log(red("Cannot reach EventBridge — " + err.message))
    allOk = false
  }

  for (const bus of EXPECTED_BUSES) {
    if (existingBuses.includes(bus)) {
      console.log(green(bus))
    } else {
      console.log(red(bus + "  ← MISSING"))
      allOk = false
    }
  }

  // ── Summary ─────────────────────────────────────────────────────────────────
  console.log("")
  if (allOk) {
    console.log(bold("\x1b[32m✅  All resources present. Ready to start services.\x1b[0m\n"))
    process.exit(0)
  } else {
    console.log(bold("\x1b[31m❌  Some resources are missing. Run: node scripts/init-aws-resources.js\x1b[0m\n"))
    process.exit(1)
  }
}

main()
