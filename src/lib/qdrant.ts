import { backendFetch } from './backend'

export interface QdrantSearchResult {
    score: number
    ticketId: number
    subject: string
    description: string
    customerName: string
    customerEmail: string
    priority: string
    kanbanState: string
    stageId: number
    ticketRef: string
}

/**
 * Search for semantically similar tickets using Qdrant vector search.
 */
export async function searchSimilarTickets(query: string, limit: number = 10): Promise<QdrantSearchResult[]> {
    try {
        const response = await backendFetch('/api/qdrant/search', {
            method: 'POST',
            body: JSON.stringify({ query, limit }),
        })

        if (!response.ok) {
            throw new Error(`Qdrant search failed: ${response.status}`)
        }

        const data = await response.json()
        return data.results || []
    } catch (error) {
        console.error('Qdrant search failed:', error)
        throw error
    }
}

export interface QdrantCodeSearchResult {
    score: number
    repoUrl: string
    filePath: string
    content: string
    chunkIndex: number
}

/**
 * Search for semantically similar code snippets using Qdrant vector search.
 */
export async function searchSimilarCode(query: string, limit: number = 5): Promise<QdrantCodeSearchResult[]> {
    try {
        const response = await backendFetch('/api/qdrant/search-code', {
            method: 'POST',
            body: JSON.stringify({ query, limit }),
        })

        if (!response.ok) {
            throw new Error(`Qdrant code search failed: ${response.status}`)
        }

        const data = await response.json()
        return data.results || []
    } catch (error) {
        console.error('Qdrant code search failed:', error)
        throw error
    }
}

/**
 * Trigger a full sync of tickets from PostgreSQL to Qdrant.
 */
export async function syncTicketsToQdrant(): Promise<{ success: boolean; synced: number; message: string }> {
    const response = await backendFetch('/api/qdrant/sync', {
        method: 'POST',
    })

    if (!response.ok) {
        throw new Error(`Qdrant sync failed: ${response.status}`)
    }

    return response.json()
}

/**
 * Get the current status of the Qdrant collection.
 */
export async function getQdrantStatus(): Promise<{
    exists: boolean
    pointsCount?: number
    status?: string
    vectorSize?: number
    error?: string
}> {
    const response = await backendFetch('/api/qdrant/status')

    if (!response.ok) {
        throw new Error(`Qdrant status check failed: ${response.status}`)
    }

    return response.json()
}
