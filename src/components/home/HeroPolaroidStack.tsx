'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowsClockwise, Camera } from '@phosphor-icons/react';
import { PhotoCorners, TornScrap } from '@/components/scrapbook/TornScrap';

export interface HeroCollagePhoto {
  url: string;
  caption: string;
}

interface HeroPolaroidStackProps {
  className: string;
  editionLabel: string;
  heroImageUrl: string | null;
  collagePhotos: HeroCollagePhoto[];
}

export function HeroPolaroidStack({
  className,
  editionLabel,
  heroImageUrl,
  collagePhotos,
}: HeroPolaroidStackProps) {
  const slides: HeroCollagePhoto[] = heroImageUrl
    ? [
        { url: heroImageUrl, caption: `Foto bareng ${className}` },
        ...collagePhotos.filter((p) => p.url !== heroImageUrl).slice(0, 2),
      ]
    : collagePhotos.slice(0, 3);

  const [activeIndex, setActiveIndex] = useState(0);
  const current = slides[activeIndex] ?? null;
  const peekPhotos = slides
    .map((item, idx) => ({ item, idx }))
    .filter(({ idx }) => idx !== activeIndex);

  const handleCycle = () => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <div className="relative px-2 sm:px-6 lg:px-6 py-4">
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none torn-scrap-shadow"
      >
        <TornScrap
          variant="card"
          paper="kraft"
          className="hidden sm:block absolute inset-x-1 inset-y-0 rotate-[2.8deg]"
        />
        <TornScrap
          variant="strip"
          paper="lined"
          className="hidden sm:block absolute -bottom-3 right-3 h-20 w-56 -rotate-[3.2deg]"
        />
      </div>

      <figure className="relative z-10 polaroid-print p-3 pb-7 sm:p-4 sm:pb-9 rounded-sm -rotate-[1deg] motion-reduce:transform-none">
        <PhotoCorners corners="diagonal" />
        <span
          aria-hidden="true"
          className="washi-tape pointer-events-none absolute -top-3.5 left-6 z-20 h-6 w-24 -rotate-[14deg]"
        />
        <span
          aria-hidden="true"
          className="washi-tape-alt pointer-events-none absolute -top-3 right-6 z-20 h-6 w-20 rotate-[12deg]"
        />

        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[2px] bg-subtle">
          {current ? (
            <Image
              key={current.url}
              src={current.url}
              alt={
                activeIndex === 0 && heroImageUrl
                  ? `Foto angkatan ${className}`
                  : current.caption
              }
              fill
              priority={activeIndex === 0}
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="h-12 w-12 rounded-full bg-surface border border-dashed border-hairline flex items-center justify-center text-ink-muted">
                <Camera size={22} weight="regular" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-[34ch]">
                <p className="font-display font-semibold text-xl text-ink">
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
          <div className="min-w-0">
            <span className="block font-hand text-2xl sm:text-[1.75rem] leading-tight text-ink truncate">
              {current ? current.caption : `Bingkai utama ${className}`}
            </span>
            <span className="block text-xs text-ink-muted mt-0.5">
              {editionLabel}
            </span>
          </div>

          {slides.length > 1 && (
            <button
              type="button"
              onClick={handleCycle}
              aria-label="Tukar foto utama di tumpukan polaroid"
              className="btn-quiet-zine !min-h-[38px] !px-3 !text-xs shrink-0"
            >
              <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
              <span>
                Tukar foto ({activeIndex + 1}/{slides.length})
              </span>
            </button>
          )}
        </figcaption>
      </figure>

      {peekPhotos[0] && (
        <button
          type="button"
          onClick={() => setActiveIndex(peekPhotos[0].idx)}
          aria-label={`Tampilkan foto ${peekPhotos[0].item.caption}`}
          className="hidden md:block absolute -top-5 -right-2 z-20 w-36 polaroid-print p-2 pb-4 rounded-sm rotate-[5deg] hover:rotate-[2deg] hover:-translate-y-1 transition-transform duration-200 motion-reduce:transform-none text-left cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="washi-tape pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-12 -rotate-3"
          />
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
            <Image
              src={peekPhotos[0].item.url}
              alt=""
              fill
              sizes="144px"
              className="object-cover"
            />
          </div>
          <span className="mt-1.5 block font-hand text-sm text-ink-muted text-center truncate">
            {peekPhotos[0].item.caption}
          </span>
        </button>
      )}

      {peekPhotos[1] && (
        <button
          type="button"
          onClick={() => setActiveIndex(peekPhotos[1].idx)}
          aria-label={`Tampilkan foto ${peekPhotos[1].item.caption}`}
          className="hidden md:block absolute bottom-24 -left-7 z-20 w-36 polaroid-print p-2 pb-3.5 rounded-sm -rotate-[5deg] hover:-rotate-[2deg] hover:-translate-y-1 transition-transform duration-200 motion-reduce:transform-none text-left cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="washi-tape-alt pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-4 w-14 rotate-2"
          />
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-subtle">
            <Image
              src={peekPhotos[1].item.url}
              alt=""
              fill
              sizes="160px"
              className="object-cover"
            />
          </div>
          <span className="mt-1.5 block font-hand text-sm text-ink-muted text-center truncate">
            {peekPhotos[1].item.caption}
          </span>
        </button>
      )}
    </div>
  );
}
