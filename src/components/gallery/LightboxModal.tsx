'use client';

import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import {
  CaretLeft,
  CaretRight,
  DownloadSimple,
  X,
} from '@phosphor-icons/react';
import type { Photo } from '@/types/database';
import { getNextLightboxIndex } from '@/components/gallery/gallery-helpers';

interface LightboxModalProps {
  photos: Photo[];
  activeIndex: number | null;
  albumTitle: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function LightboxModal({
  photos,
  activeIndex,
  albumTitle,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const [downloading, setDownloading] = useState(false);
  const headingId = useId();

  useEffect(() => {
    if (activeIndex === null || photos.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft') {
        onChangeIndex(getNextLightboxIndex(activeIndex, -1, photos.length));
      } else if (event.key === 'ArrowRight') {
        onChangeIndex(getNextLightboxIndex(activeIndex, 1, photos.length));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, photos.length, onClose, onChangeIndex]);

  if (activeIndex === null) return null;
  const activePhoto = photos[activeIndex];
  if (!activePhoto) return null;

  async function handleDownload() {
    if (!activePhoto || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(activePhoto.image_url);
      if (!response.ok) {
        throw new Error('Failed to fetch photo');
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `cleverzie-${activeIndex! + 1}.webp`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      window.open(activePhoto.image_url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[rgba(18,16,14,0.95)] text-[#FAF7F2] flex flex-col justify-between p-4 sm:p-6"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex items-center justify-between gap-4"
      >
        <div className="flex items-baseline gap-3 min-w-0">
          <span className="font-mono tabular-nums text-sm text-[#FAF7F2]/80 shrink-0">
            {activeIndex + 1} / {photos.length}
          </span>
          <h2 id={headingId} className="font-serif text-lg text-[#FAF7F2] truncate">
            {albumTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="h-11 px-4 rounded-lg border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors inline-flex items-center gap-2 text-sm font-medium disabled:opacity-60"
          >
            <DownloadSimple size={18} weight="regular" aria-hidden="true" />
            <span>{downloading ? 'Mengunduh...' : 'Unduh Foto'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup lightbox"
            className="h-11 w-11 rounded-lg border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors inline-flex items-center justify-center"
          >
            <X size={20} weight="regular" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        onClick={(event) => event.stopPropagation()}
        className="relative flex-1 flex items-center justify-center gap-3 sm:gap-6 my-4 min-h-0"
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() =>
              onChangeIndex(getNextLightboxIndex(activeIndex, -1, photos.length))
            }
            aria-label="Foto sebelumnya"
            className="h-11 w-11 shrink-0 rounded-lg border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors inline-flex items-center justify-center"
          >
            <CaretLeft size={20} weight="regular" aria-hidden="true" />
          </button>
        )}

        <div className="relative w-full h-full max-w-5xl max-h-[76dvh] flex items-center justify-center">
          <Image
            src={activePhoto.image_url}
            alt={activePhoto.caption || `Foto ${activeIndex + 1} di ${albumTitle}`}
            width={activePhoto.width ?? 1400}
            height={activePhoto.height ?? 1050}
            sizes="90vw"
            className="max-h-[76dvh] w-auto h-auto max-w-full object-contain rounded-sm"
          />
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() =>
              onChangeIndex(getNextLightboxIndex(activeIndex, 1, photos.length))
            }
            aria-label="Foto berikutnya"
            className="h-11 w-11 shrink-0 rounded-lg border border-[#FAF7F2]/30 bg-[#FAF7F2]/10 text-[#FAF7F2] hover:bg-[#FAF7F2]/20 transition-colors inline-flex items-center justify-center"
          >
            <CaretRight size={20} weight="regular" aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        onClick={(event) => event.stopPropagation()}
        className="text-center max-w-[65ch] mx-auto"
      >
        <p className="text-sm sm:text-base text-[#FAF7F2]/90">
          {activePhoto.caption || `Dokumentasi ${albumTitle}`}
        </p>
      </div>
    </div>
  );
}
