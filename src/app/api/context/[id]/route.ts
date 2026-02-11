import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // First get the context to find the conversation ID
    const context = await db.context.findUnique({
      where: { id: params.id }
    })

    if (!context) {
      return NextResponse.json(
        { error: 'Context not found' },
        { status: 404 }
      )
    }

    // Delete the context
    await db.context.delete({
      where: { id: params.id }
    })

    // Update conversation timestamp
    await db.conversation.update({
      where: { id: context.conversationId },
      data: { updatedAt: new Date() }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting context:', error)
    return NextResponse.json(
      { error: 'Failed to delete context' },
      { status: 500 }
    )
  }
}
