import { NextRequest, NextResponse } from 'next/server'
import { backendFetch } from '@/lib/backend'

// Transform Odoo helpdesk_ticket schema to frontend expected schema
function mapOdooTicketToFrontend(odooTicket: any) {
  return {
    id: odooTicket.id,
    subject: odooTicket.name || 'Untitled',
    description: odooTicket.description || '',
    status: odooTicket.kanbanState || 'normal',
    priority: odooTicket.priority || 'medium',
    customerName: odooTicket.partnerName || '',
    customerEmail: odooTicket.partnerEmail || '',
    externalId: odooTicket.ticketRef || '',
    createdAt: odooTicket.createDate,
    updatedAt: odooTicket.writeDate,
    resolvedAt: odooTicket.closeDate,
    category: odooTicket.stageId ? `Stage ${odooTicket.stageId}` : undefined,
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const response = await backendFetch(`/api/helpdesk/tickets/${id}`)

    if (!response.ok) {
      if (response.status === 404) {
        return NextResponse.json(
          { error: 'Ticket not found' },
          { status: 404 }
        )
      }
      throw new Error(`Backend responded with ${response.status}`)
    }

    const odooTicket = await response.json()
    const ticket = mapOdooTicketToFrontend(odooTicket)
    return NextResponse.json(ticket)
  } catch (error) {
    console.error('Error fetching ticket:', error)
    return NextResponse.json(
      { error: 'Failed to fetch ticket' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const response = await backendFetch(`/api/helpdesk/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`)
    }

    const ticket = await response.json()
    return NextResponse.json(ticket)
  } catch (error) {
    console.error('Error updating ticket:', error)
    return NextResponse.json(
      { error: 'Failed to update ticket' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const response = await backendFetch(`/api/tickets/${id}`, {
      method: 'DELETE',
    })

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting ticket:', error)
    return NextResponse.json(
      { error: 'Failed to delete ticket' },
      { status: 500 }
    )
  }
}
