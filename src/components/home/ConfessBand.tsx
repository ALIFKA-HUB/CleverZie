import Link from 'next/link';
import {
  ArrowRight,
  ChatTeardropText,
  Fire,
} from '@phosphor-icons/react/dist/ssr';
import type { PublicConfess } from '@/types/database';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';
import { TornScrap } from '@/components/scrapbook/TornScrap';

interface ConfessBandProps {
  confesses: PublicConfess[];
  burnCount: number;
  isConfessOpen: boolean;
}

function getStickyCardStyle(isBurn: boolean, index: number) {
  if (isBurn) {
    return {
      surface: 'sticky-burn',
      tape: 'washi-tape',
      tilt: index % 2 === 0 ? '-rotate-[1deg]' : 'rotate-[1deg]',
    };
  }
  if (index % 3 === 0) {
    return {
      surface: 'sticky-yellow',
      tape: 'washi-tape-alt',
      tilt: '-rotate-[0.8deg]',
    };
  }
  if (index % 3 === 1) {
    return {
      surface: 'sticky-mint',
      tape: 'washi-tape-mint',
      tilt: 'rotate-[1deg]',
    };
  }
  return {
    surface: 'sticky-sky',
    tape: 'washi-tape',
    tilt: '-rotate-[0.6deg]',
  };
}

export function ConfessBand({
  confesses,
  burnCount,
  isConfessOpen,
}: ConfessBandProps) {
  const leadConfess = confesses[0] ?? null;
  const sideConfesses = confesses.slice(1, 3);

  return (
    <section className="relative overflow-x-clip py-20 sm:py-28">
      <PaperImprint motif="confess-post-terminal" />
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
              Mading Confess
            </h2>
            <p className="text-base text-ink-muted max-w-[52ch] text-pretty">
              Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas sebelum semua sibuk dengan jalan masing-masing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {burnCount > 0 && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-dashed burn-border sticky-burn text-sm font-medium burn-ink -rotate-1 motion-reduce:transform-none"
              >
                <Fire size={16} weight="fill" aria-hidden="true" />
                <span className="tabular-nums font-semibold">{burnCount}</span>
                <span>pesan mau hangus</span>
              </span>
            )}

            <Link href="/confess" className="btn-quiet-zine">
              <span>Buka Ruang Confess</span>
              <ArrowRight size={16} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {leadConfess ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-7 pt-2 items-stretch">
            {(() => {
              const leadStyle = getStickyCardStyle(leadConfess.is_burn, 0);
              return (
                <div className="relative flex min-w-0">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none torn-scrap-shadow"
                  >
                    <TornScrap
                      variant="card"
                      paper="kraft"
                      className="absolute -inset-x-3 -inset-y-2 rotate-[1.8deg]"
                    />
                    <TornScrap
                      variant="strip"
                      paper="sky"
                      className="hidden sm:block absolute -bottom-3 right-6 h-10 w-36 -rotate-2"
                    />
                  </div>
                  <Link
                    href={`/confess/${leadConfess.id}`}
                    className={`group relative z-10 flex w-full flex-col justify-between p-6 sm:p-8 pt-9 rounded-sm border transition-transform duration-200 hover:rotate-0 hover:-translate-y-1 motion-reduce:transform-none ${leadStyle.surface} ${leadStyle.tilt}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`${leadStyle.tape} pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-20`}
                    />
                    <span
                      aria-hidden="true"
                      className="washi-tape-mint pointer-events-none absolute -bottom-2.5 right-5 h-4 w-14 -rotate-[14deg]"
                    />

                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-hand text-3xl sm:text-[2.15rem] leading-tight text-ink">
                          Untuk: {leadConfess.to_name}
                        </p>
                        {leadConfess.is_burn && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm border border-dashed burn-border text-xs font-medium burn-ink shrink-0">
                            <Fire size={13} weight="fill" aria-hidden="true" />
                            <span>Mode hangus</span>
                          </span>
                        )}
                      </div>

                      <p className="text-lg sm:text-xl text-ink leading-relaxed max-w-[54ch] line-clamp-4">
                        &ldquo;{leadConfess.message}&rdquo;
                      </p>
                    </div>

                    <div className="mt-8 pt-4 border-t border-dashed border-ink/20 flex items-center justify-between text-sm text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <ChatTeardropText
                          size={16}
                          weight="regular"
                          aria-hidden="true"
                        />
                        <span className="tabular-nums font-medium text-ink">
                          {leadConfess.reply_count ?? 0}
                        </span>
                        <span>balasan</span>
                      </span>
                      <span className="font-medium text-ink group-hover:text-accent transition-colors inline-flex items-center gap-1">
                        <span>Baca utas</span>
                        <ArrowRight size={14} weight="regular" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              );
            })()}

            {sideConfesses.length > 0 && (
              <div className="grid grid-cols-1 gap-6">
                {sideConfesses.map((confess, index) => {
                  const style = getStickyCardStyle(confess.is_burn, index + 1);
                  return (
                    <Link
                      key={confess.id}
                      href={`/confess/${confess.id}`}
                      className={`group relative flex flex-col justify-between p-5 sm:p-6 pt-8 rounded-sm border transition-transform duration-200 hover:rotate-0 hover:-translate-y-1 motion-reduce:transform-none ${style.surface} ${style.tilt}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`${style.tape} pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-16`}
                      />

                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-hand text-2xl sm:text-[1.7rem] leading-tight text-ink">
                            Untuk: {confess.to_name}
                          </p>
                          {confess.is_burn && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-dashed burn-border text-xs font-medium burn-ink shrink-0">
                              <Fire size={12} weight="fill" aria-hidden="true" />
                              <span>Hangus</span>
                            </span>
                          )}
                        </div>

                        <p className="text-sm sm:text-base text-ink/90 leading-relaxed line-clamp-3">
                          &ldquo;{confess.message}&rdquo;
                        </p>
                      </div>

                      <div className="mt-5 pt-3 border-t border-dashed border-ink/20 flex items-center justify-between text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <ChatTeardropText
                            size={15}
                            weight="regular"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums font-medium text-ink">
                            {confess.reply_count ?? 0}
                          </span>
                          <span>balasan</span>
                        </span>
                        <span className="font-medium text-ink group-hover:text-accent transition-colors">
                          Baca utas
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="relative sticky-yellow border rounded-sm p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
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
                className="btn-quiet-zine shrink-0"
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
