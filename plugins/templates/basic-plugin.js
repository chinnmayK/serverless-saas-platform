/**
 * Basic FlowDesk Plugin Template
 * Copy this file to create your own integration.
 */
module.exports = {
    /**
     * Define which events this plugin handles
     * @param {string} eventType 
     * @returns {boolean}
     */
    supportsEvent: (eventType) => {
        const supported = ["task.created", "file.uploaded"]
        return supported.includes(eventType)
    },

    /**
     * execution logic for the plugin
     * @param {Object} context 
     * @param {string} context.eventType
     * @param {Object} context.payload
     * @param {Object} context.config - Tenant-specific plugin configuration
     */
    execute: async ({ eventType, payload, config }) => {
        console.log(`Plugin executing for ${eventType}`, payload)
        
        // Add your logic here (e.g., API calls, notifications)
        
        return { status: "success" }
    }
}
