'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  CheckCircle,
  SpinnerGap,
  Trash,
  UploadSimple,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { createStudent, updateStudent } from '@/actions/students';
import { compressImageToWebP } from '@/lib/media/compress';
import {
  buildStoragePath,
  formatFileSize,
  validateImageFile,
} from '@/lib/media/media-helpers';
import { removeStorageObjects, uploadMediaBlob } from '@/lib/media/storage';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { normalizeSocialUrl, type SocialPlatform } from '@/lib/url-safety';
import type { Student } from '@/types/database';

interface PendingPhotoState {
  blob: Blob | null;
  previewUrl: string | null;
  sizeBytes: number | null;
  existingUrl: string | null;
  existingPath: string | null;
  compressing: boolean;
  error: string | null;
}

interface StudentFormModalProps {
  open: boolean;
  student: Student | null;
  onClose: () => void;
  onSaved: () => void;
}

function createInitialPhotoState(
  url: string | null,
  path: string | null
): PendingPhotoState {
  return {
    blob: null,
    previewUrl: null,
    sizeBytes: null,
    existingUrl: url,
    existingPath: path,
    compressing: false,
    error: null,
  };
}

export function StudentFormModal({
  open,
  student,
  onClose,
  onSaved,
}: StudentFormModalProps) {
  const isEditing = Boolean(student);

  const [absentNumber, setAbsentNumber] = useState(
    student ? String(student.absent_number) : ''
  );
  const [fullName, setFullName] = useState(student?.full_name ?? '');
  const [nickname, setNickname] = useState(student?.nickname ?? '');
  const [birthDate, setBirthDate] = useState(student?.birth_date ?? '');
  const [roleTitle, setRoleTitle] = useState(student?.role_title ?? '');
  const [quote, setQuote] = useState(student?.quote ?? '');

  const [instagram, setInstagram] = useState(
    student?.social_links_json?.instagram ?? ''
  );
  const [tiktok, setTiktok] = useState(student?.social_links_json?.tiktok ?? '');
  const [github, setGithub] = useState(student?.social_links_json?.github ?? '');
  const [linkedin, setLinkedin] = useState(
    student?.social_links_json?.linkedin ?? ''
  );
  const [xLink, setXLink] = useState(student?.social_links_json?.x ?? '');
  const [website, setWebsite] = useState(
    student?.social_links_json?.website ?? ''
  );

  const [formalPhoto, setFormalPhoto] = useState<PendingPhotoState>(() =>
    createInitialPhotoState(
      student?.formal_photo_url ?? null,
      student?.formal_photo_path ?? null
    )
  );
  const [candidPhoto, setCandidPhoto] = useState<PendingPhotoState>(() =>
    createInitialPhotoState(
      student?.candid_photo_url ?? null,
      student?.candid_photo_path ?? null
    )
  );

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const url = formalPhoto.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [formalPhoto.previewUrl]);

  useEffect(() => {
    const url = candidPhoto.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [candidPhoto.previewUrl]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, submitting, onClose]);

  if (!open) {
    return null;
  }

  async function handleSelectPhoto(
    slot: 'formal' | 'candid',
    file: File | undefined
  ) {
    if (!file) return;

    const setSlot = slot === 'formal' ? setFormalPhoto : setCandidPhoto;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setSlot((prev) => ({
        ...prev,
        error: validation.error ?? 'Format file tidak didukung.',
      }));
      return;
    }

    setSlot((prev) => ({ ...prev, compressing: true, error: null }));

    try {
      const compressed = await compressImageToWebP(file);
      const previewUrl = URL.createObjectURL(compressed.blob);
      setSlot((prev) => {
        if (prev.previewUrl) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return {
          ...prev,
          blob: compressed.blob,
          previewUrl,
          sizeBytes: compressed.blob.size,
          compressing: false,
          error: null,
        };
      });
    } catch (error) {
      setSlot((prev) => ({
        ...prev,
        compressing: false,
        error:
          error instanceof Error
            ? error.message
            : 'Gagal mengompresi gambar ke WebP.',
      }));
    }
  }

  function handleRemovePhoto(slot: 'formal' | 'candid') {
    const setSlot = slot === 'formal' ? setFormalPhoto : setCandidPhoto;
    setSlot((prev) => {
      if (prev.previewUrl) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return {
        blob: null,
        previewUrl: null,
        sizeBytes: null,
        existingUrl: null,
        existingPath: null,
        compressing: false,
        error: null,
      };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (formalPhoto.compressing || candidPhoto.compressing) {
      setFormError('Tunggu proses kompresi foto selesai sebelum menyimpan.');
      return;
    }

    const socialEntries: Array<{
      key: SocialPlatform;
      label: string;
      raw: string;
    }> = [
      { key: 'instagram', label: 'Instagram', raw: instagram },
      { key: 'tiktok', label: 'TikTok', raw: tiktok },
      { key: 'github', label: 'GitHub', raw: github },
      { key: 'x', label: 'X / Twitter', raw: xLink },
      { key: 'website', label: 'Website', raw: website },
    ];

    const normalizedSocial: Partial<Record<SocialPlatform, string>> = {};
    for (const entry of socialEntries) {
      const trimmed = entry.raw.trim();
      if (!trimmed) continue;
      const normalized = normalizeSocialUrl(trimmed, entry.key);
      if (!normalized) {
        setFormError(
          `Tautan ${entry.label} tidak valid. Gunakan username atau URL http(s) yang benar.`
        );
        return;
      }
      normalizedSocial[entry.key] = normalized;
    }

    setSubmitting(true);
    setFormError(null);

    const supabase = createBrowserSupabaseClient();
    const ownerFolderId = student?.id ?? crypto.randomUUID();
    const timestamp = Date.now();
    const newlyUploadedPaths: string[] = [];

    try {
      let formalUrl = formalPhoto.existingUrl;
      let formalPath = formalPhoto.existingPath;
      let candidUrl = candidPhoto.existingUrl;
      let candidPath = candidPhoto.existingPath;

      if (formalPhoto.blob) {
        const targetPath = buildStoragePath(
          'students',
          ownerFolderId,
          `formal-${timestamp}`
        );
        const uploaded = await uploadMediaBlob(
          supabase,
          targetPath,
          formalPhoto.blob
        );
        newlyUploadedPaths.push(uploaded.storagePath);
        formalUrl = uploaded.publicUrl;
        formalPath = uploaded.storagePath;
      }

      if (candidPhoto.blob) {
        const targetPath = buildStoragePath(
          'students',
          ownerFolderId,
          `candid-${timestamp}`
        );
        const uploaded = await uploadMediaBlob(
          supabase,
          targetPath,
          candidPhoto.blob
        );
        newlyUploadedPaths.push(uploaded.storagePath);
        candidUrl = uploaded.publicUrl;
        candidPath = uploaded.storagePath;
      }

      const payload = {
        absent_number: Number(absentNumber),
        full_name: fullName,
        nickname,
        birth_date: birthDate || null,
        role_title: roleTitle || null,
        quote: quote || null,
        formal_photo_url: formalUrl,
        formal_photo_path: formalPath,
        candid_photo_url: candidUrl,
        candid_photo_path: candidPath,
        social_links_json: {
          instagram: normalizedSocial.instagram,
          tiktok: normalizedSocial.tiktok,
          github: normalizedSocial.github,
          linkedin: linkedin.trim() || undefined,
          x: normalizedSocial.x,
          website: normalizedSocial.website,
        },
      };

      const result = isEditing
        ? await updateStudent(student!.id, payload)
        : await createStudent(payload);

      if (!result.ok) {
        if (newlyUploadedPaths.length > 0) {
          await removeStorageObjects(supabase, newlyUploadedPaths).catch(
            () => undefined
          );
        }
        setFormError(result.error);
        setSubmitting(false);
        return;
      }

      onSaved();
      onClose();
    } catch (error) {
      if (newlyUploadedPaths.length > 0) {
        await removeStorageObjects(supabase, newlyUploadedPaths).catch(
          () => undefined
        );
      }
      setFormError(
        error instanceof Error ? error.message : 'Gagal menyimpan data siswa.'
      );
      setSubmitting(false);
    }
  }

  function renderPhotoUploader(
    slot: 'formal' | 'candid',
    label: string,
    state: PendingPhotoState
  ) {
    const activePreview = state.previewUrl ?? state.existingUrl;
    const isLocalBlob = Boolean(state.previewUrl);

    return (
      <div className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F5] p-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-[#1F1C1A]">{label}</span>
          {state.sizeBytes !== null ? (
            <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#5C554F]">
              <CheckCircle size={14} weight="regular" className="text-[#B83822]" />
              {formatFileSize(state.sizeBytes)} .webp
            </span>
          ) : null}
        </div>

        <div className="flex items-start gap-3">
          <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md border border-[#E5E2DC] bg-[#FFFFFF]">
            {activePreview ? (
              <Image
                src={activePreview}
                alt={label}
                fill
                unoptimized={isLocalBlob}
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-[#5C554F]">
                Belum ada foto
              </div>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]">
              {state.compressing ? (
                <>
                  <SpinnerGap
                    size={15}
                    weight="regular"
                    className="animate-spin"
                  />
                  <span>Mengompresi WebP...</span>
                </>
              ) : (
                <>
                  <UploadSimple size={15} weight="regular" />
                  <span>{activePreview ? 'Ganti Foto' : 'Pilih Foto'}</span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={state.compressing || submitting}
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  void handleSelectPhoto(slot, selected);
                  e.target.value = '';
                }}
              />
            </label>

            {activePreview ? (
              <button
                type="button"
                onClick={() => handleRemovePhoto(slot)}
                disabled={state.compressing || submitting}
                className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
              >
                <Trash size={14} weight="regular" />
                <span>Hapus Foto</span>
              </button>
            ) : null}

            {state.error ? (
              <p className="text-xs text-[#B83822]">{state.error}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1C1A]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between border-b border-[#E5E2DC] pb-4">
          <div>
            <h2
              id="student-modal-title"
              className="text-lg font-semibold text-[#1F1C1A]"
            >
              {isEditing ? 'Edit Profil Siswa' : 'Tambah Siswa Baru'}
            </h2>
            <p className="mt-0.5 text-sm text-[#5C554F]">
              Foto otomatis dikompresi ke format WebP sebelum disimpan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal siswa"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2DC] text-[#5C554F] transition-colors hover:bg-[#F8F7F5] hover:text-[#1F1C1A] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X size={18} weight="regular" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {formError ? (
            <div className="flex items-start gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-3.5 py-2.5 text-sm text-[#B83822]">
              <WarningCircle size={18} weight="regular" className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {renderPhotoUploader('formal', 'Foto Formal', formalPhoto)}
            {renderPhotoUploader('candid', 'Foto Sisi Lain (Aib)', candidPhoto)}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="student-absent"
                className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
              >
                Nomor Absen
              </label>
              <input
                id="student-absent"
                type="number"
                min={1}
                max={999}
                required
                value={absentNumber}
                onChange={(e) => setAbsentNumber(e.target.value)}
                placeholder="1"
                className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 font-mono text-sm tabular-nums text-[#1F1C1A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="student-fullname"
                className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
              >
                Nama Lengkap
              </label>
              <input
                id="student-fullname"
                type="text"
                required
                maxLength={100}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Alifka Pratama"
                className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="student-nickname"
                className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
              >
                Nama Panggilan
              </label>
              <input
                id="student-nickname"
                type="text"
                required
                maxLength={50}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Alif"
                className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
            </div>

            <div>
              <label
                htmlFor="student-birthdate"
                className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
              >
                Tanggal Lahir
              </label>
              <input
                id="student-birthdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
            </div>

            <div>
              <label
                htmlFor="student-role"
                className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
              >
                Jabatan Kelas
              </label>
              <input
                id="student-role"
                type="text"
                maxLength={60}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Ketua Kelas (opsional)"
                className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="student-quote"
              className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
            >
              Kutipan Kenangan
            </label>
            <textarea
              id="student-quote"
              rows={2}
              maxLength={300}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="Catatan singkat atau kutipan siswa (maksimal 300 karakter)"
              className="w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1F1C1A]"
            />
          </div>

          <div className="border-t border-[#E5E2DC] pt-4">
            <p className="mb-3 text-sm font-medium text-[#1F1C1A]">
              Tautan Sosial (Opsional)
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                aria-label="Instagram"
                placeholder="Instagram (@username atau URL)"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
              <input
                type="text"
                aria-label="TikTok"
                placeholder="TikTok (@username atau URL)"
                value={tiktok}
                onChange={(e) => setTiktok(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
              <input
                type="text"
                aria-label="GitHub"
                placeholder="GitHub (username atau URL)"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
              <input
                type="text"
                aria-label="LinkedIn"
                placeholder="LinkedIn URL"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
              <input
                type="text"
                aria-label="X / Twitter"
                placeholder="X (@username atau URL)"
                value={xLink}
                onChange={(e) => setXLink(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
              <input
                type="text"
                aria-label="Website"
                placeholder="Website pribadi (https://...)"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="h-9 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E5E2DC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 cursor-pointer rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-4 text-sm font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={
                submitting || formalPhoto.compressing || candidPhoto.compressing
              }
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-[#B83822] px-5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <SpinnerGap
                    size={16}
                    weight="regular"
                    className="animate-spin"
                  />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>{isEditing ? 'Simpan Perubahan' : 'Simpan Siswa'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
}
