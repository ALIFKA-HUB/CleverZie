import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/security/turnstile', () => ({
  verifyTurnstileToken: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/lib/security/rate-limit', () => ({
  checkHybridRateLimit: vi.fn().mockResolvedValue({ allowed: true, retryAfter: 0 }),
}));

const mockFrom = vi.fn();
vi.mock('@/lib/supabase/service', () => ({
  createServiceSupabaseClient: () => ({ from: mockFrom }),
}));

import { GET as listConfesses, POST as createConfess } from '@/app/api/confess/route';
import { POST as createReply } from '@/app/api/confess/[id]/replies/route';
import { checkHybridRateLimit } from '@/lib/security/rate-limit';
import { generateOpToken } from '@/lib/security/op-token';

describe('confess & reply API route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(checkHybridRateLimit).mockResolvedValue({ allowed: true, retryAfter: 0 });
    process.env.OP_TOKEN_SALT = 'test-op-salt';
    process.env.RATE_LIMIT_SALT = 'test-rl-salt-32-chars-minimum-len';
  });

  it('reads public confesses from public_confesses view without op_token_hash', async () => {
    const selectMock = vi.fn().mockReturnValue({
      order: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue({
          data: [
            {
              id: '11111111-1111-4111-8111-111111111111',
              to_name: 'Semua',
              message: 'Halo teman sekelas!',
              is_burn: false,
              expires_at: null,
              created_at: '2026-11-27T08:00:00.000Z',
              reply_count: 2,
            },
          ],
          error: null,
        }),
      }),
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'public_confesses') {
        return { select: selectMock };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess?filter=all');
    const res = await listConfesses(req);
    expect(res.status).toBe(200);
    expect(mockFrom).toHaveBeenCalledWith('public_confesses');
    expect(selectMock).toHaveBeenCalledWith(
      'id, to_name, message, is_burn, expires_at, created_at, reply_count'
    );
    const body = await res.json();
    expect(JSON.stringify(body)).not.toContain('op_token_hash');
  });

  it('returns 403 Forbidden when site_settings.is_confess_open is false', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: false }, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        to_name: 'Semua',
        message: 'Halo teman sekelas!',
        burn_duration: 'none',
        turnstile_token: 'tok',
      }),
    });

    const res = await createConfess(req);
    expect(res.status).toBe(403);
  });

  it('returns 429 with Retry-After header when hybrid rate limit blocks request', async () => {
    vi.mocked(checkHybridRateLimit).mockResolvedValueOnce({
      allowed: false,
      retryAfter: 75,
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: true }, error: null }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        to_name: 'Semua',
        message: 'Halo teman sekelas!',
        burn_duration: 'none',
        turnstile_token: 'tok',
      }),
    });

    const res = await createConfess(req);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBe('75');
  });

  it('creates confess, issues cz_cid httpOnly cookie, and returns 201 without op_token_hash', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'confesses') {
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: '22222222-2222-4222-8222-222222222222',
                  expires_at: '2026-11-28T00:00:00.000Z',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        to_name: 'Anak Pojok',
        message: 'Makasih hotspotnya tiap hari!',
        burn_duration: '24h',
        turnstile_token: 'tok',
      }),
    });

    const res = await createConfess(req);
    expect(res.status).toBe(201);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('cz_cid=');
    expect(setCookie.toLowerCase()).toContain('httponly');

    const json = await res.json();
    expect(json.id).toBe('22222222-2222-4222-8222-222222222222');
    expect(typeof json.op_token).toBe('string');
    expect(json.op_token.length).toBeGreaterThan(10);
    expect(json).not.toHaveProperty('op_token_hash');
  });

  it('returns 410 Gone when replying to an expired burn confess', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'confesses') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: '11111111-1111-4111-8111-111111111111',
                  expires_at: '2020-01-01T00:00:00.000Z',
                  op_token_hash: 'abc',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess/11111111-1111-4111-8111-111111111111/replies', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: 'Telat balas nih',
        turnstile_token: 'tok',
      }),
    });

    const res = await createReply(req, {
      params: Promise.resolve({ id: '11111111-1111-4111-8111-111111111111' }),
    });
    expect(res.status).toBe(410);
  });

  it('verifies OP token on reply creation and returns 201 with is_op=true', async () => {
    const { rawToken, tokenHash } = generateOpToken('test-op-salt');

    mockFrom.mockImplementation((table: string) => {
      if (table === 'site_settings') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { is_confess_open: true }, error: null }),
            }),
          }),
        };
      }
      if (table === 'confesses') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: '11111111-1111-4111-8111-111111111111',
                  expires_at: null,
                  op_token_hash: tokenHash,
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'replies') {
        return {
          insert: (payload: { is_op: boolean }) => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: '33333333-3333-4333-8333-333333333333',
                  confess_id: '11111111-1111-4111-8111-111111111111',
                  message: 'Ini balasan dari pengirim asli',
                  is_op: payload.is_op,
                  created_at: '2026-11-27T09:00:00.000Z',
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    });

    const req = new Request('http://localhost:3000/api/confess/11111111-1111-4111-8111-111111111111/replies', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: 'Ini balasan dari pengirim asli',
        turnstile_token: 'tok',
        op_token: rawToken,
      }),
    });

    const res = await createReply(req, {
      params: Promise.resolve({ id: '11111111-1111-4111-8111-111111111111' }),
    });
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.is_op).toBe(true);
    expect(json).not.toHaveProperty('op_token_hash');
  });
});
