import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { OdooClient } from '@/lib/odoo-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { configId, options } = body

    if (!configId) {
      return NextResponse.json(
        { error: 'Config ID is required' },
        { status: 400 }
      )
    }

    // Get Odoo config
    const config = await db.odooConfig.findUnique({
      where: { id: configId }
    })

    if (!config) {
      return NextResponse.json(
        { error: 'Odoo configuration not found' },
        { status: 404 }
      )
    }

    // Create Odoo client
    const odooClient = new OdooClient({
      url: config.url,
      db: config.db,
      username: config.username,
      password: config.password,
      uid: config.uid
    })

    // Sync options
    const syncOptions = options || {
      days: 30, // Sync messages from last N days
      messageTypes: ['email', 'comment', 'notification'],
      limit: 1000
    }

    // Fetch messages
    const messages = await odooClient.getRecentMessages(
      syncOptions.days,
      syncOptions.limit
    )

    // Import messages
    let imported = 0
    let updated = 0

    for (const message of messages) {
      // Check if message already exists
      const existing = await db.odooMessage.findFirst({
        where: {
          odooConfigId: configId,
          externalId: message.id
        }
      })

      if (existing) {
        // Update existing message
        await db.odooMessage.update({
          where: { id: existing.id },
          data: {
            subject: message.subject || null,
            body: message.body || '',
            author: message.author_id?.[1] || 'Unknown',
            authorEmail: message.email_from || null,
            date: new Date(message.date),
            message_type: message.message_type || null,
            model: message.model || null,
            resId: message.res_id || null,
            updatedAt: new Date()
          }
        })
        updated++
      } else {
        // Create new message
        await db.odooMessage.create({
          data: {
            odooConfigId: configId,
            externalId: message.id,
            subject: message.subject || null,
            body: message.body || '',
            author: message.author_id?.[1] || 'Unknown',
            authorEmail: message.email_from || null,
            date: new Date(message.date),
            message_type: message.message_type || null,
            model: message.model || null,
            resId: message.res_id || null
          }
        })
        imported++
      }
    }

    // Update last sync time
    await db.odooConfig.update({
      where: { id: configId },
      data: { lastSync: new Date() }
    })

    return NextResponse.json({
      success: true,
      imported,
      updated,
      totalMessages: messages.length
    })
  } catch (error) {
    console.error('Error syncing Odoo messages:', error)
    return NextResponse.json(
      { error: 'Failed to sync Odoo messages' },
      { status: 500 }
    )
  }
}
