import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateChatCompletion } from '@/lib/ai'

interface Source {
  url: string
  name: string
  snippet: string
  hostname: string
  index: number
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { conversationId, query } = body

    // Fetch conversation and contexts
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' }
        },
        contexts: true
      }
    })

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      )
    }

    // Initialize sources array (empty as we removed external web search)
    const sources: Source[] = []

    // Step 2: Build messages for LLM
    const messages: any[] = [
      {
        role: 'system',
        content: `You are a helpful AI assistant for GeoCat Compass. Your job is to provide accurate, helpful answers to user questions based on the provided context and your knowledge.
        
        Note: Web search capability is disabled to ensure data privacy.`
      }
    ]

    // Add context if available
    if (conversation.contexts && conversation.contexts.length > 0) {
      const contextItems = conversation.contexts.map(ctx => {
        if (ctx.type === 'sql' && ctx.queryResults) {
          const results = JSON.parse(ctx.queryResults)
          return `## SQL Query Context: ${ctx.title}\n\n${ctx.content}\n\n${results.formattedForAI}`
        } else {
          return `## ${ctx.title}\n${ctx.content}`
        }
      })
      messages.push({
        role: 'user',
        content: `The user has provided the following context that you should reference when answering:\n\n${contextItems.join('\n\n---\n\n')}`
      })
    }

    // Add conversation history
    conversation.messages.forEach((msg) => {
      messages.push({
        role: msg.role,
        content: msg.content
      })
    })

    // Add current query
    messages.push({
      role: 'user',
      content: query
    })

    // Step 3: Get AI response using local provider (Ollama)
    const response = await generateChatCompletion({
      messages
    })

    if (!response) {
      throw new Error('No response generated')
    }

    // Step 4: Save messages to database
    await db.message.create({
      data: {
        conversationId,
        role: 'user',
        content: query
      }
    })

    await db.message.create({
      data: {
        conversationId,
        role: 'assistant',
        content: response,
        sources: JSON.stringify(sources)
      }
    })

    // Update conversation title if it's the first message
    if (conversation.messages.length === 0) {
      // Generate a title from the first query (take first 50 chars)
      const title = query.length > 50 ? query.substring(0, 50) + '...' : query
      await db.conversation.update({
        where: { id: conversationId },
        data: { title }
      })
    }

    // Update conversation timestamp
    await db.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() }
    })

    return NextResponse.json({
      success: true,
      response,
      sources
    })
  } catch (error) {
    console.error('Error in chat:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process request'
      },
      { status: 500 }
    )
  }
}

