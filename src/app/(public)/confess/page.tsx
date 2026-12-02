import type { Metadata } from 'next';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { PublicConfess } from '@/types/database';
import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
import { ConfessWallClient } from '@/components/confess/ConfessWallClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Confess Wall - Cleverzie '27",
  description:
    'Kirim pesan anonim, catatan Burn After Reading, dan balasan untuk teman sekelas XII PPLG - RPL 1.',
};

const PUBLIC_CONFESS_COLUMNS =
  'id, to_name, message, is_burn, expires_at, created_at, reply_count';

/**
 * Public Confess Wall page rendered dynamically so Burn timers stay accurate.
 */
export default async function ConfessPage({
  searchParams,
}: {
  searchParams?: Promise<{ compose?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const defaultOpenCompose = resolvedSearchParams?.compose === '1';

  let confesses: PublicConfess[] = [];
  let isConfessOpen = true;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const [{ data: settings }, { data: confessRows }] = await Promise.all([
      supabase
        .from('site_settings')
        .select('is_confess_open')
        .eq('id', 1)
        .maybeSingle(),
      supabase
        .from('public_confesses')
        .select(PUBLIC_CONFESS_COLUMNS)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (typeof settings?.is_confess_open === 'boolean') {
      isConfessOpen = settings.is_confess_open;
    }

    confesses = (confessRows ?? []) as PublicConfess[];
  }

  return (
    <section className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12 space-y-8">
      <ScrapbookPageHeader
        title="Papan Confess"
        description="Ruang pesan anonim untuk hal-hal yang belum sempat terucap di kelas. Bisa disimpan permanen atau hangus otomatis dalam hitungan jam."
        note="mading catatan anonim"
        motif="confess"
      />

      <ConfessWallClient
        initialConfesses={confesses}
        isConfessOpen={isConfessOpen}
        defaultOpenCompose={defaultOpenCompose}
      />
    </section>
  );
}
