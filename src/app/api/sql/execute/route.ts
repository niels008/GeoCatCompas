import { NextRequest, NextResponse } from 'next/server';
import { executeSQLQuery, SQLExecuteParams } from '@/lib/sql';

export async function POST(request: NextRequest) {
  try {
    const body: SQLExecuteParams = await request.json();
    const { dbType, sqlQuery } = body;

    if (!dbType || !sqlQuery) {
      return NextResponse.json({ error: 'dbType and sqlQuery are required' }, { status: 400 });
    }

    const results = await executeSQLQuery(body);

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error('SQL execution error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to execute SQL query',
      },
      { status: 500 },
    );
  }
}

function formatResultsForAI(columns: string[], results: any[]): string {
  if (results.length === 0) {
    return 'Query returned no results.';
  }

  // Limit to first 50 rows to avoid overwhelming the context
  const limitedResults = results.slice(0, 50);

  let output = `SQL Query Results (${limitedResults.length} rows):\n\n`;
  output += `Columns: ${columns.join(', ')}\n\n`;

  if (limitedResults.length <= 10) {
    // Show all rows if few results
    limitedResults.forEach((row, index) => {
      output += `Row ${index + 1}:\n`;
      columns.forEach((col) => {
        output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`;
      });
      output += '\n';
    });
  } else {
    // Show first 3 and last 3 rows if many results
    output += 'First 3 rows:\n';
    limitedResults.slice(0, 3).forEach((row, index) => {
      output += `Row ${index + 1}:\n`;
      columns.forEach((col) => {
        output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`;
      });
      output += '\n';
    });

    output += `... (${limitedResults.length - 6} more rows) ...\n\n`;

    output += 'Last 3 rows:\n';
    limitedResults.slice(-3).forEach((row, index) => {
      output += `Row ${limitedResults.length - 2 + index}:\n`;
      columns.forEach((col) => {
        output += `  ${col}: ${row[col] !== null && row[col] !== undefined ? row[col] : 'NULL'}\n`;
      });
      output += '\n';
    });
  }

  if (results.length > 50) {
    output += `\nNote: Only showing first 50 rows out of ${results.length} total rows.\n`;
  }

  return output;
}
