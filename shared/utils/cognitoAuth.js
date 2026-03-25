const { CognitoIdentityProviderClient, GlobalSignOutCommand, AdminUpdateUserAttributesCommand } = require("@aws-sdk/client-cognito-identity-provider")

const client = new CognitoIdentityProviderClient({ region: process.env.AWS_REGION })

class CognitoAuth {
    static async signOut(accessToken) {
        return client.send(new GlobalSignOutCommand({
            AccessToken: accessToken
        }))
    }

    static async updateAttributes(userPoolId, username, attributes) {
        const userAttributes = Object.entries(attributes).map(([Name, Value]) => ({ Name, Value }))
        return client.send(new AdminUpdateUserAttributesCommand({
            UserPoolId: userPoolId,
            Username: username,
            UserAttributes: userAttributes
        }))
    }
}

module.exports = CognitoAuth
