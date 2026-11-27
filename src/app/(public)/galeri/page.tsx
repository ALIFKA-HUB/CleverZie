import { GalleryFilter } from '@/components/gallery/GalleryFilter';
import { parseGalleryCategoryParam } from '@/components/gallery/gallery-helpers';
import { getAlbums } from '@/lib/public-data';

interface GalleryPageProps {
  searchParams: Promise<{ kategori?: string | string[] }>;
}

export default async function GalleryPage({ searchParams }: GalleryPageProps) {
  const resolvedParams = await searchParams;
  const initialCategory = parseGalleryCategoryParam(resolvedParams.kategori);
  const albums = await getAlbums();

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 space-y-8">
      <header className="space-y-2 max-w-[60ch]">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          Galeri &amp; Album
        </h1>
        <p className="text-base sm:text-lg text-ink-muted">
          Arsip dokumentasi resmi, acara sekolah, momen acak, dan kumpulan foto aib sekelas.
        </p>
      </header>

      <GalleryFilter albums={albums} initialCategory={initialCategory} />
    </section>
  );
}
