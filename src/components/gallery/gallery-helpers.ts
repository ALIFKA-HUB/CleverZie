import type { Album, AlbumCategory } from '@/types/database';

export const ALBUM_CATEGORY_LABELS: Record<AlbumCategory, string> = {
  resmi: 'Resmi',
  acara: 'Acara',
  random: 'Random',
  aib: 'Arsip Aib',
};

export type GalleryFilterKey = 'all' | AlbumCategory;

export const GALLERY_FILTER_TABS: Array<{
  key: GalleryFilterKey;
  label: string;
}> = [
  { key: 'all', label: 'Semua' },
  { key: 'resmi', label: 'Resmi' },
  { key: 'acara', label: 'Acara' },
  { key: 'random', label: 'Random' },
  { key: 'aib', label: 'Arsip Aib' },
];

export function distributeIntoColumns<T>(
  items: T[],
  columnCount: number
): Array<Array<{ item: T; originalIndex: number }>> {
  const cols = Math.max(1, Math.floor(columnCount));
  const result: Array<Array<{ item: T; originalIndex: number }>> = Array.from(
    { length: cols },
    () => []
  );

  items.forEach((item, originalIndex) => {
    result[originalIndex % cols].push({ item, originalIndex });
  });

  return result;
}

export function getNextLightboxIndex(
  current: number,
  delta: 1 | -1,
  total: number
): number {
  if (total <= 0) return 0;
  return (((current + delta) % total) + total) % total;
}

export function shouldShowWashiTape(category: AlbumCategory): boolean {
  return category === 'aib';
}

export function filterAlbumsByCategory(
  albums: Album[],
  category: GalleryFilterKey
): Album[] {
  if (category === 'all') return albums;
  return albums.filter((album) => album.category === category);
}

export function parseGalleryCategoryParam(
  value?: string | string[] | null
): GalleryFilterKey {
  const single = Array.isArray(value) ? value[0] : value;
  if (
    single === 'resmi' ||
    single === 'acara' ||
    single === 'random' ||
    single === 'aib'
  ) {
    return single;
  }
  return 'all';
}

export function formatAlbumDate(eventDate: string): string {
  const parsed = new Date(`${eventDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return eventDate;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}
