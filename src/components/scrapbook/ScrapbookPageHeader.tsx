import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';

interface ScrapbookPageHeaderProps {
  title: string;
  description?: string;
  note?: string;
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
  backLink,
  meta,
  submeta,
}: ScrapbookPageHeaderProps) {
  return (
    <header className="space-y-4 pb-6 border-b border-dashed border-hairline">
      {backLink && (
        <Link
          href={backLink.href}
          className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>{backLink.label}</span>
        </Link>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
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
