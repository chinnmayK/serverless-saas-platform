/**
 * Simple JWT payload decoder (browser/lambda compatible)
 * Note: Validation is done by API Gateway, this is just for reading the token
 */
function decodeJWT(token) {
    try {
        const base64Url = token.split('.')[1]
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
        const jsonPayload = decodeURIComponent(Buffer.from(base64, 'base64').toString('utf8').split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        }).join(''))

        return JSON.parse(jsonPayload)
    } catch (e) {
        return null
    }
}

function isValid(token) {
    const payload = decodeJWT(token)
    if (!payload) return false
    
    // Check expiration
    const now = Math.floor(Date.now() / 1000)
    if (payload.exp && payload.exp < now) return false
    
    return true
}

module.exports = { decodeJWT, isValid }
