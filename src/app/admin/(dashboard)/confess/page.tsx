import {
  ConfessModerator,
  type ConfessWithReplies,
} from '@/components/admin/ConfessModerator';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { PublicConfess, Reply } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminConfessPage() {
  let confessesWithReplies: ConfessWithReplies[] = [];
  let isConfessOpen = true;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const [{ data: settingsData }, { data: confessesData }, { data: repliesData }] =
      await Promise.all([
        supabase
          .from('site_settings')
          .select('is_confess_open')
          .eq('id', 1)
          .maybeSingle(),
        supabase
          .from('confesses')
          .select('id, to_name, message, is_burn, expires_at, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('replies')
          .select('id, confess_id, message, is_op, created_at')
          .order('created_at', { ascending: true }),
      ]);

    if (typeof settingsData?.is_confess_open === 'boolean') {
      isConfessOpen = settingsData.is_confess_open;
    }

    const confesses = (confessesData as PublicConfess[] | null) ?? [];
    const replies = (repliesData as Reply[] | null) ?? [];
    const repliesByConfess = new Map<string, Reply[]>();

    for (const reply of replies) {
      const bucket = repliesByConfess.get(reply.confess_id) ?? [];
      bucket.push(reply);
      repliesByConfess.set(reply.confess_id, bucket);
    }

    confessesWithReplies = confesses.map((confess) => ({
      ...confess,
      replies: repliesByConfess.get(confess.id) ?? [],
    }));
  }

  return (
    <ConfessModerator
      confesses={confessesWithReplies}
      initialConfessOpen={isConfessOpen}
    />
  );
}
