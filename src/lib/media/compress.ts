import imageCompression from 'browser-image-compression';
import { validateImageFile } from './media-helpers';

export interface CompressedWebPResult {
  blob: Blob;
  width: number;
  height: number;
}

async function readImageDimensions(
  blob: Blob
): Promise<{ width: number; height: number }> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(blob);
    try {
      return { width: bitmap.width, height: bitmap.height };
    } finally {
      bitmap.close();
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = () => {
      const dims = {
        width: img.naturalWidth || 1,
        height: img.naturalHeight || 1,
      };
      URL.revokeObjectURL(objectUrl);
      resolve(dims);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca dimensi gambar hasil kompresi.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses an image file on the client to .webp (max 1600px, target <= 0.3 MB)
 * and extracts its final pixel dimensions to prevent layout shift.
 */
export async function compressImageToWebP(
  file: File
): Promise<CompressedWebPResult> {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'File gambar tidak valid.');
  }

  const compressedBlob = await imageCompression(file, {
    maxSizeMB: 0.3,
    maxWidthOrHeight: 1600,
    fileType: 'image/webp',
    initialQuality: 0.82,
    useWebWorker: true,
  });

  const { width, height } = await readImageDimensions(compressedBlob);

  return {
    blob: compressedBlob,
    width,
    height,
  };
}
