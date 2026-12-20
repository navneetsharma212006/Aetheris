const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function normalizeContent(payload) {
  if (typeof payload === 'string') {
    return payload;
  }

  if (Array.isArray(payload)) {
    return payload
      .map((block) => {
        if (typeof block === 'string') return block;
        if (block && typeof block === 'object' && typeof block.text === 'string') {
          return block.text;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n\n');
  }

  if (payload && typeof payload === 'object') {
    if (typeof payload.content === 'string') return payload.content;
    if (typeof payload.text === 'string') return payload.text;
    return JSON.stringify(payload, null, 2);
  }

  return String(payload ?? '');
}

export async function checkHealth(signal) {
  try {
    const response = await fetch(`${API_BASE}/health`, {
      method: 'GET',
      signal,
    });

    if (!response.ok) {
      return { ok: false, message: `Status ${response.status}` };
    }

    const data = await response.json();
    return {
      ok: data?.message === 'healthy',
      message: data?.message || 'healthy',
    };
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw error;
    }
    return { ok: false, message: 'Unreachable' };
  }
}

export async function sendChatMessage(query, signal) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
    signal,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMessage =
      data?.error || `Request failed with status ${response.status}.`;
    throw new Error(errorMessage);
  }

  const text = normalizeContent(data).trim();
  if (!text) {
    throw new Error('Aetheris returned an empty response.');
  }

  return text;
}
