# MediBot AI

**"Your Intelligent Medical Assistant"**

MediBot AI is a full-stack, AI-powered medical information and healthcare education web application built with **React, TypeScript, Tailwind CSS, FastAPI, Pydantic, and the Google Gen AI SDK**. It enables users to ask health and medical questions in natural language, view structured Markdown educational guidance, manage local conversation history, and receive immediate precautionary emergency guidance for acute warning signs.

> **Medical Disclaimer:** MediBot AI is strictly an educational and informational healthcare assistant. It is not a licensed doctor, does not provide definitive diagnoses or personalized medication dosages, and never replaces qualified healthcare professionals. In a medical emergency, call **112** (India), **911** (US/Canada), or your local emergency services immediately.

---

## Project Objectives

- Provide approachable, well-structured, responsible health education for ordinary users across symptoms, medicines, nutrition, anatomy, physiology, preventive care, first aid, and mental wellness.
- Enforce server-side AI credential isolation so Google Gemini API keys are never exposed in client-side code.
- Combine a conservative rule-based emergency safety layer (with negation and educational-context awareness) with structured medical prompting.
- Deliver a calm, accessible healthcare SaaS UI supporting Light, Dark, and System themes across desktop, tablet, and mobile viewports.
- Separate frontend static hosting (**GitHub Pages**) from backend API hosting (**Render**) cleanly.

---

## Screenshots

> *Add screenshots here after running locally or deploying to GitHub Pages:*
> - `docs/screenshots/welcome-light.png` — Welcome screen & suggested health categories (Light Theme)
> - `docs/screenshots/chat-dark.png` — Structured Markdown response & sidebar history (Dark Theme)
> - `docs/screenshots/mobile-view.png` — Responsive mobile conversation view

---

## Features

- **Conversational Medical Assistant**: Natural-language health Q&A with follow-up context awareness (bounded context window).
- **Structured Educational Responses**: Safe Markdown rendering (headings, lists, tables, inline code, blockquotes) with zero raw HTML execution.
- **Precautionary Emergency Safety Layer**: Detects urgent physical danger (chest pain, breathing difficulty, stroke warning signs, unconsciousness, severe bleeding, seizures, poisoning, anaphylaxis) and self-harm cues, prioritizing emergency numbers (`112` in India and local emergency services) while distinguishing educational queries (e.g., *"What are the warning signs of a stroke?"*) and negated symptoms.
- **Interactive Welcome Screen**: Six suggested topic cards (Understanding Symptoms, Medicine Information, Nutrition & Wellness, First Aid Guidance, Diseases & Conditions, Human Anatomy) that insert starter prompts into the composer.
- **Conversation Management**: Auto-generated conversation titles, search filter, inline rename, delete individual chats, clear all history with confirmation dialog, copy response, regenerate, error retry, and stop generation.
- **Theme System**: Light, Dark, and System themes with no-flash initial load and `localStorage` persistence.
- **Backend Security & Guardrails**: Strict CORS origins, sliding-window rate limiting, request payload size cap, security headers, timeout handling, bounded transient retries, and honest error reporting (no fabricated AI responses).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Framer Motion, React Router (`HashRouter`), React Markdown (`remark-gfm`) |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, Pydantic Settings, Uvicorn, Google Gen AI SDK (`google-genai`) |
| **Storage (v1)** | Browser `localStorage` via abstracted `StorageAdapter` (conversation history & theme preference) |
| **Testing & Linting** | Pytest, Ruff, Vitest, React Testing Library, ESLint, TypeScript (`tsc -b`) |
| **Hosting** | GitHub Pages (Frontend static SPA) + Render (FastAPI Backend) |

---

## Architecture Diagram

```text
+-----------------------------------+        HTTPS (JSON)         +------------------------------------+
|   React + Vite SPA (GitHub Pages) | --------------------------> |     FastAPI Backend (Render)       |
|   - HashRouter                    |                             |   - CORS & Rate Limiting           |
|   - Light / Dark / System Theme   | <-------------------------- |   - Request Validation & Size Cap  |
|   - Safe Markdown Renderer        |   Response + Safety Meta    |   - Medical Safety Assessment      |
|   - localStorage History          |                             |   - GeminiService (google-genai)   |
+-----------------------------------+                             +------------------+-----------------+
                                                                                     |
                                                                                     | GEMINI_API_KEY (Server-only)
                                                                                     v
                                                                  +------------------------------------+
                                                                  |         Google Gemini API          |
                                                                  +------------------------------------+
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for more details.

---

## Repository Structure

```text
MediBot-AI/
├── .github/
│   └── workflows/
│       ├── backend-ci.yml        # Backend Ruff + Pytest CI
│       └── deploy.yml            # Frontend lint/test/build & GitHub Pages deployment
├── backend/
│   ├── app/
│   │   ├── api/                  # FastAPI routes (chat, health, config)
│   │   ├── core/                 # Medical prompts & security middleware/rate limiter
│   │   ├── schemas/              # Pydantic request & response schemas
│   │   ├── services/             # Gemini service, medical safety, conversation trimming
│   │   ├── config.py             # Environment-driven Settings
│   │   └── main.py               # FastAPI app factory
│   ├── tests/                    # Automated Pytest suite (Gemini mocked)
│   ├── .env.example
│   ├── Dockerfile
│   ├── pyproject.toml
│   ├── requirements.txt
│   └── requirements-dev.txt
├── docs/
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
├── frontend/
│   ├── public/                   # Favicon SVG
│   ├── src/
│   │   ├── components/           # Sidebar, ChatArea, Composer, MessageBubble, Modals
│   │   ├── features/             # Conversation state hook & prompt suggestions
│   │   ├── hooks/                # Theme management hook
│   │   ├── pages/                # ChatPage
│   │   ├── services/             # API client & localStorage adapter
│   │   ├── styles/               # Brand color tokens (Light & Dark)
│   │   ├── test/                 # Vitest + Testing Library setup & tests
│   │   └── types/                # TypeScript interfaces
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── vitest.config.ts
├── .gitignore
├── LICENSE
├── README.md
└── render.yaml                   # Render Web Service Blueprint
```

---

## Prerequisites

- **Python** 3.11 or newer
- **Node.js** 20+ (tested on Node 24) and **npm**
- **Git**
- A **Google Gemini API key** from Google AI Studio (required for live AI answers; not needed to run automated unit tests)

---

## Installation & Environment Setup

### 1. Backend Setup

#### Windows PowerShell
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

#### Linux / macOS
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
```

