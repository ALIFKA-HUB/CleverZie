import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
import { GalleryMadingBoard } from '@/components/gallery/GalleryMadingBoard';
import { parseGalleryCategoryParam } from '@/components/gallery/gallery-helpers';
import { getGalleryMadingPhotos } from '@/lib/public-data';

interface GalleryPageProps {
  searchParams: Promise<{ kategori?: string | string[] }>;
}

export default async function GalleryPage({ searchParams }: GalleryPageProps) {
  const resolvedParams = await searchParams;
  const initialCategory = parseGalleryCategoryParam(resolvedParams.kategori);
  const photos = await getGalleryMadingPhotos();

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 space-y-8">
      <ScrapbookPageHeader
        title="Mading Galeri"
        description="Kumpulan dokumentasi resmi, acara sekolah, momen acak, dan foto aib sekelas yang dijepit di papan mading."
        note="geser & susun sesukamu"
        motif="galeri"
      />

      <GalleryMadingBoard photos={photos} initialCategory={initialCategory} />
    </section>
  );
}
