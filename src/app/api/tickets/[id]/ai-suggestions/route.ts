import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import ZAI from 'z-ai-web-dev-sdk'

// Initialize ZAI SDK instance
let zaiInstance: any = null

async function getZai() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ticket = await db.ticket.findUnique({
      where: { id },
      include: {
        aiResponses: true
      }
    })

    if (!ticket) {
      return NextResponse.json(
        { error: 'Ticket not found' },
        { status: 404 }
      )
    }

    // Get ZAI instance
    const zai = await getZai()

    // Search Odoo knowledge base for related information
    let odooContext = ''
    try {
      // Extract keywords from ticket subject and description
      const searchTerms = [...(ticket.subject.split(' ')), ...(ticket.description.split(' '))]
        .filter(term => term.length > 3)
        .slice(0, 5)
        .join(' ')

      const odooResponse = await fetch(`/api/odoo/knowledge?q=${encodeURIComponent(searchTerms)}&limit=10`)
      const odooData = await odooResponse.json()

      if (odooData.messages && odooData.messages.length > 0) {
        odooContext = `\n\nRELEVANT ODOO KNOWLEDGE (${odooData.messages.length} similar messages found):\n\n`
        odooContext += odooData.messages.slice(0, 5).map((msg: any, idx: number) => {
          return `${idx + 1}. Subject: ${msg.subject || 'No subject'}`
          if (msg.author) {
            odooContext += `\n   Author: ${msg.author} (${msg.authorEmail || ''})`
          }
          odooContext += `\n   Date: ${new Date(msg.date).toLocaleDateString()}`
          odooContext += `\n   Content: ${msg.body.substring(0, 300)}...`
          odooContext += '\n'
        }).join('\n')
      }
    } catch (error) {
      console.error('Error fetching Odoo knowledge:', error)
    }

    // Generate AI suggestions
    const prompt = `You are a helpful customer support assistant. Analyze this support ticket and provide suggestions.

TICKET DETAILS:
- Subject: ${ticket.subject}
- Description: ${ticket.description}
- Priority: ${ticket.priority}
- Status: ${ticket.status}
- Category: ${ticket.category || 'Not specified'}
- Customer: ${ticket.customerName || 'Unknown'} (${ticket.customerEmail || 'No email'})
- Created: ${ticket.createdAt}

Please provide three types of assistance:
1. ANALYSIS: Analyze the issue, identify potential root causes, and assess severity
2. SUGGESTION: Suggest a helpful response to customer (professional, empathetic tone)
3. SOLUTION: Provide specific technical steps or solutions to resolve this issue

Format your response as a JSON object with these three keys: "analysis", "suggestion", and "solution"${odooContext}`

    const completion = await zai.chat.completions.create({
      messages: [
        {
          role: 'assistant',
          content: `You are a customer support AI assistant. Always respond with valid JSON objects containing analysis, suggestions, and solutions for support tickets.

IMPORTANT: When generating suggestions, use the Odoo knowledge base provided in the context to find similar issues and their resolutions. This knowledge base contains historical messages from the system that can help inform your responses.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      thinking: { type: 'disabled' }
    })

    const response = completion.choices[0]?.message?.content

    if (!response) {
      throw new Error('No AI response generated')
    }

    // Try to parse JSON from response
    let aiSuggestions
    try {
      // Extract JSON from response (in case there's extra text)
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      const jsonString = jsonMatch ? jsonMatch[0] : response
      aiSuggestions = JSON.parse(jsonString)
    } catch (parseError) {
      // If JSON parsing fails, create structure from text
      aiSuggestions = {
        analysis: 'Unable to parse analysis from AI response.',
        suggestion: response,
        solution: 'Please review the suggestion above.'
      }
    }

    // Save AI responses to database
    const analysisResponse = await db.ticketResponse.create({
      data: {
        ticketId: id,
        type: 'analysis',
        content: aiSuggestions.analysis || 'No analysis available',
        confidence: 0.85
      }
    })

    const suggestionResponse = await db.ticketResponse.create({
      data: {
        ticketId: id,
        type: 'suggestion',
        content: aiSuggestions.suggestion || 'No suggestion available',
        confidence: 0.90
      }
    })

    const solutionResponse = await db.ticketResponse.create({
      data: {
        ticketId: id,
        type: 'solution',
        content: aiSuggestions.solution || 'No solution available',
        confidence: 0.80
      }
    })

    return NextResponse.json({
      success: true,
      responses: [analysisResponse, suggestionResponse, solutionResponse]
    })
  } catch (error) {
    console.error('Error generating AI suggestions:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate AI suggestions'
      },
      { status: 500 }
    )
  }
}
