import { NextResponse } from 'next/server'
import { backendFetch } from '@/lib/backend'

export async function GET() {
    try {
        const response = await backendFetch('/api/qdrant/status')

        if (!response.ok) {
            const error = await response.json()
            return NextResponse.json(
                { error: error.error || 'Status check failed' },
                { status: response.status }
            )
        }

        const data = await response.json()
        return NextResponse.json(data)
    } catch (error) {
        console.error('Error checking Qdrant status:', error)
        return NextResponse.json(
            { error: 'Failed to check Qdrant status' },
            { status: 500 }
        )
    }
}
