
import { Client } from 'pg';

async function inspectColumns() {
    const client = new Client({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/odoo',
    });

    try {
        await client.connect();
        console.log('Connected to Odoo DB.');

        const tables = ['helpdesk_ticket', 'res_partner', 'helpdesk_stage'];

        for (const table of tables) {
            console.log(`\n--- Columns for ${table} ---`);
            const res = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = '${table}';
        `);
            console.log(res.rows.map(r => `${r.column_name} (${r.data_type})`).join(', '));
        }

        // Also check 5 sample rows from helpdesk_ticket
        console.log('\n--- Sample Data from helpdesk_ticket ---');
        const sampleRes = await client.query('SELECT * FROM helpdesk_ticket LIMIT 3');
        console.log(JSON.stringify(sampleRes.rows, null, 2));

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await client.end();
    }
}

inspectColumns();
