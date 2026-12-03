'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChatTeardropText,
  Fire,
  X,
} from '@phosphor-icons/react';
import type { PublicConfess } from '@/types/database';
import { formatRolodexIndex } from './rolodex-helpers';

interface ConfessRolodexModalProps {
  confess: PublicConfess;
  cardIndex: number;
  totalCards: number;
  tabClass: string;
  onClose: () => void;
}

export function ConfessRolodexModal({
  confess,
  cardIndex,
  totalCards,
  tabClass,
  onClose,
}: ConfessRolodexModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const titleId = `rolodex-confess-title-${confess.id}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 modal-scrim"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full max-w-lg rolodex-modal-enter"
        onClick={(event) => event.stopPropagation()}
      >
        <span
          aria-hidden="true"
          className={`inline-flex items-center justify-center px-3.5 py-1 rounded-t-md text-xs font-semibold tabular-nums ml-6 ${tabClass}`}
        >
          {formatRolodexIndex(cardIndex)} / {formatRolodexIndex(totalCards - 1)}
        </span>

        <div className="relative rolodex-torn-sheet rounded-t-md rounded-b-sm px-6 sm:px-8 pt-6 pb-9">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs text-ink-muted">Kartu ditarik dari rolodex</p>
              <h3
                id={titleId}
                className="font-hand text-3xl sm:text-4xl leading-tight text-ink break-words"
              >
                Untuk: {confess.to_name}
              </h3>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup kartu confess"
              className="btn-quiet-zine !min-h-[40px] !w-10 !px-0 shrink-0"
            >
              <X size={18} weight="bold" aria-hidden="true" />
            </button>
          </div>

          {confess.is_burn && (
            <div className="mt-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-dashed burn-border sticky-burn text-xs font-medium burn-ink">
                <Fire size={13} weight="fill" aria-hidden="true" />
                <span>Mode hangus 24 jam</span>
              </span>
            </div>
          )}

          <p className="mt-5 text-base sm:text-lg text-ink leading-relaxed whitespace-pre-line break-words max-h-[46vh] overflow-y-auto pr-1">
            &ldquo;{confess.message}&rdquo;
          </p>

          <div className="mt-7 pt-4 border-t border-dashed border-ink/20 flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-sm text-ink-muted">
              <ChatTeardropText size={17} weight="regular" aria-hidden="true" />
              <span className="tabular-nums font-semibold text-ink">
                {confess.reply_count ?? 0}
              </span>
              <span>balasan di utas</span>
            </span>

            <Link
              href={`/confess/${confess.id}`}
              className="btn-primary-zine !min-h-[44px] !px-5 text-sm"
            >
              <span>Buka utas &amp; balas</span>
              <ArrowRight size={16} weight="bold" aria-hidden="true" />
            </Link>
          </div>

          {/* Torn T-slot ring punches along bottom edge */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 22"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-px inset-x-0 w-full h-5"
          >
            <path
              d="M 102 22 L 106 10 L 98 7 C 98 2 118 2 118 7 L 110 10 L 114 22 Z"
              fill="var(--overlay-scrim)"
            />
            <path
              d="M 246 22 L 250 10 L 242 7 C 242 2 262 2 262 7 L 254 10 L 258 22 Z"
              fill="var(--overlay-scrim)"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
