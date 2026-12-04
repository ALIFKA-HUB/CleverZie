'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowsClockwise,
  CheckCircle,
  Clock,
  SpinnerGap,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { addPhotoRecord } from '@/actions/albums';
import { compressImageToWebP } from '@/lib/media/compress';
import {
  buildStoragePath,
  formatFileSize,
  validateImageFile,
} from '@/lib/media/media-helpers';
import { removeStorageObjects, uploadMediaBlob } from '@/lib/media/storage';
import {
  getRetryableItems,
  runConcurrentQueue,
  type UploadItemStatus,
} from '@/lib/media/upload-queue';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';

export interface UploadQueueItem {
  id: string;
  file: File;
  fileName: string;
  originalSize: number;
  compressedSize: number | null;
  status: UploadItemStatus;
  error: string | null;
}

interface MultiUploadQueueProps {
  albumId: string;
  onUploaded?: () => void;
}

const MAX_UPLOAD_CONCURRENCY = 3;

const STATUS_LABELS: Record<UploadItemStatus, string> = {
  queued: 'Menunggu',
  compressing: 'Kompresi WebP',
  uploading: 'Mengunggah',
  done: 'Selesai',
  error: 'Gagal',
};

export function MultiUploadQueue({
  albumId,
  onUploaded,
}: MultiUploadQueueProps) {
  const router = useRouter();
  const [items, setItems] = useState<UploadQueueItem[]>([]);
  const [running, setRunning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  function updateItem(id: string, patch: Partial<UploadQueueItem>) {
    if (unmountedRef.current) return;
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  async function processBatch(batch: UploadQueueItem[]) {
    if (batch.length === 0 || unmountedRef.current) return;

    setRunning(true);
    const supabase = createBrowserSupabaseClient();
    let successCount = 0;

    try {
      await runConcurrentQueue(batch, MAX_UPLOAD_CONCURRENCY, async (item) => {
        if (unmountedRef.current) return;

        const validation = validateImageFile(item.file);
        if (!validation.valid) {
          const message =
            validation.error ?? 'Format atau ukuran file tidak valid.';
          updateItem(item.id, { status: 'error', error: message });
          throw new Error(message);
        }

        try {
          if (unmountedRef.current) return;
          updateItem(item.id, { status: 'compressing', error: null });
          const compressed = await compressImageToWebP(item.file);
          if (unmountedRef.current) return;

          updateItem(item.id, {
            status: 'uploading',
            compressedSize: compressed.blob.size,
          });

          const storagePath = buildStoragePath(
            'albums',
            albumId,
            `${Date.now()}-${item.id}`
          );
          if (unmountedRef.current) return;
          const uploaded = await uploadMediaBlob(
            supabase,
            storagePath,
            compressed.blob
          );
          if (unmountedRef.current) return;

          const recordResult = await addPhotoRecord({
            album_id: albumId,
            image_url: uploaded.publicUrl,
            storage_path: uploaded.storagePath,
            width: compressed.width,
            height: compressed.height,
          });
          if (unmountedRef.current) return;

          if (!recordResult.ok) {
            await removeStorageObjects(supabase, [uploaded.storagePath]).catch(
              () => undefined
            );
            throw new Error(recordResult.error);
          }

          updateItem(item.id, { status: 'done', error: null });
          successCount += 1;
          return uploaded.storagePath;
        } catch (error) {
          if (unmountedRef.current) return;
          const message =
            error instanceof Error ? error.message : 'Gagal mengunggah foto.';
          updateItem(item.id, { status: 'error', error: message });
          throw error;
        }
      });
    } finally {
      if (!unmountedRef.current) {
        setRunning(false);
      }
    }

    if (successCount > 0 && !unmountedRef.current) {
      onUploaded?.();
      router.refresh();
    }
  }

  function handleSelectFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const newItems: UploadQueueItem[] = Array.from(fileList).map((file) => ({
      id: crypto.randomUUID().slice(0, 8),
      file,
      fileName: file.name,
      originalSize: file.size,
      compressedSize: null,
      status: 'queued',
      error: null,
    }));

    setItems((prev) => [...prev, ...newItems]);
    void processBatch(newItems);
  }

  function handleRetryFailed() {
    if (running) return;
    const retryables = getRetryableItems(items);
    if (retryables.length === 0) return;

    setItems((prev) =>
      prev.map((item) =>
        item.status === 'error'
          ? { ...item, status: 'queued', error: null }
          : item
      )
    );
    void processBatch(retryables);
  }

  function handleClearDone() {
    setItems((prev) => prev.filter((item) => item.status !== 'done'));
  }

  function handleRemoveItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  const doneCount = items.filter((item) => item.status === 'done').length;
  const errorCount = items.filter((item) => item.status === 'error').length;
  const activeCount = items.filter(
    (item) =>
      item.status === 'queued' ||
      item.status === 'compressing' ||
      item.status === 'uploading'
  ).length;

  return (
    <div className="space-y-4 rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-[#1F1C1A]">
            Multi-Upload Foto WebP
          </h3>
          <p className="mt-0.5 text-xs text-[#5C554F]">
            Maksimal 3 proses paralel, otomatis dikompresi ke WebP sebelum
            diunggah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {errorCount > 0 ? (
            <button
              type="button"
              disabled={running}
              onClick={handleRetryFailed}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#B83822] bg-[#FDF3F1] px-3 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#B83822] hover:text-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ArrowsClockwise size={15} weight="regular" />
              <span>Coba Lagi</span>
            </button>
          ) : null}

          {doneCount > 0 ? (
            <button
              type="button"
              disabled={running}
              onClick={handleClearDone}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#5C554F] transition-colors hover:bg-[#F8F7F5]"
            >
              <span>Bersihkan Selesai</span>
            </button>
          ) : null}

          <button
            type="button"
            disabled={running}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#B83822] px-3.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UploadSimple size={15} weight="regular" />
            <span>Pilih Banyak Foto</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            disabled={running}
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              handleSelectFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {items.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-4 border-y border-[#E5E2DC] py-2.5 text-xs text-[#5C554F]">
            <span>
              Total:{' '}
              <strong className="font-mono tabular-nums text-[#1F1C1A]">
                {items.length}
              </strong>
            </span>
            <span>
              Diproses:{' '}
              <strong className="font-mono tabular-nums text-[#1F1C1A]">
                {activeCount}
              </strong>
            </span>
            <span>
              Selesai:{' '}
              <strong className="font-mono tabular-nums text-[#1F1C1A]">
                {doneCount}
              </strong>
            </span>
            <span>
              Gagal:{' '}
              <strong className="font-mono tabular-nums text-[#B83822]">
                {errorCount}
              </strong>
            </span>
          </div>

          <ul className="max-h-72 divide-y divide-[#E5E2DC] overflow-y-auto">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#1F1C1A]">
                    {item.fileName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-[#5C554F]">
                    {formatFileSize(item.originalSize)}
                    {item.compressedSize !== null
                      ? ` -> ${formatFileSize(item.compressedSize)} .webp`
                      : ''}
                  </p>
                  {item.error ? (
                    <p className="mt-1 text-xs text-[#B83822]">{item.error}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
                      item.status === 'done'
                        ? 'border border-[#E5E2DC] bg-[#F8F7F5] text-[#1F1C1A]'
                        : item.status === 'error'
                          ? 'bg-[#FDF3F1] text-[#B83822]'
                          : 'bg-[#F8F7F5] text-[#5C554F]'
                    }`}
                  >
                    {item.status === 'compressing' ||
                    item.status === 'uploading' ? (
                      <SpinnerGap
                        size={14}
                        weight="regular"
                        className="animate-spin"
                      />
                    ) : item.status === 'done' ? (
                      <CheckCircle
                        size={14}
                        weight="regular"
                        className="text-[#B83822]"
                      />
                    ) : item.status === 'error' ? (
                      <WarningCircle size={14} weight="regular" />
                    ) : (
                      <Clock size={14} weight="regular" />
                    )}
                    <span>{STATUS_LABELS[item.status]}</span>
                  </span>

                  {item.status === 'queued' || item.status === 'error' ? (
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label={`Hapus ${item.fileName} dari antrean`}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-[#E5E2DC] text-[#5C554F] transition-colors hover:bg-[#FDF3F1] hover:text-[#B83822]"
                    >
                      <Trash size={14} weight="regular" />
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="rounded-lg border border-dashed border-[#E5E2DC] bg-[#F8F7F5] px-4 py-6 text-center text-xs text-[#5C554F]">
          Pilih banyak foto JPEG, PNG, atau WebP sekaligus (maks. 20 MB per
          file). Jika ada yang gagal karena jaringan, klik Coba Lagi untuk
          mengulang hanya foto yang gagal.
        </div>
      )}
    </div>
  );
}
