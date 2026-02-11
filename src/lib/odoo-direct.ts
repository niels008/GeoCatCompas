
import { Client } from 'pg';

const ODOO_DB_URL = process.env.ODOO_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/odoo';

export interface OdooKnowledgeMessage {
    id: number;
    subject: string;
    body: string;
    author: string;
    date: Date;
    ticketId: number;
    ticketSubject: string;
    stageId: number;
}

export async function getResolvedTicketMessages(searchTerm?: string, limit: number = 20): Promise<OdooKnowledgeMessage[]> {
    const client = new Client({
        connectionString: ODOO_DB_URL,
    });

    try {
        await client.connect();

        // 1. Identify "Resolved" or "Closed" stages.
        // Based on previous import script: 'Resolved' IDs were 4, 23; 'Closed' IDs were 7, 22.
        // We can also query `helpdesk_stage` to be dynamic, but hardcoding known IDs is safer if names vary.
        // Let's try to query stage IDs where name is like 'Resolved' or 'Closed' to be dynamic.

        const stageRes = await client.query(`
            SELECT id, name FROM helpdesk_stage 
            WHERE name ILIKE '%Resolved%' OR name ILIKE '%Closed%'
        `);
        const resolvedStageIds = stageRes.rows.map(r => r.id);

        if (resolvedStageIds.length === 0) {
            console.warn('No resolved stages found in Odoo.');
            return [];
        }

        const stageIdsStr = resolvedStageIds.join(',');

        // 2. Query messages linked to these tickets.
        // Odoo `mail_message` links to models via `model` and `res_id`.
        // `helpdesk.ticket` is the model.

        let query = `
            SELECT 
                m.id, 
                m.subject, 
                m.body, 
                m.date, 
                t.id as ticket_id,
                t.name as ticket_subject,
                t.stage_id,
                p.name as author_name
            FROM mail_message m
            JOIN helpdesk_ticket t ON m.res_id = t.id AND m.model = 'helpdesk.ticket'
            LEFT JOIN res_partner p ON m.author_id = p.id
            WHERE t.stage_id IN (${stageIdsStr})
            AND m.message_type != 'notification' -- Exclude system notifications
            AND m.body IS NOT NULL AND length(m.body) > 10
        `;

        const params: any[] = [];

        if (searchTerm) {
            query += ` AND (m.subject ILIKE $1 OR m.body ILIKE $1 OR t.name ILIKE $1)`;
            params.push(`%${searchTerm}%`);
        }

        query += ` ORDER BY m.date DESC LIMIT ${limit}`;

        const res = await client.query(query, params);

        return res.rows.map(row => ({
            id: row.id,
            subject: row.subject || row.ticket_subject, // Fallback to ticket subject if message has none
            body: row.body,
            author: row.author_name || 'Unknown',
            date: row.date,
            ticketId: row.ticket_id,
            ticketSubject: row.ticket_subject,
            stageId: row.stage_id
        }));

    } catch (error) {
        console.error('Error fetching Odoo knowledge:', error);
        return [];
    } finally {
        await client.end();
    }
}
