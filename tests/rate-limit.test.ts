import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockFrom = vi.fn();
vi.mock('@/lib/supabase/service', () => ({
  createServiceSupabaseClient: () => ({ from: mockFrom }),
}));

import {
  evaluateBucketWindow,
  checkHybridRateLimit,
  RATE_LIMIT_POLICY,
} from '@/lib/security/rate-limit';
import { verifyTurnstileToken } from '@/lib/security/turnstile';

describe('classroom-safe hybrid rate limiter', () => {
  const now = new Date('2026-11-27T08:00:30.000Z');

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RATE_LIMIT_SALT = 'test-rate-limit-salt';
    process.env.TURNSTILE_SECRET_KEY = '1x0000000000000000000000000000000AA';
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('blocks a second confess from the same device within 90s cooldown', () => {
    const existingDevice = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 1 };
    const res = evaluateBucketWindow(
      existingDevice,
      RATE_LIMIT_POLICY.confess.deviceMaxHits,
      RATE_LIMIT_POLICY.confess.deviceWindowSeconds,
      now
    );
    expect(res.allowed).toBe(false);
    expect(res.retryAfter).toBe(60);
  });

  it('allows multiple classmates sharing one school Wi-Fi IP up to burst limit (10 per 90s)', () => {
    const sharedIpFiveHits = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 5 };
    const allowedRes = evaluateBucketWindow(
      sharedIpFiveHits,
      RATE_LIMIT_POLICY.confess.ipMaxHits,
      RATE_LIMIT_POLICY.confess.ipWindowSeconds,
      now
    );
    expect(allowedRes.allowed).toBe(true);
    expect(allowedRes.nextHitCount).toBe(6);

    const sharedIpMaxed = { window_start: '2026-11-27T08:00:00.000Z', hit_count: 10 };
    const blockedRes = evaluateBucketWindow(
      sharedIpMaxed,
      RATE_LIMIT_POLICY.confess.ipMaxHits,
      RATE_LIMIT_POLICY.confess.ipWindowSeconds,
      now
    );
    expect(blockedRes.allowed).toBe(false);
  });

  it('resets bucket cleanly once cooldown window has elapsed', () => {
    const expiredWindow = { window_start: '2026-11-27T07:58:00.000Z', hit_count: 1 };
    const res = evaluateBucketWindow(expiredWindow, 1, 90, now);
    expect(res.allowed).toBe(true);
    expect(res.nextHitCount).toBe(1);
    expect(res.nextWindowStart).toBe(now.toISOString());
  });

  it('evaluates both device and IP buckets before upserting rate limit records', async () => {
    const upsertSpy = vi.fn().mockResolvedValue({ error: null });
    const recentStart = new Date(Date.now() - 10_000).toISOString();

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          in: async (_col: string, keys: string[]) => ({
            data: [
              { bucket_key: keys[0], window_start: recentStart, hit_count: 1 },
              { bucket_key: keys[1], window_start: recentStart, hit_count: 2 },
            ],
            error: null,
          }),
        }),
      }),
      upsert: upsertSpy,
    }));

    const blocked = await checkHybridRateLimit({
      deviceId: 'dev-abc',
      ip: '203.0.113.10',
      action: 'confess',
    });

    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(upsertSpy).not.toHaveBeenCalled();

    mockFrom.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          in: async () => ({
            data: [],
            error: null,
          }),
        }),
      }),
      upsert: upsertSpy,
    }));

    const allowed = await checkHybridRateLimit({
      deviceId: 'dev-xyz',
      ip: '203.0.113.10',
      action: 'reply',
    });

    expect(allowed).toEqual({ allowed: true, retryAfter: 0 });
    expect(upsertSpy).toHaveBeenCalledTimes(1);
  });

  it('verifies Turnstile tokens against Cloudflare siteverify API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    expect(await verifyTurnstileToken('valid-token', '203.0.113.10')).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      expect.objectContaining({ method: 'POST' })
    );

    expect(await verifyTurnstileToken('', '203.0.113.10')).toBe(false);
  });
});
