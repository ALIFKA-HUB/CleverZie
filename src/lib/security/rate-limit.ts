import crypto from 'node:crypto';
import { createServiceSupabaseClient } from '@/lib/supabase/service';

export type RateLimitAction = 'confess' | 'reply';

export interface BucketRecord {
  window_start: string;
  hit_count: number;
}

export interface BucketEvaluation {
  allowed: boolean;
  nextWindowStart: string;
  nextHitCount: number;
  retryAfter: number;
}

export const RATE_LIMIT_POLICY: Record<
  RateLimitAction,
  {
    deviceMaxHits: number;
    deviceWindowSeconds: number;
    ipMaxHits: number;
    ipWindowSeconds: number;
  }
> = {
  confess: {
    deviceMaxHits: 1,
    deviceWindowSeconds: 90,
    ipMaxHits: 10,
    ipWindowSeconds: 90,
  },
  reply: {
    deviceMaxHits: 1,
    deviceWindowSeconds: 25,
    ipMaxHits: 20,
    ipWindowSeconds: 60,
  },
};

function hashBucketInput(value: string, salt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${value}:${salt}`)
    .digest('hex');
}

/**
 * Evaluates a single fixed-window rate limit bucket without side effects.
 */
export function evaluateBucketWindow(
  existing: BucketRecord | null,
  maxHits: number,
  windowSeconds: number,
  now: Date
): BucketEvaluation {
  const nowIso = now.toISOString();

  if (!existing) {
    return {
      allowed: true,
      nextWindowStart: nowIso,
      nextHitCount: 1,
      retryAfter: 0,
    };
  }

  const windowStartMs = Date.parse(existing.window_start);
  const windowMs = windowSeconds * 1000;
  const elapsedMs = now.getTime() - windowStartMs;

  if (Number.isNaN(windowStartMs) || elapsedMs >= windowMs || elapsedMs < 0) {
    return {
      allowed: true,
      nextWindowStart: nowIso,
      nextHitCount: 1,
      retryAfter: 0,
    };
  }

  if (existing.hit_count >= maxHits) {
    const retryAfter = Math.max(1, Math.ceil((windowMs - elapsedMs) / 1000));
    return {
      allowed: false,
      nextWindowStart: existing.window_start,
      nextHitCount: existing.hit_count,
      retryAfter,
    };
  }

  return {
    allowed: true,
    nextWindowStart: existing.window_start,
    nextHitCount: existing.hit_count + 1,
    retryAfter: 0,
  };
}

/**
 * Enforces the classroom-safe hybrid rate limit: per-device cooldown via signed
 * cz_cid cookie paired with a generous shared-IP burst bucket.
 */
export async function checkHybridRateLimit(params: {
  deviceId: string;
  ip: string;
  action: RateLimitAction;
}): Promise<{ allowed: boolean; retryAfter: number }> {
  const { deviceId, ip, action } = params;
  const policy = RATE_LIMIT_POLICY[action];
  const salt = process.env.RATE_LIMIT_SALT ?? '';
  const deviceKey = `dev:${hashBucketInput(deviceId, salt)}`;
  const ipKey = `ip:${hashBucketInput(ip, salt)}`;

  const supabase = createServiceSupabaseClient();
  const { data, error } = await supabase
    .from('confess_rate_limits')
    .select('bucket_key, window_start, hit_count')
    .eq('action_type', action)
    .in('bucket_key', [deviceKey, ipKey]);

  if (error) {
    throw new Error(`Failed to check rate limit buckets: ${error.message}`);
  }

  const rows = (data ?? []) as Array<BucketRecord & { bucket_key: string }>;
  const deviceRow = rows.find((row) => row.bucket_key === deviceKey) ?? null;
  const ipRow = rows.find((row) => row.bucket_key === ipKey) ?? null;

  const now = new Date();
  const deviceEval = evaluateBucketWindow(
    deviceRow,
    policy.deviceMaxHits,
    policy.deviceWindowSeconds,
    now
  );
  const ipEval = evaluateBucketWindow(
    ipRow,
    policy.ipMaxHits,
    policy.ipWindowSeconds,
    now
  );

  if (!deviceEval.allowed || !ipEval.allowed) {
    return {
      allowed: false,
      retryAfter: Math.max(deviceEval.retryAfter, ipEval.retryAfter),
    };
  }

  const { error: upsertError } = await supabase
    .from('confess_rate_limits')
    .upsert(
      [
        {
          bucket_key: deviceKey,
          action_type: action,
          window_start: deviceEval.nextWindowStart,
          hit_count: deviceEval.nextHitCount,
        },
        {
          bucket_key: ipKey,
          action_type: action,
          window_start: ipEval.nextWindowStart,
          hit_count: ipEval.nextHitCount,
        },
      ],
      { onConflict: 'bucket_key,action_type' }
    );

  if (upsertError) {
    throw new Error(`Failed to update rate limit buckets: ${upsertError.message}`);
  }

  return { allowed: true, retryAfter: 0 };
}
