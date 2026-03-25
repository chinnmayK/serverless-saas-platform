// scripts/init-db.js
// Creates all FlowDesk DynamoDB tables in the local container.
// Run once after docker compose up.
// Usage: node scripts/init-db.js

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env.local") })

const { DynamoDBClient, CreateTableCommand, ListTablesCommand } = require("@aws-sdk/client-dynamodb")

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "us-east-1",
  endpoint: process.env.DYNAMODB_ENDPOINT || "http://localhost:8000",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
  },
})

const tables = [
  // ── Single key (hash only) ─────────────────────────────────────────────────
  {
    TableName: "flowdesk-tenants",
    KeySchema: [{ AttributeName: "tenant_id", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "tenant_id", AttributeType: "S" }],
  },
  {
    TableName: "flowdesk-api-keys",
    KeySchema: [{ AttributeName: "tenant_id", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "tenant_id", AttributeType: "S" }],
  },

  // ── Composite key (hash + range) ───────────────────────────────────────────
  {
    TableName: "flowdesk-users",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "user_id",   KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "user_id",   AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-tasks",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "task_id",   KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "task_id",   AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-files",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "file_id",   KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "file_id",   AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-usage",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "record_id", KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "record_id", AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-tenant-features",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "feature",   KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "feature",   AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-tenant-plugins",
    KeySchema: [
      { AttributeName: "tenant_id",   KeyType: "HASH" },
      { AttributeName: "plugin_name", KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id",   AttributeType: "S" },
      { AttributeName: "plugin_name", AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-webhooks",
    KeySchema: [
      { AttributeName: "tenant_id",  KeyType: "HASH" },
      { AttributeName: "webhook_id", KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id",  AttributeType: "S" },
      { AttributeName: "webhook_id", AttributeType: "S" },
    ],
  },
  {
    TableName: "flowdesk-audit-logs",
    KeySchema: [
      { AttributeName: "tenant_id", KeyType: "HASH" },
      { AttributeName: "log_id",    KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "tenant_id", AttributeType: "S" },
      { AttributeName: "log_id",    AttributeType: "S" },
    ],
  },
]

async function main() {
  console.log("\n🔧  FlowDesk — DynamoDB Local Table Setup")
  console.log(`    Endpoint: ${process.env.DYNAMODB_ENDPOINT || "http://localhost:8000"}\n`)

  // Check connection first
  try {
    await client.send(new ListTablesCommand({}))
    console.log("✅  Connected to DynamoDB Local\n")
  } catch (err) {
    console.error("❌  Cannot connect to DynamoDB Local.")
    console.error("    Make sure the container is running:")
    console.error("    docker compose -f docker-compose.local.yml up -d\n")
    process.exit(1)
  }

  // Get existing tables
  const existing = await client.send(new ListTablesCommand({}))
  const existingNames = new Set(existing.TableNames || [])

  // Create each table
  for (const table of tables) {
    if (existingNames.has(table.TableName)) {
      console.log(`  ⏭   ${table.TableName} — already exists, skipping`)
      continue
    }

    try {
      await client.send(new CreateTableCommand({
        ...table,
        BillingMode: "PAY_PER_REQUEST",
      }))
      console.log(`  ✅  ${table.TableName} — created`)
    } catch (err) {
      if (err.name === "ResourceInUseException") {
        console.log(`  ⏭   ${table.TableName} — already exists`)
      } else {
        console.error(`  ❌  ${table.TableName} — FAILED: ${err.message}`)
      }
    }
  }

  // Final list
  const final = await client.send(new ListTablesCommand({}))
  console.log(`\n✅  Done. ${final.TableNames.length} tables in DynamoDB Local:`)
  final.TableNames.forEach(t => console.log(`    - ${t}`))
  console.log("\n🌐  Browse tables at: http://localhost:8001\n")
}

main().catch(err => {
  console.error("Fatal:", err.message)
  process.exit(1)
})
