/**
 * AWS Lambda Transformation for Kinesis Firehose
 * Decodes, validates, and potentially enriches analytics records
 */
exports.handler = async (event) => {
    console.log(`[Firehose] Processing batch of ${event.records.length} records`);

    const output = event.records.map((record) => {
        try {
            // 1. Decode base64 data
            const payloadString = Buffer.from(record.data, 'base64').toString('utf-8');
            const data = JSON.parse(payloadString);

            // 2. Perform transformation/validation
            // Ensure tenant_id and type exist
            if (!data.tenant_id || !data.type) {
                console.warn(`[Firehose] Dropping invalid record: ${record.recordId}`);
                return {
                    recordId: record.recordId,
                    result: 'Dropped',
                    data: record.data,
                };
            }

            // Standardize timestamp if missing
            if (!data.timestamp) {
                data.timestamp = new Date().toISOString();
            }

            // 3. Re-encode transformed data (with newline for Athena)
            const transformedPayload = Buffer.from(JSON.stringify(data) + '\n').toString('base64');

            return {
                recordId: record.recordId,
                result: 'Ok',
                data: transformedPayload,
            };
        } catch (err) {
            console.error(`[Firehose] Failed to process record ${record.recordId}:`, err.message);
            return {
                recordId: record.recordId,
                result: 'ProcessingFailed',
                data: record.data,
            };
        }
    });

    console.log(`[Firehose] Transformation complete. Ok: ${output.filter(r => r.result === 'Ok').length}, Dropped: ${output.filter(r => r.result === 'Dropped').length}, Failed: ${output.filter(r => r.result === 'ProcessingFailed').length}`);

    return { records: output };
};
