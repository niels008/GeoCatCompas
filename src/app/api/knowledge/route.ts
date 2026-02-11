import { NextRequest, NextResponse } from 'next/server'
import { getKnowledgeContents } from '@/lib/knowledge'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '100')
    const odooConfigId = searchParams.get('configId')

    const data = await getKnowledgeContents({ limit, configId: odooConfigId })

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching knowledge base:', error)
    return NextResponse.json(
      { error: 'Failed to fetch knowledge base' },
      { status: 500 }
    )
  }
}
