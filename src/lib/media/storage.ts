import type { SupabaseClient } from '@supabase/supabase-js';

export const CLASS_MEDIA_BUCKET = 'class-media';

export interface UploadedMediaResult {
  storagePath: string;
  publicUrl: string;
}

/**
 * Uploads a compressed WebP blob to the class-media Supabase Storage bucket
 * and returns its storage path and public URL.
 */
export async function uploadMediaBlob(
  supabase: SupabaseClient,
  storagePath: string,
  blob: Blob
): Promise<UploadedMediaResult> {
  const { error } = await supabase.storage
    .from(CLASS_MEDIA_BUCKET)
    .upload(storagePath, blob, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: true,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto ke storage: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(CLASS_MEDIA_BUCKET)
    .getPublicUrl(storagePath);

  return {
    storagePath,
    publicUrl: data.publicUrl,
  };
}

/**
 * Deletes unique non-empty storage object paths from the class-media bucket.
 */
export async function removeStorageObjects(
  supabase: SupabaseClient,
  paths: Array<string | null | undefined>
): Promise<void> {
  const validPaths = Array.from(
    new Set(
      paths
        .map((item) => item?.trim() ?? '')
        .filter((item) => item.length > 0)
    )
  );

  if (validPaths.length === 0) {
    return;
  }

  const { error } = await supabase.storage
    .from(CLASS_MEDIA_BUCKET)
    .remove(validPaths);

  if (error) {
    throw new Error(`Gagal menghapus file lama dari storage: ${error.message}`);
  }
}
