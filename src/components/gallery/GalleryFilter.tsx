'use client';

import { useMemo, useState } from 'react';
import { Images } from '@phosphor-icons/react';
import type { Album } from '@/types/database';
import {
  filterAlbumsByCategory,
  GALLERY_FILTER_TABS,
  type GalleryFilterKey,
} from '@/components/gallery/gallery-helpers';
import { AlbumCard } from '@/components/gallery/AlbumCard';

interface GalleryFilterProps {
  albums: Album[];
  initialCategory?: GalleryFilterKey;
}

export function GalleryFilter({
  albums,
  initialCategory = 'all',
}: GalleryFilterProps) {
  const [activeCategory, setActiveCategory] =
    useState<GalleryFilterKey>(initialCategory);

  const filteredAlbums = useMemo(
    () => filterAlbumsByCategory(albums, activeCategory),
    [albums, activeCategory]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-hairline">
        <div
          role="group"
          aria-label="Filter kategori album"
          className="flex flex-wrap items-center gap-2"
        >
          {GALLERY_FILTER_TABS.map((tab) => {
            const active = activeCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveCategory(tab.key)}
                aria-pressed={active}
                className={`h-11 px-4 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-surface text-ink border-hairline hover:border-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-sm text-ink-muted">
          <span className="font-mono tabular-nums text-ink font-medium">
            {filteredAlbums.length}
          </span>{' '}
          album
        </p>
      </div>

      {filteredAlbums.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredAlbums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-hairline rounded-sm p-8 text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-lg bg-subtle border border-hairline flex items-center justify-center text-ink-muted">
            <Images size={22} weight="regular" aria-hidden="true" />
          </div>
          <p className="font-serif text-xl text-ink">
            {albums.length === 0
              ? 'Belum ada album yang diunggah'
              : 'Belum ada album di kategori ini'}
          </p>
          <p className="text-sm text-ink-muted">
            {albums.length === 0
              ? 'Pengurus kelas bisa membuat album dan mengunggah foto lewat panel admin.'
              : 'Pilih tab kategori lain atau tampilkan semua album.'}
          </p>
        </div>
      )}
    </div>
  );
}
