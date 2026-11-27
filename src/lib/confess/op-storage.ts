const OP_TOKENS_STORAGE_KEY = 'clever_op_tokens';

function readTokenMap(): Record<string, string> {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(OP_TOKENS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    const result: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' && value.length > 0) {
        result[key] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

/**
 * Persists a raw OP token keyed by confess ID under localStorage `clever_op_tokens`.
 */
export function saveOpToken(confessId: string, rawToken: string): void {
  if (typeof window === 'undefined' || !confessId || !rawToken) {
    return;
  }

  try {
    const existing = readTokenMap();
    existing[confessId] = rawToken;
    window.localStorage.setItem(OP_TOKENS_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage quota or private browsing errors cleanly.
  }
}

/**
 * Retrieves the stored raw OP token for a confess ID from `clever_op_tokens`.
 */
export function getOpToken(confessId: string): string | undefined {
  if (!confessId) {
    return undefined;
  }
  const map = readTokenMap();
  return map[confessId];
}
