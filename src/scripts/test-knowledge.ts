
import { getResolvedTicketMessages } from '../lib/odoo-direct';

async function testKnowledge() {
    console.log('Testing Direct Odoo Knowledge Retrieval...');

    // Search for something likely to exist, e.g. "ArcGIS" or "password"
    const query = 'ArcGIS';
    console.log(`Searching for "${query}"...`);

    try {
        const messages = await getResolvedTicketMessages(query, 5);

        console.log(`Found ${messages.length} messages.`);
        messages.forEach(msg => {
            console.log(`- [${msg.date.toISOString()}] ${msg.author}: ${msg.subject}`);
            console.log(`  Ticket: ${msg.ticketSubject} (ID: ${msg.ticketId})`);
            console.log(`  Body preview: ${msg.body.substring(0, 100)}...`);
            console.log('---');
        });

    } catch (err) {
        console.error('Error:', err);
    }
}

testKnowledge();
