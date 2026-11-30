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

function getStickyCardStyle(isBurn: boolean, index: number) {
  if (isBurn) {
    return {
      surface: 'bg-[var(--sticky-pink)] border-[#E4B7AA]',
      tape: 'washi-tape',
      tilt: index % 2 === 0 ? '-rotate-[1.2deg]' : 'rotate-[1.1deg]',
    };
  }
  if (index % 2 === 0) {
    return {
      surface: 'bg-[var(--sticky-yellow)] border-[#E5D488]',
      tape: 'washi-tape washi-tape-blue',
      tilt: '-rotate-[0.9deg]',
    };
  }
  return {
    surface: 'bg-[var(--sticky-mint)] border-[#BDD7C1]',
    tape: 'washi-tape',
    tilt: 'rotate-[1.2deg]',
  };
}

export function ConfessBand({
  confesses,
  burnCount,
  isConfessOpen,
}: ConfessBandProps) {
  return (
    <section className="py-16 sm:py-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-hand text-2xl text-accent -rotate-1 inline-block motion-reduce:transform-none">
              tempelan catatan anonim
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
              Mading Confess
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[52ch]">
              Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas sebelum semua sibuk dengan jalan masing-masing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {burnCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] border border-dashed border-accent bg-[var(--sticky-pink)] font-mono text-xs text-accent -rotate-1 motion-reduce:transform-none">
                <Fire size={15} weight="fill" aria-hidden="true" />
                <span className="tabular-nums font-medium">{burnCount}</span>
                <span>pesan mau hangus</span>
              </span>
            )}

            <Link
              href="/confess"
              className="h-11 px-5 rounded-sm border border-ink bg-ink text-surface shadow-[3px_3px_0_#C9412A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#C9412A] transition-[transform,box-shadow] inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
            >
              <span>Buka Ruang Confess</span>
              <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {confesses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7 pt-2">
            {confesses.slice(0, 3).map((confess, index) => {
              const style = getStickyCardStyle(confess.is_burn, index);
              return (
                <Link
                  key={confess.id}
                  href={`/confess/${confess.id}`}
                  className={`group relative flex flex-col justify-between p-6 pt-8 rounded-[2px] border polaroid-shadow transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 motion-reduce:transform-none ${style.surface} ${style.tilt}`}
                >
                  <span
                    aria-hidden="true"
                    className={`${style.tape} pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-16`}
                  />

                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-hand text-2xl sm:text-[1.7rem] leading-tight text-ink">
                        Untuk: {confess.to_name}
                      </p>
                      {confess.is_burn && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] border border-dashed border-accent/80 font-mono text-[10px] uppercase tracking-[0.12em] text-accent shrink-0">
                          <Fire size={12} weight="fill" aria-hidden="true" />
                          <span>Hangus</span>
                        </span>
                      )}
                    </div>

                    <p className="text-sm sm:text-base text-ink/90 leading-relaxed line-clamp-4">
                      &ldquo;{confess.message}&rdquo;
                    </p>
                  </div>

                  <div className="mt-6 pt-3 border-t border-dashed border-ink/20 flex items-center justify-between text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <ChatTeardropText
                        size={15}
                        weight="regular"
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums text-ink">
                        {confess.reply_count ?? 0}
                      </span>
                      <span>balasan</span>
                    </span>
                    <span className="font-medium text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1">
                      <span>Baca utas</span>
                      <ArrowRight size={13} weight="regular" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="relative bg-[var(--sticky-yellow)] border border-[#E5D488] rounded-[2px] p-7 polaroid-shadow flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <span
              aria-hidden="true"
              className="washi-tape pointer-events-none absolute -top-3 left-10 h-5 w-16 -rotate-2"
            />
            <div className="space-y-1">
              <p className="font-hand text-3xl text-ink">
                {isConfessOpen
                  ? 'Belum ada pesan yang ditempel hari ini.'
                  : 'Pengiriman confess sedang ditutup sementara oleh admin.'}
              </p>
              <p className="text-sm text-ink-muted">
                {isConfessOpen
                  ? 'Jadilah pengirim pertama yang meninggalkan catatan di mading kelas.'
                  : 'Kamu masih bisa membuka arsip pesan atau kembali lagi nanti.'}
              </p>
            </div>
            {isConfessOpen && (
              <Link
                href="/confess?compose=1"
                className="h-11 px-5 rounded-sm border border-ink bg-surface text-ink shadow-[2px_2px_0_#1D1A17] hover:bg-paper transition-colors inline-flex items-center gap-2 text-sm font-medium shrink-0"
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
