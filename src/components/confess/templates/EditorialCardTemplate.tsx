import type { PublicConfess, Reply } from '@/types/database';
import {
  CARD_DIMENSIONS,
  formatCardDate,
  getAdaptiveQuoteSize,
  type CardRatio,
  type QuoteSize,
} from '@/lib/export/card-helpers';
import { BurnStamp } from './BurnStamp';

export interface CardTemplateProps {
  confess: PublicConfess;
  selectedReplies: Reply[];
  ratio: CardRatio;
}

const QUOTE_SIZE_CLASS: Record<QuoteSize, string> = {
  lg: 'text-[28px] leading-[1.3]',
  md: 'text-[22px] leading-[1.36]',
  sm: 'text-[17px] leading-[1.42]',
};

/**
 * Template 1: Editorial Quote Card with double archival hairline frame.
 */
export function EditorialCardTemplate({
  confess,
  selectedReplies,
  ratio,
}: CardTemplateProps) {
  const { width, height } = CARD_DIMENSIONS[ratio];
  const quoteSize = getAdaptiveQuoteSize(
    confess.message.length,
    ratio,
    selectedReplies.length
  );
  const isSquare = ratio === '1:1';

  return (
    <div
      style={{ width, height }}
      className="relative overflow-hidden bg-paper p-4 text-ink"
    >
      <div className="flex h-full w-full flex-col border border-hairline p-2">
        <div className="relative flex h-full w-full flex-col justify-between border border-hairline p-6">
          {confess.is_burn ? (
            <div className="absolute right-5 top-16 z-10">
              <BurnStamp compact={isSquare} />
            </div>
          ) : null}

          <header className="flex items-center justify-between border-b border-hairline pb-3 font-sans text-xs text-ink-muted">
            <span className="font-medium text-ink">Arsip Cleverzie</span>
            <span>{formatCardDate(confess.created_at)}</span>
          </header>

          <div
            className={`my-auto flex flex-col ${
              isSquare ? 'py-3 gap-3' : 'py-6 gap-5'
            }`}
          >
            <p
              className={`font-serif italic text-accent leading-[1.15] pb-1 ${
                isSquare ? 'text-xl' : 'text-2xl'
              }`}
            >
              Untuk: {confess.to_name}
            </p>
            <blockquote
              className={`font-serif text-ink whitespace-pre-wrap break-words ${QUOTE_SIZE_CLASS[quoteSize]}`}
            >
              {confess.message}
            </blockquote>

            {selectedReplies.length > 0 ? (
              <div className="mt-2 border-t border-hairline pt-3 space-y-2">
                <p className="font-sans text-xs font-medium text-ink-muted">
                  Balasan pilihan
                </p>
                <div className="space-y-1.5">
                  {selectedReplies.map((reply) => (
                    <div
                      key={reply.id}
                      className="rounded-sm border border-hairline bg-surface px-3 py-2 font-sans"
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
              </div>
            ) : null}
          </div>

          <footer className="flex items-center justify-between border-t border-hairline pt-3 font-sans text-xs text-ink-muted">
            <span>XII PPLG - RPL 1</span>
            <span>Edisi 2026/2027</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
