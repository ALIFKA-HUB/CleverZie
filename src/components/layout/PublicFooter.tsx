import Link from 'next/link';
import { ArrowUpRight, InstagramLogo } from '@phosphor-icons/react/dist/ssr';
import { normalizeSocialUrl } from '@/lib/url-safety';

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
  const safeInstagramUrl = normalizeSocialUrl(instagramUrl, 'instagram');

  return (
    <footer className="border-t border-dashed border-hairline bg-subtle/60">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-11 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-7">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-3">
            <p className="font-display font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-ink leading-none">
              Cleverzie &apos;27
            </p>
            <span className="font-hand text-xl text-accent -rotate-1 inline-block motion-reduce:transform-none">
              sampai ketemu di reuni nanti!
            </span>
          </div>
          <p className="text-sm text-ink-muted">
            {editionLabel || 'Cleverzie, angkatan 2026/2027'}
          </p>
          <p className="text-sm text-ink-muted max-w-[46ch] text-pretty">
            Scrapbook digital, galeri foto, dan mading confess XII PPLG - RPL 1.
          </p>
          {hasStandInMedia && (
            <p className="text-xs text-ink-muted">
              Slot foto stand-in siap diperbarui pengurus lewat panel admin.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          {safeInstagramUrl && (
            <a
              href={safeInstagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-quiet-zine"
            >
              <InstagramLogo size={16} weight="regular" aria-hidden="true" />
              <span>Instagram</span>
              <ArrowUpRight size={14} weight="regular" aria-hidden="true" />
            </a>
          )}

          <Link
            href="/admin"
            className="h-11 px-3 inline-flex items-center text-sm text-ink-muted hover:text-ink underline decoration-dashed decoration-hairline underline-offset-4 transition-colors whitespace-nowrap"
          >
            Pengurus
          </Link>
        </div>
      </div>
    </footer>
  );
}
