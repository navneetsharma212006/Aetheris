# Aetheris

Aetheris is a monochrome, web-connected AI agent featuring a responsive React chat interface and a LangGraph-powered Node.js backend with live web search and URL fetching.

## Tech Stack

- **Frontend:** React (JSX), Tailwind CSS, Framer Motion, Lucide React, React Markdown (`remark-gfm`), Vite
- **Backend:** Node.js, Express, LangGraph, LangChain, Google Gemini (`@langchain/google`), Ateve, Playwright, Zod

## Features

- **Web-Connected Agent:** Uses LangGraph tool-calling with `web_search` (Ateve) and `fetch_url` (Ateve + Playwright fallback for JS-rendered pages).
- **Monochrome Editorial UI:** High-contrast Obsidian (dark) and Paper (light) themes with smooth Framer Motion transitions.
- **Responsive Layout:** Collapsible desktop sidebar, mobile slide-over drawer, thread search, and local persistence.
- **Rich Markdown Rendering:** GFM tables, lists, links, and syntax-clean code blocks with one-click copy.
- **Live Health & Request Control:** Real-time `/health` status indicator, `AbortController` stop button, and retry support on errors.

## Project Structure

```text
Aetheris/
├── backend/          # Express + LangGraph AI agent server
│   ├── config/       # LLM and Ateve client setup
│   ├── tools/        # web_search and fetch_url tools
│   ├── graph.js      # LangGraph state graph
│   └── index.js      # Express server (/health, /chat)
└── frontend/         # React + Vite + Tailwind CSS client
    └── src/
        ├── components/
        └── lib/
```

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `GOOGLE_API_KEY` and `ATEVE_API_KEY` in `backend/.env`, then start the server:

```bash
npm run dev
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server proxies `/chat` and `/health` to `http://localhost:8000`.

## Deployment

- **Backend:** Run `npm start` (`node index.js`). Set `PORT`, `GOOGLE_API_KEY`, `ATEVE_API_KEY`, and optionally `CORS_ORIGIN`.
- **Frontend:** Run `npm run build` and deploy `frontend/dist`. If hosted on a separate domain from the backend, set `VITE_API_BASE_URL` to your backend URL.
