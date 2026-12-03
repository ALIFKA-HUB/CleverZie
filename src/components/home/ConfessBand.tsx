'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CaretLeft,
  CaretRight,
  ChatTeardropText,
  Fire,
} from '@phosphor-icons/react';
import type { PublicConfess } from '@/types/database';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';
import { ConfessRolodexModal } from './ConfessRolodexModal';
import {
  ROLODEX_TAB_CLASSES,
  formatRolodexIndex,
  getTabOffsetPercent,
  stepRolodexIndex,
} from './rolodex-helpers';

interface ConfessBandProps {
  confesses: PublicConfess[];
  burnCount: number;
  isConfessOpen: boolean;
}

const AUTO_FLIP_MS = 4200;
const FLIP_DURATION_MS = 460;
const TEAR_DURATION_MS = 340;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function ConfessBand({
  confesses,
  burnCount,
  isConfessOpen,
}: ConfessBandProps) {
  const deck = confesses.slice(0, 6);
  const total = deck.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [flippingCard, setFlippingCard] = useState<{
    confess: PublicConfess;
    tabClass: string;
    tabOffset: number;
    label: string;
    direction: 'forward' | 'backward';
  } | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isTearing, setIsTearing] = useState(false);
  const [openedIndex, setOpenedIndex] = useState<number | null>(null);

  const flipTimerRef = useRef<number | null>(null);
  const tearTimerRef = useRef<number | null>(null);
  const cardTriggerRef = useRef<HTMLButtonElement | null>(null);

  const safeActiveIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) window.clearTimeout(flipTimerRef.current);
      if (tearTimerRef.current !== null) window.clearTimeout(tearTimerRef.current);
    };
  }, []);

  const triggerFlip = useCallback(
    (nextIndex: number, direction: 'forward' | 'backward') => {
      if (total <= 1 || nextIndex === safeActiveIndex || isTearing) return;
      const outgoing = deck[safeActiveIndex];
      if (!outgoing) return;

      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }

      if (!prefersReducedMotion()) {
        setFlippingCard({
          confess: outgoing,
          tabClass: ROLODEX_TAB_CLASSES[safeActiveIndex % ROLODEX_TAB_CLASSES.length],
          tabOffset: getTabOffsetPercent(safeActiveIndex, total),
          label: formatRolodexIndex(safeActiveIndex),
          direction,
        });
        flipTimerRef.current = window.setTimeout(() => {
          setFlippingCard(null);
          flipTimerRef.current = null;
        }, FLIP_DURATION_MS);
      }

      setActiveIndex(nextIndex);
    },
    [deck, isTearing, safeActiveIndex, total]
  );

  const handleStep = useCallback(
    (delta: 1 | -1) => {
      const next = stepRolodexIndex(safeActiveIndex, delta, total);
      triggerFlip(next, delta > 0 ? 'forward' : 'backward');
    },
    [safeActiveIndex, total, triggerFlip]
  );

  useEffect(() => {
    if (total <= 1 || isPaused || isTearing || openedIndex !== null) return;
    if (prefersReducedMotion()) return;

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      handleStep(1);
    }, AUTO_FLIP_MS);

    return () => window.clearInterval(intervalId);
  }, [handleStep, isPaused, isTearing, openedIndex, total]);

  const handleTearCard = () => {
    if (total === 0 || isTearing) return;
    if (prefersReducedMotion()) {
      setOpenedIndex(safeActiveIndex);
      return;
    }

    setIsTearing(true);
    if (tearTimerRef.current !== null) {
      window.clearTimeout(tearTimerRef.current);
    }
    tearTimerRef.current = window.setTimeout(() => {
      setIsTearing(false);
      setOpenedIndex(safeActiveIndex);
      tearTimerRef.current = null;
    }, TEAR_DURATION_MS);
  };

  const handleCloseModal = useCallback(() => {
    setOpenedIndex(null);
    window.requestAnimationFrame(() => {
      cardTriggerRef.current?.focus();
    });
  }, []);

  const activeConfess = deck[safeActiveIndex] ?? null;
  const openedConfess =
    openedIndex !== null ? (deck[openedIndex] ?? null) : null;

  return (
    <section className="relative overflow-x-clip py-20 sm:py-28">
      <PaperImprint motif="confess-post-terminal" />
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        {activeConfess ? (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-12 lg:gap-10 items-center">
            {/* Left column: Editorial intro & synced active counter */}
            <div className="space-y-6 min-w-0">
              <div className="space-y-3">
                <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
                  Mading Confess
                </h2>
                <p className="text-base text-ink-muted max-w-[44ch] leading-relaxed text-pretty">
                  Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas. Putar rolodex atau tarik kartunya untuk membaca utuh.
                </p>
              </div>

              {burnCount > 0 && (
                <div>
                  <span
                    role="status"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-dashed burn-border sticky-burn text-sm font-medium burn-ink -rotate-1 motion-reduce:transform-none"
                  >
                    <Fire size={16} weight="fill" aria-hidden="true" />
                    <span className="tabular-nums font-semibold">{burnCount}</span>
                    <span>pesan mau hangus</span>
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-dashed border-hairline flex items-baseline gap-3 text-sm">
                <span className="font-mono font-semibold tabular-nums text-ink shrink-0">
                  {formatRolodexIndex(safeActiveIndex)} /{' '}
                  {formatRolodexIndex(total - 1)}
                </span>
                <span className="text-ink-muted truncate">
                  {activeConfess.to_name}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/confess" className="btn-quiet-zine">
                  <span>Buka Ruang Confess</span>
                  <ArrowRight size={16} weight="regular" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right column: 3D Desktop Rolodex */}
            <div
              className="rolodex-stage relative mx-auto w-full max-w-[520px] pt-8 pb-6"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocusCapture={() => setIsPaused(true)}
              onBlurCapture={() => setIsPaused(false)}
            >
              <div className="rolodex-deck relative mx-auto w-full max-w-[440px]">
                {/* Wire cradle stand & cast shadow */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 460 360"
                  className="pointer-events-none absolute -inset-x-3 top-20 w-[calc(100%+1.5rem)] h-[310px] sm:h-[340px]"
                >
                  <ellipse
                    cx="248"
                    cy="332"
                    rx="156"
                    ry="16"
                    fill="var(--rolodex-shadow)"
                    opacity="0.45"
                  />
                  {/* Rear support legs */}
                  <path
                    d="M 52 106 L 34 252 Q 32 268 48 272 L 96 276"
                    fill="none"
                    stroke="var(--rolodex-wire)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 408 106 L 424 248 Q 426 264 410 268 L 368 272"
                    fill="none"
                    stroke="var(--rolodex-wire)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Front continuous cradle loop */}
                  <path
                    d="M 54 114 L 84 306 Q 90 326 116 326 L 346 326 Q 372 326 378 306 L 406 114"
                    fill="none"
                    stroke="var(--rolodex-wire)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 56 114 L 86 304 Q 91 322 116 322 L 344 322 Q 369 322 375 304 L 404 114"
                    fill="none"
                    stroke="var(--rolodex-wire-shine)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  />
                </svg>

                {/* Upper card deck (upright readable face + peeking index tabs) */}
                <div className="relative z-10 mx-auto w-[84%] sm:w-[82%] pt-7">
                  {/* Staggered colored index tabs along the top of the deck */}
                  <div
                    role="tablist"
                    aria-label="Pilih kartu confess di rolodex"
                    className="relative h-7 w-full"
                  >
                    {deck.map((item, idx) => {
                      const isCurrent = idx === safeActiveIndex;
                      const tabClass =
                        ROLODEX_TAB_CLASSES[idx % ROLODEX_TAB_CLASSES.length];
                      const leftPct = getTabOffsetPercent(idx, total);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={`Kartu ${formatRolodexIndex(idx)} untuk ${item.to_name}`}
                          onClick={() =>
                            triggerFlip(
                              idx,
                              idx > safeActiveIndex ? 'forward' : 'backward'
                            )
                          }
                          style={{ left: `${leftPct}%` }}
                          className={`absolute bottom-0 h-7 w-11 rounded-t-md text-[11px] font-semibold tabular-nums transition-transform duration-150 ${tabClass} ${
                            isCurrent
                              ? 'z-30 -translate-y-1 shadow-sm'
                              : 'z-10 opacity-85 hover:-translate-y-0.5 hover:opacity-100'
                          }`}
                        >
                          {formatRolodexIndex(idx)}
                        </button>
                      );
                    })}
                  </div>

                  {/* Back depth sheets behind the active card */}
                  <div className="relative h-[228px] sm:h-[246px]">
                    {total > 2 && (
                      <div
                        aria-hidden="true"
                        className="rolodex-card-paper absolute inset-x-3 -top-2 bottom-2 rounded-t-md opacity-70"
                      />
                    )}
                    {total > 1 && (
                      <div
                        aria-hidden="true"
                        className="rolodex-card-paper absolute inset-x-1.5 -top-1 bottom-1 rounded-t-md opacity-88"
                      />
                    )}

                    {/* Active front card (click to tear off & open in-place) */}
                    <button
                      ref={cardTriggerRef}
                      type="button"
                      onClick={handleTearCard}
                      aria-label={`Tarik dan baca confess untuk ${activeConfess.to_name}`}
                      className={`group relative z-20 flex h-full w-full flex-col justify-between rounded-t-md p-5 sm:p-6 text-left rolodex-card-paper transition-transform duration-200 hover:-translate-y-1.5 cursor-pointer ${
                        isTearing ? 'rolodex-card-tearing' : ''
                      }`}
                    >
                      <div className="space-y-2.5 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-hand text-2xl sm:text-[1.75rem] leading-tight text-ink truncate">
                            Untuk: {activeConfess.to_name}
                          </p>
                          {activeConfess.is_burn && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-dashed burn-border sticky-burn text-[11px] font-medium burn-ink shrink-0">
                              <Fire size={11} weight="fill" aria-hidden="true" />
                              <span>Hangus</span>
                            </span>
                          )}
                        </div>

                        <p className="text-sm sm:text-[0.95rem] text-ink/90 leading-relaxed line-clamp-4">
                          &ldquo;{activeConfess.message}&rdquo;
                        </p>
                      </div>

                      <div className="pt-3 border-t border-dashed border-ink/15 flex items-center justify-between text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <ChatTeardropText
                            size={14}
                            weight="regular"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums font-medium text-ink">
                            {activeConfess.reply_count ?? 0}
                          </span>
                          <span>balasan</span>
                        </span>
                        <span className="font-medium text-ink group-hover:text-accent transition-colors">
                          Tarik kartu
                        </span>
                      </div>
                    </button>

                    {/* Animated outgoing card during 3D flip */}
                    {flippingCard && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 z-30 flex flex-col justify-between rounded-t-md p-5 sm:p-6 rolodex-card-paper ${
                          flippingCard.direction === 'forward'
                            ? 'rolodex-flip-forward'
                            : 'rolodex-flip-backward'
                        }`}
                      >
                        <span
                          style={{ left: `${flippingCard.tabOffset}%` }}
                          className={`absolute -top-6 h-6 w-11 rounded-t-md flex items-center justify-center text-[11px] font-semibold tabular-nums ${flippingCard.tabClass}`}
                        >
                          {flippingCard.label}
                        </span>
                        <div className="space-y-2.5">
                          <p className="font-hand text-2xl sm:text-[1.75rem] leading-tight text-ink truncate">
                            Untuk: {flippingCard.confess.to_name}
                          </p>
                          <p className="text-sm sm:text-[0.95rem] text-ink/90 leading-relaxed line-clamp-4">
                            &ldquo;{flippingCard.confess.message}&rdquo;
                          </p>
                        </div>
                        <div className="pt-3 border-t border-dashed border-ink/15 text-xs text-ink-muted">
                          {flippingCard.confess.reply_count ?? 0} balasan
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Central rotary spindle, left/right knurled knobs, & 2 binding rings */}
                <div className="relative z-30 -mt-1 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    disabled={total <= 1}
                    aria-label="Kartu confess sebelumnya"
                    className="rolodex-knob h-12 w-7 sm:h-14 sm:w-8 rounded-md flex items-center justify-center text-paper/80 disabled:opacity-45 cursor-pointer shrink-0"
                  >
                    <CaretLeft size={16} weight="bold" aria-hidden="true" />
                  </button>

                  <div className="rolodex-spindle relative h-8 sm:h-9 flex-1 -mx-1 rounded-sm">
                    <span
                      aria-hidden="true"
                      className="rolodex-ring absolute -top-2.5 left-[27%] h-13 sm:h-14 w-2.5 rounded-full"
                    />
                    <span
                      aria-hidden="true"
                      className="rolodex-ring absolute -top-2.5 right-[27%] h-13 sm:h-14 w-2.5 rounded-full"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStep(1)}
                    disabled={total <= 1}
                    aria-label="Kartu confess berikutnya"
                    className="rolodex-knob h-12 w-7 sm:h-14 sm:w-8 rounded-md flex items-center justify-center text-paper/80 disabled:opacity-45 cursor-pointer shrink-0"
                  >
                    <CaretRight size={16} weight="bold" aria-hidden="true" />
                  </button>
                </div>

                {/* Lower flipped-down parchment deck with inverted peeking tabs */}
                <div
                  aria-hidden="true"
                  className="relative z-10 mx-auto -mt-1 w-[84%] sm:w-[82%] pb-5"
                >
                  <div className="rolodex-card-back relative h-28 sm:h-32 w-full rounded-b-md">
                    <div className="absolute inset-x-2 top-3 border-t border-dashed border-ink/10" />
                    <div className="absolute inset-x-4 bottom-2 h-2 rounded-b-sm rolodex-card-back opacity-80" />
                  </div>

                  {/* Inverted bottom tabs echoing flipped cards */}
                  <div className="relative h-5 w-full">
                    {deck.slice(0, 4).map((item, idx) => {
                      const shifted = (safeActiveIndex + idx + 1) % total;
                      const tabClass =
                        ROLODEX_TAB_CLASSES[shifted % ROLODEX_TAB_CLASSES.length];
                      const leftPct = getTabOffsetPercent(idx, Math.min(total, 4));
                      return (
                        <span
                          key={`back-tab-${item.id}`}
                          style={{ left: `${leftPct}%` }}
                          className={`absolute top-0 h-5 w-10 rounded-b-md flex items-center justify-center text-[10px] font-semibold tabular-nums opacity-85 ${tabClass}`}
                        >
                          {formatRolodexIndex(shifted)}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
                  Mading Confess
                </h2>
                <p className="text-base text-ink-muted max-w-[52ch] text-pretty">
                  Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas sebelum semua sibuk dengan jalan masing-masing.
                </p>
              </div>
              <Link href="/confess" className="btn-quiet-zine">
                <span>Buka Ruang Confess</span>
                <ArrowRight size={16} weight="regular" aria-hidden="true" />
              </Link>
            </div>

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
          </div>
        )}
      </div>

      {openedConfess && openedIndex !== null && (
        <ConfessRolodexModal
          confess={openedConfess}
          cardIndex={openedIndex}
          totalCards={total}
          tabClass={
            ROLODEX_TAB_CLASSES[openedIndex % ROLODEX_TAB_CLASSES.length]
          }
          onClose={handleCloseModal}
        />
      )}
    </section>
  );
}
