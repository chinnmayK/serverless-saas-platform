// shared/utils/response.js
function success(data, statusCode = 200) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, data }),
  }
}

function error(message, statusCode = 500) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: false, error: message }),
  }
}

function paginated(items, nextToken = null) {
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ success: true, data: items, count: items.length, nextToken }),
  }
}

module.exports = { success, error, paginated }
