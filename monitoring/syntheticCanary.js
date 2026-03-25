const synthetics = require('Synthetics');
const log = require('SyntheticsLogger');
const http = require('http');
const https = require('https');

const apiHealthCheck = async function () {
    const apiUrl = process.env.API_ENDPOINT || 'https://api.flowdesk.com/health';

    let requestOptions = {
        hostname: new URL(apiUrl).hostname,
        method: 'GET',
        path: new URL(apiUrl).pathname,
        port: new URL(apiUrl).port || (apiUrl.startsWith('https') ? 443 : 80),
        protocol: new URL(apiUrl).protocol
    };

    let stepConfig = {
        includeRequestHeaders: true,
        includeResponseHeaders: true,
        includeRequestBody: true,
        includeResponseBody: true,
        continueOnStepFailure: false
    };

    await synthetics.executeHttpStep('Verify API Health', requestOptions, async function (res) {
        log.info(`Received status code ${res.statusCode} from API.`);
        
        if (res.statusCode < 200 || res.statusCode > 299) {
            throw new Error(`API health check failed. Status code: ${res.statusCode}`);
        }
        
        return new Promise((resolve, reject) => {
            let responseBody = '';
            res.on('data', (chunk) => {
                responseBody += chunk;
            });
            res.on('end', () => {
                log.info('Response body: ' + responseBody);
                try {
                    const data = JSON.parse(responseBody);
                    if (data.status !== 'healthy') {
                        throw new Error("API returned non-healthy explicit state.");
                    }
                    resolve();
                } catch (e) {
                    // Not JSON or missing property -> depending on service design
                    log.info("Non-JSON or missing 'status' field. Proceeding on status code alone.");
                    resolve();
                }
            });
            res.on('error', (err) => {
                reject(err);
            });
        });
    }, stepConfig);
};

exports.handler = async () => {
    return await apiHealthCheck();
};
