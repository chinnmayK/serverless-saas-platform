// shared/utils/eventPublisher.js
// Local dev only - events are logged to console only.
// No EventBridge. No AWS. Safe to call from any service.

const { log } = require("./logger")

async function publishEvent(detailType, detail, source = "saas.flowdesk") {
  log("info", "eventPublisher", "LOCAL_EVENT", {
    detailType,
    source,
    detail,
    note: "EventBridge disabled — event logged locally only",
  })
  
  return { FailedEntryCount: 0 }
}

module.exports = { publishEvent }
