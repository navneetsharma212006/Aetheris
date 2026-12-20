import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Contrast,
  PanelLeft,
  Plus,
} from 'lucide-react';
import AetherisMark from './components/AetherisMark';
import ChatMessage, { ThinkingMessage } from './components/ChatMessage';
import Composer from './components/Composer';
import Sidebar from './components/Sidebar';
import { checkHealth, sendChatMessage } from './lib/api';

const STORAGE_KEY_THREADS = 'aetheris.threads.v1';
const STORAGE_KEY_THEME = 'aetheris.theme.v1';

const STARTER_PROMPTS = [
  {
    title: 'Summarize a web page',
    prompt: 'Summarize the key points from https://react.dev/blog',
  },
  {
    title: 'Research latest updates',
    prompt: 'What are the major new features in Node.js 22 and Express 5?',
  },
  {
    title: 'Compare architectures',
    prompt: 'Compare LangGraph tool-calling agents vs simple sequential chains.',
  },
  {
    title: 'Draft technical specs',
    prompt: 'Write a concise REST API error-handling specification for a Node backend.',
  },
];

function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyThread() {
  const now = Date.now();
  return {
    id: createId(),
    title: 'New thread',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

function deriveTitle(query) {
  const clean = query.replace(/\s+/g, ' ').trim();
  if (clean.length <= 42) return clean;
  return `${clean.slice(0, 42)}…`;
}

function loadThreads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_THREADS);
    if (!raw) return [createEmptyThread()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore malformed localStorage
  }
  return [createEmptyThread()];
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'obsidian' || saved === 'paper') return saved;
  } catch {
    // Ignore storage error
  }
  return 'obsidian';
}

