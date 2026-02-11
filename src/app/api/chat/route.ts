import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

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

    // Initialize ZAI SDK
    const zai = await ZAI.create()

    // Step 1: Search the web
    const searchResults = await zai.functions.invoke('web_search', {
      query: query,
      num: 5
    })

    // Format search results as context
    const sources: Source[] = searchResults.map((result: any, index: number) => ({
      url: result.url,
      name: result.name,
      snippet: result.snippet,
      hostname: result.host_name,
      index: index + 1
    }))

    // Step 2: Build messages for LLM
    const messages: any[] = [
      {
        role: 'assistant',
        content: `You are a helpful AI search assistant similar to Perplexity. Your job is to provide accurate, well-researched answers to user questions.

IMPORTANT INSTRUCTIONS:
1. Search the web to find current, relevant information
2. Always cite your sources using [1], [2], etc. format
3. Be thorough but concise
4. Provide balanced, factual information
5. If there are multiple viewpoints, present them fairly
6. Organize your answer with clear sections and bullet points when appropriate

Your responses should be informative, accurate, and helpful.`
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
        role: 'assistant',
        content: `The user has provided the following context that you should reference when answering:\n\n${contextItems.join('\n\n---\n\n')}`
      })
    }

    // Add search results as context
    const searchContext = searchResults
      .map((result: any, index: number) => {
        return `[${index + 1}] ${result.name}\n${result.snippet}\nURL: ${result.url}`
      })
      .join('\n\n')

    messages.push({
      role: 'assistant',
      content: `I've searched the web and found the following relevant information:\n\n${searchContext}\n\nUse this information to answer the user's question. Always cite sources using the [1], [2] format.`
    })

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

    // Step 3: Get AI response
    const completion = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' }
    })

    const response = completion.choices[0]?.message?.content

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
