import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  CZ_CID_COOKIE_NAME,
  signDeviceId,
  verifySignedDeviceId,
} from '@/lib/security/client-cookie';
import {
  checkHybridRateLimit,
  type RateLimitAction,
} from '@/lib/security/rate-limit';
import { verifyTurnstileToken } from '@/lib/security/turnstile';

function parseCookieHeader(
  cookieHeader: string | null,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(eqIndex + 1).trim());
    }
  }
  return undefined;
}

/**
 * Reads signed cz_cid cookie and client IP using Next.js 15 async APIs with
 * Request header fallback for isolated route unit tests.
 */
export async function readClientContext(request: Request): Promise<{
  cookieValue: string | undefined;
  ip: string;
}> {
  let cookieValue: string | undefined;
  let forwardedFor: string | null = null;
  let realIp: string | null = null;

  try {
    const cookieStore = await cookies();
    cookieValue = cookieStore.get(CZ_CID_COOKIE_NAME)?.value;
  } catch {
    cookieValue = parseCookieHeader(
      request.headers.get('cookie'),
      CZ_CID_COOKIE_NAME
    );
  }

  try {
    const headerStore = await headers();
    forwardedFor = headerStore.get('x-forwarded-for');
    realIp = headerStore.get('x-real-ip');
  } catch {
    forwardedFor = request.headers.get('x-forwarded-for');
    realIp = request.headers.get('x-real-ip');
  }

  const ip =
    forwardedFor?.split(',')[0]?.trim() ||
    realIp?.trim() ||
    'unknown';

  return { cookieValue, ip };
}

/**
 * Safely parses a JSON request body, returning null when malformed.
 */
export async function parseJsonBody(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/**
 * Checks site_settings.is_confess_open before accepting public submissions.
 */
export async function ensureConfessOpen(
  supabase: SupabaseClient
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('is_confess_open')
    .eq('id', 1)
    .single();

  if (error) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Gagal memeriksa status papan confess.' },
        { status: 500 }
      ),
    };
  }

  if (!data?.is_confess_open) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Pengiriman confess sedang ditutup sementara oleh admin.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true };
}

/**
 * Runs Turnstile verification and hybrid rate-limiting (device cookie + IP burst).
 */
export async function runTurnstileAndRateLimit(params: {
  request: Request;
  turnstileToken: string;
  action: RateLimitAction;
  rateLimitMessage: string;
}): Promise<
  | { ok: true; deviceId: string; isNewDeviceCookie: boolean }
  | { ok: false; response: NextResponse }
> {
  const { request, turnstileToken, action, rateLimitMessage } = params;
  const { cookieValue, ip } = await readClientContext(request);

  const turnstileValid = await verifyTurnstileToken(turnstileToken, ip);
  if (!turnstileValid) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Verifikasi keamanan gagal. Silakan coba lagi.' },
        { status: 400 }
      ),
    };
  }

  const secret = process.env.RATE_LIMIT_SALT ?? '';
  const verifiedDeviceId = verifySignedDeviceId(cookieValue, secret);
  const isNewDeviceCookie = !verifiedDeviceId;
  const deviceId = verifiedDeviceId ?? crypto.randomUUID();

  const rateResult = await checkHybridRateLimit({ deviceId, ip, action });
  if (!rateResult.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: rateLimitMessage,
          retry_after: rateResult.retryAfter,
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateResult.retryAfter),
          },
        }
      ),
    };
  }

  return { ok: true, deviceId, isNewDeviceCookie };
}

/**
 * Sets the signed httpOnly cz_cid cookie when a new device ID was generated.
 */
export function attachDeviceCookieIfNew(
  response: NextResponse,
  deviceId: string,
  isNewDeviceCookie: boolean
): void {
  const secret = process.env.RATE_LIMIT_SALT ?? '';
  if (!isNewDeviceCookie || !secret) {
    return;
  }

  response.cookies.set(CZ_CID_COOKIE_NAME, signDeviceId(deviceId, secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}
