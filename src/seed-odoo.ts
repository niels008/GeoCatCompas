import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Odoo dummy data...')

  // Create a dummy Odoo config
  const odooConfig = await prisma.odooConfig.create({
    data: {
      name: 'Test Odoo Instance',
      url: 'https://test-odoo.example.com',
      db: 'test_db',
      username: 'admin',
      password: 'password123', // In production, this should be encrypted!
      uid: 1,
      isActive: true,
      lastSync: new Date(),
    }
  })

  console.log('✅ Created Odoo config:', odooConfig.name)

  // Create dummy Odoo messages (knowledge base)
  const dummyMessages = [
    {
      externalId: 1001,
      model: 'mail.message',
      resId: 1,
      subject: 'Password reset not working for user',
      body: 'User reported that the "Forgot Password" link is not sending reset emails. Investigation showed that the mail server configuration had an incorrect SMTP port. Changed from port 25 to port 587 and enabled TLS. The password reset functionality is now working correctly.',
      author: 'John Smith',
      authorEmail: 'john.smith@company.com',
      date: new Date('2024-01-15T10:30:00'),
      message_type: 'email',
      tags: JSON.stringify(['password', 'email', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1002,
      model: 'mail.message',
      resId: 2,
      subject: 'Invoice generation failed with error 500',
      body: 'Monthly invoice generation batch failed with HTTP 500 error. Root cause: The invoice PDF generation service was running out of memory due to concurrent processing of too many invoices. Solution: Implemented a queue system to process invoices in batches of 10 at a time. Also added memory monitoring and auto-restart.',
      author: 'Sarah Johnson',
      authorEmail: 'sarah.j@company.com',
      date: new Date('2024-01-18T14:22:00'),
      message_type: 'comment',
      tags: JSON.stringify(['invoice', 'error', 'performance', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1003,
      model: 'mail.message',
      resId: 3,
      subject: 'Customer unable to add payment method',
      body: 'Multiple customers reported issues adding new payment methods in the checkout process. Investigation revealed that the payment gateway API had changed their response format. Updated the payment integration module to handle both old and new response formats. Also improved error messages to show clearer feedback to users.',
      author: 'Mike Davis',
      authorEmail: 'mike.davis@company.com',
      date: new Date('2024-01-20T09:15:00'),
      message_type: 'email',
      tags: JSON.stringify(['payment', 'checkout', 'api', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1004,
      model: 'mail.message',
      resId: 4,
      subject: 'Login page slow load times',
      body: 'Users complained about slow load times on the login page (8-10 seconds). Performance analysis showed that the login endpoint was making multiple unnecessary database queries to fetch user preferences. Optimized by caching frequently accessed user data and implementing a lazy loading strategy. Load times reduced to under 1 second.',
      author: 'Emily Chen',
      authorEmail: 'emily.chen@company.com',
      date: new Date('2024-01-22T16:45:00'),
      message_type: 'comment',
      tags: JSON.stringify(['performance', 'login', 'database', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1005,
      model: 'mail.message',
      resId: 5,
      subject: 'Export to Excel timing out for large datasets',
      body: 'Customer trying to export 50,000 records to Excel experienced timeout errors. The application was trying to load all data into memory before processing. Solution: Implemented a streaming export feature that processes data in chunks and writes directly to the file. Added progress indicator for better UX. Now handles exports of 100k+ records without issues.',
      author: 'Alex Thompson',
      authorEmail: 'alex.t@company.com',
      date: new Date('2024-01-25T11:30:00'),
      message_type: 'email',
      tags: JSON.stringify(['export', 'excel', 'timeout', 'performance', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1006,
      model: 'mail.message',
      resId: 6,
      subject: 'Email notifications not sent to users',
      body: 'Users not receiving email notifications for important events. Investigation showed that the notification queue was stuck due to a failed job that had a malformed email address. Implemented better error handling for failed jobs and email validation before queuing. Added queue monitoring alerts.',
      author: 'Lisa Wang',
      authorEmail: 'lisa.wang@company.com',
      date: new Date('2024-01-28T13:20:00'),
      message_type: 'comment',
      tags: JSON.stringify(['email', 'notifications', 'queue', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1007,
      model: 'mail.message',
      resId: 7,
      subject: 'API rate limiting blocking legitimate users',
      body: 'Some enterprise clients hitting API rate limits even with moderate usage. The rate limiting algorithm was too aggressive and didn\'t account for burst traffic patterns. Implemented a token bucket algorithm with per-client limits and graduated backoff. Added premium tier with higher limits for enterprise customers.',
      author: 'James Wilson',
      authorEmail: 'james.wilson@company.com',
      date: new Date('2024-02-01T10:00:00'),
      message_type: 'email',
      tags: JSON.stringify(['api', 'rate-limit', 'enterprise', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1008,
      model: 'mail.message',
      resId: 8,
      subject: 'Mobile app crash on Android 13',
      body: 'Mobile app crashes on launch for Android 13 devices. Issue was caused by using deprecated Android API for accessing storage permissions. Updated to use the new Storage Access Framework and added proper runtime permission checks. Released hotfix version 2.1.3.',
      author: 'David Kim',
      authorEmail: 'david.kim@company.com',
      date: new Date('2024-02-03T15:45:00'),
      message_type: 'comment',
      tags: JSON.stringify(['mobile', 'android', 'crash', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1009,
      model: 'mail.message',
      resId: 9,
      subject: 'Search returns incomplete results',
      body: 'User reported that search functionality was not returning all matching results. The search index was not being updated in real-time due to performance concerns. Changed to a hybrid approach with immediate indexing for recent items and scheduled full reindex. Search now returns 100% accurate results with sub-second response time.',
      author: 'Rachel Green',
      authorEmail: 'rachel.green@company.com',
      date: new Date('2024-02-05T09:30:00'),
      message_type: 'email',
      tags: JSON.stringify(['search', 'index', 'performance', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1010,
      model: 'mail.message',
      resId: 10,
      subject: 'Dashboard widgets not loading data',
      body: 'Dashboard showing empty widgets despite data being present. Root cause: The dashboard widget API had a regression after a recent update where authentication tokens were not being passed correctly. Fixed the authentication flow and added integration tests to prevent regressions. All widgets now load correctly.',
      author: 'Tom Martinez',
      authorEmail: 'tom.martinez@company.com',
      date: new Date('2024-02-07T14:10:00'),
      message_type: 'comment',
      tags: JSON.stringify(['dashboard', 'authentication', 'bug', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1011,
      model: 'mail.message',
      resId: 11,
      subject: 'Data export CSV format issues',
      body: 'Exported CSV files had formatting issues when opened in Excel. The problem was with special characters and multi-line content. Updated the CSV export to use RFC 4180 compliant formatting with proper quoting and escaping. Added BOM for UTF-8 detection. Files now open correctly in all spreadsheet applications.',
      author: 'Jennifer Lee',
      authorEmail: 'jennifer.lee@company.com',
      date: new Date('2024-02-10T11:55:00'),
      message_type: 'email',
      tags: JSON.stringify(['export', 'csv', 'formatting', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1012,
      model: 'mail.message',
      resId: 12,
      subject: 'User session timeout too short',
      body: 'Users complained about being logged out too frequently. Session timeout was set to 15 minutes which was too aggressive for workflows. Implemented configurable session timeout based on user role. Regular users: 2 hours, Admin users: 8 hours. Added countdown timer warning before session expires.',
      author: 'Chris Brown',
      authorEmail: 'chris.brown@company.com',
      date: new Date('2024-02-12T16:20:00'),
      message_type: 'comment',
      tags: JSON.stringify(['session', 'ux', 'configuration', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1013,
      model: 'mail.message',
      resId: 13,
      subject: 'File upload fails with large files',
      body: 'Users unable to upload files larger than 10MB. The server was configured with a hard limit and didn\'t show proper error messages. Increased limit to 100MB, implemented chunked upload for better reliability, and added file type validation on both client and server. Added progress bar and resumable upload support.',
      author: 'Anna White',
      authorEmail: 'anna.white@company.com',
      date: new Date('2024-02-15T10:40:00'),
      message_type: 'email',
      tags: JSON.stringify(['upload', 'files', 'ux', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1014,
      model: 'mail.message',
      resId: 14,
      subject: 'Database connection pool exhausted',
      body: 'Application became unresponsive during peak traffic with database connection pool exhausted. The connection pool was too small (10 connections) for the traffic volume. Increased pool size to 50 and implemented connection timeout configuration. Added monitoring and alerting for pool usage. Added circuit breaker pattern to handle overload gracefully.',
      author: 'Mark Johnson',
      authorEmail: 'mark.johnson@company.com',
      date: new Date('2024-02-18T13:15:00'),
      message_type: 'comment',
      tags: JSON.stringify(['database', 'performance', 'scalability', 'resolved']),
      odooConfigId: odooConfig.id
    },
    {
      externalId: 1015,
      model: 'mail.message',
      resId: 15,
      subject: 'Two-factor authentication delivery delays',
      body: 'Users experiencing delays in receiving 2FA codes via SMS. The SMS gateway had service degradation during peak hours. Implemented multiple SMS provider fallback system and added email-based 2FA as backup. Added status monitoring for SMS gateways to detect issues early.',
      author: 'Sophie Turner',
      authorEmail: 'sophie.turner@company.com',
      date: new Date('2024-02-20T09:50:00'),
      message_type: 'email',
      tags: JSON.stringify(['2fa', 'sms', 'reliability', 'resolved']),
      odooConfigId: odooConfig.id
    }
  ]

  await prisma.odooMessage.createMany({
    data: dummyMessages
  })

  console.log(`✅ Created ${dummyMessages.length} dummy Odoo messages`)

  // Also create some dummy tickets
  const dummyTickets = [
    {
      externalId: 'EXT-1001',
      subject: 'Unable to reset password',
      description: 'I have been trying to reset my password for the past 30 minutes. I click on the "Forgot Password" link, enter my email, but I never receive the reset email. I have checked my spam folder but nothing is there.',
      status: 'open',
      priority: 'high',
      customerName: 'John Customer',
      customerEmail: 'john.customer@example.com',
      category: 'Authentication'
    },
    {
      externalId: 'EXT-1002',
      subject: 'Invoice generation failed',
      description: 'The monthly invoice generation batch failed yesterday. I see error 500 in the logs. We have customers waiting for their invoices.',
      status: 'in_progress',
      priority: 'urgent',
      customerName: 'Support Agent Sarah',
      customerEmail: 'sarah@company.com',
      category: 'Billing'
    },
    {
      externalId: 'EXT-1003',
      subject: 'Payment method not adding',
      description: 'Customer tried to add a new credit card to their account but keeps getting an error message "Payment method could not be added". This is happening on the checkout page.',
      status: 'open',
      priority: 'medium',
      customerName: 'Sales Team',
      customerEmail: 'sales@company.com',
      category: 'Payment'
    },
    {
      externalId: 'EXT-1004',
      subject: 'Exporting large dataset to Excel',
      description: 'I need to export a dataset with about 60,000 records to Excel, but the export keeps timing out. I get an error message after about 2 minutes of waiting.',
      status: 'open',
      priority: 'medium',
      customerName: 'Data Analyst Mike',
      customerEmail: 'mike@company.com',
      category: 'Export'
    },
    {
      externalId: 'EXT-1005',
      subject: 'Search not showing all results',
      description: 'When I search for "customer orders", I only see results from the last week. I know there are older orders that match this search term but they don\'t appear.',
      status: 'in_progress',
      priority: 'low',
      customerName: 'Rachel Manager',
      customerEmail: 'rachel@company.com',
      category: 'Search'
    }
  ]

  await prisma.ticket.createMany({
    data: dummyTickets
  })

  console.log(`✅ Created ${dummyTickets.length} dummy tickets`)

  console.log('🎉 Seeding completed successfully!')
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
