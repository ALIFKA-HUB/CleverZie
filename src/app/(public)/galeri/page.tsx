import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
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
      <ScrapbookPageHeader
        title="Galeri & Album"
        description="Arsip dokumentasi resmi, acara sekolah, momen acak, dan kumpulan foto aib sekelas."
        note="arsip foto tiga tahun"
        motif="galeri"
      />

      <GalleryFilter albums={albums} initialCategory={initialCategory} />
    </section>
  );
}
