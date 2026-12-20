import { useEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';

export default function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  isLoading,
  disabled,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isLoading && value.trim() && !disabled) {
        onSubmit();
      }
    }
  };

  const canSend = Boolean(value.trim()) && !isLoading && !disabled;

  return (
    <div className="w-full px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 sm:px-6 sm:pb-6">
      <div className="mx-auto max-w-3xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isLoading) {
              onStop();
            } else if (canSend) {
              onSubmit();
            }
          }}
          className="relative flex items-end gap-2 rounded-2xl border p-2 transition-colors focus-within:border-[var(--border-strong)]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Aetheris anything or paste a URL to analyze..."
            disabled={disabled}
            aria-label="Message input"
            className="max-h-[180px] min-h-[40px] w-full resize-none overflow-y-auto bg-transparent px-2.5 py-2 text-[15px] leading-relaxed outline-none placeholder:text-[var(--text-muted)] disabled:opacity-50"
            style={{ color: 'var(--text-primary)' }}
          />

          <div className="flex shrink-0 items-center pb-0.5 pr-0.5">
            {isLoading ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                aria-label="Stop generating"
                className="flex h-9 w-9 items-center justify-center rounded-xl transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-bg)',
                  color: 'var(--accent-fg)',
                }}
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                title="Send message"
                aria-label="Send message"
                className="flex h-9 w-9 items-center justify-center rounded-xl transition-all active:scale-95 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                style={{
                  backgroundColor: 'var(--accent-bg)',
                  color: 'var(--accent-fg)',
                }}
              >
                <ArrowUp className="h-4 w-4 stroke-[2.25]" />
              </button>
            )}
          </div>
        </form>

        <div
          className="mt-2 flex items-center justify-between px-1 text-[11px]"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>Enter to send · Shift + Enter for new line</span>
          <span className="hidden sm:inline font-mono">Web Search · URL Fetch</span>
        </div>
      </div>
    </div>
  );
}
