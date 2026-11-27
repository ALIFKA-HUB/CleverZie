import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { PublicConfess, Reply } from '@/types/database';
import { ConfessDetailClient } from '@/components/confess/ConfessDetailClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Detail Confess - Cleverzie '27",
  description: 'Baca pesan confess anonim dan ikuti thread balasannya.',
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_CONFESS_COLUMNS =
  'id, to_name, message, is_burn, expires_at, created_at, reply_count';

/**
 * Confess detail and anonymous OP reply thread page.
 */
export default async function ConfessDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!UUID_REGEX.test(id) || !isSupabaseConfigured()) {
    notFound();
  }

  const supabase = await createServerSupabaseClient();
  const [{ data: confess }, { data: replies }, { data: settings }] =
    await Promise.all([
      supabase
        .from('public_confesses')
        .select(PUBLIC_CONFESS_COLUMNS)
        .eq('id', id)
        .maybeSingle(),
      supabase
        .from('replies')
        .select('id, confess_id, message, is_op, created_at')
        .eq('confess_id', id)
        .order('created_at', { ascending: true }),
      supabase
        .from('site_settings')
        .select('is_confess_open')
        .eq('id', 1)
        .maybeSingle(),
    ]);

  if (!confess) {
    notFound();
  }

  const isConfessOpen =
    typeof settings?.is_confess_open === 'boolean'
      ? settings.is_confess_open
      : true;

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="mb-6">
        <Link
          href="/confess"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-hairline bg-surface px-4 text-sm font-medium text-ink hover:bg-subtle transition-colors"
        >
          <ArrowLeft size={18} weight="regular" aria-hidden="true" />
          <span>Kembali ke Papan Confess</span>
        </Link>
      </div>

      <ConfessDetailClient
        confess={confess as PublicConfess}
        initialReplies={(replies ?? []) as Reply[]}
        isConfessOpen={isConfessOpen}
      />
    </section>
  );
}
