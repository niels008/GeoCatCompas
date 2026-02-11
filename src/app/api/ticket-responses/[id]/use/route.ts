import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const response = await db.ticketResponse.update({
      where: { id: params.id },
      data: { isUsed: true }
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error marking response as used:', error)
    return NextResponse.json(
      { error: 'Failed to update response' },
      { status: 500 }
    )
  }
}
