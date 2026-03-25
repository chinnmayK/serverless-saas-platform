const { log } = require("../utils/logger")

function metricsMiddleware(handler) {
    return async (event, context) => {
        const start = Date.now()
        const response = await handler(event, context)
        const duration = Date.now() - start

        log("info", "metrics", "request", {
            path: event.requestContext?.http?.path,
            method: event.requestContext?.http?.method,
            durationMs: duration,
            statusCode: response.statusCode,
            tenantId: event.tenantContext?.tenantId
        })

        return response
    }
}

module.exports = metricsMiddleware
