import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const configId = searchParams.get('configId')
    const limit = parseInt(searchParams.get('limit') || '50')

    if (!query) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      )
    }

    const where: any = {
      body: {
        contains: query,
        mode: 'insensitive'
      }
    }

    if (configId) {
      where.odooConfigId = configId
    }

    // Search Odoo messages
    const messages = await db.odooMessage.findMany({
      where,
      orderBy: { date: 'desc' },
      take: limit
    })

    return NextResponse.json({
      messages,
      count: messages.length
    })
  } catch (error) {
    console.error('Error searching Odoo knowledge:', error)
    return NextResponse.json(
      { error: 'Failed to search Odoo knowledge' },
      { status: 500 }
    )
  }
}
