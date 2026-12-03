import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type {
  Album,
  CommitteeMember,
  Photo,
  PublicConfess,
  SiteSettings,
  Student,
  StudentSocialLinks,
} from '@/types/database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  class_name: 'XII PPLG - RPL 1',
  edition_label: 'Cleverzie, edisi 2026/2027',
  tagline:
    'Tiga tahun satu ruangan, ratusan foto aib, dan satu arsip buat dibuka lagi nanti.',
  homeroom_teacher: 'Wali Kelas (isi lewat Admin)',
  hero_image_url: null,
  hero_image_path: null,
  instagram_url: null,
  core_committee_json: [
    { role: 'Ketua Kelas', name: 'Isi lewat Admin' },
    { role: 'Wakil Ketua', name: 'Isi lewat Admin' },
    { role: 'Sekretaris', name: 'Isi lewat Admin' },
    { role: 'Bendahara', name: 'Isi lewat Admin' },
  ],
  is_confess_open: true,
  updated_at: '2026-11-27T00:00:00.000Z',
};

function normalizeCommittee(raw: unknown): CommitteeMember[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is CommitteeMember =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as CommitteeMember).role === 'string' &&
      typeof (item as CommitteeMember).name === 'string'
  );
}

export function normalizeSiteSettings(raw: Partial<SiteSettings> | null): SiteSettings {
  if (!raw) return DEFAULT_SITE_SETTINGS;
  return {
    id: raw.id ?? DEFAULT_SITE_SETTINGS.id,
    class_name: raw.class_name || DEFAULT_SITE_SETTINGS.class_name,
    edition_label: raw.edition_label || DEFAULT_SITE_SETTINGS.edition_label,
    tagline: raw.tagline || DEFAULT_SITE_SETTINGS.tagline,
    homeroom_teacher:
      raw.homeroom_teacher || DEFAULT_SITE_SETTINGS.homeroom_teacher,
    hero_image_url: raw.hero_image_url ?? null,
    hero_image_path: raw.hero_image_path ?? null,
    instagram_url: raw.instagram_url ?? null,
    core_committee_json: normalizeCommittee(raw.core_committee_json),
    is_confess_open: raw.is_confess_open ?? true,
    updated_at: raw.updated_at || DEFAULT_SITE_SETTINGS.updated_at,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_SITE_SETTINGS;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_SITE_SETTINGS;
    }

    return normalizeSiteSettings(data as Partial<SiteSettings>);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export type HomeStudentPreview = Pick<
  Student,
  | 'id'
  | 'absent_number'
  | 'full_name'
  | 'nickname'
  | 'role_title'
  | 'quote'
  | 'formal_photo_url'
  | 'candid_photo_url'
>;

export interface HomePageData {
  settings: SiteSettings;
  studentCount: number;
  students: HomeStudentPreview[];
  albumCount: number;
  albums: Album[];
  recentConfesses: PublicConfess[];
  burnCount: number;
}

type AlbumRow = Album & { photos?: Array<{ count: number }> | null };

function mapAlbumWithCount(album: AlbumRow): Album {
  const countValue = Array.isArray(album.photos)
    ? album.photos[0]?.count
    : undefined;
  return {
    id: album.id,
    slug: album.slug,
    title: album.title,
    category: album.category,
    event_date: album.event_date,
    description: album.description,
    cover_photo_url: album.cover_photo_url,
    cover_photo_path: album.cover_photo_path,
    created_at: album.created_at,
    updated_at: album.updated_at,
    photo_count: typeof countValue === 'number' ? countValue : 0,
  };
}

export async function getHomePageData(): Promise<HomePageData> {
  if (!isSupabaseConfigured()) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      studentCount: 0,
      students: [],
      albumCount: 0,
      albums: [],
      recentConfesses: [],
      burnCount: 0,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();

    const [
      settingsRes,
      studentsRes,
      albumCountRes,
      albumsRes,
      confessesRes,
      burnCountRes,
    ] = await Promise.all([
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      supabase
        .from('students')
        .select(
          'id, absent_number, full_name, nickname, role_title, quote, formal_photo_url, candid_photo_url'
        )
        .order('absent_number', { ascending: true }),
      supabase.from('albums').select('*', { count: 'exact', head: true }),
      supabase
        .from('albums')
        .select('*, photos(count)')
        .order('event_date', { ascending: false })
        .limit(4),
      supabase
        .from('public_confesses')
        .select(
          'id, to_name, message, is_burn, expires_at, created_at, reply_count'
        )
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('public_confesses')
        .select('*', { count: 'exact', head: true })
        .eq('is_burn', true),
    ]);

    const settings = normalizeSiteSettings(
      (settingsRes.data as Partial<SiteSettings> | null) ?? null
    );

    const students: HomeStudentPreview[] =
      (studentsRes.data as HomeStudentPreview[] | null) ?? [];

    const albums: Album[] = ((albumsRes.data as AlbumRow[] | null) ?? []).map(
      mapAlbumWithCount
    );

    return {
      settings,
      studentCount: students.length,
      students,
      albumCount: albumCountRes.count ?? 0,
      albums,
      recentConfesses: (confessesRes.data as PublicConfess[] | null) ?? [],
      burnCount: burnCountRes.count ?? 0,
    };
  } catch {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      studentCount: 0,
      students: [],
      albumCount: 0,
      albums: [],
      recentConfesses: [],
      burnCount: 0,
    };
  }
}

