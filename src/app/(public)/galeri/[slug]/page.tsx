import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from '@phosphor-icons/react/dist/ssr';
import { BalancedMasonry } from '@/components/gallery/BalancedMasonry';
import {
  ALBUM_CATEGORY_LABELS,
  formatAlbumDate,
} from '@/components/gallery/gallery-helpers';
import { getAlbumWithPhotosBySlug } from '@/lib/public-data';

interface AlbumDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function AlbumDetailPage({ params }: AlbumDetailPageProps) {
  const { slug } = await params;
  const result = await getAlbumWithPhotosBySlug(slug);

  if (!result) {
    notFound();
  }

  const { album, photos } = result;

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 space-y-8">
      <div className="space-y-5 pb-6 border-b border-hairline">
        <Link
          href="/galeri"
          className="h-11 inline-flex items-center gap-2 text-sm font-medium text-ink-muted hover:text-ink transition-colors"
        >
          <ArrowLeft size={16} weight="regular" aria-hidden="true" />
          <span>Kembali ke Galeri</span>
        </Link>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-[65ch]">
            <div className="flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <span>{ALBUM_CATEGORY_LABELS[album.category]}</span>
              <span>{formatAlbumDate(album.event_date)}</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl tracking-tight text-ink">
              {album.title}
            </h1>
            {album.description && (
              <p className="text-base text-ink-muted leading-relaxed">
                {album.description}
              </p>
            )}
          </div>

          <p className="text-sm text-ink-muted shrink-0">
            <span className="font-mono tabular-nums text-ink font-medium">
              {photos.length}
            </span>{' '}
            foto
          </p>
        </div>
      </div>

      <BalancedMasonry
        photos={photos}
        category={album.category}
        albumTitle={album.title}
      />
    </section>
  );
}
