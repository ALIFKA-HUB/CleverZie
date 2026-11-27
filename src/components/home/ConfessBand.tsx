import Link from 'next/link';
import {
  ArrowRight,
  ChatTeardropText,
  Fire,
} from '@phosphor-icons/react/dist/ssr';
import type { PublicConfess } from '@/types/database';

interface ConfessBandProps {
  confesses: PublicConfess[];
  burnCount: number;
  isConfessOpen: boolean;
}

export function ConfessBand({
  confesses,
  burnCount,
  isConfessOpen,
}: ConfessBandProps) {
  return (
    <section className="border-t border-hairline bg-subtle py-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl text-ink">
              Pita Confess Terkini
            </h2>
            <p className="text-base text-ink-muted max-w-[54ch]">
              Titip pesan anonim buat teman sebangku, guru, atau siapa pun sebelum lulus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {burnCount > 0 && (
              <span className="h-11 px-3.5 rounded-lg bg-accent-soft border border-accent/40 text-accent inline-flex items-center gap-2 text-sm font-medium">
                <Fire size={18} weight="regular" aria-hidden="true" />
                <span className="font-mono tabular-nums">{burnCount}</span>
                <span>pesan mau hangus</span>
              </span>
            )}

            <Link
              href="/confess"
              className="h-11 px-5 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
            >
              <span>Buka Ruang Confess</span>
              <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {confesses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {confesses.map((confess) => (
              <Link
                key={confess.id}
                href={`/confess/${confess.id}`}
                className={`block p-6 rounded-sm border transition-colors ${
                  confess.is_burn
                    ? 'bg-accent-soft border-accent/40 hover:border-accent'
                    : 'bg-surface border-hairline hover:border-ink/40'
                }`}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="font-serif italic text-xl leading-[1.15] pb-1 text-ink">
                    Untuk: {confess.to_name}
                  </p>
                  {confess.is_burn && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                      <Fire size={15} weight="regular" aria-hidden="true" />
                      <span>Mode Hangus</span>
                    </span>
                  )}
                </div>
                <p className="text-base text-ink leading-relaxed line-clamp-3">
                  {confess.message}
                </p>
                <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <ChatTeardropText size={15} weight="regular" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      {confess.reply_count ?? 0}
                    </span>
                    <span>balasan</span>
                  </span>
                  <span className="text-ink font-medium">Baca selengkapnya</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-surface border border-hairline rounded-sm p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="font-serif text-xl text-ink">
                {isConfessOpen
                  ? 'Belum ada pesan yang masuk hari ini.'
                  : 'Pengiriman confess sedang ditutup sementara oleh admin.'}
              </p>
              <p className="text-sm text-ink-muted">
                {isConfessOpen
                  ? 'Jadilah pengirim pertama yang meninggalkan catatan di dinding kelas.'
                  : 'Kamu masih bisa membuka arsip pesan atau kembali lagi nanti.'}
              </p>
            </div>
            {isConfessOpen && (
              <Link
                href="/confess?compose=1"
                className="h-11 px-5 rounded-lg border border-hairline bg-paper text-ink hover:border-ink transition-colors inline-flex items-center gap-2 text-sm font-medium shrink-0"
              >
                <span>Tulis Pesan Pertama</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
