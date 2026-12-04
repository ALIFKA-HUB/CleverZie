'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { slugifyAlbumTitle } from '@/lib/media/media-helpers';
import { cleanupUnreferencedStoragePaths } from '@/lib/media/server-cleanup';
import { requireAdminUser } from '@/lib/security/require-admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { albumInputSchema, type AlbumInput } from '@/lib/validations/schemas';
import type { Album, Photo } from '@/types/database';

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const albumIdSchema = z.string().regex(uuidRegex, 'ID album tidak valid.');
const photoIdSchema = z.string().regex(uuidRegex, 'ID foto tidak valid.');

const optionalMediaString = z
  .string()
  .trim()
  .max(500, 'Path media maksimal 500 karakter.')
  .optional()
  .nullable()
  .transform((value) => (value ? value : null));

const albumActionSchema = albumInputSchema.extend({
  cover_photo_url: optionalMediaString,
  cover_photo_path: optionalMediaString,
});

const addPhotoRecordSchema = z.object({
  album_id: z.string().regex(uuidRegex, 'ID album tidak valid.'),
  image_url: z.string().trim().min(1, 'URL foto wajib diisi.').max(500),
  storage_path: z.string().trim().min(1, 'Path storage wajib diisi.').max(500),
  caption: z
    .string()
    .trim()
    .max(300, 'Caption maksimal 300 karakter.')
    .optional()
    .nullable()
    .transform((value) => (value ? value : null)),
  width: z.number().int().positive().optional().nullable(),
  height: z.number().int().positive().optional().nullable(),
});

export interface AlbumActionInput extends AlbumInput {
  cover_photo_url?: string | null;
  cover_photo_path?: string | null;
}

export interface AddPhotoRecordInput {
  album_id: string;
  image_url: string;
  storage_path: string;
  caption?: string | null;
  width?: number | null;
  height?: number | null;
}

export type AlbumActionResult<T = Album> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function revalidateGalleryRoutes(slugs: Array<string | null | undefined> = []): void {
  revalidatePath('/');
  revalidatePath('/galeri');
  revalidatePath('/admin/galeri');
  for (const slug of slugs) {
    if (slug) {
      revalidatePath(`/galeri/${slug}`);
    }
  }
}

/**
 * Creates a new gallery album after admin verification.
 */
export async function createAlbum(
  payload: AlbumActionInput
): Promise<AlbumActionResult<Album>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = albumActionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data album tidak valid.',
    };
  }

  const resolvedSlug = parsed.data.slug
    ? slugifyAlbumTitle(parsed.data.slug)
    : slugifyAlbumTitle(parsed.data.title);

  const supabase = await createServerSupabaseClient();
  const buildAlbumInsert = (slug: string) => ({
    title: parsed.data.title,
    slug,
    category: parsed.data.category,
    event_date: parsed.data.event_date,
    description: parsed.data.description,
    cover_photo_url: parsed.data.cover_photo_url,
    cover_photo_path: parsed.data.cover_photo_path,
  });

  let { data, error } = await supabase
    .from('albums')
    .insert(buildAlbumInsert(resolvedSlug))
    .select('*')
    .single();

  if (error?.code === '23505') {
    const suffix = Date.now().toString(36).slice(-4);
    const retryResult = await supabase
      .from('albums')
      .insert(buildAlbumInsert(`${resolvedSlug}-${suffix}`))
      .select('*')
      .single();
    data = retryResult.data;
    error = retryResult.error;
  }

  if (error || !data) {
    if (error?.code === '23505') {
      return {
        ok: false,
        error: 'Slug album sudah digunakan, silakan ubah judul atau slug.',
      };
    }
    return {
      ok: false,
      error: error?.message ?? 'Gagal membuat album baru.',
    };
  }

  revalidateGalleryRoutes([data.slug]);
  return { ok: true, data: data as Album };
}

/**
 * Updates an existing gallery album and cleans up any replaced cover photo in class-media.
 */
