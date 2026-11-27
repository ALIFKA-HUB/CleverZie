import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceSupabaseClient } from '@/lib/supabase/service';
import { createReplySchema } from '@/lib/validations/schemas';
import { containsProfanity } from '@/lib/security/profanity';
import { verifyOpToken } from '@/lib/security/op-token';
import { isConfessExpired } from '@/lib/security/burn-logic';
import {
  attachDeviceCookieIfNew,
  ensureConfessOpen,
  parseJsonBody,
  runTurnstileAndRateLimit,
} from '../../_shared';

const confessIdSchema = z.string().uuid('ID confess tidak valid.');

/**
 * Adds a reply to an active confess thread, verifying optional OP authorship
 * and enforcing 410 Gone for expired burn confesses.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id } = await params;
  const idCheck = confessIdSchema.safeParse(id);
  if (!idCheck.success) {
    return NextResponse.json(
      { error: 'ID confess tidak valid.' },
      { status: 400 }
    );
  }

  const body = await parseJsonBody(request);
  if (!body) {
    return NextResponse.json(
      { error: 'Payload JSON tidak valid.' },
      { status: 400 }
    );
  }

  const parsed = createReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ?? 'Data balasan tidak valid.',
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
    action: 'reply',
    rateLimitMessage: 'Tunggu sebentar sebelum membalas lagi.',
  });
  if (!guard.ok) {
    return guard.response;
  }

  if (containsProfanity(parsed.data.message)) {
    return NextResponse.json(
      { error: 'Balasan mengandung kata yang tidak diizinkan.' },
      { status: 400 }
    );
  }

  const { data: confess, error: confessError } = await supabase
    .from('confesses')
    .select('id, expires_at, op_token_hash')
    .eq('id', idCheck.data)
    .single();

  if (confessError || !confess) {
    return NextResponse.json(
      { error: 'Pesan confess tidak ditemukan.' },
      { status: 404 }
    );
  }

  if (isConfessExpired(confess.expires_at)) {
    return NextResponse.json(
      { error: 'Pesan confess ini sudah hangus.' },
      { status: 410 }
    );
  }

  const isOp = parsed.data.op_token
    ? verifyOpToken(parsed.data.op_token, confess.op_token_hash)
    : false;

  const { data: insertedReply, error: insertError } = await supabase
    .from('replies')
    .insert({
      confess_id: confess.id,
      message: parsed.data.message,
      is_op: isOp,
    })
    .select('id, confess_id, message, is_op, created_at')
    .single();

  if (insertError || !insertedReply) {
    return NextResponse.json(
      { error: 'Gagal menyimpan balasan.' },
      { status: 500 }
    );
  }

  const response = NextResponse.json(
    {
      id: insertedReply.id,
      confess_id: insertedReply.confess_id,
      message: insertedReply.message,
      is_op: insertedReply.is_op,
      created_at: insertedReply.created_at,
    },
    { status: 201 }
  );

  attachDeviceCookieIfNew(response, guard.deviceId, guard.isNewDeviceCookie);
  return response;
}
