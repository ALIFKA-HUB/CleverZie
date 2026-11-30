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
    <footer className="border-t border-hairline bg-paper">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-14 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-8">
        <div className="space-y-2.5">
          <p className="font-serif italic text-3xl sm:text-4xl text-ink leading-none">
            Cleverzie &apos;27
          </p>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-muted">
            {editionLabel || 'Cleverzie, angkatan 2026/2027'}
          </p>
          <p className="text-sm text-ink-muted max-w-[46ch]">
            Buku tahunan digital, galeri kenangan, dan dinding confess XII PPLG - RPL 1.
          </p>
          {hasStandInMedia && (
            <p className="text-xs text-ink-muted/80">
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
              className="h-10 px-4 rounded-full border border-hairline bg-surface text-ink hover:border-ink/60 transition-colors inline-flex items-center gap-2 text-xs font-medium"
            >
              <InstagramLogo size={16} weight="regular" aria-hidden="true" />
              <span>Instagram</span>
              <ArrowUpRight size={13} weight="regular" aria-hidden="true" />
            </a>
          )}

          <Link
            href="/admin"
            className="h-10 px-3 inline-flex items-center text-xs font-mono uppercase tracking-[0.16em] text-ink-muted hover:text-ink transition-colors"
          >
            Pengurus
          </Link>
        </div>
      </div>
    </footer>
  );
}
