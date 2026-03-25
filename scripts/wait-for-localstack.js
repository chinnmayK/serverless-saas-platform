#!/usr/bin/env node
// scripts/wait-for-localstack.js
// Polls LocalStack health endpoint until it responds.
// Used between "docker compose up" and resource init.
// No shell scripts, no sleep commands — pure Node.js.

const ENDPOINT    = process.env.LOCALSTACK_ENDPOINT || "http://localhost:4566"
const HEALTH_URL  = `${ENDPOINT}/_localstack/health`
const MAX_WAIT_MS = 60000   // 60 seconds max
const POLL_MS     = 2000    // check every 2 seconds

const bold  = (s) => `\x1b[1m${s}\x1b[0m`
const green = (s) => `\x1b[32m${s}\x1b[0m`
const red   = (s) => `\x1b[31m${s}\x1b[0m`

async function isReady() {
  try {
    const res  = await fetch(HEALTH_URL)
    const json = await res.json()
    const services = json.services || {}
    // Must have dynamodb + s3 + events all running
    return (
      services.dynamodb === "running" &&
      services.s3       === "running" &&
      services.events   === "running"
    )
  } catch {
    return false
  }
}

async function main() {
  console.log(bold(`\n⏳  Waiting for LocalStack at ${ENDPOINT} ...\n`))

  const start = Date.now()
  let dots = 0

  while (Date.now() - start < MAX_WAIT_MS) {
    const ready = await isReady()
    if (ready) {
      console.log(green("\n✅  LocalStack is ready!\n"))
      process.exit(0)
    }
    process.stdout.write(".")
    dots++
    if (dots % 30 === 0) process.stdout.write("\n")
    await new Promise((r) => setTimeout(r, POLL_MS))
  }

  console.error(red(`\n\n❌  LocalStack did not become ready within ${MAX_WAIT_MS / 1000}s`))
  console.error("    Check: docker compose -f docker-compose.local.yml logs localstack\n")
  process.exit(1)
}

main()
