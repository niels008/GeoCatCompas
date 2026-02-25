import { getResolvedTicketMessages } from './odoo-direct'
import { searchSimilarTickets, QdrantSearchResult } from './qdrant'
import { backendFetch } from './backend'

export interface KnowledgeResult {
    messages: any[]
    stats: {
        totalMessages: number
        configMessages: number
        recentMessages: number
        uniqueAuthors: number
        uniqueModels: number
        messageTypes: string[]
        source: 'qdrant' | 'postgresql'
    }
}

/**
 * Get knowledge contents using Qdrant semantic search (primary)
 * with fallback to PostgreSQL ILIKE search.
 */
export async function getKnowledgeContents(params: {
    limit?: number;
    configId?: string | null;
    currentTicketId?: string;
}): Promise<KnowledgeResult> {
    const limit = params.limit || 100

    // Try Qdrant semantic search first
    try {
        const searchQuery = await getTicketSearchQuery(params.currentTicketId)

        if (searchQuery) {
            const qdrantResults = await searchSimilarTickets(searchQuery, limit)

            if (qdrantResults.length > 0) {
                const mappedMessages = qdrantResults.map((r: QdrantSearchResult) => ({
                    id: `qdrant-${r.ticketId}`,
                    subject: r.subject,
                    body: r.description,
                    author: r.customerName || 'Unknown',
                    date: new Date(),
                    model: 'helpdesk.ticket',
                    source: 'qdrant_vector',
                    ticketId: r.ticketId,
                    score: r.score,
                }))

                const uniqueAuthors = new Set(mappedMessages.map(m => m.author))

                return {
                    messages: mappedMessages,
                    stats: {
                        totalMessages: mappedMessages.length,
                        configMessages: 0,
                        recentMessages: mappedMessages.length,
                        uniqueAuthors: uniqueAuthors.size,
                        uniqueModels: 1,
                        messageTypes: ['email', 'comment'],
                        source: 'qdrant',
                    }
                }
            }
        }
    } catch (error) {
        console.warn('Qdrant search failed, falling back to PostgreSQL:', error)
    }

    // Fallback: use PostgreSQL ILIKE search
    const odooMessages = await getResolvedTicketMessages(undefined, limit)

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

    const uniqueAuthors = new Set(mappedOdooMessages.map(m => m.author))

    return {
        messages: mappedOdooMessages,
        stats: {
            totalMessages: mappedOdooMessages.length,
            configMessages: 0,
            recentMessages: mappedOdooMessages.length,
            uniqueAuthors: uniqueAuthors.size,
            uniqueModels: 1,
            messageTypes: ['email', 'comment'],
            source: 'postgresql',
        }
    }
}

/**
 * Build a search query from a ticket's subject and description.
 */
async function getTicketSearchQuery(ticketId?: string): Promise<string | null> {
    if (!ticketId) return null

    try {
        const response = await backendFetch(`/api/helpdesk/tickets/${ticketId}`)
        if (!response.ok) return null

        const ticket = await response.json()
        const parts: string[] = []

        if (ticket.subject || ticket.name) {
            parts.push(ticket.subject || ticket.name)
        }
        if (ticket.description) {
            // Strip HTML and truncate
            const cleanDesc = ticket.description
                .replace(/<[^>]*>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .substring(0, 500)
            parts.push(cleanDesc)
        }

        return parts.length > 0 ? parts.join('\n') : null
    } catch {
        return null
    }
}
