# Aetheris

A web-connected AI chat agent built with a Node.js/LangGraph backend and a monochrome React frontend.

**Live App:** https://aetheris-orcin-phi.vercel.app  
**API Base URL:** https://aetheris-backend-mm8t.onrender.com

## Stack

- **Frontend:** React (JSX), Tailwind CSS, Framer Motion, Lucide React, React Markdown (`remark-gfm`), Vite
- **Backend:** Node.js, Express, LangGraph, LangChain, Google Gemini (`@langchain/google`), Ateve, Playwright, Zod

## What it does

- Answers queries through a LangGraph tool-calling loop (`web_search` via Ateve and `fetch_url` via Ateve with a Playwright fallback for JS-rendered pages).
- Keeps conversation threads in `localStorage` with search, delete, retry on failed requests, and request cancellation (`AbortController`).
- Switches between dark (`Obsidian`) and light (`Paper`) monochrome themes.
- Tracks backend availability via `GET /health`.

## API Endpoints

- `GET /health` — returns `{ "message": "healthy" }`
- `POST /chat` — accepts `{ "query": "..." }` and returns the assistant response

## Running Locally

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Add `GOOGLE_API_KEY` and `ATEVE_API_KEY` in `backend/.env`, then run:

```bash
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

In development, Vite proxies `/chat` and `/health` to `http://localhost:8000` (matching `PORT=8000` in `backend/.env.example`).

## Deployment

- **Backend (Render):** Root directory `backend`, build `npm install`, start `npm start`, env vars `GOOGLE_API_KEY`, `ATEVE_API_KEY`, and optional `CORS_ORIGIN`.
- **Frontend (Vercel):** Root directory `frontend`, build `npm run build`, output `dist`, env var `VITE_API_BASE_URL=https://aetheris-backend-mm8t.onrender.com`.
