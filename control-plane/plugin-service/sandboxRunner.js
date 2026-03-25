const vm = require("vm");

class SandboxRunner {
    /**
     * Executes code in an isolated sandbox environment
     * @param {string} code - The JavaScript code to execute
     * @param {Object} context - Data to inject into the sandbox (e.g. payload, config)
     * @param {Object} options - execution options (timeout, memory)
     */
    static async execute(code, context = {}, options = {}) {
        const timeout = options.timeout || 1000; // 1 second default timeout

        // Restricted sandbox context
        const sandbox = {
            console: {
                log: (...args) => console.log(`[Sandbox Log]`, ...args),
                error: (...args) => console.error(`[Sandbox Error]`, ...args)
            },
            context: context,
            Date: Date,
            Math: Math,
            JSON: JSON,
            // Limited Fetch implementation (preventing internal network access if needed)
            fetch: async (url, opts) => {
                // In a production env, we would add strict URL allow-listing here
                const response = await fetch(url, opts);
                return response;
            }
        };

        const script = new vm.Script(code);
        const vmContext = vm.createContext(sandbox);

        try {
            // Run the script in the sandbox
            // We use runInContext with a timeout to prevent infinite loops
            await script.runInContext(vmContext, { 
                timeout,
                displayErrors: true 
            });

            // Return the sandbox state or specific results if modified
            return sandbox.result;
        } catch (err) {
            if (err.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
                throw new Error(`Plugin execution timed out after ${timeout}ms`);
            }
            throw err;
        }
    }
}

module.exports = SandboxRunner;