export async function getStudents(): Promise<Student[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('absent_number', { ascending: true });

    if (error || !data) {
      return [];
    }

    return (data as Student[]).map((student) => ({
      ...student,
      social_links_json:
        student.social_links_json &&
        typeof student.social_links_json === 'object'
          ? (student.social_links_json as StudentSocialLinks)
          : {},
    }));
  } catch {
    return [];
  }
}

export async function getAlbums(): Promise<Album[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from('albums')
      .select('*, photos(count)')
      .order('event_date', { ascending: false });

    if (error || !data) {
      return [];
    }

    return (data as AlbumRow[]).map(mapAlbumWithCount);
  } catch {
    return [];
  }
}

export async function getAlbumWithPhotosBySlug(
  slug: string
): Promise<{ album: Album; photos: Photo[] } | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createServerSupabaseClient();
    const { data: albumData, error: albumError } = await supabase
      .from('albums')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (albumError || !albumData) {
      return null;
    }

    const album = albumData as Album;
    const { data: photosData } = await supabase
      .from('photos')
      .select('*')
      .eq('album_id', album.id)
      .order('created_at', { ascending: true });

    const photos = (photosData as Photo[] | null) ?? [];
    return {
      album: { ...album, photo_count: photos.length },
      photos,
    };
  } catch {
    return null;
  }
}

export interface GalleryMadingPhoto extends Photo {
  album_title: string;
  album_category: Album['category'];
}

export async function getGalleryMadingPhotos(): Promise<GalleryMadingPhoto[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createServerSupabaseClient();
    const [{ data: albumsData, error: albumsError }, { data: photosData, error: photosError }] =
      await Promise.all([
        supabase
          .from('albums')
          .select('id, title, category, event_date')
          .order('event_date', { ascending: false }),
        supabase
          .from('photos')
          .select('*')
          .order('created_at', { ascending: true }),
      ]);

    if (albumsError || photosError || !albumsData || !photosData) {
      return [];
    }

    const albumMap = new Map(
      (albumsData as Array<Pick<Album, 'id' | 'title' | 'category'>>).map(
        (album) => [album.id, album]
      )
    );

    const joined: GalleryMadingPhoto[] = [];
    for (const photo of photosData as Photo[]) {
      const album = albumMap.get(photo.album_id);
      if (!album) continue;
      joined.push({
        ...photo,
        album_title: album.title,
        album_category: album.category,
      });
    }

    return joined;
  } catch {
    return [];
  }
}
