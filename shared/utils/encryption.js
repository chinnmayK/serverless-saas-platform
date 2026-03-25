// Mock encryption/decryption using a static key or KMS if needed
// Standard implementation often uses Node's 'crypto' or AWS KMS

class Encryption {
    static encrypt(text) {
        // Placeholder: use a real implementation with secret keys
        return Buffer.from(text).toString('base64')
    }

    static decrypt(cipher) {
        // Placeholder
        return Buffer.from(cipher, 'base64').toString('utf8')
    }
}

module.exports = Encryption
