# 🧭 GeoCat Compass

## AI-Powered Support Ticket System

---

## 🌟 Executive Summary

**GeoCat Compass** is an intelligent support ticket management system that seamlessly integrates with Odoo Helpdesk. It supercharges your support team by combining **Local AI** (Llama 3) with **Semantic Vector Search** (Qdrant) to analyze tickets, find past solutions, and generate highly accurate responses—all while keeping your data 100% private and on-premise.

---

## ✨ Key Features

### 1. 🤖 Privacy-First Local AI

- **No Cloud Dependencies:** All AI processing happens locally using **Ollama**.
- **Data Privacy:** Your sensitive customer tickets never leave your infrastructure.
- **Models:** Uses `Llama 3` for reasoning & chat, and `nomic-embed-text` for vector embeddings.

### 2. 🧠 Smart Semantic Search

- **Beyond Keywords:** Uses **Qdrant Vector Database** to find tickets that are _semantically related_ even if they use completely different wording.
- **Example:** Searching "license activation problem" will successfully surface past tickets like "Moving license to a new computer".

### 3. 💬 The GeoCat Compass Assistant

An AI companion right next to your tickets, capable of:

- **Interactive Chat:** Ask specific questions about the ticket ("_Are there known workarounds?_", "_What priority should this be?_").
- **Analyze Cause:** Instantly breaks down the root cause of a new issue based on past resolved tickets.
- **Suggested Reply:** Drafts professional, customer-friendly email responses ready to send.
- **Solve Ticket:** Provides end-to-end, step-by-step solutions with timelines and follow-ups.

---

## 🏗️ System Architecture

GeoCat Compass features a modern, responsive, and decoupled architecture:

### 🎨 Frontend Layer (Port 3000)

- **Stack:** Next.js 14, TypeScript, React, Tailwind CSS, shadcn/ui.
- **Role:** Delivers a fast, responsive UI for viewing tickets, utilizing filters, and interacting with the AI chat interface. Proxies requests to the backend layer.

### ⚙️ Backend API Layer (Port 8080)

- **Stack:** Java Spring Boot 3.x, JPA/Hibernate.
- **Role:** Handles core business logic, orchestrates AI generation and vector synchronization, and exposes reliable REST APIs for the Next.js frontend.

### 🗄️ Data & AI Layer

- **Relational DB (PostgreSQL):** The source of truth, containing actual Odoo Helpdesk tickets. (Port 5432)
- **Vector DB (Qdrant):** Stores vector embeddings of ticket subjects and descriptions for similarity search. (Port 6334)
- **AI Engine (Ollama):** Generates embeddings for Qdrant and produces the final context-aware chat completions. (Port 11434)

---

## 🏛️ Why GeoCat Compass is Perfect for Government Use

### 1. 🛡️ Absolute Data Sovereignty (Air-Gapped Ready)

- **Zero Internet Requirement:** The AI models (Llama 3 and nomic-embed-text) run entirely locally on your infrastructure.
- **No Cloud APIs:** Unlike ChatGPT or Claude, GeoCat Compass never sends a single byte of citizen data, internal memos, or support tickets to external servers. It can operate in a completely isolated, air-gapped network.
- **Full Control:** You own the models, the vectors, and the answers.

### 2. 🔐 Uncompromising Security & Compliance

- **GDPR & Strict Data Handling:** Meets the highest data protection standards natively, because the data never leaves your secure perimeter.
- **Auditability:** Keep all records within your existing PostgreSQL databases. No black-box cloud interactions to monitor or audit.
- **Reduced Attack Surface:** Eliminates vulnerabilities associated with third-party cloud integrations and API keys.

### 3. 💼 Operational Efficiency at Scale

- **Institutional Knowledge Retention:** Automatically captures and surfaces insights from years of resolved tickets, ensuring critical knowledge isn't lost when personnel change.
- **Consistent Public Service:** Standardizes responses and troubleshooting steps based on proven, government-approved solutions.
- **Cost Predictability:** Fixed infrastructure costs. No unpredictable API billing based on token usage or cloud compute spikes.

---

## 🔄 How the Magic Works (The AI Flow)

```text
1. User Query      -> The support agent asks a question or triggers an action.
2. Fetch Context   -> The system retrieves the current ticket's subject and description.
3. Vector Search   -> Qdrant queries its database for semantically similar, resolved tickets.
4. Construction    -> Historical matches are injected into the prompt as ground-truth context.
5. Generation      -> Llama 3 processes the prompt and creates a precise, data-backed answer.
6. Resolution      -> The agent receives a context-aware answer referencing real past solutions.
```

---

## 🚀 The Value Proposition

- **Faster Resolution Times:** Agents no longer need to endlessly search through old tickets to find a precedent.
- **Consistent Quality:** Standardizes support replies and troubleshooting steps based on your proven best practices.
- **Fully Secure & Sovereign:** Ensures compliance and privacy by running the entire AI pipeline strictly within your environment.
