import { db } from './db'

export interface KnowledgeResult {
    messages: any[]
    stats: {
        totalMessages: number
        configMessages: number
        recentMessages: number
        uniqueAuthors: number
        uniqueModels: number
        messageTypes: string[]
    }
}

export async function getKnowledgeContents(params: {
    limit?: number;
    configId?: string | null;
    currentTicketId?: string;
}): Promise<KnowledgeResult> {
    const limit = params.limit || 100
    const odooConfigId = params.configId

    const where: any = odooConfigId ? { odooConfigId } : {}

    // Get all Odoo messages (knowledge base)
    const messages = await db.odooMessage.findMany({
        where,
        orderBy: { date: 'desc' },
        take: Math.floor(limit / 2) // Split limit between Odoo messages and historical tickets
    })

    // Get historical tickets from the LLM source
    const historicalTickets = await db.ticket.findMany({
        where: {
            externalId: { not: null },
            id: { not: params.currentTicketId } // Exclude the ticket being looked at if applicable
        },
        orderBy: { createdAt: 'desc' },
        take: Math.floor(limit / 2)
    })

    // Map tickets to a similar format as messages for the AI
    const ticketMessages = historicalTickets.map(t => ({
        id: t.id,
        subject: t.subject,
        body: t.description,
        author: t.customerName || 'Historical Record',
        date: t.createdAt,
        model: 'helpdesk.ticket'
    }))

    // Get statistics
    const totalCount = await db.odooMessage.count()
    const historicalCount = await db.ticket.count({ where: { externalId: { not: null } } })

    const authors = [...new Set(messages.map(m => m.author))]
    const models = [...new Set(messages.map(m => m.model).filter(Boolean))] as string[]

    return {
        messages: [...messages, ...ticketMessages],
        stats: {
            totalMessages: totalCount + historicalCount,
            configMessages: historicalCount,
            recentMessages: messages.length + ticketMessages.length,
            uniqueAuthors: authors.length,
            uniqueModels: models.length + 1,
            messageTypes: ['email', 'comment', 'historical_ticket']
        }
    }
}
