import { describe, it, expect } from 'vitest';
import {
  distributeIntoColumns,
  filterAlbumsByCategory,
  getNextLightboxIndex,
  parseGalleryCategoryParam,
  shouldShowWashiTape,
} from '@/components/gallery/gallery-helpers';
import type { Album } from '@/types/database';

describe('gallery layout & lightbox helpers', () => {
  it('distributes photos left-to-right across columns while preserving original Lightbox index', () => {
    const cols = distributeIntoColumns(['p0', 'p1', 'p2', 'p3', 'p4'], 3);
    expect(cols).toHaveLength(3);
    expect(cols[0]).toEqual([
      { item: 'p0', originalIndex: 0 },
      { item: 'p3', originalIndex: 3 },
    ]);
    expect(cols[1]).toEqual([
      { item: 'p1', originalIndex: 1 },
      { item: 'p4', originalIndex: 4 },
    ]);
    expect(cols[2]).toEqual([{ item: 'p2', originalIndex: 2 }]);
  });

  it('wraps lightbox navigation smoothly at array boundaries', () => {
    expect(getNextLightboxIndex(0, -1, 5)).toBe(4);
    expect(getNextLightboxIndex(4, 1, 5)).toBe(0);
    expect(getNextLightboxIndex(2, 1, 5)).toBe(3);
    expect(getNextLightboxIndex(0, 1, 0)).toBe(0);
  });

  it('shows decorative washi tape exclusively on aib albums', () => {
    expect(shouldShowWashiTape('aib')).toBe(true);
    expect(shouldShowWashiTape('resmi')).toBe(false);
    expect(shouldShowWashiTape('acara')).toBe(false);
    expect(shouldShowWashiTape('random')).toBe(false);
  });

  it('parses kategori query param and filters albums safely', () => {
    expect(parseGalleryCategoryParam('aib')).toBe('aib');
    expect(parseGalleryCategoryParam('invalid')).toBe('all');
    expect(parseGalleryCategoryParam(undefined)).toBe('all');

    const albums = [
      { id: '1', category: 'resmi' },
      { id: '2', category: 'aib' },
    ] as Album[];

    expect(filterAlbumsByCategory(albums, 'all')).toHaveLength(2);
    expect(filterAlbumsByCategory(albums, 'aib')).toHaveLength(1);
  });
});