export async function updateAlbum(
  id: string,
  payload: AlbumActionInput
): Promise<AlbumActionResult<Album>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = albumIdSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID album tidak valid.' };
  }

  const parsed = albumActionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data album tidak valid.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('albums')
    .select('id, slug, cover_photo_path')
    .eq('id', idParsed.data)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: 'Album tidak ditemukan.' };
  }

  const resolvedSlug = parsed.data.slug
    ? slugifyAlbumTitle(parsed.data.slug)
    : existing.slug;

  const { data: updated, error: updateError } = await supabase
    .from('albums')
    .update({
      title: parsed.data.title,
      slug: resolvedSlug,
      category: parsed.data.category,
      event_date: parsed.data.event_date,
      description: parsed.data.description,
      cover_photo_url: parsed.data.cover_photo_url,
      cover_photo_path: parsed.data.cover_photo_path,
    })
    .eq('id', idParsed.data)
    .select('*')
    .single();

  if (updateError || !updated) {
    if (updateError?.code === '23505') {
      return {
        ok: false,
        error: 'Slug album sudah digunakan album lain.',
      };
    }
    return {
      ok: false,
      error: updateError?.message ?? 'Gagal memperbarui album.',
    };
  }

  if (
    existing.cover_photo_path &&
    existing.cover_photo_path !== parsed.data.cover_photo_path
  ) {
    await cleanupUnreferencedStoragePaths(supabase, [existing.cover_photo_path]);
  }

  revalidateGalleryRoutes([existing.slug, updated.slug]);
  return { ok: true, data: updated as Album };
}

/**
 * Deletes an album, cascades photo records, and cleans up all associated .webp objects in class-media.
 */
export async function deleteAlbum(id: string): Promise<AlbumActionResult<void>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = albumIdSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID album tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('albums')
    .select('id, slug, cover_photo_path')
    .eq('id', idParsed.data)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: 'Album tidak ditemukan.' };
  }

  const { data: albumPhotos, error: photosError } = await supabase
    .from('photos')
    .select('storage_path')
    .eq('album_id', idParsed.data);

  if (photosError) {
    return { ok: false, error: 'Gagal membaca daftar foto album.' };
  }

  const { error: deleteError } = await supabase
    .from('albums')
    .delete()
    .eq('id', idParsed.data);

  if (deleteError) {
    return { ok: false, error: 'Gagal menghapus album.' };
  }

  const pathsToRemove = [
    existing.cover_photo_path,
    ...((albumPhotos as Array<{ storage_path: string }> | null) ?? []).map(
      (photo) => photo.storage_path
    ),
  ];
  await cleanupUnreferencedStoragePaths(supabase, pathsToRemove);

  revalidateGalleryRoutes([existing.slug]);
  return { ok: true };
}

/**
 * Records an uploaded .webp photo inside an album after admin verification.
 */
export async function addPhotoRecord(
  payload: AddPhotoRecordInput
): Promise<AlbumActionResult<Photo>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = addPhotoRecordSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Metadata foto tidak valid.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: photo, error } = await supabase
    .from('photos')
    .insert({
      album_id: parsed.data.album_id,
      image_url: parsed.data.image_url,
      storage_path: parsed.data.storage_path,
      caption: parsed.data.caption,
      width: parsed.data.width ?? null,
      height: parsed.data.height ?? null,
    })
    .select('*')
    .single();

  if (error || !photo) {
    return {
      ok: false,
      error: error?.message ?? 'Gagal menyimpan data foto ke database.',
    };
  }

  const { data: album } = await supabase
    .from('albums')
    .select('slug')
    .eq('id', parsed.data.album_id)
    .maybeSingle();

  revalidateGalleryRoutes([album?.slug]);
  return { ok: true, data: photo as Photo };
}

/**
 * Deletes a photo record and cleans up its .webp object from bucket class-media.
 */
export async function deletePhotoRecord(
  id: string
): Promise<AlbumActionResult<void>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = photoIdSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID foto tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('photos')
    .select('id, album_id, storage_path')
    .eq('id', idParsed.data)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: 'Foto tidak ditemukan.' };
  }

  const { error: deleteError } = await supabase
    .from('photos')
    .delete()
    .eq('id', idParsed.data);

  if (deleteError) {
    return { ok: false, error: 'Gagal menghapus foto.' };
  }

  await cleanupUnreferencedStoragePaths(supabase, [existing.storage_path]);

  const { data: album } = await supabase
    .from('albums')
    .select('slug')
    .eq('id', existing.album_id)
    .maybeSingle();

  revalidateGalleryRoutes([album?.slug]);
  return { ok: true };
}
