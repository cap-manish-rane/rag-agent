# ⚡ ReportAI — AI-Powered Business Report Generator

A full-stack application that uses **local Small Language Models (LLaMA 3.2 / Mistral 7B via Ollama)** to automatically generate structured business analytics reports from your data — with interactive charts, KPI cards, narrative analysis, and PDF/Excel export.

---

## 🏗️ Architecture

```
frontend/         → React 18 + Vite (port 5173)
server.js         → Node.js + Express API (port 5000)
src/              → Backend source (routes, services, workers)
prisma/           → PostgreSQL schema (Prisma ORM)
docker-compose.yml→ PostgreSQL + Redis containers
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18+
- **Docker Desktop** (for PostgreSQL + Redis)
- **Ollama** — [download here](https://ollama.com)

### 1. Start Infrastructure

```bash
# Start PostgreSQL + Redis
docker-compose up -d

# In a new terminal, start Ollama
ollama serve

# Pull an SLM model (first time only)
ollama pull llama3.2
# or: ollama pull mistral
```

### 2. Backend Setup

```bash
# In project root
cp .env .env.local   # edit DATABASE_URL if needed

# Generate Prisma client and run migrations
npm run prisma:generate
npm run prisma:migrate

# Start backend (dev mode with nodemon)
npm run dev
```

Backend runs at: `http://localhost:5000`
Health check: `http://localhost:5000/health`

### 3. Frontend Setup

```bash
cd frontend
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔑 Environment Variables

### Backend (`.env`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Express server port |
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection |
| `JWT_SECRET` | — | **Change in production!** |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Ollama API base URL |
| `DEFAULT_MODEL` | `llama3.2` | Default SLM model |

### Frontend (`frontend/.env`)
| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Backend API URL |

---

## 📊 Features

| Feature | Details |
|---|---|
| **Data Ingestion** | CSV, Excel (.xlsx/.xls), PDF upload; REST API connector |
| **SLM Pipeline** | 2-step LangChain.js chain: summarize → JSON report generation |
| **Report Structure** | KPIs, narrative sections, chart specs, actionable insights |
| **Visualizations** | Recharts: bar, line, area, pie charts with dark theme |
| **Real-time Progress** | SSE streaming of generation status |
| **Async Queue** | BullMQ + Redis for concurrent report processing |
| **Export** | Excel (ExcelJS multi-sheet) + PDF (html2canvas + jsPDF) |
| **Model Switcher** | LLaMA 3.2 ↔ Mistral 7B in Settings |
| **Auth** | JWT register/login |

---

## 📁 Project Structure

```
├── server.js                    # Express server entry point
├── src/
│   ├── app.js                   # Express app (routes, middleware)
│   ├── config/
│   │   ├── database.js          # Prisma client
│   │   ├── redis.js             # Redis client
│   │   └── ollama.js            # Ollama client factory
│   ├── routes/
│   │   ├── auth.js              # POST /register, /login, GET /me
│   │   ├── datasources.js       # CRUD + file/API/DB ingestion
│   │   ├── reports.js           # CRUD + SSE status + BullMQ enqueue
│   │   └── export.js            # Excel + PDF export endpoints
│   ├── services/
│   │   ├── slmService.js        # LangChain.js SLM orchestration
│   │   ├── dataIngestion.js     # CSV/Excel/PDF/API parsers
│   │   ├── queueService.js      # BullMQ queue client
│   │   └── exportService.js     # ExcelJS workbook generation
│   └── workers/
│       └── reportWorker.js      # BullMQ async report worker
├── prisma/
│   └── schema.prisma            # User, DataSource, Report models
├── frontend/
│   ├── src/
│   │   ├── api/client.js        # Axios + JWT interceptors
│   │   ├── store/authStore.js   # Zustand auth store
│   │   ├── components/
│   │   │   ├── layout/          # Sidebar, Topbar, AppShell
│   │   │   ├── dashboard/       # KPICard, ChartWidget
│   │   │   ├── datasource/      # SourceCard, FileUpload
│   │   │   └── report/          # ReportCard
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       ├── HomePage.jsx
│   │       ├── DataSourcesPage.jsx
│   │       ├── NewReportPage.jsx
│   │       ├── ReportsPage.jsx
│   │       ├── ReportDetailPage.jsx
│   │       └── SettingsPage.jsx
│   └── index.css                # Dark glassmorphism design system
└── docker-compose.yml
```

---

## 🤖 SLM Report Pipeline

```
User triggers report
    ↓
BullMQ enqueues job
    ↓
Worker picks up job
    ↓
Step 1: Summarize data (Ollama ChatOllama)
    ↓
Step 2: Generate JSON report (structured output)
    ↓
Parse: kpis[] + sections[] + charts[]
    ↓
Save to PostgreSQL
    ↓
Frontend polls / SSE → show dashboard
```

---

## 🎨 UI Design System

- **Color**: Deep navy `#080d1a` · Electric indigo `#6366f1` · Emerald `#10b981`
- **Font**: Inter (Google Fonts)
- **Style**: Dark glassmorphism with backdrop-blur, gradient accents, micro-animations
