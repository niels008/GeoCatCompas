import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { testOdooConnection } from '@/lib/odoo-client'

export async function GET(request: NextRequest) {
  try {
    const configs = await db.odooConfig.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        messages: {
          orderBy: { date: 'desc' },
          take: 5 // Show last 5 messages in preview
        }
      }
    })

    return NextResponse.json(configs)
  } catch (error) {
    console.error('Error fetching Odoo configs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch Odoo configurations' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, db: dbName, username, password, name } = body

    // Validate required fields
    if (!url || !dbName || !username || !password) {
      return NextResponse.json(
        { error: 'Missing required fields: url, db, username, password' },
        { status: 400 }
      )
    }

    // Test connection
    const testResult = await testOdooConnection({ url, db: dbName, username, password })

    if (!testResult.success) {
      return NextResponse.json(
        { error: 'Odoo connection failed: ' + testResult.error },
        { status: 400 }
      )
    }

    // Create configuration
    const config = await db.odooConfig.create({
      data: {
        name: name || 'Production',
        url: url.replace(/\/$/, ''), // Remove trailing slash
        db: dbName,
        username,
        password,
        uid: testResult.uid,
        isActive: true,
        lastSync: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      config
    })
  } catch (error) {
    console.error('Error creating Odoo config:', error)
    return NextResponse.json(
      { error: 'Failed to create Odoo configuration' },
      { status: 500 }
    )
  }
}
