// shared/utils/logger.js
const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 }
const MIN = LEVELS[process.env.LOG_LEVEL || "info"] ?? 1

function log(level, service, action, meta = {}) {
  if ((LEVELS[level] ?? 1) < MIN) return
  const entry = {
    ts: new Date().toISOString(),
    level,
    service,
    action,
    ...meta,
  }
  const out = JSON.stringify(entry)
  if (level === "error") console.error(out)
  else if (level === "warn") console.warn(out)
  else console.log(out)
}

module.exports = { log }
