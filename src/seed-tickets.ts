import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log('Seeding dummy tickets...')

    const dummyTickets = [
        {
            subject: 'Login issues on mobile dashboard',
            description: 'Users are reporting that the login button is unresponsive on iOS devices. It works fine on Android and desktop.',
            status: 'open',
            priority: 'high',
            customerName: 'Alice Johnson',
            customerEmail: 'alice@example.com',
            category: 'Software',
        },
        {
            subject: 'Feature request: Dark mode',
            description: 'Many users are requesting a dark mode for the entire application. Is this on the roadmap?',
            status: 'open',
            priority: 'low',
            customerName: 'Bob Smith',
            customerEmail: 'bob@example.com',
            category: 'UX',
        },
        {
            subject: 'Database connection timeout',
            description: 'We are getting frequent "Connection timeout" errors in the production logs. Needs urgent investigation.',
            status: 'in_progress',
            priority: 'urgent',
            customerName: 'Charlie Davis',
            customerEmail: 'charlie@example.com',
            category: 'Infrastructure',
        },
        {
            subject: 'Inconsistent data in reporting module',
            description: 'The monthly sales figures in the report do not match the transactional data in the database.',
            status: 'open',
            priority: 'medium',
            customerName: 'Diana Prince',
            customerEmail: 'diana@example.com',
            category: 'Data',
        },
        {
            subject: 'SSL Certificate expiring soon',
            description: 'The SSL certificate for api.example.com will expire in 5 days. Need to renew it.',
            status: 'resolved',
            priority: 'high',
            customerName: 'Admin',
            customerEmail: 'admin@work.com',
            category: 'Security',
        },
    ]

    for (const ticket of dummyTickets) {
        const created = await prisma.ticket.create({
            data: ticket,
        })
        console.log(`Created ticket: ${created.subject}`)
    }

    console.log('Seeding complete!')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
