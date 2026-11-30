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
  const leadConfess = confesses[0] ?? null;
  const secondaryConfesses = confesses.slice(1, 3);

  return (
    <section className="border-t border-hairline/70 bg-surface/45 py-16 sm:py-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
              03 / Suara Anonim
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
              Dinding Confess
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[52ch]">
              Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas sebelum semua sibuk dengan jalan masing-masing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {burnCount > 0 && (
              <span className="inline-flex items-center gap-2 font-mono text-xs text-accent">
                <Fire size={15} weight="fill" aria-hidden="true" />
                <span className="tabular-nums font-medium">{burnCount}</span>
                <span>pesan mau hangus</span>
              </span>
            )}

            <Link
              href="/confess"
              className="h-11 px-5 rounded-full bg-accent text-accent-ink hover:bg-accent-hover active:scale-[0.98] transition-[background-color,transform] inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
            >
              <span>Buka Ruang Confess</span>
              <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {leadConfess ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <Link
              href={`/confess/${leadConfess.id}`}
              className={`group lg:col-span-7 flex flex-col justify-between p-6 sm:p-8 rounded-lg border transition-colors ${
                leadConfess.is_burn
                  ? 'bg-accent-soft border-accent/40 hover:border-accent'
                  : 'bg-surface border-hairline hover:border-ink/40'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-serif italic text-xl sm:text-2xl leading-[1.15] text-ink">
                    Untuk: {leadConfess.to_name}
                  </p>
                  {leadConfess.is_burn && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-accent shrink-0">
                      <Fire size={14} weight="fill" aria-hidden="true" />
                      <span>Mode Hangus</span>
                    </span>
                  )}
                </div>

                <p className="font-serif text-2xl sm:text-[1.95rem] text-ink/95 leading-[1.3] line-clamp-4">
                  &ldquo;{leadConfess.message}&rdquo;
                </p>
              </div>

              <div className="mt-8 pt-4 border-t border-hairline/80 flex items-center justify-between text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ChatTeardropText size={15} weight="regular" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {leadConfess.reply_count ?? 0}
                  </span>
                  <span>balasan</span>
                </span>
                <span className="text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1 font-medium">
                  <span>Baca utas</span>
                  <ArrowRight size={13} weight="regular" aria-hidden="true" />
                </span>
              </div>
            </Link>

            {secondaryConfesses.length > 0 && (
              <div className="lg:col-span-5 flex flex-col gap-5">
                {secondaryConfesses.map((confess) => (
                  <Link
                    key={confess.id}
                    href={`/confess/${confess.id}`}
                    className={`group flex-1 flex flex-col justify-between p-5 sm:p-6 rounded-lg border transition-colors ${
                      confess.is_burn
                        ? 'bg-accent-soft border-accent/40 hover:border-accent'
                        : 'bg-surface border-hairline hover:border-ink/40'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-serif italic text-lg sm:text-xl leading-[1.15] text-ink truncate">
                          Untuk: {confess.to_name}
                        </p>
                        {confess.is_burn && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent shrink-0">
                            <Fire size={13} weight="fill" aria-hidden="true" />
                            <span>Hangus</span>
                          </span>
                        )}
                      </div>
                      <p className="text-sm sm:text-base text-ink/85 leading-relaxed line-clamp-3">
                        {confess.message}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-hairline/80 flex items-center justify-between text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <ChatTeardropText
                          size={14}
                          weight="regular"
                          aria-hidden="true"
                        />
                        <span className="font-mono tabular-nums">
                          {confess.reply_count ?? 0}
                        </span>
                        <span>balasan</span>
                      </span>
                      <span className="text-ink/85 group-hover:text-accent transition-colors font-medium">
                        Buka
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-surface border border-hairline rounded-lg p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="font-serif text-2xl text-ink">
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
                className="h-11 px-5 rounded-full border border-hairline bg-paper text-ink hover:border-ink transition-colors inline-flex items-center gap-2 text-sm font-medium shrink-0"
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
