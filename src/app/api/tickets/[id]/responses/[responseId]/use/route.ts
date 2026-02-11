import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; responseId: string }> }
) {
  try {
    const { responseId } = await params
    const response = await db.ticketResponse.update({
      where: { id: responseId },
      data: {
        isUsed: true
      }
    })

    return NextResponse.json({
      success: true,
      response
    })
  } catch (error) {
    console.error('Error marking response as used:', error)
    return NextResponse.json(
      { error: 'Failed to mark response as used' },
      { status: 500 }
    )
  }
}
