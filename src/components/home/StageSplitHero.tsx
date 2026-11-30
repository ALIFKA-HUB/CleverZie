import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Camera } from '@phosphor-icons/react/dist/ssr';
import type { SiteSettings } from '@/types/database';

export interface HeroCollagePhoto {
  url: string;
  caption: string;
}

interface StageSplitHeroProps {
  settings: SiteSettings;
  studentCount?: number;
  albumCount?: number;
  collagePhotos?: HeroCollagePhoto[];
}

export function StageSplitHero({
  settings,
  studentCount,
  albumCount,
  collagePhotos = [],
}: StageSplitHeroProps) {
  const hasCounts =
    typeof studentCount === 'number' && typeof albumCount === 'number';
  const topMini = collagePhotos[0] ?? null;
  const bottomMini = collagePhotos[1] ?? null;

  return (
    <section className="pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-hand text-2xl text-accent -rotate-2 inline-block motion-reduce:transform-none">
                buku kenangan kita
              </span>
              <span
                aria-hidden="true"
                className="h-1 w-1 rounded-full bg-hairline"
              />
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                {settings.edition_label}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.75rem] leading-[0.95] tracking-[-0.02em] text-ink text-balance">
                {settings.class_name}
              </h1>
              <svg
                aria-hidden="true"
                viewBox="0 0 220 14"
                className="w-44 sm:w-56 h-3.5 text-accent/80"
                fill="none"
              >
                <path
                  d="M2 9.5C38 3.5 76 12.5 112 6.5C148 1.5 184 10.5 218 5.5"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-[44ch] text-pretty">
              {settings.tagline}
            </p>

            {hasCounts && (
              <div className="relative inline-flex flex-wrap items-center gap-4 bg-[var(--sticky-yellow)] border border-[#E5D488] px-4 py-2.5 rounded-[2px] -rotate-1 motion-reduce:transform-none polaroid-shadow">
                <span
                  aria-hidden="true"
                  className="washi-tape pointer-events-none absolute -top-2.5 left-6 h-4 w-14 -rotate-3"
                />
                <span className="font-hand text-xl text-ink">
                  {studentCount} siswa · {albumCount} album · 1 ruang cerita
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/siswa"
                className="h-11 px-6 rounded-sm border border-ink bg-ink text-surface shadow-[3px_3px_0_#C9412A] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0_#C9412A] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow] inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
              >
                <span>Jelajahi Siswa</span>
                <ArrowRight size={17} weight="regular" aria-hidden="true" />
              </Link>

              <Link
                href="/confess"
                className="h-11 inline-flex items-center font-hand text-2xl text-ink hover:text-accent underline decoration-dashed decoration-ink/40 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
              >
                Buka Confess
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 relative px-2 sm:px-6 lg:px-4 py-4">
            <div
              aria-hidden="true"
              className="hidden sm:block absolute inset-x-8 inset-y-6 rounded-[2px] border border-hairline bg-subtle/85 rotate-[1.8deg] motion-reduce:transform-none"
            />

            <figure className="relative z-10 bg-surface p-3 pb-10 sm:p-4 sm:pb-12 border border-hairline rounded-[2px] -rotate-[1deg] motion-reduce:transform-none polaroid-shadow">
              <span
                aria-hidden="true"
                className="washi-tape pointer-events-none absolute -top-3.5 -left-3 z-20 h-7 w-24 -rotate-[22deg]"
              />
              <span
                aria-hidden="true"
                className="washi-tape washi-tape-blue pointer-events-none absolute -top-3 -right-2 z-20 h-7 w-20 rotate-[18deg]"
              />

              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[1px] bg-subtle border border-hairline/70">
                {settings.hero_image_url ? (
                  <Image
                    src={settings.hero_image_url}
                    alt={`Foto angkatan ${settings.class_name}`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="h-12 w-12 rounded-full bg-surface border border-dashed border-hairline flex items-center justify-center text-ink-muted">
                      <Camera size={22} weight="regular" aria-hidden="true" />
                    </div>
                    <div className="space-y-1 max-w-[34ch]">
                      <p className="font-serif text-xl text-ink">
                        Slot foto angkatan
                      </p>
                      <p className="text-sm text-ink-muted">
                        Foto utama kelas belum diunggah. Pengurus bisa menambahkannya kapan saja lewat panel admin.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <span className="font-hand text-2xl sm:text-[1.7rem] leading-none text-ink">
                  {settings.hero_image_url
                    ? `Foto bareng ${settings.class_name}`
                    : `Bingkai utama ${settings.class_name}`}
                </span>
                <span className="px-2.5 py-0.5 rounded-sm border border-dashed border-accent/70 font-mono text-[11px] uppercase tracking-[0.14em] text-accent rotate-[-3deg] motion-reduce:transform-none">
                  Edisi &apos;27
                </span>
              </figcaption>
            </figure>

            {topMini && (
              <div
                aria-hidden="true"
                className="hidden md:block absolute -top-5 -right-2 z-20 w-36 bg-surface p-2 pb-5 border border-hairline rounded-[2px] rotate-[5.5deg] polaroid-shadow"
              >
                <span className="washi-tape pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-12 -rotate-3" />
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
                  <Image
                    src={topMini.url}
                    alt=""
                    fill
                    sizes="144px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-1.5 font-hand text-sm text-ink-muted text-center truncate">
                  {topMini.caption}
                </p>
              </div>
            )}

            {bottomMini && (
              <div
                aria-hidden="true"
                className="hidden md:block absolute -bottom-7 -left-3 z-20 w-40 bg-surface p-2 pb-5 border border-hairline rounded-[2px] -rotate-[4.5deg] polaroid-shadow"
              >
                <span className="washi-tape washi-tape-blue pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-14 rotate-2" />
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
                  <Image
                    src={bottomMini.url}
                    alt=""
                    fill
                    sizes="160px"
                    className="object-cover"
                  />
                </div>
                <p className="mt-1.5 font-hand text-sm text-ink-muted text-center truncate">
                  {bottomMini.caption}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
