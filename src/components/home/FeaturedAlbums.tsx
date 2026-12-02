import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Images, Sparkle } from '@phosphor-icons/react/dist/ssr';
import type { Album } from '@/types/database';
import {
  ALBUM_CATEGORY_LABELS as CATEGORY_LABELS,
  formatAlbumDate,
} from '@/components/gallery/gallery-helpers';
import { TornPaperEdge } from '@/components/scrapbook/TornPaperEdge';
import { PhotoCorners, TornScrap } from '@/components/scrapbook/TornScrap';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';

interface FeaturedAlbumsProps {
  albums: Album[];
}

export function FeaturedAlbums({ albums }: FeaturedAlbumsProps) {
  const leadAlbum = albums[0] ?? null;
  const sideAlbums = albums.slice(1, 4);

  return (
    <section>
      <div className="torn-edge-wrap">
        <TornPaperEdge position="top" fillClass="kraft-sheet" />
      </div>
      <div className="relative overflow-x-clip kraft-sheet py-16 sm:py-24">
        <PaperImprint motif="gallery-film-floppy" />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
              Album Kenangan Kelas
            </h2>
            <p className="text-base text-ink-muted max-w-[54ch] text-pretty">
              Dari dokumentasi resmi, pameran proyek, jeda sore hujan, sampai koleksi candid paling jujur.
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
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] gap-8 lg:gap-10 items-start">
            <div className="relative pt-3 min-w-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none torn-scrap-shadow"
              >
                <TornScrap
                  variant="card"
                  paper="paper"
                  className="absolute -inset-x-3 top-0 -bottom-2 rotate-[2.2deg]"
                />
                <TornScrap
                  variant="card"
                  paper="lined"
                  className="absolute inset-x-0 top-2 -bottom-3 -rotate-[1.8deg]"
                />
              </div>

              <Link
                href={`/galeri/${leadAlbum.slug}`}
                className="group relative block polaroid-print p-3.5 pb-6 sm:p-4 sm:pb-7 rounded-sm transition-transform duration-200 hover:-translate-y-1 motion-reduce:transform-none"
              >
                <PhotoCorners corners="diagonal" />
                <span
                  aria-hidden="true"
                  className="washi-tape pointer-events-none absolute -top-3.5 left-8 z-10 h-6 w-24 -rotate-3"
                />

                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] bg-subtle">
                  {leadAlbum.cover_photo_url ? (
                    <Image
                      src={leadAlbum.cover_photo_url}
                      alt={`Sampul album ${leadAlbum.title}`}
                      fill
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted">
                      <Images size={28} weight="regular" aria-hidden="true" />
                      <span className="text-sm">Sampul album belum tersedia</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 px-1 flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <h3 className="display-head font-semibold text-2xl sm:text-3xl text-ink group-hover:text-accent transition-colors leading-tight">
                      {leadAlbum.title}
                    </h3>
                    <p className="text-sm text-ink-muted">
                      {CATEGORY_LABELS[leadAlbum.category]}, {formatAlbumDate(leadAlbum.event_date)}
                    </p>
                    {leadAlbum.description && (
                      <p className="text-sm text-ink-muted line-clamp-2 max-w-[52ch]">
                        {leadAlbum.description}
                      </p>
                    )}
                  </div>

                  <span className="font-hand text-2xl text-accent tabular-nums shrink-0">
                    {leadAlbum.photo_count ?? 0} foto
                  </span>
                </div>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 min-w-0">
              {sideAlbums.map((album, idx) => {
                const sideTapes = [
                  'washi-tape -rotate-2',
                  'washi-tape-alt rotate-2',
                  'washi-tape-mint -rotate-1',
                ] as const;
                const tapeClass = sideTapes[idx % sideTapes.length];
                const tiltClass =
                  idx % 2 === 0
                    ? 'rotate-[1.1deg] hover:rotate-0'
                    : '-rotate-[1.1deg] hover:rotate-0';

                return (
                  <div key={album.id} className="relative">
                    {idx === 1 && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none torn-scrap-shadow"
                      >
                        <TornScrap
                          variant="corner"
                          paper="yellow"
                          className="hidden sm:block absolute -bottom-2.5 -right-2.5 h-14 w-24 rotate-3"
                        />
                      </div>
                    )}
                    <Link
                      href={`/galeri/${album.slug}`}
                      className={`group relative z-10 grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 items-center rounded-sm polaroid-print p-3 pt-4 transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transform-none ${tiltClass}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`${tapeClass} pointer-events-none absolute -top-2.5 right-6 z-10 h-4 w-16`}
                      />

                      <div className="relative aspect-[4/3] overflow-hidden rounded-[2px] bg-subtle">
                        {album.cover_photo_url ? (
                          <Image
                            src={album.cover_photo_url}
                            alt={`Sampul album ${album.title}`}
                            fill
                            sizes="(min-width: 1024px) 180px, 40vw"
                            className="object-cover"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center text-ink-muted">
                            <Images size={20} weight="regular" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1 pr-1">
                        <h3 className="display-head font-semibold text-lg sm:text-xl text-ink group-hover:text-accent transition-colors leading-snug line-clamp-2">
                          {album.title}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {CATEGORY_LABELS[album.category]}, {album.photo_count ?? 0} foto
                        </p>
                        <p className="font-hand text-lg text-ink-muted leading-none">
                          {formatAlbumDate(album.event_date)}
                        </p>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="polaroid-print p-8 rounded-sm flex flex-col items-start justify-center gap-3 min-h-[220px]">
            <Images
              size={28}
              weight="regular"
              className="text-ink-muted"
              aria-hidden="true"
            />
            <h3 className="display-head font-semibold text-2xl text-ink">
              Belum ada album terpublikasi
            </h3>
            <p className="text-sm text-ink-muted max-w-[46ch]">
              Begitu pengurus mengunggah foto kegiatan di dashboard admin, album terbaru akan tampil otomatis di sini.
            </p>
          </div>
        )}

        <div className="relative torn-scrap-shadow">
          <TornScrap
            variant="strip"
            paper="paper"
            className="hidden sm:block absolute -inset-x-2 -bottom-2.5 h-10 rotate-[0.9deg]"
          />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-dashed sticky-yellow ticket-stub-edge px-7 sm:px-9 py-5 -rotate-[0.6deg] motion-reduce:transform-none">
            <span
              aria-hidden="true"
              className="washi-tape-alt pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-20 -rotate-2"
            />

            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <Sparkle
                size={20}
                weight="fill"
                className="text-accent shrink-0 mt-1 sm:mt-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5 min-w-0">
                <p className="font-hand text-2xl sm:text-3xl leading-tight text-ink">
                  Arsip Aib: koleksi paling dicari sekelas
                </p>
                <p className="text-sm text-ink-muted">
                  Momen ketiduran di lab, ekspresi tanpa aba-aba, dan foto spontan jam kosong.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 sm:border-l-2 sm:border-dashed sm:border-ink/25 sm:pl-6 shrink-0">
              <span
                aria-hidden="true"
                className="hidden lg:block font-hand text-lg text-ink-muted -rotate-6"
              >
                No. 027
              </span>
              <Link
                href="/galeri?kategori=aib"
                className="btn-quiet-zine shrink-0"
              >
                <span>Buka Arsip Aib</span>
                <ArrowRight size={15} weight="regular" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
        </div>
      </div>
      <div className="torn-edge-wrap">
        <TornPaperEdge position="bottom" fillClass="kraft-sheet" />
      </div>
    </section>
  );
}
