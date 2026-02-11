import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    console.log('Testing Prisma client...')
    console.log('Prisma client exists:', !!prisma)
    console.log('Available models:', Object.keys(prisma).filter(k => k !== '_extensions' && k !== '_meta'))

    const result = await prisma.ticket.findMany({
      take: 1
    })

    return NextResponse.json({
      success: true,
      prismaClientInitialized: !!prisma,
      models: Object.keys(prisma).filter(k => k !== '_extensions' && k !== '_meta'),
      testResult: result
    })
  } catch (error) {
    console.error('Test error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      prismaClientInitialized: !!prisma,
      models: prisma ? Object.keys(prisma).filter(k => k !== '_extensions' && k !== '_meta') : 'prisma is undefined'
    }, { status: 500 })
  }
}
