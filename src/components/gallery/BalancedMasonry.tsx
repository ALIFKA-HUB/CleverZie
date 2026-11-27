'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Images } from '@phosphor-icons/react';
import type { AlbumCategory, Photo } from '@/types/database';
import {
  distributeIntoColumns,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';
import { LightboxModal } from '@/components/gallery/LightboxModal';

interface BalancedMasonryProps {
  photos: Photo[];
  category: AlbumCategory;
  albumTitle: string;
}

interface PhotoFrameProps {
  photo: Photo;
  originalIndex: number;
  hasWashiTape: boolean;
  albumTitle: string;
  onOpen: (index: number) => void;
}

function PhotoFrame({
  photo,
  originalIndex,
  hasWashiTape,
  albumTitle,
  onOpen,
}: PhotoFrameProps) {
  return (
    <figure className="relative bg-surface p-2.5 border border-hairline rounded-sm shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)]">
      {hasWashiTape && (
        <svg
          aria-hidden="true"
          viewBox="0 0 88 22"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-20 -rotate-2 motion-reduce:transform-none z-10"
        >
          <polygon
            points="3,2 85,0 87,20 1,22"
            fill="var(--tape-tint)"
            stroke="var(--color-hairline)"
            strokeWidth="1"
          />
        </svg>
      )}

      <button
        type="button"
        onClick={() => onOpen(originalIndex)}
        aria-label={
          photo.caption
            ? `Perbesar foto: ${photo.caption}`
            : `Perbesar foto ${originalIndex + 1}`
        }
        className="group block w-full overflow-hidden rounded-sm bg-subtle border border-hairline"
      >
        <Image
          src={photo.image_url}
          alt={photo.caption || `Foto ${originalIndex + 1} album ${albumTitle}`}
          width={photo.width ?? 1200}
          height={photo.height ?? 900}
          sizes="(min-width: 1024px) 30vw, 46vw"
          className="w-full h-auto object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transform-none"
        />
      </button>

      {photo.caption && (
        <figcaption className="mt-2.5 px-0.5 text-sm text-ink-muted leading-snug">
          {photo.caption}
        </figcaption>
      )}
    </figure>
  );
}

export function BalancedMasonry({
  photos,
  category,
  albumTitle,
}: BalancedMasonryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const hasWashiTape = shouldShowWashiTape(category);

  const twoCols = useMemo(() => distributeIntoColumns(photos, 2), [photos]);
  const threeCols = useMemo(() => distributeIntoColumns(photos, 3), [photos]);

  if (photos.length === 0) {
    return (
      <div className="bg-surface border border-hairline rounded-sm p-8 text-center space-y-2">
        <div className="mx-auto h-11 w-11 rounded-lg bg-subtle border border-hairline flex items-center justify-center text-ink-muted">
          <Images size={22} weight="regular" aria-hidden="true" />
        </div>
        <p className="font-serif text-xl text-ink">
          Belum ada foto di album ini
        </p>
        <p className="text-sm text-ink-muted">
          Foto yang diunggah oleh pengurus akan otomatis tersusun di sini.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:hidden items-start">
        {twoCols.map((column, colIdx) => (
          <div key={colIdx} className="space-y-4 sm:space-y-5">
            {column.map(({ item, originalIndex }) => (
              <PhotoFrame
                key={item.id}
                photo={item}
                originalIndex={originalIndex}
                hasWashiTape={hasWashiTape}
                albumTitle={albumTitle}
                onOpen={setActiveIndex}
              />
            ))}
          </div>
        ))}
      </div>

      <div className="hidden lg:grid lg:grid-cols-3 gap-6 items-start">
        {threeCols.map((column, colIdx) => (
          <div key={colIdx} className="space-y-6">
            {column.map(({ item, originalIndex }) => (
              <PhotoFrame
                key={item.id}
                photo={item}
                originalIndex={originalIndex}
                hasWashiTape={hasWashiTape}
                albumTitle={albumTitle}
                onOpen={setActiveIndex}
              />
            ))}
          </div>
        ))}
      </div>

      <LightboxModal
        photos={photos}
        activeIndex={activeIndex}
        albumTitle={albumTitle}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={setActiveIndex}
      />
    </>
  );
}
