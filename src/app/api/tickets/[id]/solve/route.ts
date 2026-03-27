import { NextRequest, NextResponse } from 'next/server';
import { backendFetch } from '@/lib/backend';
import { getKnowledgeContents } from '@/lib/knowledge';
import { generateChatCompletion } from '@/lib/ai';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    // Fetch ticket from backend
    const ticketResponse = await backendFetch(`/api/helpdesk/tickets/${id}`);

    if (!ticketResponse.ok) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    }

    const ticket = await ticketResponse.json();

    // Fetch comprehensive knowledge from Odoo messages
    let knowledgeContext = '';
    let knowledgeCount = 0;

    try {
      // Get recent Odoo messages as knowledge
      const odooData = await getKnowledgeContents({
        limit: 50,
        currentTicketId: ticket.id,
      });

      if (odooData.messages && odooData.messages.length > 0) {
        knowledgeCount = odooData.messages.length;
        knowledgeContext = `\n\nRELEVANT KNOWLEDGE BASE (${knowledgeCount} messages from Odoo):\n\n`;

        // Group messages by model/type for better organization
        const groupedMessages: Record<string, any[]> = {};
        odooData.messages.forEach((msg: any) => {
          const key = msg.model || 'general';
          if (!groupedMessages[key]) {
            groupedMessages[key] = [];
          }
          groupedMessages[key].push(msg);
        });

        Object.entries(groupedMessages)
          .slice(0, 3)
          .forEach(([model, msgs], idx) => {
            knowledgeContext += `\n=== ${model.toUpperCase()} MESSAGES ===\n`;
            msgs.slice(0, 5).forEach((msg: any, msgIdx) => {
              knowledgeContext += `\n${msgIdx + 1}. ${msg.subject || 'No subject'}`;
              if (msg.author) {
                knowledgeContext += `\n   From: ${msg.author} (${msg.authorEmail || ''})`;
              }
              knowledgeContext += `\n   Date: ${new Date(msg.date).toLocaleDateString()}`;
              knowledgeContext += `\n   Content: ${msg.body.substring(0, 400)}...`;
              knowledgeContext += '\n';
            });
            knowledgeContext += '\n';
          });

        // Add message type distribution
        knowledgeContext += `\n=== MESSAGE TYPES ===\n`;
        knowledgeContext += `Emails: ${odooData.stats?.messageTypes?.includes('email') ? 'Yes' : 'No'}\n`;
        knowledgeContext += `Comments: ${odooData.stats?.messageTypes?.includes('comment') ? 'Yes' : 'No'}\n`;
      }
    } catch (error) {
      console.error('Error fetching knowledge:', error);
    }

    // Generate comprehensive solution
    const prompt = `You are an expert customer support specialist. Your task is to solve this support ticket by using our knowledge base and best practices.

TICKET TO SOLVE:
-------------------
Subject: ${ticket.subject}
Description: ${ticket.description}
Priority: ${ticket.priority}
Status: ${ticket.status}
Category: ${ticket.category || 'Not specified'}
Customer: ${ticket.customerName || 'Unknown'} (${ticket.customerEmail || 'No email'})
Created: ${ticket.createdAt}

${knowledgeContext}

ANALYSIS & SOLVING INSTRUCTIONS:
-------------------------------
1. First, ANALYZE the issue based on the ticket details
2. Then SEARCH the knowledge base for similar issues and their resolutions
3. Finally, PROVIDE a comprehensive solution that includes:
   - Root cause analysis
   - Detailed step-by-step resolution instructions
   - Any warnings or precautions
   - Expected timeline for resolution
   - Follow-up recommendations

RESPONSE FORMAT:
-------------------
Please format your response as a JSON object with these keys:
{
  "rootCause": "Brief explanation of the root cause",
  "stepByStepSolution": [
    "Step 1: What to do",
    "Step 2: Next action",
    "Step 3: Continue until resolved",
    ...
  ],
  "warnings": ["Any potential issues or caveats", "Second warning if applicable"],
  "timeline": "Expected resolution timeframe",
  "followUp": "Recommended follow-up actions",
  "relatedIssues": ["Similar issues to watch for", "Second related issue"],
  "confidence": 0.0 to 1.0 (your confidence in this solution)
}

IMPORTANT:
- Use the knowledge base above to inform your solution
- Reference similar historical issues and their resolutions
- If exact match found in knowledge, adapt that solution
- Be specific and actionable in your steps
- The solution should be comprehensive enough for a support agent to follow
- Timeline should be realistic based on the issue type and priority`;

    // Generate comprehensive solution
    const response = await generateChatCompletion({
      messages: [
        {
          role: 'system',
          content: `You are a customer support solution expert. Your job is to solve support tickets by using our knowledge base of historical Odoo messages and resolved issues. Always respond with valid JSON objects containing comprehensive, step-by-step solutions.`,
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    if (!response) {
      throw new Error('No AI response generated');
    }

    // Try to parse JSON from response
    let solutionData;
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : response;
      solutionData = JSON.parse(jsonString);
    } catch (parseError) {
      // If JSON parsing fails, create structure from text
      solutionData = {
        rootCause: 'Unable to parse AI response.',
        stepByStepSolution: [
          'Review the ticket details carefully',
          'Search knowledge base for similar issues',
          'Contact technical team if issue persists',
          'Document the resolution',
        ],
        warnings: ['AI response could not be parsed. Please regenerate.'],
        timeline: 'Contact support team',
        followUp: 'Review with team lead',
        relatedIssues: [],
        confidence: 0.5,
      };
    }

    // Save comprehensive solution to database
    // Note: Odoo tickets don't have ticket_response table yet
    // TODO: Implement solution storage for Odoo tickets
    // const solutionResponse = await db.ticketResponse.create({
    //   data: {
    //     ticketId: ticket.id,
    //     type: 'solution',
    //     content: JSON.stringify(solutionData),
    //     confidence: solutionData.confidence || 0.85,
    //     isUsed: false
    //   }
    // })

    return NextResponse.json({
      success: true,
      solution: solutionData,
      knowledgeUsed: knowledgeCount,
      message: `Generated solution using ${knowledgeCount} knowledge base entries`,
    });
  } catch (error) {
    console.error('Error solving ticket:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate solution',
      },
      { status: 500 },
    );
  }
}
