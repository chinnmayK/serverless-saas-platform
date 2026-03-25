module.exports = {
    EXECUTOR: {
        TIMEOUT_MS: parseInt(process.env.PLUGIN_TIMEOUT_MS) || 5000,
        MEMORY_MB: parseInt(process.env.PLUGIN_MEMORY_MB) || 128
    },
    TABLES: {
        PLUGINS: process.env.PLUGINS_TABLE || "flowdesk-plugins"
    }
}
