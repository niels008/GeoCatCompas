
import { db } from '@/lib/db';

async function triggerAI() {
    console.log('Testing AI Generation Trigger...');

    try {
        // Find a ticket to test on
        const ticket = await db.ticket.findFirst();

        if (!ticket) {
            console.log('No tickets found to test.');
            return;
        }

        console.log(`Triggering AI for ticket ID: ${ticket.id}`);

        const res = await fetch(`http://localhost:3000/api/tickets/${ticket.id}/ai-suggestions`, {
            method: 'POST'
        });

        const data = await res.json();
        console.log('AI Response:', JSON.stringify(data, null, 2));

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await db.$disconnect();
    }
}

triggerAI();
