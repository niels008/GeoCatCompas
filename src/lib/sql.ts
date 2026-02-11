import mysql from 'mysql2/promise'
import { Pool as PgPool } from 'pg'

export interface SQLExecuteParams {
    dbType: 'mysql' | 'postgresql' | 'sqlite'
    host?: string
    port?: string
    database?: string
    username?: string
    password?: string
    connectionString?: string
    sqlQuery: string
}

export interface SQLResult {
    columns: string[]
    rowCount: number
    data: any[]
    formattedForAI: string
}

export async function executeSQLQuery(params: SQLExecuteParams): Promise<SQLResult> {
    const {
        dbType,
        host,
        port,
        database,
        username,
        password,
        sqlQuery
    } = params

    // Validate SQL query to prevent dangerous operations
    const dangerousPatterns = [
        /DROP\s+TABLE/i,
        /DROP\s+DATABASE/i,
        /TRUNCATE/i,
        /DELETE\s+FROM/i,
        /UPDATE.*SET/i,
        /INSERT\s+INTO/i,
        /ALTER\s+TABLE/i,
        /CREATE\s+TABLE/i,
        /CREATE\s+DATABASE/i,
        /GRANT\s+/i,
        /REVOKE\s+/i
    ]

    const isDangerous = dangerousPatterns.some(pattern => pattern.test(sqlQuery))
    if (isDangerous) {
        throw new Error('Dangerous SQL operation detected. Only SELECT queries are allowed for security.')
    }

    // Validate it's a SELECT query
    if (!sqlQuery.trim().toUpperCase().startsWith('SELECT')) {
        throw new Error('Only SELECT queries are allowed for security reasons.')
    }

    let results: any[] = []
    let columns: string[] = []

    if (dbType === 'mysql') {
        const connection = await mysql.createConnection({
            host: host || 'localhost',
            port: parseInt(port || '3306'),
            user: username,
            password: password,
            database: database
        })

        try {
            const [rows, fields] = await connection.execute(sqlQuery)
            results = Array.isArray(rows) ? rows : []
            columns = fields.map((field: any) => (field as any).name)
        } finally {
            await connection.end()
        }
    } else if (dbType === 'postgresql') {
        const pool = new PgPool({
            host: host || 'localhost',
            port: parseInt(port || '5432'),
            user: username,
            password: password,
            database: database,
            max: 1 // Use single connection for this query
        })

        try {
            const client = await pool.connect()
            try {
                const result = await client.query(sqlQuery)
                results = result.rows
                if (result.fields) {
                    columns = result.fields.map((field: any) => field.name)
                }
            } finally {
                client.release()
            }
        } finally {
            await pool.end()
        }
    } else if (dbType === 'sqlite') {
        throw new Error('SQLite is not yet supported. Please use MySQL or PostgreSQL.')
    }

    return {
        columns,
        rowCount: results.length,
        data: results,
        formattedForAI: formatResultsForAI(columns, results)
    }
}

function formatResultsForAI(columns: string[], results: any[]): string {
    if (results.length === 0) {
        return 'Query returned no results.'
    }

    // Limit to first 50 rows to avoid overwhelming the context
    const limitedResults = results.slice(0, 50)

    let output = `SQL Query Results (${limitedResults.length} rows):\n\n`
    output += `Columns: ${columns.join(', ')}\n\n`

    if (limitedResults.length <= 10) {
        // Show all rows if few results
        limitedResults.forEach((row, index) => {
            output += `Row ${index + 1}:\n`
            columns.forEach(col => {
                output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`
            })
            output += '\n'
        })
    } else {
        // Show first 3 and last 3 rows if many results
        output += 'First 3 rows:\n'
        limitedResults.slice(0, 3).forEach((row, index) => {
            output += `Row ${index + 1}:\n`
            columns.forEach(col => {
                output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`
            })
            output += '\n'
        })

        output += `... (${limitedResults.length - 6} more rows) ...\n\n`

        output += 'Last 3 rows:\n'
        limitedResults.slice(-3).forEach((row, index) => {
            output += `Row ${limitedResults.length - 2 + index}:\n`
            columns.forEach(col => {
                output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`
            })
            output += '\n'
        })
    }

    if (results.length > 50) {
        output += `\nNote: Only showing first 50 rows out of ${results.length} total rows.\n`
    }

    return output
}
