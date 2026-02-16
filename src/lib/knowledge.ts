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

    // Get resolved ticket messages directly from Odoo DB
    const odooMessages = await getResolvedTicketMessages(undefined, limit)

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

    const combinedMessages = mappedOdooMessages

    // Get statistics
    const uniqueAuthors = new Set(mappedOdooMessages.map(m => m.author))

    return {
        messages: combinedMessages,
        stats: {
            totalMessages: combinedMessages.length,
            configMessages: 0,
            recentMessages: mappedOdooMessages.length,
            uniqueAuthors: uniqueAuthors.size,
            uniqueModels: 1,
            messageTypes: ['email', 'comment']
        }
    }
}
