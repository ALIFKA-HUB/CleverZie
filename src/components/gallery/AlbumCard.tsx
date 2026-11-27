'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Images } from '@phosphor-icons/react';
import type { Album } from '@/types/database';
import {
  ALBUM_CATEGORY_LABELS,
  formatAlbumDate,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';

interface AlbumCardProps {
  album: Album;
}

export function AlbumCard({ album }: AlbumCardProps) {
  const hasWashiTape = shouldShowWashiTape(album.category);

  return (
    <div className="relative pt-2">
      <div
        aria-hidden="true"
        className="absolute inset-x-2 top-3 bottom-1 bg-subtle border border-hairline rounded-sm rotate-1 motion-reduce:transform-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-1 top-2.5 bottom-0.5 bg-paper border border-hairline rounded-sm -rotate-1 motion-reduce:transform-none"
      />

      <Link
        href={`/galeri/${album.slug}`}
        className="group relative block bg-surface p-3 pb-4 border border-hairline rounded-sm shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)] hover:border-ink/40 transition-colors"
      >
        {hasWashiTape && (
          <svg
            aria-hidden="true"
            viewBox="0 0 96 24"
            className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-24 -rotate-2 motion-reduce:transform-none z-10"
          >
            <polygon
              points="4,2 92,0 95,22 1,24"
              fill="var(--tape-tint)"
              stroke="var(--color-hairline)"
              strokeWidth="1"
            />
          </svg>
        )}

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-subtle border border-hairline">
          {album.cover_photo_url ? (
            <Image
              src={album.cover_photo_url}
              alt={`Sampul album ${album.title}`}
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02] motion-reduce:transform-none"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-4 text-center text-ink-muted">
              <Images size={28} weight="regular" aria-hidden="true" />
              <span className="text-xs">Sampul album</span>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1.5 px-0.5">
          <div className="flex items-center justify-between gap-3 text-xs text-ink-muted">
            <span>{ALBUM_CATEGORY_LABELS[album.category]}</span>
            <span>{formatAlbumDate(album.event_date)}</span>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-serif text-xl text-ink group-hover:text-accent transition-colors truncate">
              {album.title}
            </h2>
            <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
              {album.photo_count ?? 0} foto
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
