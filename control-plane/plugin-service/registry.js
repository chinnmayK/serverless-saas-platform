const { PutCommand, QueryCommand, DeleteCommand, GetCommand } = require("@aws-sdk/lib-dynamodb");
const db = require("../../shared/utils/dynamodb");

const TABLE_NAME = "flowdesk-tenant-plugins";

class PluginRegistry {
    /**
     * Install a plugin for a tenant
     */
    static async installPlugin(tenantId, pluginId, config = {}) {
        const item = {
            tenant_id: tenantId,
            plugin_id: pluginId,
            status: "active",
            config,
            installed_at: new Date().toISOString()
        };

        await db.send(new PutCommand({
            TableName: TABLE_NAME,
            Item: item
        }));

        return item;
    }

    /**
     * Uninstall a plugin for a tenant
     */
    static async uninstallPlugin(tenantId, pluginId) {
        await db.send(new DeleteCommand({
            TableName: TABLE_NAME,
            Key: {
                tenant_id: tenantId,
                plugin_id: pluginId
            }
        }));
        return { success: true };
    }

    /**
     * List all plugins for a tenant
     */
    static async listPlugins(tenantId) {
        const { Items } = await db.send(new QueryCommand({
            TableName: TABLE_NAME,
            KeyConditionExpression: "tenant_id = :tid",
            ExpressionAttributeValues: { ":tid": tenantId }
        }));
        return Items || [];
    }

    /**
     * Get config for a specific plugin installation
     */
    static async getPluginConfig(tenantId, pluginId) {
        const { Item } = await db.send(new GetCommand({
            TableName: TABLE_NAME,
            Key: {
                tenant_id: tenantId,
                plugin_id: pluginId
            }
        }));
        return Item ? Item.config : null;
    }
}

module.exports = PluginRegistry;
