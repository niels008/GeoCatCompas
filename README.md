# GeoCat Compass — AI-Powered Support Ticket System

An intelligent support ticket management system that integrates with Odoo helpdesk and uses local AI (Llama3 via Ollama) combined with **Qdrant vector search** for ticket analysis and assistance.

## How It Works

```
┌──────────────────────────────────────────────────────────────────┐
│                        User opens ticket                         │
│                      http://localhost:3000                       │
└──────────────────────┬───────────────────────────────────────────┘
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Next.js Frontend (Port 3000)                   │
│  - Ticket list, detail pages, filters                            │
│  - AI chat interface (GeoCat Compass Assistant)                  │
│  - Proxies all requests to Spring Boot backend                   │
└──────────────────────┬───────────────────────────────────────────┘
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                Spring Boot Backend (Port 8080)                   │
│  - REST API for tickets, users, conversations                    │
│  - Qdrant service (sync, search, status)                         │
│  - Embedding service (calls Ollama for vector generation)        │
└────────┬─────────────────┬────────────────────┬──────────────────┘
         ▼                 ▼                    ▼
┌────────────────┐ ┌───────────────┐ ┌─────────────────────────────┐
│  PostgreSQL    │ │    Qdrant     │ │         Ollama              │
│  (Odoo DB)     │ │  (Vectors)    │ │  llama3 (chat)              │
│  Port 5432     │ │  Port 6334    │ │  nomic-embed-text (vectors) │
│                │ │               │ │  Port 11434                 │
│  Source of     │ │  1,638+       │ │                             │
│  truth for     │ │  ticket       │ │  Privacy-first, runs        │
│  all tickets   │ │  embeddings   │ │  100% locally               │
└────────────────┘ └───────────────┘ └─────────────────────────────┘
```

### AI Chat Flow

When you chat about a ticket, this happens:

1. You type a question (e.g., _"What could cause this issue?"_)
2. The system fetches the ticket's subject + description
3. **Qdrant** searches for the most semantically similar resolved tickets
4. Those similar tickets are injected as context into the prompt
5. **Llama3** generates a response grounded in your actual historical data
6. You get a context-aware answer referencing real past solutions

> The key advantage of Qdrant over plain text search: it finds tickets that are **semantically related** even when they use completely different wording. For example, searching "license activation problem" also finds "Moving license to a new computer" — something keyword search would miss.

---

## Prerequisites

| Dependency     | Version | Purpose              |
| -------------- | ------- | -------------------- |
| **Node.js**    | 18+     | Next.js frontend     |
| **Java**       | 17+     | Spring Boot backend  |
| **Maven**      | 3.6+    | Java build tool      |
| **PostgreSQL** | Any     | Odoo database        |
| **Docker**     | Any     | Run Qdrant container |
| **Ollama**     | Latest  | Local AI models      |

---

## Installation & Running

### Step 1: Install Ollama and pull models

```bash
# macOS
brew install ollama

# Pull both models
ollama pull llama3              # Chat & analysis (4.7 GB)
ollama pull nomic-embed-text    # Vector embeddings (274 MB)

# Start Ollama (or it may already run as a service)
ollama serve
```

### Step 2: Start Qdrant (vector database)

```bash
docker run -d --name qdrant -p 6333:6333 -p 6334:6334 qdrant/qdrant:latest
```

### Step 3: Configure the backend

Edit `backend/src/main/resources/application.properties`:

```properties
# Odoo PostgreSQL Database
spring.datasource.url=jdbc:postgresql://localhost:5432/odoo
spring.datasource.username=your_username
spring.datasource.password=your_password

# Qdrant (defaults are fine if running via Docker as above)
qdrant.host=localhost
qdrant.port=6334

# Ollama (defaults are fine if running locally)
ollama.base-url=http://localhost:11434
ollama.embedding-model=nomic-embed-text
```

### Step 4: Start the Spring Boot backend

```bash
cd backend
mvn spring-boot:run
```

### Step 5: Install and start the frontend

```bash
# From project root
npm install
npm run dev
```

### Step 6: Sync tickets to Qdrant (first-time only)

```bash
curl -X POST http://localhost:8080/api/qdrant/sync
```

This reads all tickets from PostgreSQL, generates vector embeddings via Ollama, and stores them in Qdrant. Takes ~2 minutes for ~1,600 tickets. Re-run whenever you want to pick up new tickets.

### Step 7: Open the app

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080
- **Qdrant UI**: http://localhost:6333/dashboard
- **Ollama**: http://localhost:11434

---

## Using the AI Chat

1. Go to **http://localhost:3000**
2. Browse the list of tickets from Odoo
3. **Click on any ticket** to open its details
4. On the right side you'll see the **GeoCat Compass Assistant** with these features:

