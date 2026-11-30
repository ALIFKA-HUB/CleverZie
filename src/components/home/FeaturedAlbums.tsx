import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Images, Sparkle } from '@phosphor-icons/react/dist/ssr';
import type { Album } from '@/types/database';
import {
  ALBUM_CATEGORY_LABELS as CATEGORY_LABELS,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';

interface FeaturedAlbumsProps {
  albums: Album[];
}

export function FeaturedAlbums({ albums }: FeaturedAlbumsProps) {
  const leadAlbum = albums[0] ?? null;
  const sideAlbums = albums.slice(1, 4);

  return (
    <section className="border-t border-hairline/70 bg-paper py-16 sm:py-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
              02 / Rekam Jejak
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
              Momen di Luar Jadwal
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[54ch]">
              Dari dokumentasi resmi kelas, pameran proyek, jeda sore hujan, sampai koleksi candid paling jujur.
            </p>
          </div>

          <Link
            href="/galeri"
            className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent transition-colors whitespace-nowrap"
          >
            <span>Lihat semua album</span>
            <ArrowRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>

        {leadAlbum ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
            <Link
              href={`/galeri/${leadAlbum.slug}`}
              className="lg:col-span-7 group relative overflow-hidden rounded-lg border border-hairline bg-surface flex flex-col justify-end min-h-[360px] sm:min-h-[460px]"
            >
              {leadAlbum.cover_photo_url ? (
                <>
                  <Image
                    src={leadAlbum.cover_photo_url}
                    alt={`Sampul album ${leadAlbum.title}`}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
                  />
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-muted bg-subtle">
                  <Images size={28} weight="regular" aria-hidden="true" />
                  <span className="text-sm">Sampul album belum tersedia</span>
                </div>
              )}

              <div className="relative z-10 p-6 sm:p-8 space-y-2">
                <div className="flex items-center justify-between gap-3 font-mono text-xs uppercase tracking-[0.16em] text-ink/80">
                  <span>{CATEGORY_LABELS[leadAlbum.category]}</span>
                  <span className="tabular-nums">
                    {leadAlbum.photo_count ?? 0} foto
                  </span>
                </div>
                <h3 className="font-serif text-3xl sm:text-4xl text-ink group-hover:text-accent transition-colors leading-tight">
                  {leadAlbum.title}
                </h3>
                {leadAlbum.description && (
                  <p className="text-sm text-ink/75 line-clamp-2 max-w-[52ch]">
                    {leadAlbum.description}
                  </p>
                )}
              </div>
            </Link>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              {sideAlbums.map((album) => {
                const hasTape = shouldShowWashiTape(album.category);
                return (
                  <Link
                    key={album.id}
                    href={`/galeri/${album.slug}`}
                    className="group relative grid grid-cols-12 gap-4 items-center rounded-lg border border-hairline bg-surface/80 p-3 hover:border-ink/40 transition-colors"
                  >
                    <div className="relative col-span-5 aspect-[4/3] overflow-hidden rounded-sm bg-subtle border border-hairline/70">
                      {hasTape && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 z-10 h-3.5 w-12 -rotate-2 bg-[var(--tape-tint)] border border-ink/15"
                        />
                      )}
                      {album.cover_photo_url ? (
                        <Image
                          src={album.cover_photo_url}
                          alt={`Sampul album ${album.title}`}
                          fill
                          sizes="(min-width: 1024px) 180px, 40vw"
                          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transform-none"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-ink-muted">
                          <Images size={20} weight="regular" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="col-span-7 min-w-0 space-y-1 pr-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                        <span>{CATEGORY_LABELS[album.category]}</span>
                        <span className="tabular-nums shrink-0">
                          {album.photo_count ?? 0} foto
                        </span>
                      </div>
                      <h3 className="font-serif text-xl sm:text-2xl text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2">
                        {album.title}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-surface p-8 border border-hairline rounded-lg flex flex-col items-start justify-center gap-3 min-h-[240px]">
            <Images
              size={28}
              weight="regular"
              className="text-ink-muted"
              aria-hidden="true"
            />
            <h3 className="font-serif text-2xl text-ink">
              Belum ada album terpublikasi
            </h3>
            <p className="text-sm text-ink-muted max-w-[46ch]">
              Begitu pengurus mengunggah foto kegiatan di dashboard admin, album terbaru akan tampil otomatis di sini.
            </p>
          </div>
        )}

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-hairline bg-surface/60 px-5 sm:px-7 py-5">
          <div className="flex items-start sm:items-center gap-3.5">
            <Sparkle
              size={20}
              weight="regular"
              className="text-accent shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <p className="font-serif text-xl sm:text-2xl text-ink leading-tight">
                Arsip Aib: koleksi paling dicari sekelas
              </p>
              <p className="text-sm text-ink-muted">
                Momen ketiduran di lab, ekspresi tanpa aba-aba, dan foto spontan jam kosong.
              </p>
            </div>
          </div>

          <Link
            href="/galeri?kategori=aib"
            className="h-10 px-5 rounded-full border border-hairline bg-paper text-ink hover:border-accent hover:text-accent transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            <span>Buka Arsip Aib</span>
            <ArrowRight size={15} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
