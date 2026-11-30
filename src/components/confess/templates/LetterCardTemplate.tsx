import type { PublicConfess, Reply } from '@/types/database';
import {
  CARD_DIMENSIONS,
  formatCardDate,
  getAdaptiveQuoteSize,
  type CardRatio,
  type QuoteSize,
} from '@/lib/export/card-helpers';
import { BurnStamp } from './BurnStamp';

interface LetterCardTemplateProps {
  confess: PublicConfess;
  selectedReplies: Reply[];
  ratio: CardRatio;
}

const LETTER_BODY_SIZE: Record<QuoteSize, string> = {
  lg: 'text-[21px] leading-[1.5]',
  md: 'text-[17px] leading-[1.52]',
  sm: 'text-[14px] leading-[1.45]',
};

function WashiTape({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 28"
      className={className}
    >
      <polygon
        points="4,2 92,0 96,26 0,28"
        fill="var(--tape-tint)"
        stroke="var(--color-hairline)"
        strokeWidth="1"
      />
    </svg>
  );
}

/**
 * Template 3: Scrapbook Lined Note with washi tape accents and sticky reply notes.
 */
export function LetterCardTemplate({
  confess,
  selectedReplies,
  ratio,
}: LetterCardTemplateProps) {
  const { width, height } = CARD_DIMENSIONS[ratio];
  const isSquare = ratio === '1:1';
  const quoteSize = getAdaptiveQuoteSize(
    confess.message.length,
    ratio,
    selectedReplies.length
  );

  return (
    <div
      style={{ width, height }}
      className="relative flex items-center justify-center overflow-hidden bg-subtle p-7 text-ink"
    >
      {confess.is_burn ? (
        <div
          className={`absolute right-9 z-20 ${
            isSquare ? 'top-[86px]' : 'top-[106px]'
          }`}
        >
          <BurnStamp compact={isSquare} />
        </div>
      ) : null}

      <div
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, var(--color-hairline) 28px)',
        }}
        className={`relative flex h-full w-full flex-col justify-between rounded-[4px] border border-hairline bg-surface shadow-[0_12px_28px_-14px_rgba(31,28,26,0.2)] ${
          isSquare ? 'p-6' : 'p-8'
        }`}
      >
        <WashiTape className="pointer-events-none absolute -top-3 left-5 h-7 w-24 -rotate-6" />
        <WashiTape className="pointer-events-none absolute -top-3 right-5 h-7 w-24 rotate-6" />

        <div className="flex items-center justify-between pt-2 font-sans text-xs text-ink-muted">
          <span>Catatan Cleverzie</span>
          <span>{formatCardDate(confess.created_at)}</span>
        </div>

        <div
          className={`my-auto flex flex-col ${
            isSquare ? 'gap-3 py-2' : 'gap-4 py-4'
          }`}
        >
          <p
            className={`font-serif italic text-ink leading-[1.15] pb-1 ${
              isSquare ? 'text-2xl' : 'text-[32px]'
            }`}
          >
            Untuk: {confess.to_name}
          </p>

          <p
            className={`font-sans text-ink whitespace-pre-wrap break-words ${LETTER_BODY_SIZE[quoteSize]}`}
          >
            {confess.message}
          </p>

          {selectedReplies.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {selectedReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="rounded-[4px] border border-hairline bg-paper px-3 py-2 font-sans"
                >
                  {reply.is_op ? (
                    <span className="mr-2 inline-block rounded-sm bg-ink px-1.5 py-0.5 text-[10px] font-medium text-surface">
                      Pengirim asli
                    </span>
                  ) : null}
                  <span
                    className={`text-ink break-words ${
                      isSquare ? 'text-xs' : 'text-[13px]'
                    }`}
                  >
                    {reply.message}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-hairline pt-2.5 font-sans text-xs text-ink-muted">
          <span>XII PPLG - RPL 1</span>
          <span>Arsip anonim</span>
        </div>
      </div>
    </div>
  );
}
