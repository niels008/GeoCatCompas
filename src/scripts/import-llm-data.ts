import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as readline from 'readline'
import * as path from 'path'

const prisma = new PrismaClient()
const DUMP_PATH = path.join(process.cwd(), 'LLM', 'extracted', 'dump.sql')
const LIMIT = 100 // Limit for initial import to make them "visible"

const cleanHtml = (html: string) => {
    if (!html || html === '\\N') return 'No description provided.'

    let cleaned = html
        .replace(/\\r|\\n/g, '\n') // Handle escaped newlines
        .replace(/<br\s*\/?>/gi, '\n') // Convert <br> to newlines
        .replace(/<\/p>/gi, '\n\n') // Paragraph breaks
        .replace(/<[^>]*>/g, '') // Strip all other tags
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\\"/g, '"')
        .replace(/\\'/g, "'")

    // Remove specific Odoo import notices if they are at the start
    cleaned = cleaned.replace(/^Note: this ticket has been imported.*?Presentation may differ from original\.\s*/i, '')

    return cleaned.trim()
}

async function main() {
    console.log('Starting historical ticket import (with cleaning)...')

    if (!fs.existsSync(DUMP_PATH)) {
        console.error(`Dump file not found at ${DUMP_PATH}`)
        return
    }

    const fileStream = fs.createReadStream(DUMP_PATH)
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    })

    let isInsideTicketCopy = false
    let importedCount = 0

    // Clear existing imported tickets to re-import clean ones
    await prisma.ticket.deleteMany({
        where: { externalId: { not: null } }
    })
    console.log('Cleared previous historical tickets for re-import.')

    for await (const line of rl) {
        if (line.startsWith('COPY public.helpdesk_ticket')) {
            isInsideTicketCopy = true
            continue
        }

        if (isInsideTicketCopy) {
            if (line === '\\.') {
                isInsideTicketCopy = false
                break
            }

            // Tickets are tab-separated
            const cols = line.split('\t')
            if (cols.length < 24) continue

            const externalId = cols[0]
            const subject = cols[15] === '\\N' ? 'Untitled Ticket' : cols[15]
            const customerName = cols[17] === '\\N' ? null : cols[17]
            const customerEmail = cols[18] === '\\N' ? null : cols[18]
            const description = cleanHtml(cols[23])
            const priorityRaw = cols[20]
            const createdAtRaw = cols[33]

            // Map priority
            let priority = 'medium'
            if (priorityRaw === '0') priority = 'low'
            else if (priorityRaw === '2') priority = 'high'
            else if (priorityRaw === '3') priority = 'urgent'

            try {
                await prisma.ticket.create({
                    data: {
                        externalId,
                        subject,
                        description,
                        customerName,
                        customerEmail,
                        priority,
                        status: 'open',
                        createdAt: createdAtRaw === '\\N' ? new Date() : new Date(createdAtRaw)
                    }
                })
                importedCount++
                if (importedCount % 10 === 0) console.log(`Imported ${importedCount} tickets...`)
            } catch (err) {
                // Skip duplicates or errors
            }

            if (importedCount >= LIMIT) break
        }
    }

    console.log(`Successfully imported ${importedCount} historical tickets.`)
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect())
