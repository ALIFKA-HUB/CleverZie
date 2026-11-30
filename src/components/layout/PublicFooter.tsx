import Link from 'next/link';
import { ArrowUpRight, InstagramLogo } from '@phosphor-icons/react/dist/ssr';
import { getSafeExternalUrl } from '@/lib/url-safety';

interface PublicFooterProps {
  editionLabel: string;
  instagramUrl?: string | null;
  hasStandInMedia?: boolean;
}

export function PublicFooter({
  editionLabel,
  instagramUrl,
  hasStandInMedia = false,
}: PublicFooterProps) {
  const safeInstagramUrl = getSafeExternalUrl(instagramUrl);

  return (
    <footer className="border-t border-dashed border-hairline bg-subtle/55">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-11 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-7">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="font-serif italic text-3xl text-ink leading-none">
              Cleverzie &apos;27
            </p>
            <span className="font-hand text-xl text-accent -rotate-1 inline-block">
              sampai ketemu di reuni nanti!
            </span>
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">
            {editionLabel || 'Cleverzie, angkatan 2026/2027'}
          </p>
          <p className="text-sm text-ink-muted max-w-[46ch]">
            Scrapbook digital, galeri foto, dan mading confess XII PPLG - RPL 1.
          </p>
          {hasStandInMedia && (
            <p className="text-xs text-ink-muted">
              Slot foto stand-in siap diperbarui pengurus lewat panel admin.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {safeInstagramUrl && (
            <a
              href={safeInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 px-4 rounded-sm border border-ink bg-surface text-ink shadow-[2px_2px_0_#1D1A17] hover:bg-[var(--sticky-yellow)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#1D1A17] transition-[background-color,transform,box-shadow] inline-flex items-center gap-2 text-xs font-medium"
            >
              <InstagramLogo size={16} weight="regular" aria-hidden="true" />
              <span>Instagram</span>
              <ArrowUpRight size={13} weight="regular" aria-hidden="true" />
            </a>
          )}

          <Link
            href="/admin"
            className="h-10 px-3 inline-flex items-center font-mono text-xs uppercase tracking-[0.14em] text-ink-muted hover:text-ink underline decoration-dashed decoration-hairline underline-offset-4 transition-colors"
          >
            Pengurus
          </Link>
        </div>
      </div>
    </footer>
  );
}
