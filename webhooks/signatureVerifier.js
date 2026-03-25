const crypto = require("crypto")

class SignatureVerifier {
    /**
     * Sign a payload with a secret
     * @param {string} payloadJSON - Raw JSON body string
     * @param {string} secret - Webhook secret
     * @returns {string} Signature string
     */
    static sign(payloadJSON, secret) {
        return crypto
            .createHmac("sha256", secret)
            .update(payloadJSON)
            .digest("hex")
    }

    /**
     * Verify a signature against a payload
     * @param {string} payloadJSON - Raw JSON body string
     * @param {string} signature - Received signature (with sha256= prefix)
     * @param {string} secret - Webhook secret
     * @returns {boolean} True if valid
     */
    static verify(payloadJSON, signature, secret) {
        const expected = this.sign(payloadJSON, secret)
        const received = signature.startsWith("sha256=") ? signature.substring(7) : signature
        
        try {
            return crypto.timingSafeEqual(
                Buffer.from(expected, "hex"),
                Buffer.from(received, "hex")
            )
        } catch (e) {
            return false
        }
    }
}

module.exports = SignatureVerifier
