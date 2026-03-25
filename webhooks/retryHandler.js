const https = require("https")
const http = require("http")

class RetryHandler {
    /**
     * Deliver a webhook with exponential backoff
     */
    static async deliverWithRetry(webhook, payload, attempt = 1, maxAttempts = 3) {
        const body = JSON.stringify(payload)
        const signature = require("./signatureVerifier").sign(body, webhook.secret)

        const headers = {
            "Content-Type": "application/json",
            "X-FlowDesk-Signature": `sha256=${signature}`,
            "X-FlowDesk-Event": payload.type,
            "X-FlowDesk-Attempt": attempt.toString()
        }

        try {
            await this.post(webhook.url, body, headers)
            console.log(`[Webhook] Delivered ${payload.id} to ${webhook.url} (Attempt ${attempt})`)
            return { success: true, attempt }
        } catch (err) {
            console.error(`[Webhook] Delivery failed for ${payload.id} (Attempt ${attempt}):`, err.message)

            if (attempt < maxAttempts) {
                const delay = Math.pow(2, attempt) * 1000 // Exponential backoff in ms
                console.log(`[Webhook] Retrying ${payload.id} in ${delay}ms...`)
                
                return new Promise((resolve) => {
                    setTimeout(async () => {
                        resolve(await this.deliverWithRetry(webhook, payload, attempt + 1, maxAttempts))
                    }, delay)
                })
            }

            console.error(`[Webhook] Giving up on ${payload.id} after ${maxAttempts} attempts.`)
            return { success: false, attempt, error: err.message }
        }
    }

    static post(url, body, headers) {
        return new Promise((resolve, reject) => {
            const parsed = new URL(url)
            const protocol = parsed.protocol === "https:" ? https : http
            
            const options = {
                hostname: parsed.hostname,
                port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
                path: parsed.pathname + (parsed.search || ""),
                method: "POST",
                headers: { ...headers, "Content-Length": Buffer.byteLength(body) },
                timeout: 5000
            }

            const req = protocol.request(options, (res) => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    resolve(res)
                } else {
                    reject(new Error(`HTTP ${res.statusCode}`))
                }
            })

            req.on("error", reject)
            req.on("timeout", () => {
                req.destroy()
                reject(new Error("Timeout"))
            })
            req.write(body)
            req.end()
        })
    }
}

module.exports = RetryHandler
