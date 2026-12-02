import { notFound } from 'next/navigation';
import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
import { GalleryMadingBoard } from '@/components/gallery/GalleryMadingBoard';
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
      <ScrapbookPageHeader
        title={album.title}
        description={album.description ?? undefined}
        backLink={{ href: '/galeri', label: 'Kembali ke Galeri' }}
        submeta={
          <>
            <span>{ALBUM_CATEGORY_LABELS[album.category]}</span>
            <span>{formatAlbumDate(album.event_date)}</span>
          </>
        }
        meta={
          <p>
            <span className="tabular-nums text-ink font-medium">
              {photos.length}
            </span>{' '}
            foto
          </p>
        }
      />

      <GalleryMadingBoard
        albumSlug={album.slug}
        photos={photos}
        category={album.category}
        albumTitle={album.title}
      />
    </section>
  );
}
