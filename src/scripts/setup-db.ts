
import { Client } from 'pg';

async function setupDb() {
    const client = new Client({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/postgres',
    });

    try {
        await client.connect();
        console.log('Connected to postgres DB.');

        const res = await client.query("SELECT datname FROM pg_database WHERE datname = 'geocat_compas'");
        if (res.rows.length === 0) {
            console.log("Database 'geocat_compas' does not exist. Creating it...");
            await client.query("CREATE DATABASE geocat_compas");
            console.log("✅ Database 'geocat_compas' created.");
        } else {
            console.log("⚠️ Database 'geocat_compas' already exists.");

            // Inspect it
            const dbClient = new Client({
                connectionString: 'postgresql://postgres:postgres@localhost:5432/geocat_compas',
            });
            await dbClient.connect();
            const tables = await dbClient.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public'");
            console.log(`Tables in 'geocat_compas': ${tables.rows.map(r => r.table_name).join(', ')}`);
            await dbClient.end();
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await client.end();
    }
}

setupDb();
