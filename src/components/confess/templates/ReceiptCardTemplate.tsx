import type { PublicConfess, Reply } from '@/types/database';
import {
  CARD_DIMENSIONS,
  formatCardDate,
  formatReceiptNumber,
  generateBarcodeBars,
  getAdaptiveQuoteSize,
  type CardRatio,
  type QuoteSize,
} from '@/lib/export/card-helpers';
import { BurnStamp } from './BurnStamp';

interface ReceiptCardTemplateProps {
  confess: PublicConfess;
  selectedReplies: Reply[];
  ratio: CardRatio;
}

const RECEIPT_TEXT_SIZE: Record<QuoteSize, string> = {
  lg: 'text-[17px] leading-[1.45]',
  md: 'text-[14px] leading-[1.45]',
  sm: 'text-[12px] leading-[1.4]',
};

function SerratedEdge({ flip = false }: { flip?: boolean }) {
  const teeth = Array.from({ length: 24 }, (_, idx) => {
    const x = idx * 18;
    return `${x},10 ${x + 9},0 ${x + 18},10`;
  }).join(' ');

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 432 10"
      className={`h-2.5 w-full block ${flip ? 'rotate-180' : ''}`}
      preserveAspectRatio="none"
    >
      <polygon points={`0,10 ${teeth} 432,10`} fill="var(--color-surface)" />
    </svg>
  );
}

/**
 * Template 2: Analog Thermal Receipt rendered in JetBrains Mono with deterministic SVG barcode.
 */
export function ReceiptCardTemplate({
  confess,
  selectedReplies,
  ratio,
}: ReceiptCardTemplateProps) {
  const { width, height } = CARD_DIMENSIONS[ratio];
  const isSquare = ratio === '1:1';
  const quoteSize = getAdaptiveQuoteSize(
    confess.message.length,
    ratio,
    selectedReplies.length
  );
  const barcodeBars = generateBarcodeBars(confess.id);
  const receiptNo = formatReceiptNumber(confess.id);

  return (
    <div
      style={{ width, height }}
      className="relative flex items-center justify-center overflow-hidden bg-subtle p-6 font-mono text-ink"
    >
      {confess.is_burn ? (
        <div className="absolute right-6 top-8 z-20">
          <BurnStamp compact={isSquare} />
        </div>
      ) : null}

      <div className="flex w-[432px] max-h-full flex-col">
        <SerratedEdge />

        <div
          className={`flex flex-col justify-between bg-surface px-6 ${
            isSquare ? 'py-4 gap-3' : 'py-6 gap-5'
          }`}
        >
          <header className="border-b border-dashed border-hairline pb-3 text-center">
            <p className="text-sm font-medium">Toko Kenangan Cleverzie</p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              XII PPLG - RPL 1 / Struk #{receiptNo}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              {formatCardDate(confess.created_at)}
            </p>
          </header>

          <div className="space-y-1.5 border-b border-dashed border-hairline pb-3 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Untuk</span>
              <span className="font-medium text-right break-words">
                {confess.to_name}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-ink-muted">Tipe</span>
              <span>
                {confess.is_burn ? 'Hangus Otomatis' : 'Arsip Permanen'}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p
              className={`whitespace-pre-wrap break-words ${RECEIPT_TEXT_SIZE[quoteSize]}`}
            >
              {confess.message}
            </p>

            {selectedReplies.length > 0 ? (
              <div className="border-t border-dashed border-hairline pt-2.5 space-y-1.5">
                <p className="text-[11px] text-ink-muted">Balasan pilihan:</p>
                {selectedReplies.map((reply, index) => (
                  <p key={reply.id} className="text-[11px] leading-snug break-words">
                    <span>{index + 1}. </span>
                    {reply.is_op ? (
                      <span className="font-medium">[Pengirim asli] </span>
                    ) : null}
                    <span>{reply.message}</span>
                  </p>
                ))}
              </div>
            ) : null}
          </div>

          <footer className="space-y-3 border-t border-dashed border-hairline pt-3">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>Total kenangan</span>
              <span>tak ternilai</span>
            </div>

            <div className="flex flex-col items-center gap-1 pt-1">
              <div
                aria-hidden="true"
                className="flex h-9 items-end justify-center gap-[2px]"
              >
                {barcodeBars.map((barWidth, index) => (
                  <span
                    key={`${receiptNo}-${index}`}
                    style={{ width: `${barWidth}px` }}
                    className="h-full bg-ink block"
                  />
                ))}
              </div>
              <span className="text-[10px] text-ink-muted tabular-nums">
                CLVZ-{receiptNo}
              </span>
            </div>
          </footer>
        </div>

        <SerratedEdge flip />
      </div>
    </div>
  );
}
