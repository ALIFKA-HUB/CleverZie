import {
  AlbumManager,
  type AlbumWithPhotos,
} from '@/components/admin/AlbumManager';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Album, Photo } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function AdminGalleryPage() {
  let albumsWithPhotos: AlbumWithPhotos[] = [];

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const [{ data: albumsData }, { data: photosData }] = await Promise.all([
      supabase
        .from('albums')
        .select('*')
        .order('event_date', { ascending: false }),
      supabase
        .from('photos')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    const albums = (albumsData as Album[] | null) ?? [];
    const photos = (photosData as Photo[] | null) ?? [];
    const photosByAlbum = new Map<string, Photo[]>();

    for (const photo of photos) {
      const bucket = photosByAlbum.get(photo.album_id) ?? [];
      bucket.push(photo);
      photosByAlbum.set(photo.album_id, bucket);
    }

    albumsWithPhotos = albums.map((album) => ({
      ...album,
      photos: photosByAlbum.get(album.id) ?? [],
    }));
  }

  return <AlbumManager albums={albumsWithPhotos} />;
}
