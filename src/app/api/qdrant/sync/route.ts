import { NextResponse } from 'next/server'
import { backendFetch } from '@/lib/backend'

export async function POST() {
    try {
        const response = await backendFetch('/api/qdrant/sync', {
            method: 'POST',
        })

        if (!response.ok) {
            const error = await response.json()
            return NextResponse.json(
                { error: error.error || 'Sync failed' },
                { status: response.status }
            )
        }

        const data = await response.json()
        return NextResponse.json(data)
    } catch (error) {
        console.error('Error syncing to Qdrant:', error)
        return NextResponse.json(
            { error: 'Failed to trigger Qdrant sync' },
            { status: 500 }
        )
    }
}
