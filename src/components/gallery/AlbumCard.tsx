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
        className="group relative block polaroid-print p-3 pb-4 rounded-sm transition-transform duration-200 hover:-translate-y-1 motion-reduce:transform-none"
      >
        {hasWashiTape && (
          <span
            aria-hidden="true"
            className="washi-tape pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-5 w-20 -rotate-2 motion-reduce:transform-none z-10"
          />
        )}

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-subtle">
          {album.cover_photo_url ? (
            <Image
              src={album.cover_photo_url}
              alt={`Sampul album ${album.title}`}
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
              className="object-cover"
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
            <span className="tabular-nums text-xs text-ink-muted shrink-0">
              {album.photo_count ?? 0} foto
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}
