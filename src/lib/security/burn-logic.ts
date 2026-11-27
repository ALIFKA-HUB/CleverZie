export type BurnDuration = 'none' | '6h' | '24h';

const DURATION_MS: Record<Exclude<BurnDuration, 'none'>, number> = {
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
};

/**
 * Computes the expiration timestamp for a burn confess, or null for permanent posts.
 */
export function computeExpiresAt(
  duration: BurnDuration,
  now: Date = new Date()
): Date | null {
  if (duration === 'none') {
    return null;
  }
  return new Date(now.getTime() + DURATION_MS[duration]);
}

/**
 * Returns true when a confess has an expiration timestamp at or before `now`.
 */
export function isConfessExpired(
  expiresAt: string | null,
  now: Date = new Date()
): boolean {
  if (!expiresAt) {
    return false;
  }

  const expiryTime = Date.parse(expiresAt);
  if (Number.isNaN(expiryTime)) {
    return true;
  }

  return now.getTime() >= expiryTime;
}
