# MediBot AI — System Architecture

## Architectural Overview

MediBot AI uses a decoupled static-frontend + API-backend architecture designed specifically for static hosting on **GitHub Pages** and Python API hosting on **Render**:

```text
+-----------------------------------+        HTTPS (JSON)         +------------------------------------+
|   Browser (React + TypeScript)    | --------------------------> |   FastAPI Backend (Render)         |
|   Hosted on GitHub Pages          |                             |                                    |
|                                   | <-------------------------- |   1. Security & Rate Limit Guard   |
| - HashRouter SPA                  |     ChatResponse + Safety   |   2. Input & Size Validation       |
| - Tailwind + Design Tokens        |                             |   3. Precautionary Medical Safety  |
| - Safe Markdown (react-markdown)  |                             |   4. Context Window Trimming       |
| - localStorage Persistence (v1)   |                             |   5. Google Gen AI SDK Service     |
+-----------------------------------+                             +------------------+-----------------+
                                                                                     |
                                                                                     | HTTPS (Server-only API Key)
                                                                                     v
                                                                  +------------------------------------+
                                                                  |       Google Gemini API            |
                                                                  |   Configurable via GEMINI_MODEL    |
                                                                  +------------------------------------+
```

## Key Design Decisions

1. **Zero Client-Side Secrets**: The React application communicates only with FastAPI (`/api/health`, `/api/config`, `/api/chat`). `GEMINI_API_KEY` remains strictly on the Python backend.
2. **Precautionary Medical Safety Layer**: Located in `backend/app/services/medical_safety.py`, isolated from the LLM client so rules are unit-testable, handle negation and educational context (e.g., `"What are the warning signs of a stroke?"` vs active acute distress), and surface immediate emergency contact guidance (`112` in India and local emergency services) when active crisis language is detected.
3. **Storage Abstraction for Future Database**: `frontend/src/services/storage.ts` defines a `StorageAdapter` interface implemented by `LocalConversationStorage` (`localStorage`) in version 1, allowing future migration to IndexedDB or a backend database without rewriting UI components.
4. **GitHub Pages Compatibility**: The frontend uses React Router `HashRouter` (`/#/`, `/#/chat/:conversationId`, `/#/about`, `/#/settings`) and a configurable Vite `base` path (`VITE_BASE_PATH`) so refreshing deep routes never triggers GitHub Pages 404 responses.
