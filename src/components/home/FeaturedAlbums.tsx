import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Images, Sparkle } from '@phosphor-icons/react/dist/ssr';
import type { Album, AlbumCategory } from '@/types/database';

interface FeaturedAlbumsProps {
  albums: Album[];
}

const CATEGORY_LABELS: Record<AlbumCategory, string> = {
  resmi: 'Resmi',
  acara: 'Acara',
  random: 'Random',
  aib: 'Arsip Aib',
};

export function FeaturedAlbums({ albums }: FeaturedAlbumsProps) {
  const leadAlbum = albums[0] ?? null;
  const sideAlbums = albums.slice(1, 4);

  return (
    <section className="border-t border-hairline bg-paper py-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl text-ink">
              Sorotan Galeri
            </h2>
            <p className="text-base text-ink-muted max-w-[54ch]">
              Album kegiatan resmi, momen kelas acak, sampai arsip foto paling jujur di satu tempat.
            </p>
          </div>

          <Link
            href="/galeri"
            className="h-11 px-4 rounded-lg border border-hairline bg-surface text-ink hover:border-ink transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
          >
            <span>Lihat semua album</span>
            <ArrowRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            {leadAlbum ? (
              <Link
                href={`/galeri/${leadAlbum.slug}`}
                className="group block bg-surface p-3 pb-5 border border-hairline rounded-sm shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)] hover:border-ink/40 transition-colors"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm bg-subtle border border-hairline">
                  {leadAlbum.cover_photo_url ? (
                    <Image
                      src={leadAlbum.cover_photo_url}
                      alt={`Sampul album ${leadAlbum.title}`}
                      fill
                      sizes="(min-width: 1024px) 56vw, 100vw"
                      className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transform-none"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted">
                      <Images size={28} weight="regular" aria-hidden="true" />
                      <span className="text-sm">Sampul album belum tersedia</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 px-1">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-ink-muted">
                      {CATEGORY_LABELS[leadAlbum.category]}
                    </p>
                    <h3 className="font-serif text-2xl text-ink group-hover:text-accent transition-colors">
                      {leadAlbum.title}
                    </h3>
                  </div>

                  <span className="font-mono tabular-nums text-sm text-ink-muted">
                    {leadAlbum.photo_count ?? 0} foto
                  </span>
                </div>
              </Link>
            ) : (
              <div className="bg-surface p-8 border border-hairline rounded-sm flex flex-col items-start justify-center gap-3 min-h-[280px]">
                <Images size={28} weight="regular" className="text-ink-muted" aria-hidden="true" />
                <h3 className="font-serif text-2xl text-ink">
                  Belum ada album terpublikasi
                </h3>
                <p className="text-sm text-ink-muted max-w-[46ch]">
                  Begitu pengurus mengunggah foto kegiatan di dashboard admin, album terbaru akan tampil otomatis di sini.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-5">
            {sideAlbums.length > 0 && (
              <div className="bg-surface border border-hairline rounded-sm divide-y divide-hairline">
                {sideAlbums.map((album) => (
                  <Link
                    key={album.id}
                    href={`/galeri/${album.slug}`}
                    className="flex items-center justify-between gap-4 p-4 hover:bg-subtle/50 transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs text-ink-muted">
                        {CATEGORY_LABELS[album.category]}
                      </p>
                      <p className="font-serif text-lg text-ink truncate">
                        {album.title}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
                      {album.photo_count ?? 0} foto
                    </span>
                  </Link>
                ))}
              </div>
            )}

            <div className="relative bg-surface border border-hairline rounded-sm p-6 pt-7 shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)]">
              <div
                aria-hidden="true"
                className="absolute -top-3 left-8 h-6 w-24 -rotate-2 motion-reduce:transform-none bg-[var(--tape-tint)] border border-hairline/70"
              />
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-accent">
                  <Sparkle size={16} weight="regular" aria-hidden="true" />
                  <span>Koleksi paling dicari</span>
                </div>
                <h3 className="font-serif text-2xl text-ink">Arsip Aib</h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Kumpulan momen spontan, tidur di bangku belakang, dan ekspresi tanpa persiapan selama tiga tahun sekelas.
                </p>
                <div className="pt-1">
                  <Link
                    href="/galeri?kategori=aib"
                    className="h-11 px-5 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover transition-colors inline-flex items-center gap-2 text-sm font-medium"
                  >
                    <span>Buka Arsip Aib</span>
                    <ArrowRight size={16} weight="regular" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
