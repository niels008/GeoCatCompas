
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function testApiLogic() {
    console.log('Testing Ticket Fetch Logic...');

    const status = 'all';
    const where: any = {};

    // Simulation of API logic
    const limit = 50;

    try {
        const tickets = await prisma.ticket.findMany({
            where, // empty where for 'all'
            orderBy: [
                { priority: 'desc' },
                { createdAt: 'desc' }
            ],
            take: limit,
        });

        console.log(`Found ${tickets.length} tickets via Prisma.`);
        if (tickets.length > 0) {
            console.log('Sample ticket:', tickets[0]);
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await prisma.$disconnect();
    }
}

testApiLogic();
