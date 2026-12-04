import type { SupabaseClient } from '@supabase/supabase-js';
import { removeStorageObjects } from '@/lib/media/storage';

const STORAGE_REFERENCE_TARGETS: ReadonlyArray<{
  table: string;
  column: string;
}> = [
  { table: 'students', column: 'formal_photo_path' },
  { table: 'students', column: 'candid_photo_path' },
  { table: 'albums', column: 'cover_photo_path' },
  { table: 'photos', column: 'storage_path' },
  { table: 'site_settings', column: 'hero_image_path' },
];

function normalizeCandidatePaths(
  candidatePaths: Array<string | null | undefined>
): string[] {
  const unique = new Set<string>();
  for (const raw of candidatePaths) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (
      trimmed.length === 0 ||
      trimmed.length > 500 ||
      trimmed.startsWith('/') ||
      trimmed.includes('..')
    ) {
      continue;
    }
    unique.add(trimmed);
  }
  return Array.from(unique);
}

async function isPathUnreferenced(
  supabase: SupabaseClient,
  path: string
): Promise<boolean> {
  try {
    const results = await Promise.all(
      STORAGE_REFERENCE_TARGETS.map(({ table, column }) =>
        supabase
          .from(table)
          .select('*', { count: 'exact', head: true })
          .eq(column, path)
      )
    );

    return results.every(
      ({ count, error }) => !error && (count ?? 0) === 0
    );
  } catch {
    return false;
  }
}

/**
 * Deletes candidate storage paths only when no database row in students,
 * albums, photos, or site_settings still references them. Never throws.
 */
export async function cleanupUnreferencedStoragePaths(
  supabase: SupabaseClient,
  candidatePaths: Array<string | null | undefined>
): Promise<string[]> {
  const validPaths = normalizeCandidatePaths(candidatePaths);
  if (validPaths.length === 0) {
    return [];
  }

  const deletable: string[] = [];
  for (const path of validPaths) {
    if (await isPathUnreferenced(supabase, path)) {
      deletable.push(path);
    }
  }

  if (deletable.length === 0) {
    return [];
  }

  try {
    await removeStorageObjects(supabase, deletable);
    return deletable;
  } catch {
    return [];
  }
}
