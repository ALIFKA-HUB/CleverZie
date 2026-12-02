import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import {
  PaperImprint,
  type PaperImprintMotif,
} from '@/components/scrapbook/PaperImprint';
import {
  TornScrap,
  type TornScrapPaper,
} from '@/components/scrapbook/TornScrap';

export type PageHeaderMotif = 'siswa' | 'galeri' | 'confess';

const HEADER_MOTIF_CONFIG: Record<
  PageHeaderMotif,
  { scrapPaper: TornScrapPaper; imprint: PaperImprintMotif }
> = {
  siswa: { scrapPaper: 'mint', imprint: 'header-siswa' },
  galeri: { scrapPaper: 'kraft', imprint: 'header-galeri' },
  confess: { scrapPaper: 'yellow', imprint: 'header-confess' },
};

interface ScrapbookPageHeaderProps {
  title: string;
  description?: string;
  note?: string;
  motif?: PageHeaderMotif;
  backLink?: {
    href: string;
    label: string;
  };
  meta?: ReactNode;
  submeta?: ReactNode;
}

export function ScrapbookPageHeader({
  title,
  description,
  note,
  motif,
  backLink,
  meta,
  submeta,
}: ScrapbookPageHeaderProps) {
  const motifConfig = motif ? HEADER_MOTIF_CONFIG[motif] : null;

  return (
    <header className="relative overflow-x-clip space-y-4 pb-6 border-b border-dashed border-hairline">
      {motifConfig && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none torn-scrap-shadow"
          >
            <TornScrap
              variant="strip"
              paper={motifConfig.scrapPaper}
              className="hidden sm:block absolute top-0 right-1 h-9 w-36 rotate-2"
            />
          </div>
          <PaperImprint
            motif={motifConfig.imprint}
            className="absolute top-1 right-2"
          />
        </>
      )}

      {backLink && (
        <Link
          href={backLink.href}
          className="relative z-10 h-10 inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>{backLink.label}</span>
        </Link>
      )}

      <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-[62ch] min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="display-head font-bold text-4xl sm:text-5xl tracking-[-0.03em] leading-[1.02] text-ink">
              {title}
            </h1>
            {note && (
              <span className="font-hand text-2xl text-accent -rotate-1 inline-block motion-reduce:transform-none">
                {note}
              </span>
            )}
          </div>

          {submeta && (
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              {submeta}
            </div>
          )}

          {description && (
            <p className="text-base sm:text-lg text-ink-muted leading-relaxed text-pretty">
              {description}
            </p>
          )}
        </div>

        {meta && (
          <div className="text-sm text-ink-muted shrink-0">{meta}</div>
        )}
      </div>
    </header>
  );
}
