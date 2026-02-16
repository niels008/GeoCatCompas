# GeoCat Compass - AI-Powered Support Ticket System

An intelligent support ticket management system that integrates with Odoo helpdesk and uses local AI (Llama3 via Ollama) for ticket analysis and assistance.

## Features

- **Odoo Integration**: Direct integration with Odoo's helpdesk system (1,654+ tickets)
- **Local AI Assistant**: Privacy-first AI powered by Llama3 (via Ollama)
  - Intelligent ticket analysis
  - Automated response suggestions
  - Context-aware solutions using knowledge base
- **Real-time Knowledge Base**: Direct queries to Odoo database for historical context
- **Modern UI**: Built with Next.js 14, React, and shadcn/ui components

## Architecture

```
Frontend (Next.js 14)
    ↓
Backend API Routes (Schema Mapper)
    ↓
Spring Boot Backend (REST API)
    ↓
PostgreSQL (Odoo Database)
```

**Key Design:**
- Spring Boot backend handles all database operations
- Frontend proxies requests and maps Odoo schema to UI format
- AI features use Ollama for local, privacy-focused processing
- No data synchronization needed - reads directly from Odoo

## Prerequisites

- **Node.js** 18+ and npm
- **Java** 17+ (for Spring Boot backend)
- **Maven** 3.6+
- **PostgreSQL** (Odoo database)
- **Ollama** with Llama3 model
- **Odoo** instance with helpdesk module

## Installation

### 1. Install Ollama and Llama3

```bash
# macOS
brew install ollama

# Pull llama3 model
ollama pull llama3

# Start Ollama server (runs on port 11434)
ollama serve
```

### 2. Clone and Install Frontend

```bash
# Clone repository
git clone <repository-url>
cd GeoCatCompas

# Install dependencies
npm install

# Configure environment
cp .env.example .env
```

Edit `.env`:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/odoo"

# Ollama Configuration
OLLAMA_BASE_URL="http://localhost:11434"
OLLAMA_MODEL="llama3"
```

### 3. Configure Spring Boot Backend

Edit `backend/src/main/resources/application.properties`:
```properties
# Odoo PostgreSQL Database
spring.datasource.url=jdbc:postgresql://localhost:5432/odoo
spring.datasource.username=your_username
spring.datasource.password=your_password
spring.datasource.driver-class-name=org.postgresql.Driver

# JPA/Hibernate
spring.jpa.hibernate.ddl-auto=none
spring.jpa.show-sql=false
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect

# Server
server.port=8080
```

### 4. Start the Application

**Terminal 1 - Spring Boot Backend:**
```bash
cd backend
mvn spring-boot:run
```

**Terminal 2 - Next.js Frontend:**
```bash
npm run dev
```

**Terminal 3 - Ollama (if not running as service):**
```bash
ollama serve
```

The application will be available at:
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Ollama: `http://localhost:11434`

## Usage

### Viewing Tickets

1. Navigate to `http://localhost:3000`
2. Browse the list of tickets from Odoo
3. Use filters and search to find specific tickets
4. Click on any ticket to view details

### AI Assistant Features

**In Ticket Details:**
- **Chat**: Ask questions about the ticket
- **Analyze Cause**: Get AI analysis of the issue
- **Suggested Reply**: Generate customer-friendly responses
- **Solve Ticket**: Get step-by-step solution using knowledge base

**Knowledge Base:**
- Automatically queries resolved Odoo tickets for context
- Provides AI with historical solutions
- No manual knowledge management needed

## Technology Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **Lucide React** - Icons

### Backend
- **Spring Boot 3.x** - Java backend framework
- **PostgreSQL** - Odoo database
- **Hibernate/JPA** - ORM
- **Lombok** - Boilerplate reduction

### AI
- **Ollama** - Local LLM runtime
- **Llama3** - Language model

## API Structure

### Frontend API Routes
- `GET /api/tickets` - List all tickets (proxies to backend)
- `GET /api/tickets/[id]` - Get ticket details
- `POST /api/tickets/[id]/chat` - Chat with AI about ticket
- `POST /api/tickets/[id]/solve` - Generate AI solution
- `POST /api/tickets/[id]/ai-suggestions` - Get AI suggestions
- `GET /api/odoo/knowledge` - Search knowledge base

### Backend REST API
- `GET /api/helpdesk/tickets` - Query Odoo tickets
- `GET /api/helpdesk/tickets/{id}` - Get specific ticket
- `PATCH /api/helpdesk/tickets/{id}` - Update ticket
- `DELETE /api/helpdesk/tickets/{id}` - Delete ticket

## Schema Mapping

The application maps Odoo's schema to a frontend-friendly format:

| Odoo Field | Frontend Field | Description |
|------------|---------------|-------------|
| `name` | `subject` | Ticket title |
| `kanbanState` | `status` | Ticket status |
| `partnerName` | `customerName` | Customer name |
| `partnerEmail` | `customerEmail` | Customer email |
| `ticketRef` | `externalId` | Reference ID |
| `createDate` | `createdAt` | Creation timestamp |
| `stageId` | `category` | Stage/category |

## Development

### Project Structure

```
GeoCatCompas/
├── src/
│   ├── app/
│   │   ├── api/           # Next.js API routes
│   │   ├── tickets/       # Ticket UI pages
│   │   └── page.tsx       # Home page
│   ├── components/        # React components
│   ├── lib/
│   │   ├── ai.ts         # Ollama integration
│   │   ├── backend.ts    # Backend API client
│   │   └── odoo-direct.ts # Direct Odoo queries
│   └── hooks/            # React hooks
├── backend/
│   └── src/main/java/com/geocat/compass/
│       ├── controller/   # REST controllers
│       ├── model/        # Entity models
│       ├── repository/   # JPA repositories
│       └── service/      # Business logic
└── public/              # Static assets
```

### Running Tests

```bash
# Frontend
npm test

# Backend
cd backend
mvn test
```

## Troubleshooting

### "Ticket not found" errors
- Ensure Spring Boot backend is running on port 8080
- Check database connection in `application.properties`
- Verify Odoo database has `helpdesk_ticket` table

### AI features not working
- Ensure Ollama is running: `ollama serve`
- Check Ollama is accessible: `curl http://localhost:11434`
- Verify llama3 model is installed: `ollama list`
- Check `.env` has correct `OLLAMA_BASE_URL` and `OLLAMA_MODEL`

### No tickets displaying
- Check backend logs for database errors
- Verify database credentials in `application.properties`
- Ensure Odoo database has data in `helpdesk_ticket` table
- Check frontend console for API errors

## License

[Add your license here]

## Contributing

[Add contributing guidelines here]
