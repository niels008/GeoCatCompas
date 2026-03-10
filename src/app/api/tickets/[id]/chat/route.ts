import { NextRequest, NextResponse } from 'next/server'
import { backendFetch } from '@/lib/backend'
import { generateChatCompletion, ChatMessage } from '@/lib/ai'
import { getKnowledgeContents } from '@/lib/knowledge'
import { searchSimilarCode } from '@/lib/qdrant'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { message, history } = await request.json()

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    // Fetch ticket details from backend
    const ticketResponse = await backendFetch(`/api/helpdesk/tickets/${id}`)

    if (!ticketResponse.ok) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      )
    }

    const ticket = await ticketResponse.json()

    // Gather knowledge base context from Odoo AND Historical Tickets
    let knowledgeContext = ''
    let knowledgeEntries: any[] = []
    try {
      const knowledge = await getKnowledgeContents({
        limit: 100,
        currentTicketId: id
      })
      knowledgeEntries = knowledge.messages || []

      if (knowledgeEntries.length > 0) {
        knowledgeContext = `\n\n=== KNOWLEDGE BASE (${knowledgeEntries.length} relevant entries) ===\n\n`

        // Group by topic based on message content
        const topicGroups: { [key: string]: any[] } = {}
        knowledgeEntries.forEach((msg) => {
          const topic = msg.model || 'General'
          if (!topicGroups[topic]) {
            topicGroups[topic] = []
          }
          topicGroups[topic].push(msg)
        })

        Object.keys(topicGroups).forEach(topic => {
          knowledgeContext += `--- Topic: ${topic} ---\n`
          topicGroups[topic].slice(0, 5).forEach((msg) => {
            knowledgeContext += `Date: ${msg.date instanceof Date ? msg.date.toISOString().split('T')[0] : 'Historical'}\n`
            knowledgeContext += `Subject: ${msg.subject || 'No subject'}\n`
            knowledgeContext += `Author: ${msg.author || 'Unknown'}\n`
            knowledgeContext += `Content: ${msg.body?.substring(0, 500)}${msg.body?.length > 500 ? '...' : ''}\n\n`
          })
        })
      }
    } catch (error) {
      console.error('Error fetching knowledge:', error)
    }

    // Gather codebase context based on current user message
    let sourceCodeContext = ''
    let sourceCodeEntries: any[] = []
    try {
      const codeResults = await searchSimilarCode(message, 5)
      sourceCodeEntries = codeResults || []

      if (sourceCodeEntries.length > 0) {
        sourceCodeContext = `\n\n=== SOURCE CODE EXPERTISE (${sourceCodeEntries.length} relevant files) ===\n\n`
        sourceCodeEntries.forEach((code) => {
          sourceCodeContext += `File: ${code.filePath}\nRepository: ${code.repoUrl}\nContent:\n\`\`\`\n${code.content}\n\`\`\`\n\n`
        })
      }
    } catch (error) {
      console.error('Error fetching code context:', error)
    }

    // Build system prompt with ticket context
    const systemPrompt = `You are an expert customer support specialist helping to solve support tickets. Your role is to work collaboratively with the support agent to understand the problem and find the best solution. Use the knowledge base below to guide your answers.

CURRENT TICKET:
---
Subject: ${ticket.subject}
Description: ${ticket.description}
Priority: ${ticket.priority}
Status: ${ticket.status}
Category: ${ticket.category || 'Not specified'}
Customer: ${ticket.customerName || 'Unknown'} (${ticket.customerEmail || 'No email'})
Created: ${ticket.createdAt}
---

${knowledgeContext}
${sourceCodeContext}

YOUR APPROACH:
1. Listen carefully to the support agent's questions and concerns
2. Ask clarifying questions if needed to better understand the situation
3. Provide step-by-step guidance based on knowledge base
4. Be collaborative and conversational - this is a dialogue, not a monologue
5. When referencing the knowledge base, cite specific examples
6. If uncertain, acknowledge it and suggest alternative approaches
7. Adapt your suggestions based on the agent's feedback

FORMATTING RULES:
- ALWAYS use Markdown for structure
- Use **bold** for emphasis on key terms or actions
- Use bullet points ( - or * ) for lists of steps, questions, or findings
- For complex answers, provide a "### Summary" heading at the end
- Keep your responses conversational but highly structured and readable.`

    // Build message history
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt }
    ]

    // Add any previous AI responses as context
    // Note: Odoo tickets don't have aiResponses yet
    // if (ticket.aiResponses && ticket.aiResponses.length > 0) {
    //   const previousSolutions = ticket.aiResponses
    //     .filter(r => r.type === 'solution' || r.type === 'analysis')
    //     .slice(0, 2)
    //     .map(r => r.content)

    //   if (previousSolutions.length > 0) {
    //     messages.push({
    //       role: 'assistant',
    //       content: `\nPrevious AI analyses/solutions:\n${previousSolutions.join('\n\n')}\n\nKeep these in mind as we discuss the solution.`
    //     })
    //   }
    // }

    // Add conversation history
    if (history && Array.isArray(history)) {
      messages.push(...history)
    }

    // Add current user message
    messages.push({ role: 'user', content: message })

    // Call AI utility
    const response = await generateChatCompletion({
      messages
    })

    if (!response) {
      throw new Error('No AI response generated')
    }

    // Save AI response as a chat message
    // Note: Odoo tickets don't have aiResponses table yet
    // TODO: Implement chat history storage for Odoo tickets
    // await db.ticketResponse.create({
    //   data: {
    //     ticketId: id,
    //     type: 'chat',
    //     content: response,
    //     confidence: 0.85,
    //     isUsed: false
    //   }
    // })

    return NextResponse.json({
      success: true,
      response,
      knowledgeUsed: knowledgeEntries.length,
      codeContextUsed: sourceCodeEntries.map(c => c.filePath)
    })
  } catch (error) {
    console.error('Error in chat:', error)
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to process chat message',
        success: false
      },
      { status: 500 }
    )
  }
}
