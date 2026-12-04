'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  FolderPlus,
  Images,
  PencilSimple,
  SpinnerGap,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import {
  createAlbum,
  deleteAlbum,
  deletePhotoRecord,
  updateAlbum,
} from '@/actions/albums';
import { compressImageToWebP } from '@/lib/media/compress';
import {
  buildStoragePath,
  formatFileSize,
  validateImageFile,
} from '@/lib/media/media-helpers';
import { removeStorageObjects, uploadMediaBlob } from '@/lib/media/storage';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import type { Album, AlbumCategory, Photo } from '@/types/database';
import { MultiUploadQueue } from './MultiUploadQueue';

export interface AlbumWithPhotos extends Album {
  photos: Photo[];
}

interface AlbumManagerProps {
  albums: AlbumWithPhotos[];
}

const CATEGORY_OPTIONS: Array<{ value: AlbumCategory; label: string }> = [
  { value: 'resmi', label: 'Resmi' },
  { value: 'acara', label: 'Acara' },
  { value: 'random', label: 'Random' },
  { value: 'aib', label: 'Arsip Aib' },
];

const CATEGORY_LABELS: Record<AlbumCategory, string> = {
  resmi: 'Resmi',
  acara: 'Acara',
  random: 'Random',
  aib: 'Arsip Aib',
};

function todayIsoDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