export default function App() {
  const [threads, setThreads] = useState(loadThreads);
  const [activeThreadId, setActiveThreadId] = useState(() => threads[0]?.id);
  const [theme, setTheme] = useState(loadTheme);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [healthStatus, setHealthStatus] = useState({
    state: 'checking', // 'checking' | 'online' | 'offline'
    label: 'Checking',
  });

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) || threads[0],
    [threads, activeThreadId]
  );

  // Sync theme attribute on document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  // Persist threads
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THREADS, JSON.stringify(threads));
    } catch {
      // Ignore storage quota error
    }
  }, [threads]);

  // Poll backend /health
  useEffect(() => {
    let active = true;
    const verify = async () => {
      const controller = new AbortController();
      try {
        const res = await checkHealth(controller.signal);
        if (!active) return;
        setHealthStatus({
          state: res.ok ? 'online' : 'offline',
          label: res.ok ? 'Online' : 'Offline',
        });
      } catch {
        // Aborted
      }
    };

    verify();
    const interval = setInterval(verify, 30_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  // Scroll to bottom when messages change or thread switches
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.id, activeThread?.messages?.length, isLoading]);

  const handleNewThread = useCallback(() => {
    if (isLoading && abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
    const existingEmpty = threads.find((t) => t.messages.length === 0);
    if (existingEmpty) {
      setActiveThreadId(existingEmpty.id);
      return;
    }
    const fresh = createEmptyThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
  }, [isLoading, threads]);

  // Global Ctrl+K / Cmd+K shortcut for new thread
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handleNewThread();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNewThread]);

  const handleDeleteThread = (threadId) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId);
      if (remaining.length === 0) {
        const fresh = createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (threadId === activeThread?.id) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const dispatchQuery = async (rawQuery, targetThreadId) => {
    const query = rawQuery.trim();
    if (!query || isLoading) return;

    const threadId = targetThreadId || activeThread?.id;
    if (!threadId) return;

    const userMsg = {
      id: createId(),
      role: 'user',
      content: query,
      createdAt: Date.now(),
    };

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const isFirst = t.messages.length === 0;
        return {
          ...t,
          title: isFirst ? deriveTitle(query) : t.title,
          updatedAt: Date.now(),
          messages: [...t.messages, userMsg],
        };
      })
    );

    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const replyText = await sendChatMessage(query, controller.signal);

      const assistantMsg = {
        id: createId(),
        role: 'assistant',
        content: replyText,
        createdAt: Date.now(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                updatedAt: Date.now(),
                messages: [...t.messages, assistantMsg],
              }
            : t
        )
      );

      setHealthStatus({ state: 'online', label: 'Online' });
    } catch (error) {
      if (error?.name === 'AbortError') {
        const stoppedMsg = {
          id: createId(),
          role: 'assistant',
          content: 'Request cancelled.',
          isError: true,
          retryQuery: query,
          createdAt: Date.now(),
        };
        setThreads((prev) =>
          prev.map((t) =>
            t.id === threadId
              ? { ...t, updatedAt: Date.now(), messages: [...t.messages, stoppedMsg] }
              : t
          )
        );
        return;
      }

      const errMsg = {
        id: createId(),
        role: 'assistant',
        content: error?.message || 'Unable to reach the Aetheris backend.',
        isError: true,
        retryQuery: query,
        createdAt: Date.now(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? { ...t, updatedAt: Date.now(), messages: [...t.messages, errMsg] }
            : t
        )
      );
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleRetry = (errorMsg) => {
    if (!errorMsg?.retryQuery || isLoading) return;
    const threadId = activeThread?.id;
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const errIndex = t.messages.findIndex((m) => m.id === errorMsg.id);
        if (errIndex === -1) return t;
        const prevMsg = t.messages[errIndex - 1];
        const removeIds = new Set([errorMsg.id]);
        if (prevMsg && prevMsg.role === 'user' && prevMsg.content === errorMsg.retryQuery) {
          removeIds.add(prevMsg.id);
        }
        return {
          ...t,
          messages: t.messages.filter((m) => !removeIds.has(m.id)),
        };
      })
    );
    dispatchQuery(errorMsg.retryQuery, threadId);
  };

  const messages = activeThread?.messages || [];
  const isEmpty = messages.length === 0;

  return (
    <div
      className="flex h-dvh w-full overflow-hidden transition-colors duration-200"
      style={{
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      <Sidebar
        isOpen={sidebarOpen}
        threads={threads}
        activeThreadId={activeThread?.id}
        onSelectThread={(id) => {
          if (!isLoading) setActiveThreadId(id);
        }}
        onNewThread={handleNewThread}
        onDeleteThread={handleDeleteThread}
        onCloseMobile={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className="flex h-14 shrink-0 items-center justify-between border-b px-3 sm:px-5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 truncate">
              {!sidebarOpen && (
                <AetherisMark size={18} className="hidden sm:block shrink-0" />
              )}
              <span className="truncate text-sm font-medium tracking-tight">
                {isEmpty ? 'Aetheris' : activeThread?.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Live Health Pill */}
            <div
              className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-mono"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Backend connection status (/health)"
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor:
                    healthStatus.state === 'online'
                      ? 'var(--text-primary)'
                      : 'var(--text-muted)',
                  opacity: healthStatus.state === 'checking' ? 0.5 : 1,
                }}
              />
              <span>{healthStatus.label}</span>
            </div>

            {/* New thread quick button on mobile */}
            <button
              type="button"
              onClick={handleNewThread}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)] sm:hidden cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="New thread"
              title="New thread"
            >
              <Plus className="h-4 w-4" />
            </button>

            {/* Monochrome Contrast Toggle */}
            <button
              type="button"
              onClick={() =>
                setTheme((t) => (t === 'obsidian' ? 'paper' : 'obsidian'))
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Switch monochrome theme"
              title={
                theme === 'obsidian'
                  ? 'Switch to Paper (Light)'
                  : 'Switch to Obsidian (Dark)'
              }
            >
              <Contrast className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Chat Area */}
        <main className="flex-1 overflow-y-auto">
          {isEmpty ? (
            <div className="flex min-h-full flex-col items-center justify-center px-4 py-10 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="w-full max-w-2xl"
              >
                <div className="mb-8 flex flex-col items-start gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <AetherisMark size={22} />
                  </div>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                      Aetheris
                    </h1>
                    <p
                      className="mt-1.5 text-sm sm:text-[15px]"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Autonomous web-connected assistant. Ask a question, search
                      live sources, or paste any URL to analyze.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item, idx) => (
                    <motion.button
                      key={item.title}
                      type="button"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.25,
                        delay: 0.05 * idx,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      onClick={() => dispatchQuery(item.prompt)}
                      className="group flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors hover:bg-[var(--bg-surface)] cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-medium">
                          {item.title}
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-90"
                        />
                      </div>
                      <p
                        className="line-clamp-2 text-xs leading-relaxed"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {item.prompt}
                      </p>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="py-4 sm:py-6">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  onRetry={msg.isError ? () => handleRetry(msg) : undefined}
                />
              ))}

              <AnimatePresence>
                {isLoading && <ThinkingMessage key="thinking" />}
              </AnimatePresence>

              <div ref={messagesEndRef} className="h-4" />
            </div>
          )}
        </main>

        {/* Bottom Composer */}
        <Composer
          value={input}
          onChange={setInput}
          onSubmit={() => dispatchQuery(input)}
          onStop={handleStop}
          isLoading={isLoading}
          disabled={false}
        />
      </div>
    </div>
  );
}
