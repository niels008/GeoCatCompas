import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { executeSQLQuery } from '@/lib/sql'

// API route for tickets management
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const priority = searchParams.get('priority')
    const category = searchParams.get('category')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: any = {}
    if (status && status !== 'all') {
      where.status = status
    }
    if (priority && priority !== 'all') {
      where.priority = priority
    }
    if (category && category !== 'all') {
      where.category = category
    }

    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: [
        { priority: 'desc' }, // High priority first
        { createdAt: 'desc' }  // Newest first
      ],
      take: limit,
      include: {
        aiResponses: {
          orderBy: { createdAt: 'desc' }
        }
      }
    })

    // Get counts for filters
    const statusCounts = await prisma.ticket.groupBy({
      by: ['status'],
      _count: true
    })

    const priorityCounts = await prisma.ticket.groupBy({
      by: ['priority'],
      _count: true
    })

    const categoryCounts = await prisma.ticket.groupBy({
      by: ['category'],
      _count: true
    })

    return NextResponse.json({
      tickets,
      filters: {
        status: statusCounts,
        priority: priorityCounts,
        category: categoryCounts
      }
    })
  } catch (error) {
    console.error('Error fetching tickets:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tickets' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      dbType,
      host,
      port,
      database,
      username,
      password,
      sqlQuery,
      tableName = 'tickets'
    } = body

    if (!dbType || !host || !database || !username || !sqlQuery) {
      return NextResponse.json(
        { error: 'Missing required database connection parameters' },
        { status: 400 }
      )
    }

    // Execute SQL query to fetch tickets
    const sqlData = await executeSQLQuery({
      dbType,
      host,
      port,
      database,
      username,
      password,
      sqlQuery
    })

    // Map SQL results to ticket structure
    const ticketsToImport = sqlData.data.map((row: any, index: number) => {
      return {
        externalId: row.id?.toString() || row.ticket_id?.toString() || `imported_${Date.now()}_${index}`,
        subject: row.subject || row.title || 'No subject',
        description: row.description || row.message || row.content || 'No description',
        status: row.status?.toLowerCase() || 'open',
        priority: row.priority?.toLowerCase() || 'medium',
        customerName: row.customer_name || row.name || row.customer || null,
        customerEmail: row.customer_email || row.email || null,
        category: row.category || row.type || null
      }
    })

    // Import tickets to local database
    const importedTickets = await Promise.all(
      ticketsToImport.map(async (ticketData) => {
        // Check if ticket already exists
        const existing = await prisma.ticket.findFirst({
          where: { externalId: ticketData.externalId }
        })

        if (existing) {
          // Update existing ticket
          return prisma.ticket.update({
            where: { id: existing.id },
            data: ticketData
          })
        } else {
          // Create new ticket
          return prisma.ticket.create({
            data: ticketData
          })
        }
      })
    )

    return NextResponse.json({
      success: true,
      imported: importedTickets.length,
      tickets: importedTickets
    })
  } catch (error) {
    console.error('Error importing tickets:', error)
    return NextResponse.json(
      { error: 'Failed to import tickets' },
      { status: 500 }
    )
  }
}