### 2. Gemini API Configuration

Open `backend/.env` and set your credentials (never commit `.env`):

```env
GEMINI_API_KEY=your_google_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 3. Frontend Setup

#### Windows PowerShell
```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

#### Linux / macOS
```bash
cd frontend
npm install
cp .env.example .env
```

Verify `frontend/.env` points to your local backend:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
VITE_BASE_PATH=/
```

---

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | Google Gemini API key (backend-only secret) | `""` |
| `GEMINI_MODEL` | Configurable Gemini model ID | `gemini-3.5-flash-lite` |
| `APP_ENV` | Runtime environment (`development` / `production`) | `development` |
| `CORS_ORIGINS` | Comma-separated allowed origins (no trailing slash) | `http://localhost:5173,http://127.0.0.1:5173` |
| `REQUEST_TIMEOUT_SECONDS` | Timeout per Gemini API call | `30` |
| `GEMINI_MAX_RETRIES` | Bounded transient retries on 429/5xx/timeouts | `2` |
| `MAX_HISTORY_MESSAGES` | Maximum prior turns forwarded to Gemini | `16` |
| `MAX_MESSAGE_LENGTH` | Maximum user message length in characters | `4000` |
| `MAX_REQUEST_BODY_BYTES` | Request body byte cap | `65536` |
| `RATE_LIMIT_REQUESTS` | Requests per IP per window on `/api/chat` | `20` |
| `RATE_LIMIT_WINDOW_SECONDS` | Sliding window duration in seconds | `60` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | FastAPI backend URL (no trailing slash) | `http://127.0.0.1:8000` (dev fallback) |
| `VITE_BASE_PATH` | Vite static base path (`/` locally, `/MediBot-AI/` on Pages) | `/` |

---

## Local Execution

Run the backend and frontend in two separate terminals:

### Terminal 1 — FastAPI Backend

**Windows PowerShell:**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Linux / macOS:**
```bash
cd backend
./.venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### Terminal 2 — React Frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.

---

## Testing

All automated tests mock Gemini so no live API key is required.

### Backend Tests & Lint

**Windows PowerShell:**
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
.\.venv\Scripts\ruff.exe check app tests
```

**Linux / macOS:**
```bash
cd backend
./.venv/bin/python -m pytest -v
./.venv/bin/ruff check app tests
```

### Frontend Tests, Lint, Type Check & Build

```bash
cd frontend
npm run lint
npx tsc -b --pretty false
npm test
npm run build
```

---

## Deployment Guide

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full step-by-step instructions covering:

1. **GitHub Account Setup**: Using a new GitHub account with official authentication (`gh auth login` or browser OAuth).
2. **GitHub Repository Creation**: Creating `MediBot-AI` and pushing `main`.
3. **Render Backend Deployment**: Deploying `backend/` via `render.yaml` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`) with `GEMINI_API_KEY`, `GEMINI_MODEL`, and exact `CORS_ORIGINS`.
4. **GitHub Pages Configuration**: Setting `VITE_API_BASE_URL` in repository Actions variables, enabling **GitHub Actions** as the Pages source, and running `.github/workflows/deploy.yml`.
5. **Production Verification**: Checking `https://<render-url>/api/health` and `https://<NEW_USERNAME>.github.io/MediBot-AI/`.

---

## Troubleshooting

- **Frontend says `Backend Unreachable`**: Verify FastAPI is running locally or on Render, and confirm `VITE_API_BASE_URL` matches the exact backend URL without a trailing slash.
- **CORS error in browser console**: Ensure `CORS_ORIGINS` on the backend includes the exact frontend origin (`https://<NEW_USERNAME>.github.io` in production, without `/MediBot-AI/` or trailing `/`).
- **503 `ai_not_configured` error**: Set `GEMINI_API_KEY` in `backend/.env` (locally) or Render environment variables (production).
- **GitHub Pages renders blank page or 404 assets**: Ensure `VITE_BASE_PATH` matches `/<REPO_NAME>/` (handled automatically by `.github/workflows/deploy.yml`).

---

## Security Considerations

- Gemini credentials live exclusively on the FastAPI server and are never bundled into frontend JavaScript or exposed in `/api/config`.
- Untrusted HTML in AI Markdown output is never parsed or executed (`react-markdown` without `rehype-raw`, plus strict URL protocol filtering).
- Conversation history is stored locally in browser `localStorage` for version 1; users are advised not to enter personally identifying or sensitive medical records.
- Rate limiting, request body size caps, strict CORS, and non-PHI access logging protect the backend from abuse and accidental health-data exposure.

---

## Medical Disclaimer

MediBot AI is an informational and educational software project. It does **not** claim regulatory clearance or clinical validation, does **not** establish a doctor-patient relationship, and must **not** be used to diagnose, treat, cure, or prevent any medical condition. Always consult a qualified healthcare professional for medical advice, and contact emergency services (**112** in India or your local emergency number) in urgent situations.
