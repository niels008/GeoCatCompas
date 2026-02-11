import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getResolvedTicketMessages } from '@/lib/odoo-direct'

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

    // Search Odoo messages directly from DB
    const messages = await getResolvedTicketMessages(query, limit)

    const formattedMessages = messages.map(m => ({
      id: `odoo-msg-${m.id}`,
      subject: m.subject,
      body: m.body,
      author: m.author,
      date: m.date,
      model: 'helpdesk.ticket',
      source: 'odoo_direct',
      ticketId: m.ticketId
    }))

    return NextResponse.json({
      messages: formattedMessages,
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
