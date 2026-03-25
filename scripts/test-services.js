#!/usr/bin/env node
// scripts/test-services.js
// End-to-end smoke test for all local services.
// Uses Node.js built-in fetch — no curl, no postman, no extra deps.

const green  = (s) => `\x1b[32m✔  ${s}\x1b[0m`
const red    = (s) => `\x1b[31m✘  ${s}\x1b[0m`
const yellow = (s) => `\x1b[33m⚠  ${s}\x1b[0m`
const bold   = (s) => `\x1b[1m${s}\x1b[0m`
const dim    = (s) => `\x1b[2m${s}\x1b[0m`

const BASE = {
  tenant:  "http://localhost:3003",
  billing: "http://localhost:3005",
  file:    "http://localhost:3001",
  task:    "http://localhost:3002",
}

let tenantId = null
let taskId   = null
let fileId   = null
let passed   = 0
let failed   = 0

async function test(label, fn) {
  try {
    await fn()
    console.log(green(label))
    passed++
  } catch (err) {
    console.log(red(label))
    console.log(dim("   " + err.message))
    failed++
  }
}

async function post(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(json)}`)
  return json
}

async function get(url, headers = {}) {
  const res = await fetch(url, { headers })
  const json = await res.json()
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(json)}`)
  return json
}

async function checkAlive(name, url) {
  try {
    await fetch(url + "/health").catch(() => {})
    // Even a 404 means the server is alive
    return true
  } catch {
    return false
  }
}

// ── Tests ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log(bold("\n🧪  FlowDesk — Service Smoke Tests\n"))

  // ── Reachability checks ───────────────────────────────────────────────────
  console.log(bold("── Service Reachability ─────────────────────────"))
  for (const [name, url] of Object.entries(BASE)) {
    await test(`${name}-service reachable on ${url}`, async () => {
      const res = await fetch(url + "/health").catch(() => ({ status: 0 }))
      // 404 means server is up (no /health route is fine), 0 means unreachable
      if (res.status === 0 || res.status === undefined) {
        throw new Error(`Cannot connect to ${url} — is the service running?`)
      }
    })
  }

  // ── Tenant service ────────────────────────────────────────────────────────
  console.log(bold("\n── Tenant Service ───────────────────────────────"))

  await test("POST /signup — create tenant", async () => {
    const res = await post(`${BASE.tenant}/signup`, {
      name: "Acme Corp",
      plan: "pro",
      adminEmail: "admin@acme.com",
    })
    if (!res.data?.tenantId) throw new Error("No tenantId in response: " + JSON.stringify(res))
    tenantId = res.data.tenantId
    console.log(dim(`   tenantId = ${tenantId}`))
  })

  await test("POST /signup — returns provisioning status", async () => {
    const res = await post(`${BASE.tenant}/signup`, {
      name: "TechStartup Inc",
      plan: "free",
      adminEmail: "cto@techstartup.com",
    })
    if (res.data?.status !== "provisioning") {
      throw new Error(`Expected status=provisioning, got: ${res.data?.status}`)
    }
  })

  await test("POST /signup — rejects missing adminEmail", async () => {
    const res = await fetch(`${BASE.tenant}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Bad Corp" }),
    })
    if (res.status !== 400) throw new Error(`Expected 400, got ${res.status}`)
  })

  // ── Task service ───────────────────────────────────────────────────────────
  console.log(bold("\n── Task Service ─────────────────────────────────"))

  if (!tenantId) {
    console.log(yellow("Skipping task tests — no tenantId from tenant creation"))
  } else {
    await test("POST /tasks — create task", async () => {
      const res = await post(`${BASE.task}/tasks`, {
        tenantId,
        title: "Set up CI pipeline",
        priority: "high",
        description: "Configure GitHub Actions",
      })
      if (!res.data?.task_id && !res.data?.taskId) {
        throw new Error("No task_id in response: " + JSON.stringify(res))
      }
      taskId = res.data?.task_id || res.data?.taskId
      console.log(dim(`   taskId = ${taskId}`))
    })

    await test("GET /tasks — list tasks", async () => {
      const res = await get(`${BASE.task}/tasks?tenantId=${tenantId}`)
      if (!Array.isArray(res.data)) throw new Error("Expected array, got: " + JSON.stringify(res))
      if (res.data.length === 0) throw new Error("No tasks returned after creation")
    })

    await test("POST /tasks — rejects missing title", async () => {
      const res = await fetch(`${BASE.task}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId }),
      })
      if (res.status !== 400) throw new Error(`Expected 400, got ${res.status}`)
    })
  }

  // ── Billing service ────────────────────────────────────────────────────────
  console.log(bold("\n── Billing Service ──────────────────────────────"))

  if (!tenantId) {
    console.log(yellow("Skipping billing tests — no tenantId"))
  } else {
    await test("POST /billing/record — create usage record", async () => {
      const res = await post(`${BASE.billing}/billing/record`, {
        tenantId,
        apiCalls: 250,
        storageBytes: 1048576,
      })
      if (!res.data?.recordId && !res.recordId) {
        throw new Error("No recordId in response: " + JSON.stringify(res))
      }
    })

    await test("POST /billing/calculate — calculate usage", async () => {
      const res = await post(`${BASE.billing}/billing/calculate`, { tenantId })
      if (res.data?.apiCalls === undefined && res.apiCalls === undefined) {
        throw new Error("No apiCalls in response: " + JSON.stringify(res))
      }
    })

    await test("POST /billing/invoice — generate invoice", async () => {
      const res = await post(`${BASE.billing}/billing/invoice`, { tenantId })
      if (!res.data?.invoiceId && !res.invoiceId) {
        throw new Error("No invoiceId in response: " + JSON.stringify(res))
      }
    })
  }

  // ── File service ───────────────────────────────────────────────────────────
  console.log(bold("\n── File Service ─────────────────────────────────"))

  if (!tenantId) {
    console.log(yellow("Skipping file tests — no tenantId"))
  } else {
    await test("POST /files/upload-url — get presigned URL", async () => {
      const res = await post(`${BASE.file}/files/upload-url`, {
        tenantId,
        fileName: "requirements.pdf",
        contentType: "application/pdf",
        sizeBytes: 204800,
      })
      if (!res.data?.uploadUrl && !res.uploadUrl) {
        throw new Error("No uploadUrl in response: " + JSON.stringify(res))
      }
      fileId = res.data?.fileId || res.fileId
      console.log(dim(`   fileId = ${fileId}`))
    })

    await test("GET /files — list files", async () => {
      const res = await get(`${BASE.file}/files?tenantId=${tenantId}`)
      if (!Array.isArray(res.data) && !Array.isArray(res.files)) {
        throw new Error("Expected array: " + JSON.stringify(res))
      }
    })
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(bold("\n─────────────────────────────────────────────────"))
  const total = passed + failed
  if (failed === 0) {
    console.log(`\x1b[32m${bold("✅  All tests passed")}  (${passed}/${total})\x1b[0m\n`)
    process.exit(0)
  } else {
    console.log(`\x1b[31m${bold("❌  Some tests failed")}  (${passed} passed, ${failed} failed / ${total} total)\x1b[0m\n`)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(red("Test runner crashed: " + err.message))
  process.exit(1)
})