| Feature             | What it does                                                                            |
| ------------------- | --------------------------------------------------------------------------------------- |
| **Chat**            | Have a conversation about the ticket — ask questions, explore solutions                 |
| **Analyze Cause**   | AI analyzes the root cause based on the ticket and similar past issues                  |
| **Suggested Reply** | Generates a customer-friendly email response                                            |
| **Solve Ticket**    | Provides a comprehensive step-by-step solution with root cause, timeline, and follow-up |

### Example chat questions

- _"What's the likely root cause of this issue?"_
- _"How have we resolved similar tickets in the past?"_
- _"Can you draft a response to the customer?"_
- _"What priority should this be?"_
- _"Are there any known workarounds?"_

---

## API Reference

### Frontend API Routes (Next.js)

| Method | Route                              | Description                 |
| ------ | ---------------------------------- | --------------------------- |
| `GET`  | `/api/tickets`                     | List all tickets            |
| `GET`  | `/api/tickets/[id]`                | Get ticket details          |
| `POST` | `/api/tickets/[id]/chat`           | Chat with AI about a ticket |
| `POST` | `/api/tickets/[id]/solve`          | Generate AI solution        |
| `POST` | `/api/tickets/[id]/ai-suggestions` | Get AI suggestions          |
| `GET`  | `/api/odoo/knowledge`              | Search knowledge base       |
| `POST` | `/api/qdrant/sync`                 | Trigger Qdrant sync         |
| `GET`  | `/api/qdrant/status`               | Check Qdrant status         |

### Backend REST API (Spring Boot)

| Method   | Route                        | Description            |
| -------- | ---------------------------- | ---------------------- |
| `GET`    | `/api/helpdesk/tickets`      | Query Odoo tickets     |
| `GET`    | `/api/helpdesk/tickets/{id}` | Get specific ticket    |
| `PATCH`  | `/api/helpdesk/tickets/{id}` | Update ticket          |
| `DELETE` | `/api/helpdesk/tickets/{id}` | Delete ticket          |
| `POST`   | `/api/qdrant/sync`           | Sync tickets → Qdrant  |
| `POST`   | `/api/qdrant/search`         | Semantic vector search |
| `GET`    | `/api/qdrant/status`         | Qdrant collection info |

---

## Technology Stack

| Layer          | Technology                                      | Purpose                            |
| -------------- | ----------------------------------------------- | ---------------------------------- |
| **Frontend**   | Next.js 14, TypeScript, Tailwind CSS, shadcn/ui | UI & API routes                    |
| **Backend**    | Spring Boot 3.x, JPA/Hibernate, Lombok          | REST API & data access             |
| **Database**   | PostgreSQL                                      | Odoo ticket data (source of truth) |
| **Vector DB**  | Qdrant                                          | Semantic similarity search         |
| **AI**         | Ollama + Llama3                                 | Chat, analysis, solutions          |
| **Embeddings** | Ollama + nomic-embed-text                       | Vector generation for Qdrant       |

---

## Project Structure

```
GeoCatCompas/
├── src/
│   ├── app/
│   │   ├── api/                 # Next.js API routes
│   │   │   ├── tickets/         # Ticket CRUD + AI endpoints
│   │   │   ├── qdrant/          # Qdrant sync & status
│   │   │   ├── knowledge/       # Knowledge base
│   │   │   └── odoo/            # Odoo direct queries
│   │   ├── tickets/             # Ticket UI pages
│   │   └── page.tsx             # Home page
│   ├── components/              # React components
│   ├── lib/
│   │   ├── ai.ts               # Ollama chat integration
│   │   ├── backend.ts          # Backend API client
│   │   ├── knowledge.ts        # Knowledge retrieval (Qdrant + fallback)
│   │   ├── qdrant.ts           # Qdrant client library
│   │   └── odoo-direct.ts      # Direct PostgreSQL queries (fallback)
│   └── hooks/                   # React hooks
├── backend/
│   └── src/main/java/com/geocat/compass/
│       ├── config/
│       │   └── QdrantConfig.java      # Qdrant client bean
│       ├── controller/
│       │   ├── HelpdeskTicketController.java
│       │   └── QdrantController.java  # Sync, search, status
│       ├── model/                     # JPA entities
│       ├── repository/                # JPA repositories
│       └── service/
│           ├── EmbeddingService.java  # Ollama embeddings
│           ├── HelpdeskTicketService.java
│           └── QdrantService.java     # Vector DB operations
└── public/                            # Static assets
```

---

## Troubleshooting

| Problem                    | Solution                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| **Tickets not loading**    | Check backend is running on port 8080. Verify PostgreSQL credentials in `application.properties`  |
| **AI chat not responding** | Ensure Ollama is running: `curl http://localhost:11434`. Check llama3 is installed: `ollama list` |
| **Qdrant sync fails**      | Verify Qdrant is running: `curl http://localhost:6333`. Check `nomic-embed-text` model is pulled  |
| **Poor AI answers**        | Run `curl -X POST http://localhost:8080/api/qdrant/sync` to refresh the vector index              |
| **"Ticket not found"**     | Ensure the Odoo database has data in the `helpdesk_ticket` table                                  |

---

## License

[Add your license here]
