import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Images, Sparkle } from '@phosphor-icons/react/dist/ssr';
import type { Album } from '@/types/database';
import {
  ALBUM_CATEGORY_LABELS as CATEGORY_LABELS,
  formatAlbumDate,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';

interface FeaturedAlbumsProps {
  albums: Album[];
}

export function FeaturedAlbums({ albums }: FeaturedAlbumsProps) {
  const leadAlbum = albums[0] ?? null;
  const sideAlbums = albums.slice(1, 4);

  return (
    <section className="border-y border-dashed border-hairline bg-subtle/65 py-16 sm:py-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-hand text-2xl text-accent rotate-1 inline-block motion-reduce:transform-none">
              tempelan album &amp; kenangan
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
              Album Kenangan Kelas
            </h2>
            <p className="text-sm sm:text-base text-ink-muted max-w-[54ch]">
              Dari dokumentasi resmi kelas, pameran proyek, jeda sore hujan, sampai koleksi candid paling jujur.
            </p>
          </div>

          <Link
            href="/galeri"
            className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent underline decoration-dashed decoration-ink/40 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
          >
            <span>Lihat semua album</span>
            <ArrowRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>

        {leadAlbum ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-9 items-start">
            <div className="lg:col-span-7 relative pt-3">
              <div
                aria-hidden="true"
                className="absolute inset-x-3 top-4 bottom-1 bg-paper border border-hairline rounded-[2px] rotate-[1.4deg] motion-reduce:transform-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-1.5 top-3.5 bottom-0.5 bg-surface/90 border border-hairline rounded-[2px] -rotate-[1.1deg] motion-reduce:transform-none"
              />

              <Link
                href={`/galeri/${leadAlbum.slug}`}
                className="group relative block bg-surface p-3.5 pb-6 sm:p-4 sm:pb-7 border border-hairline rounded-[2px] polaroid-shadow hover:border-ink/40 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="washi-tape pointer-events-none absolute -top-3.5 left-8 z-10 h-6 w-24 -rotate-3"
                />

                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1px] bg-subtle border border-hairline/70">
                  {leadAlbum.cover_photo_url ? (
                    <Image
                      src={leadAlbum.cover_photo_url}
                      alt={`Sampul album ${leadAlbum.title}`}
                      fill
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted">
                      <Images size={28} weight="regular" aria-hidden="true" />
                      <span className="text-sm">Sampul album belum tersedia</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 px-1 flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.12em] text-ink-muted">
                      <span className="px-2 py-0.5 rounded-[2px] bg-subtle text-ink">
                        {CATEGORY_LABELS[leadAlbum.category]}
                      </span>
                      <span>{formatAlbumDate(leadAlbum.event_date)}</span>
                    </div>
                    <h3 className="font-serif text-2xl sm:text-3xl text-ink group-hover:text-accent transition-colors leading-tight">
                      {leadAlbum.title}
                    </h3>
                    {leadAlbum.description && (
                      <p className="text-sm text-ink-muted line-clamp-2 max-w-[52ch]">
                        {leadAlbum.description}
                      </p>
                    )}
                  </div>

                  <span className="font-hand text-2xl text-accent shrink-0">
                    {leadAlbum.photo_count ?? 0} foto
                  </span>
                </div>
              </Link>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              {sideAlbums.map((album, idx) => {
                const hasTape = shouldShowWashiTape(album.category);
                const tiltClass =
                  idx % 2 === 0
                    ? 'rotate-[0.7deg] hover:rotate-0'
                    : '-rotate-[0.8deg] hover:rotate-0';

                return (
                  <Link
                    key={album.id}
                    href={`/galeri/${album.slug}`}
                    className={`group relative grid grid-cols-12 gap-3.5 items-center rounded-[2px] border border-hairline bg-surface p-3 polaroid-shadow transition-transform duration-300 motion-reduce:transform-none ${tiltClass}`}
                  >
                    {hasTape && (
                      <span
                        aria-hidden="true"
                        className="washi-tape pointer-events-none absolute -top-2.5 right-6 z-10 h-4 w-14 rotate-2"
                      />
                    )}

                    <div className="relative col-span-5 aspect-[4/3] overflow-hidden rounded-[1px] bg-subtle border border-hairline/70">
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
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                        <span>{CATEGORY_LABELS[album.category]}</span>
                        <span className="tabular-nums shrink-0">
                          {album.photo_count ?? 0} foto
                        </span>
                      </div>
                      <h3 className="font-serif text-xl text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2">
                        {album.title}
                      </h3>
                      <p className="font-hand text-base text-ink-muted">
                        {formatAlbumDate(album.event_date)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-surface p-8 border border-hairline rounded-[2px] polaroid-shadow flex flex-col items-start justify-center gap-3 min-h-[240px]">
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

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[2px] border border-[#E5D488] bg-[var(--sticky-yellow)] px-5 sm:px-7 py-5 -rotate-[0.4deg] motion-reduce:transform-none polaroid-shadow">
          <span
            aria-hidden="true"
            className="washi-tape washi-tape-blue pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-20 -rotate-2"
          />

          <div className="flex items-start sm:items-center gap-3.5">
            <Sparkle
              size={20}
              weight="fill"
              className="text-accent shrink-0 mt-1 sm:mt-0"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="font-hand text-2xl sm:text-3xl leading-none text-ink">
                  Arsip Aib: koleksi paling dicari sekelas!
                </p>
                <span className="px-2 py-0.5 rounded-[2px] border border-dashed border-accent/70 font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                  Rahasia Kelas
                </span>
              </div>
              <p className="text-sm text-ink-muted">
                Momen ketiduran di lab, ekspresi tanpa aba-aba, dan foto spontan jam kosong.
              </p>
            </div>
          </div>

          <Link
            href="/galeri?kategori=aib"
            className="h-10 px-5 rounded-sm border border-ink bg-surface text-ink shadow-[2px_2px_0_#1D1A17] hover:bg-paper hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#1D1A17] transition-[background-color,transform,box-shadow] inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap shrink-0"
          >
            <span>Buka Arsip Aib</span>
            <ArrowRight size={15} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
