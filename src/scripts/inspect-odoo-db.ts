
import { Client } from 'pg';

async function inspect() {
    // Try connecting to 'postgres' db first to list other dbs
    const client = new Client({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/postgres',
    });

    try {
        await client.connect();
        console.log('Connected to postgres DB.');

        // List databases
        const res = await client.query('SELECT datname FROM pg_database WHERE datistemplate = false;');
        console.log('Databases:', res.rows.map(r => r.datname));

        // Check for 'odoo' or similar in the list
        const odooDb = res.rows.find(r => r.datname.includes('odoo'))?.datname || 'postgres';
        console.log(`Inspecting database: ${odooDb}`);

        if (odooDb !== 'postgres') {
            await client.end();
            const odooClient = new Client({
                connectionString: `postgresql://postgres:postgres@localhost:5432/${odooDb}`,
            });
            await odooClient.connect();

            // List tables in the assumed Odoo DB
            const tablesRes = await odooClient.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND (table_name LIKE '%ticket%' OR table_name LIKE '%helpdesk%' OR table_name LIKE '%mail_message%');
        `);
            console.log('Potential ticket tables:', tablesRes.rows.map(r => r.table_name));
            await odooClient.end();
        } else {
            // If we are still in postgres db, maybe odoo uses it directly
            const tablesRes = await client.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND (table_name LIKE '%ticket%' OR table_name LIKE '%helpdesk%' OR table_name LIKE '%mail_message%');
        `);
            console.log('Potential ticket tables in postgres DB:', tablesRes.rows.map(r => r.table_name));
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await client.end();
    }
}

inspect();
