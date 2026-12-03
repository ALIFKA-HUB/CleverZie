'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  CaretLeft,
  CaretRight,
  Fire,
} from '@phosphor-icons/react';
import type { PublicConfess } from '@/types/database';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';
import { ConfessRolodexModal } from './ConfessRolodexModal';
import {
  ROLODEX_TAB_CLASSES,
  formatRolodexIndex,
  stepRolodexIndex,
} from './rolodex-helpers';

const ConfessRolodex3D = dynamic(() => import('./ConfessRolodex3D'), {
  ssr: false,
  loading: () => (
    <div
      aria-hidden="true"
      className="w-full h-[430px] sm:h-[520px] flex items-center justify-center"
    >
      <div className="rolodex-card-paper w-[280px] h-[200px] rounded-md opacity-70" />
    </div>
  ),
});

interface ConfessBandProps {
  confesses: PublicConfess[];
  burnCount: number;
  isConfessOpen: boolean;
}

const AUTO_FLIP_MS = 4200;
const TEAR_FALLBACK_MS = 400;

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
  const deck = useMemo(() => confesses.slice(0, 6), [confesses]);
  const total = deck.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTearing, setIsTearing] = useState(false);
  const [tearTick, setTearTick] = useState(0);
  const [openedIndex, setOpenedIndex] = useState<number | null>(null);

  const tearFallbackRef = useRef<number | null>(null);
  const readTriggerRef = useRef<HTMLButtonElement | null>(null);

  const safeActiveIndex = total > 0 ? Math.min(activeIndex, total - 1) : 0;

  useEffect(() => {
    return () => {
      if (tearFallbackRef.current !== null) {
        window.clearTimeout(tearFallbackRef.current);
      }
    };
  }, []);

  const handleSelectIndex = useCallback(
    (nextIndex: number) => {
      if (total <= 1 || isTearing) return;
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      setActiveIndex(clamped);
    },
    [isTearing, total]
  );

  const handleStep = useCallback(
    (delta: 1 | -1) => {
      if (total <= 1 || isTearing) return;
      setActiveIndex((prev) => stepRolodexIndex(prev, delta, total));
    },
    [isTearing, total]
  );

  useEffect(() => {
    if (total <= 1 || isPaused || isTearing || openedIndex !== null) return;
    if (prefersReducedMotion()) return;

    const timeoutId = window.setTimeout(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveIndex((prev) => stepRolodexIndex(prev, 1, total));
    }, AUTO_FLIP_MS);

    return () => window.clearTimeout(timeoutId);
  }, [activeIndex, isPaused, isTearing, openedIndex, total]);

  const finishTear = useCallback(() => {
    if (tearFallbackRef.current !== null) {
      window.clearTimeout(tearFallbackRef.current);
      tearFallbackRef.current = null;
    }
    setIsTearing(false);
    setOpenedIndex(safeActiveIndex);
  }, [safeActiveIndex]);

  const handleTearCard = useCallback(() => {
    if (total === 0 || isTearing) return;
    if (prefersReducedMotion()) {
      setOpenedIndex(safeActiveIndex);
      return;
    }

    setIsTearing(true);
    setTearTick((prev) => prev + 1);

    if (tearFallbackRef.current !== null) {
      window.clearTimeout(tearFallbackRef.current);
    }
    tearFallbackRef.current = window.setTimeout(() => {
      finishTear();
    }, TEAR_FALLBACK_MS);
  }, [finishTear, isTearing, safeActiveIndex, total]);

  const handleCloseModal = useCallback(() => {
    setOpenedIndex(null);
    window.requestAnimationFrame(() => {
      readTriggerRef.current?.focus();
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
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-8 items-center">
            {/* Left column: Editorial intro, synced active counter, & accessible controls */}
            <div className="space-y-6 min-w-0">
              <div className="space-y-3">
                <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
                  Mading Confess
                </h2>
                <p className="text-base text-ink-muted max-w-[44ch] leading-relaxed text-pretty">
                  Titip cerita, terima kasih, atau pengakuan singkat buat teman sekelas. Putar rolodex atau klik kartunya untuk merobek dan membaca utuh.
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

              {/* Synced active card readout */}
              <div className="pt-3 border-t border-dashed border-hairline space-y-3">
                <div className="flex items-baseline gap-3 text-sm">
                  <span className="font-mono font-semibold tabular-nums text-ink shrink-0">
                    {formatRolodexIndex(safeActiveIndex)} /{' '}
                    {formatRolodexIndex(total - 1)}
                  </span>
                  <span className="text-ink-muted truncate">
                    Untuk: {activeConfess.to_name}
                  </span>
                </div>

                {/* Accessible deck controls synced with 3D Rolodex */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStep(-1)}
                    disabled={total <= 1}
                    aria-label="Kartu confess sebelumnya"
                    className="btn-quiet-zine !min-h-[36px] !w-9 !px-0"
                  >
                    <CaretLeft size={15} weight="bold" aria-hidden="true" />
                  </button>

                  <div
                    role="tablist"
                    aria-label="Pilih kartu confess di rolodex"
                    className="inline-flex items-center gap-1.5"
                  >
                    {deck.map((item, idx) => {
                      const isCurrent = idx === safeActiveIndex;
                      const tabClass =
                        ROLODEX_TAB_CLASSES[idx % ROLODEX_TAB_CLASSES.length];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={`Kartu ${formatRolodexIndex(idx)} untuk ${item.to_name}`}
                          onClick={() => handleSelectIndex(idx)}
                          className={`h-8 w-9 rounded-md text-xs font-semibold tabular-nums transition-transform duration-150 cursor-pointer ${tabClass} ${
                            isCurrent
                              ? '-translate-y-0.5 ring-2 ring-ink/70'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          {formatRolodexIndex(idx)}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStep(1)}
                    disabled={total <= 1}
                    aria-label="Kartu confess berikutnya"
                    className="btn-quiet-zine !min-h-[36px] !w-9 !px-0"
                  >
                    <CaretRight size={15} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  ref={readTriggerRef}
                  type="button"
                  onClick={handleTearCard}
                  aria-label={`Tarik dan baca confess untuk ${activeConfess.to_name}`}
                  className="btn-primary-zine !min-h-[44px] !px-5 text-sm cursor-pointer"
                >
                  <span>Tarik &amp; Baca Kartu</span>
                </button>

                <Link href="/confess" className="btn-quiet-zine">
                  <span>Buka Ruang Confess</span>
                  <ArrowRight size={16} weight="regular" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right column: True 3D WebGL Rolodex */}
            <div
              className="relative w-full max-w-[620px] mx-auto"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              <ConfessRolodex3D
                deck={deck}
                activeIndex={safeActiveIndex}
                tearTick={tearTick}
                onSelectIndex={handleSelectIndex}
                onStep={handleStep}
                onCardClick={handleTearCard}
                onTearComplete={finishTear}
                onHoverChange={setIsPaused}
              />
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
