export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024;

export type StorageScope = 'site' | 'students' | 'albums';

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validates that an uploaded image matches allowed MIME types and stays under 20 MB.
 */
export function validateImageFile(file: {
  type: string;
  size: number;
}): ImageValidationResult {
  const allowed = ALLOWED_IMAGE_MIME_TYPES as readonly string[];
  if (!allowed.includes(file.type)) {
    return {
      valid: false,
      error: 'Format gambar harus JPEG, PNG, atau WebP.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'File gambar kosong.',
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Ukuran gambar maksimal 20 MB.',
    };
  }

  return { valid: true };
}

function sanitizeSegment(value: string, fallback: string): string {
  const cleaned = value
    .trim()
    .replace(/\.webp$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return cleaned || fallback;
}

/**
 * Builds a deterministic .webp path inside the class-media bucket.
 */
export function buildStoragePath(
  scope: StorageScope,
  ownerId: string,
  slot: string
): string {
  const cleanOwner = sanitizeSegment(ownerId, 'item');
  const cleanSlot = sanitizeSegment(slot, 'photo');
  return `${scope}/${cleanOwner}/${cleanSlot}.webp`;
}

/**
 * Converts an album title into a clean URL-safe lowercase slug.
 */
export function slugifyAlbumTitle(title: string): string {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'album';
}

/**
 * Formats byte count into a compact human-readable KB/MB string.
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(0)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}
