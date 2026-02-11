import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      conversationId,
      title,
      content,
      type,
      dbType,
      host,
      port,
      database,
      username,
      password,
      connectionString,
      sqlQuery,
      queryResults
    } = body

    const contextData: any = {
      conversationId,
      title,
      content,
      type
    }

    // Add SQL-specific fields if provided
    if (type === 'sql') {
      if (dbType) contextData.dbType = dbType
      if (host) contextData.host = host
      if (port) contextData.port = port
      if (database) contextData.database = database
      if (username) contextData.username = username
      if (password) contextData.password = password
      if (connectionString) contextData.connectionString = connectionString
      if (sqlQuery) contextData.sqlQuery = sqlQuery
      if (queryResults) contextData.queryResults = JSON.stringify(queryResults)
    }

    const context = await db.context.create({
      data: contextData
    })

    // Update conversation timestamp
    await db.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    })

    return NextResponse.json(context)
  } catch (error) {
    console.error('Error creating context:', error)
    return NextResponse.json(
      { error: 'Failed to create context' },
      { status: 500 }
    )
  }
}
