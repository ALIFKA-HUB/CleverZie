import Link from 'next/link';
import { InstagramLogo } from '@phosphor-icons/react/dist/ssr';

interface PublicFooterProps {
  editionLabel: string;
  instagramUrl?: string | null;
  hasStandInMedia?: boolean;
}

function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function PublicFooter({
  editionLabel,
  instagramUrl,
  hasStandInMedia = false,
}: PublicFooterProps) {
  const safeInstagramUrl = getSafeExternalUrl(instagramUrl);

  return (
    <footer className="border-t-2 border-ink/80 bg-paper">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="space-y-1.5">
          <p className="font-serif text-lg text-ink">
            {editionLabel || 'Cleverzie, angkatan 2026/2027'}
          </p>
          <p className="text-sm text-ink-muted">
            Arsip buku tahunan, galeri momen, dan ruang confess XII PPLG - RPL 1.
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
              className="h-11 px-3 rounded-lg border border-hairline bg-surface text-ink hover:border-ink transition-colors inline-flex items-center gap-2"
            >
              <InstagramLogo size={18} weight="regular" aria-hidden="true" />
              <span>Instagram</span>
            </a>
          )}

          <Link
            href="/admin"
            className="h-11 px-3 inline-flex items-center text-ink-muted hover:text-ink underline decoration-hairline underline-offset-4 transition-colors"
          >
            Pengurus
          </Link>
        </div>
      </div>
    </footer>
  );
}
