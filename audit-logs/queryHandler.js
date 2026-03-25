const { AthenaClient, StartQueryExecutionCommand, GetQueryExecutionCommand, GetQueryResultsCommand } = require("@aws-sdk/client-athena")

const athena = new AthenaClient({ region: process.env.AWS_REGION || "us-east-1" })
const DATABASE = "flowdesk_audit"
const TABLE = "flowdesk_audit_logs"

class AuditQueryHandler {
    /**
     * Executes an Athena query to retrieve logs
     * @param {Object} filters - Search filters (tenant_id, action, actor_id, startDate, endDate)
     */
    static async queryLogs(filters = {}) {
        const { tenantId, action, actorId, startDate, endDate } = filters
        
        if (!tenantId) throw new Error("tenantId is required for audit log queries")

        let sql = `SELECT * FROM ${DATABASE}.${TABLE} WHERE tenant_id = '${tenantId}'`
        
        if (action) sql += ` AND action = '${action}'`
        if (actorId) sql += ` AND actor_id = '${actorId}'`
        
        // Use partitions if dates are provided
        if (startDate) {
            const date = new Date(startDate)
            sql += ` AND year = '${date.getFullYear()}' AND month = '${String(date.getMonth() + 1).padStart(2, '0')}'`
        }

        sql += " ORDER BY timestamp DESC LIMIT 100"

        console.log(`[Athena] Executing: ${sql}`)

        try {
            const { QueryExecutionId } = await athena.send(new StartQueryExecutionCommand({
                QueryString: sql,
                QueryExecutionContext: { Database: DATABASE },
                ResultConfiguration: {
                    OutputLocation: `s3://${process.env.QUERY_RESULTS_BUCKET}/audit-queries/`
                }
            }))

            return { queryExecutionId: QueryExecutionId, status: "RUNNING" }
        } catch (err) {
            console.error("[Athena] Failed to start query:", err.message)
            throw err
        }
    }

    /**
     * Poll for query results
     */
    static async getResults(queryExecutionId) {
        const statusResponse = await athena.send(new GetQueryExecutionCommand({ QueryExecutionId: queryExecutionId }))
        const state = statusResponse.QueryExecution.Status.State

        if (state === "FAILED" || state === "CANCELLED") {
            throw new Error(`Query ${state}: ${statusResponse.QueryExecution.Status.StateChangeReason}`)
        }

        if (state !== "SUCCEEDED") {
            return { status: state }
        }

        const results = await athena.send(new GetQueryResultsCommand({ QueryExecutionId: queryExecutionId }))
        return {
            status: "SUCCEEDED",
            rows: this.parseResults(results.ResultSet)
        }
    }

    static parseResults(resultSet) {
        const columns = resultSet.ResultSetMetadata.ColumnInfo.map(c => c.Name)
        return resultSet.Rows.slice(1).map(row => {
            const obj = {}
            row.Data.forEach((cell, i) => {
                obj[columns[i]] = cell.VarCharValue
            })
            return obj
        })
    }
}

module.exports = AuditQueryHandler
