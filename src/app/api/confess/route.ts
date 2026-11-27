import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { createConfessSchema } from '@/lib/validations/schemas';
import { containsProfanity } from '@/lib/security/profanity';
import { generateOpToken } from '@/lib/security/op-token';
import { computeExpiresAt } from '@/lib/security/burn-logic';
import {
  attachDeviceCookieIfNew,
  ensureConfessOpen,
  parseJsonBody,
  runTurnstileAndRateLimit,
} from './_shared';

const PUBLIC_CONFESS_COLUMNS =
  'id, to_name, message, is_burn, expires_at, created_at, reply_count';

/**
 * Lists active public confesses from the public_confesses view.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get('q')?.trim() ?? '';
  const filter = searchParams.get('filter') ?? 'all';

  const supabase = createServiceSupabaseClient();
  let query = supabase
    .from('public_confesses')
    .select(PUBLIC_CONFESS_COLUMNS);

  const sanitizedQuery = rawQuery.replace(/[,()%_]/g, ' ').trim();
  if (sanitizedQuery) {
    query = query.or(
      `to_name.ilike.%${sanitizedQuery}%,message.ilike.%${sanitizedQuery}%`
    );
  }

  if (filter === 'burn') {
    query = query.eq('is_burn', true);
  }

  if (filter === 'popular') {
    query = query
      .order('reply_count', { ascending: false })
      .order('created_at', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query.limit(100);
  if (error) {
    return NextResponse.json(
      { error: 'Gagal memuat daftar confess.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ confesses: data ?? [] }, { status: 200 });
}

/**
 * Creates a new confess post after Zod, site status, Turnstile, rate limit,
 * and profanity checks.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const body = await parseJsonBody(request);
  if (!body) {
    return NextResponse.json(
      { error: 'Payload JSON tidak valid.' },
      { status: 400 }
    );
  }

  const parsed = createConfessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Data confess tidak valid.',
      },
      { status: 400 }
    );
  }

  const supabase = createServiceSupabaseClient();
  const openCheck = await ensureConfessOpen(supabase);
  if (!openCheck.ok) {
    return openCheck.response;
  }

  const guard = await runTurnstileAndRateLimit({
    request,
    turnstileToken: parsed.data.turnstile_token,
    action: 'confess',
    rateLimitMessage: 'Tunggu sebentar sebelum mengirim lagi.',
  });
  if (!guard.ok) {
    return guard.response;
  }

  if (
    containsProfanity(parsed.data.to_name) ||
    containsProfanity(parsed.data.message)
  ) {
    return NextResponse.json(
      { error: 'Pesan mengandung kata yang tidak diizinkan.' },
      { status: 400 }
    );
  }

  const { rawToken, tokenHash } = generateOpToken();
  const expiresAtDate = computeExpiresAt(parsed.data.burn_duration);
  const expiresAt = expiresAtDate ? expiresAtDate.toISOString() : null;
  const isBurn = parsed.data.burn_duration !== 'none';

  const { data: inserted, error: insertError } = await supabase
    .from('confesses')
    .insert({
      to_name: parsed.data.to_name,
      message: parsed.data.message,
      is_burn: isBurn,
      expires_at: expiresAt,
      op_token_hash: tokenHash,
    })
    .select('id, expires_at')
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: 'Gagal menyimpan pesan confess.' },
      { status: 500 }
    );
  }

  const response = NextResponse.json(
    {
      id: inserted.id,
      op_token: rawToken,
      expires_at: inserted.expires_at,
    },
    { status: 201 }
  );

  attachDeviceCookieIfNew(response, guard.deviceId, guard.isNewDeviceCookie);
  return response;
}