export function AlbumManager({ albums }: AlbumManagerProps) {
  const router = useRouter();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(
    albums[0]?.id ?? null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState<AlbumWithPhotos | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AlbumCategory>('acara');
  const [eventDate, setEventDate] = useState(todayIsoDate);
  const [description, setDescription] = useState('');
  const [coverExistingUrl, setCoverExistingUrl] = useState<string | null>(null);
  const [coverExistingPath, setCoverExistingPath] = useState<string | null>(
    null
  );
  const [coverBlob, setCoverBlob] = useState<Blob | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [coverSizeBytes, setCoverSizeBytes] = useState<number | null>(null);
  const [coverCompressing, setCoverCompressing] = useState(false);

  const [savingAlbum, setSavingAlbum] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteAlbumId, setConfirmDeleteAlbumId] = useState<
    string | null
  >(null);
  const [deletingAlbumId, setDeletingAlbumId] = useState<string | null>(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);

  useEffect(() => {
    const url = coverPreviewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [coverPreviewUrl]);

  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingAlbum) {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modalOpen, savingAlbum]);

  const activeAlbum = useMemo(() => {
    if (albums.length === 0) return null;
    return (
      albums.find((album) => album.id === selectedAlbumId) ?? albums[0] ?? null
    );
  }, [albums, selectedAlbumId]);

  function openCreateAlbum() {
    setEditingAlbum(null);
    setTitle('');
    setCategory('acara');
    setEventDate(todayIsoDate());
    setDescription('');
    setCoverExistingUrl(null);
    setCoverExistingPath(null);
    setCoverBlob(null);
    setCoverPreviewUrl(null);
    setCoverSizeBytes(null);
    setModalError(null);
    setModalOpen(true);
  }

  function openEditAlbum(album: AlbumWithPhotos) {
    setEditingAlbum(album);
    setTitle(album.title);
    setCategory(album.category);
    setEventDate(album.event_date);
    setDescription(album.description ?? '');
    setCoverExistingUrl(album.cover_photo_url);
    setCoverExistingPath(album.cover_photo_path);
    setCoverBlob(null);
    setCoverPreviewUrl(null);
    setCoverSizeBytes(null);
    setModalError(null);
    setModalOpen(true);
  }

  async function handleSelectCover(file: File | undefined) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setModalError(validation.error ?? 'Format sampul tidak valid.');
      return;
    }

    setCoverCompressing(true);
    setModalError(null);
    try {
      const compressed = await compressImageToWebP(file);
      const preview = URL.createObjectURL(compressed.blob);
      setCoverBlob(compressed.blob);
      setCoverPreviewUrl(preview);
      setCoverSizeBytes(compressed.blob.size);
      setCoverCompressing(false);
    } catch (error) {
      setCoverCompressing(false);
      setModalError(
        error instanceof Error
          ? error.message
          : 'Gagal mengompresi sampul album.'
      );
    }
  }

  async function handleSaveAlbum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (coverCompressing) return;

    setSavingAlbum(true);
    setModalError(null);

    const supabase = createBrowserSupabaseClient();
    const folderId = editingAlbum?.id ?? crypto.randomUUID();
    let finalCoverUrl = coverExistingUrl;
    let finalCoverPath = coverExistingPath;
    let uploadedPath: string | null = null;

    try {
      if (coverBlob) {
        const storagePath = buildStoragePath(
          'albums',
          folderId,
          `cover-${Date.now()}`
        );
        const uploaded = await uploadMediaBlob(supabase, storagePath, coverBlob);
        uploadedPath = uploaded.storagePath;
        finalCoverUrl = uploaded.publicUrl;
        finalCoverPath = uploaded.storagePath;
      }

      const payload = {
        title,
        category,
        event_date: eventDate,
        description: description || null,
        cover_photo_url: finalCoverUrl,
        cover_photo_path: finalCoverPath,
      };

      const result = editingAlbum
        ? await updateAlbum(editingAlbum.id, payload)
        : await createAlbum(payload);

      if (!result.ok) {
        if (uploadedPath) {
          await removeStorageObjects(supabase, [uploadedPath]).catch(
            () => undefined
          );
        }
        setModalError(result.error);
        setSavingAlbum(false);
        return;
      }

      if (result.data) {
        setSelectedAlbumId(result.data.id);
      }
      setSavingAlbum(false);
      setModalOpen(false);
      router.refresh();
    } catch (error) {
      if (uploadedPath) {
        await removeStorageObjects(supabase, [uploadedPath]).catch(
          () => undefined
        );
      }
      setSavingAlbum(false);
      setModalError(
        error instanceof Error ? error.message : 'Gagal menyimpan album.'
      );
    }
  }

  async function handleDeleteAlbum(id: string) {
    setDeletingAlbumId(id);
    setActionError(null);

    try {
      const result = await deleteAlbum(id);

      if (!result.ok) {
        setActionError(result.error);
        return;
      }

      setConfirmDeleteAlbumId(null);
      if (selectedAlbumId === id) {
        setSelectedAlbumId(null);
      }
      router.refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Gagal menghapus album.'
      );
    } finally {
      setDeletingAlbumId(null);
    }
  }

  async function handleDeletePhoto(photoId: string) {
    setDeletingPhotoId(photoId);
    setActionError(null);

    try {
      const result = await deletePhotoRecord(photoId);

      if (!result.ok) {
        setActionError(result.error);
        return;
      }

      router.refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Gagal menghapus foto.'
      );
    } finally {
      setDeletingPhotoId(null);
    }
  }

  const activeCoverPreview = coverPreviewUrl ?? coverExistingUrl;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1F1C1A]">
            Kelola Galeri & Album
          </h1>
          <p className="mt-1 text-sm text-[#5C554F]">
            Total album:{' '}
            <span className="font-mono font-medium tabular-nums text-[#1F1C1A]">
              {albums.length}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateAlbum}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B83822] px-4 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18]"
        >
          <FolderPlus size={18} weight="regular" aria-hidden="true" />
          <span>Buat Album Baru</span>
        </button>
      </div>

      {actionError ? (
        <div className="flex items-center gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-4 py-3 text-sm text-[#B83822]">
          <WarningCircle size={18} weight="regular" className="shrink-0" />
          <span>{actionError}</span>
        </div>
      ) : null}

      {albums.length === 0 ? (
        <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] px-6 py-12 text-center text-sm text-[#5C554F]">
          Belum ada album galeri. Buat album pertama untuk mulai mengunggah foto
          kelas.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            {albums.map((album) => {
              const selected = activeAlbum?.id === album.id;
              return (
                <div
                  key={album.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#B83822] bg-[#FFFFFF]'
                      : 'border-[#E5E2DC] bg-[#FFFFFF] hover:bg-[#F8F7F5]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAlbumId(album.id)}
                    className="w-full cursor-pointer text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words font-semibold text-[#1F1C1A]">
                        {album.title}
                      </h2>
                      <span className="shrink-0 rounded border border-[#E5E2DC] bg-[#F8F7F5] px-2 py-0.5 text-xs text-[#5C554F]">
                        {CATEGORY_LABELS[album.category]}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#5C554F]">
                      {album.event_date} | {album.photos.length} foto
                    </p>
                  </button>

                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#E5E2DC] pt-3">
                    <button
                      type="button"
                      onClick={() => openEditAlbum(album)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
                    >
                      <PencilSimple size={14} weight="regular" />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteAlbumId === album.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingAlbumId === album.id}
                          onClick={() => void handleDeleteAlbum(album.id)}
                          className="h-8 cursor-pointer rounded-lg bg-[#B83822] px-2.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18]"
                        >
                          {deletingAlbumId === album.id ? 'Hapus...' : 'Ya'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAlbumId(null)}
                          className="h-8 cursor-pointer rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#1F1C1A]"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAlbumId(album.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
                      >
                        <Trash size={14} weight="regular" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-6 lg:col-span-8">
            {activeAlbum ? (
              <>
                <MultiUploadQueue
                  key={activeAlbum.id}
                  albumId={activeAlbum.id}
                />

                <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4 sm:p-5">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E5E2DC] pb-3">
                    <div>
                      <h3 className="text-base font-semibold text-[#1F1C1A]">
                        Foto di {activeAlbum.title}
                      </h3>
                      <p className="text-xs text-[#5C554F]">
                        Total:{' '}
                        <span className="font-mono tabular-nums">
                          {activeAlbum.photos.length}
                        </span>{' '}
                        foto tersimpan
                      </p>
                    </div>
                  </div>

                  {activeAlbum.photos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center text-sm text-[#5C554F]">
                      <Images
                        size={28}
                        weight="regular"
                        className="mb-2 text-[#5C554F]"
                      />
                      <p>Belum ada foto di dalam album ini.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                      {activeAlbum.photos.map((photo) => (
                        <div
                          key={photo.id}
                          className="overflow-hidden rounded-lg border border-[#E5E2DC] bg-[#F8F7F5]"
                        >
                          <div className="relative aspect-[4/3] w-full bg-[#FFFFFF]">
                            <Image
                              src={photo.image_url}
                              alt={photo.caption ?? activeAlbum.title}
                              fill
                              sizes="(max-width: 640px) 50vw, 240px"
                              className="object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                            <span className="font-mono text-xs tabular-nums text-[#5C554F]">
                              {photo.width && photo.height
                                ? `${photo.width}x${photo.height}`
                                : 'WebP'}
                            </span>
                            <button
                              type="button"
                              disabled={deletingPhotoId === photo.id}
                              onClick={() => void handleDeletePhoto(photo.id)}
                              aria-label="Hapus foto dari album"
                              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-[#E5E2DC] bg-[#FFFFFF] px-2 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1] disabled:opacity-60"
                            >
                              <Trash size={13} weight="regular" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {modalOpen
        ? (() => {
            const modalContent = (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1C1A]/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="album-modal-title"
                onClick={() => {
                  if (!savingAlbum) setModalOpen(false);
                }}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 sm:p-6"
                >
                  <div className="mb-4 flex items-center justify-between border-b border-[#E5E2DC] pb-3">
                    <h2
                      id="album-modal-title"
                      className="text-lg font-semibold text-[#1F1C1A]"
                    >
                      {editingAlbum ? 'Edit Album' : 'Buat Album Baru'}
                    </h2>
                    <button
                      type="button"
                      disabled={savingAlbum}
                      onClick={() => setModalOpen(false)}
                      aria-label="Tutup modal album"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2DC] text-[#5C554F] hover:bg-[#F8F7F5] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <X size={18} weight="regular" />
                    </button>
                  </div>

                  <form onSubmit={handleSaveAlbum} className="space-y-4">
                    {modalError ? (
                      <div className="flex items-start gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-3 py-2 text-sm text-[#B83822]">
                        <WarningCircle
                          size={18}
                          weight="regular"
                          className="mt-0.5 shrink-0"
                        />
                        <span>{modalError}</span>
                      </div>
                    ) : null}

                    <div>
                      <label
                        htmlFor="album-title"
                        className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
                      >
                        Judul Album
                      </label>
                      <input
                        id="album-title"
                        type="text"
                        required
                        maxLength={100}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Contoh: Classmeet & 17 Agustusan 2026"
                        className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="album-category"
                          className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
                        >
                          Kategori
                        </label>
                        <select
                          id="album-category"
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as AlbumCategory)
                          }
                          className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
                        >
                          {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="album-date"
                          className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
                        >
                          Tanggal Acara
                        </label>
                        <input
                          id="album-date"
                          type="date"
                          required
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="album-desc"
                        className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
                      >
                        Deskripsi Singkat (Opsional)
                      </label>
                      <textarea
                        id="album-desc"
                        rows={2}
                        maxLength={500}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1F1C1A]"
                      />
                    </div>

                    <div className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F5] p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-medium text-[#1F1C1A]">
                          Sampul Album (Opsional)
                        </span>
                        {coverSizeBytes !== null ? (
                          <span className="font-mono text-xs tabular-nums text-[#5C554F]">
                            {formatFileSize(coverSizeBytes)} .webp
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded border border-[#E5E2DC] bg-[#FFFFFF]">
                          {activeCoverPreview ? (
                            <Image
                              src={activeCoverPreview}
                              alt="Pratinjau sampul album"
                              fill
                              unoptimized={Boolean(coverPreviewUrl)}
                              sizes="96px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-[#5C554F]">
                              Kosong
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A] hover:bg-[#F8F7F5]">
                            {coverCompressing ? (
                              <>
                                <SpinnerGap
                                  size={14}
                                  weight="regular"
                                  className="animate-spin"
                                />
                                <span>Mengompresi...</span>
                              </>
                            ) : (
                              <>
                                <UploadSimple size={14} weight="regular" />
                                <span>Pilih Sampul</span>
                              </>
                            )}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="sr-only"
                              disabled={coverCompressing || savingAlbum}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                void handleSelectCover(file);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          {activeCoverPreview ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCoverBlob(null);
                                setCoverPreviewUrl(null);
                                setCoverSizeBytes(null);
                                setCoverExistingUrl(null);
                                setCoverExistingPath(null);
                              }}
                              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#B83822] hover:bg-[#FDF3F1]"
                            >
                              <Trash size={14} weight="regular" />
                              <span>Hapus</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 border-t border-[#E5E2DC] pt-3">
                      <button
                        type="button"
                        disabled={savingAlbum}
                        onClick={() => setModalOpen(false)}
                        className="h-10 cursor-pointer rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-4 text-sm font-medium text-[#1F1C1A] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={savingAlbum || coverCompressing}
                        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#B83822] px-5 text-sm font-medium text-[#FAF7F2] hover:bg-[#992B18] disabled:opacity-60"
                      >
                        {savingAlbum ? (
                          <>
                            <SpinnerGap
                              size={16}
                              weight="regular"
                              className="animate-spin"
                            />
                            <span>Menyimpan...</span>
                          </>
                        ) : (
                          <span>Simpan Album</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            );

            return typeof document === 'undefined'
              ? modalContent
              : createPortal(modalContent, document.body);
          })()
        : null}
    </div>
  );
}
