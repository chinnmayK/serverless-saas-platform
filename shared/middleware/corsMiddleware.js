function corsMiddleware(response) {
    return {
        ...response,
        headers: {
            ...response.headers,
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token,X-Tenant-Id",
            "Access-Control-Allow-Credentials": "true"
        }
    }
}

function handleOptions(event) {
    if (event.requestContext?.http?.method === "OPTIONS") {
        return corsMiddleware({ statusCode: 204, body: "" })
    }
    return null
}

module.exports = { corsMiddleware, handleOptions }
