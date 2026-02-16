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

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)

        // Forward query parameters to Spring Boot
        // Use 127.0.0.1 instead of localhost for server-side fetch
        const backendUrl = `http://127.0.0.1:8080/api/helpdesk/tickets?${searchParams.toString()}`
        console.log('Fetching from backend:', backendUrl)

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 10000) // 10s timeout

        const response = await fetch(backendUrl, {
            signal: controller.signal,
            headers: {
                'Accept': 'application/json',
            },
        })
        clearTimeout(timeout)

        console.log('Backend response status:', response.status)

        if (!response.ok) {
            const errorText = await response.text()
            console.error('Backend error:', errorText)
            throw new Error(`Backend responded with ${response.status}: ${errorText}`)
        }

        const odooTickets = await response.json()
        console.log('Got tickets:', odooTickets.length)

        // Map Odoo schema to frontend expected schema
        const tickets = odooTickets.map(mapOdooTicketToFrontend)

        // Spring Boot returns array directly, frontend expects { tickets: [...] }
        return NextResponse.json({ tickets })
    } catch (error) {
        console.error('Error fetching tickets:', error)
        return NextResponse.json(
            { error: 'Failed to fetch tickets', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        const response = await backendFetch('/api/tickets', {
            method: 'POST',
            body: JSON.stringify(body),
        })

        if (!response.ok) {
            throw new Error(`Backend responded with ${response.status}`)
        }

        const ticket = await response.json()
        return NextResponse.json(ticket)
    } catch (error) {
        console.error('Error creating ticket:', error)
        return NextResponse.json(
            { error: 'Failed to create ticket' },
            { status: 500 }
        )
    }
}
