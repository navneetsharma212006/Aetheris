import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import AetherisMark from './AetherisMark';

function formatRelativeDate(timestamp) {
  if (!timestamp) return '';
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(timestamp).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

function SidebarContent({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onCloseMobile,
}) {
  const [search, setSearch] = useState('');

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => {
      if (t.title.toLowerCase().includes(q)) return true;
      return t.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [threads, search]);

  return (
    <div
      className="flex h-full w-[268px] flex-col border-r select-none"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Top Brand & Close on mobile */}
      <div
        className="flex h-14 shrink-0 items-center justify-between border-b px-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <AetherisMark size={20} />
          <span className="text-sm font-semibold tracking-tight">Aetheris</span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)] lg:hidden cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Thread CTA */}
      <div className="p-3">
        <button
          type="button"
          onClick={onNewThread}
          className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-transform active:scale-[0.99] cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-bg)',
            color: 'var(--accent-fg)',
          }}
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            <span>New thread</span>
          </span>
          <kbd className="hidden rounded px-1.5 py-0.5 text-[10px] font-mono opacity-60 sm:inline">
            Ctrl+K
          </kbd>
        </button>

        {threads.length >= 3 && (
          <div
            className="mt-2.5 flex items-center gap-2 rounded-lg border px-2.5 py-1.5"
            style={{
              backgroundColor: 'var(--bg-primary)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <Search
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter threads..."
              aria-label="Filter threads"
              className="w-full bg-transparent text-xs outline-none placeholder:text-[var(--text-muted)]"
              style={{ color: 'var(--text-primary)' }}
            />
          </div>
        )}
      </div>

      {/* Thread List */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <div
          className="px-2 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-wider"
          style={{ color: 'var(--text-muted)' }}
        >
          Threads
        </div>

        {filteredThreads.length === 0 ? (
          <div
            className="px-2 py-6 text-center text-xs"
            style={{ color: 'var(--text-muted)' }}
          >
            {search ? 'No matching threads' : 'No conversations yet'}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {filteredThreads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <div
                  key={thread.id}
                  onClick={() => onSelectThread(thread.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectThread(thread.id);
                    }
                  }}
                  className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--bg-elevated)'
                      : 'transparent',
                    color: isActive
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    <span className="truncate text-[13px] font-medium">
                      {thread.title}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className="hidden text-[11px] font-mono lg:inline lg:group-hover:hidden"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {formatRelativeDate(thread.updatedAt)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteThread(thread.id);
                      }}
                      title="Delete thread"
                      aria-label={`Delete ${thread.title}`}
                      className="flex h-6 w-6 items-center justify-center rounded-md transition-colors hover:bg-[var(--bg-hover)] lg:hidden lg:group-hover:flex cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="border-t px-4 py-3 text-[11px]"
        style={{
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        <div className="flex items-center justify-between">
          <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>
            Aetheris Agent
          </span>
          <span className="font-mono">v1.0</span>
        </div>
        <p className="mt-0.5 text-[11px] opacity-80">
          LangGraph · Search & Fetch
        </p>
      </div>
    </div>
  );
}

export default function Sidebar({
  isOpen,
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onCloseMobile,
}) {
  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isOpen ? 268 : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden={!isOpen}
        inert={!isOpen ? true : undefined}
        className="hidden h-full shrink-0 overflow-hidden lg:block"
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
      >
        <SidebarContent
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={onSelectThread}
          onNewThread={onNewThread}
          onDeleteThread={onDeleteThread}
          onCloseMobile={onCloseMobile}
        />
      </motion.aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 h-full"
            >
              <SidebarContent
                threads={threads}
                activeThreadId={activeThreadId}
                onSelectThread={(id) => {
                  onSelectThread(id);
                  onCloseMobile();
                }}
                onNewThread={() => {
                  onNewThread();
                  onCloseMobile();
                }}
                onDeleteThread={onDeleteThread}
                onCloseMobile={onCloseMobile}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
