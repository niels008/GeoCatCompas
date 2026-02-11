
import { PrismaClient } from '@prisma/client';
import { Client } from 'pg';

const prisma = new PrismaClient();

async function importTickets() {
    console.log('🚀 Starting Odoo ticket import...');

    // Connect to Odoo DB
    const odooClient = new Client({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/odoo',
    });

    try {
        await odooClient.connect();
        console.log('✅ Connected to Odoo database');

        // 1. Fetch Stages to map status
        console.log('📥 Fetching stages...');
        const stagesRes = await odooClient.query('SELECT id, name FROM helpdesk_stage');
        const stageMap = new Map<number, string>();
        stagesRes.rows.forEach((row: any) => {
            let status = 'open';
            const name = row.name.toLowerCase();
            if (name.includes('new')) status = 'open';
            else if (name.includes('progress')) status = 'in_progress';
            else if (name.includes('solved') || name.includes('done')) status = 'resolved';
            else if (name.includes('cancel') || name.includes('close')) status = 'closed';
            else status = 'open'; // default

            stageMap.set(row.id, status);
            console.log(`   Mapped stage "${row.name}" (${row.id}) -> ${status}`);
        });

        // 2. Fetch Tickets
        console.log('📥 Fetching tickets...');
        const ticketsRes = await odooClient.query(`
        SELECT 
            id, 
            name, 
            description, 
            priority, 
            stage_id, 
            partner_name, 
            partner_email, 
            create_date, 
            write_date,
            display_ref
        FROM helpdesk_ticket
    `);

        console.log(`found ${ticketsRes.rows.length} tickets.`);

        let importedCount = 0;

        for (const row of ticketsRes.rows) {
            const priorityMap: Record<string, string> = {
                '0': 'medium',
                '1': 'high',
                '2': 'urgent',
                '3': 'urgent'
            };

            const ticketData = {
                externalId: row.display_ref || row.id.toString(),
                subject: row.name || 'Untitled Ticket',
                description: row.description || '', // Keep HTML or strip it? Keeping it for now.
                status: stageMap.get(row.stage_id) || 'open',
                priority: priorityMap[row.priority] || 'medium',
                customerName: row.partner_name || 'Unknown',
                customerEmail: row.partner_email || null,
                category: 'General', // Default category
                createdAt: new Date(row.create_date),
                updatedAt: new Date(row.write_date),
                // resolvedAt? If status is resolved/closed, maybe use write_date or close_date if available (adding close_date to query)
            };

            // Upsert to avoid duplicates
            await prisma.ticket.upsert({
                where: { id: `odoo-${row.id}` }, // Generate a deterministic ID or use upsert on externalId if unique constraint exists. 
                // schema says: id String @id @default(cuid())
                // externalId String? (not unique)
                // So I should probably use `id` as `odoo-{id}` to be safe and allow re-running.
                // But prisma `id` is typically CUID. I can force it to be a string.
                create: {
                    id: `odoo-${row.id}`,
                    ...ticketData
                },
                update: {
                    ...ticketData
                }
            });
            importedCount++;
        }

        console.log(`✅ Successfully imported ${importedCount} tickets.`);

    } catch (error) {
        console.error('❌ Error executing import:', error);
    } finally {
        await odooClient.end();
        await prisma.$disconnect();
    }
}

importTickets();
