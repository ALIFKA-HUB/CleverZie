'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowsClockwise, Paperclip } from '@phosphor-icons/react';
import type { HomeStudentPreview } from '@/lib/public-data';
import { formatAbsentNumber } from '@/components/students/student-helpers';
import { TornScrap } from '@/components/scrapbook/TornScrap';

export type QuoteStudentItem = Pick<
  HomeStudentPreview,
  'id' | 'absent_number' | 'full_name' | 'nickname' | 'quote'
>;

interface ClassQuoteNoteProps {
  students: QuoteStudentItem[];
}

export function ClassQuoteNote({ students }: ClassQuoteNoteProps) {
  const quoteEntries = useMemo(
    () =>
      students.filter(
        (student): student is QuoteStudentItem & { quote: string } =>
          typeof student.quote === 'string' && student.quote.trim().length > 0
      ),
    [students]
  );

  const [index, setIndex] = useState(0);

  if (quoteEntries.length === 0) {
    return null;
  }

  const safeIndex = index < quoteEntries.length ? index : 0;
  const active = quoteEntries[safeIndex];
  const canCycle = quoteEntries.length > 1;

  const handleNextQuote = () => {
    if (!canCycle) return;
    setIndex((prev) => (prev + 1) % quoteEntries.length);
  };

  return (
    <div className="relative max-w-2xl mx-auto">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none torn-scrap-shadow"
      >
        <TornScrap
          variant="card"
          paper="kraft"
          className="absolute -inset-x-3 -inset-y-2 rotate-[2deg]"
        />
      </div>
      <aside
        aria-label="Kutipan teman sekelas"
        className="relative z-10 sticky-sky border rounded-sm p-5 sm:p-6 pt-8 -rotate-[0.6deg] motion-reduce:transform-none polaroid-print"
      >
        <span
          aria-hidden="true"
          className="washi-tape pointer-events-none absolute -top-3 left-8 h-5 w-16 -rotate-2"
        />
        <Paperclip
          size={26}
          weight="regular"
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 right-6 text-ink/65 rotate-12"
        />

        <div aria-live="polite" className="space-y-3">
          <p className="font-hand text-2xl sm:text-[1.75rem] leading-snug text-ink">
            &ldquo;{active.quote.trim()}&rdquo;
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-dashed border-ink/15">
            <Link
              href="/siswa"
              className="inline-flex items-baseline gap-2.5 text-sm text-ink hover:text-accent transition-colors"
            >
              <span className="font-medium">{active.full_name}</span>
              <span className="tabular-nums text-xs text-ink-muted">
                {formatAbsentNumber(active.absent_number)}
              </span>
            </Link>

            {canCycle && (
              <button
                type="button"
                onClick={handleNextQuote}
                className="btn-quiet-zine !min-h-[38px] !px-3.5 !text-xs"
              >
                <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
                <span>Acak kutipan</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
