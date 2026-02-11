import { db } from './db'
import { getResolvedTicketMessages } from './odoo-direct'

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

    // Get resolved ticket messages directly from Odoo DB
    const odooMessages = await getResolvedTicketMessages(undefined, Math.floor(limit / 2))

    // Get historical tickets from the local app DB (for imported tickets that might have AI responses)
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
        model: 'helpdesk.ticket',
        source: 'imported'
    }))

    // Map Odoo messages
    const mappedOdooMessages = odooMessages.map(m => ({
        id: `odoo-msg-${m.id}`,
        subject: m.subject,
        body: m.body,
        author: m.author,
        date: m.date,
        model: 'helpdesk.ticket',
        source: 'odoo_direct',
        ticketId: m.ticketId
    }))

    const combinedMessages = [...mappedOdooMessages, ...ticketMessages]

    // Get statistics
    // Note: Counting efficiently in remote DB might be slow, so we just count what we have or return basic stats

    const uniqueAuthors = new Set([...mappedOdooMessages.map(m => m.author), ...ticketMessages.map(m => m.author)])

    return {
        messages: combinedMessages,
        stats: {
            totalMessages: combinedMessages.length,
            configMessages: ticketMessages.length,
            recentMessages: mappedOdooMessages.length,
            uniqueAuthors: uniqueAuthors.size,
            uniqueModels: 1,
            messageTypes: ['email', 'comment', 'historical_ticket']
        }
    }
}
