'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  CheckCircle,
  Plus,
  SpinnerGap,
  Trash,
  UploadSimple,
  WarningCircle,
} from '@phosphor-icons/react';
import { updateSiteSettings } from '@/actions/settings';
import { compressImageToWebP } from '@/lib/media/compress';
import {
  buildStoragePath,
  formatFileSize,
  validateImageFile,
} from '@/lib/media/media-helpers';
import { removeStorageObjects, uploadMediaBlob } from '@/lib/media/storage';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { normalizeSocialUrl } from '@/lib/url-safety';
import type { CommitteeMember, SiteSettings } from '@/types/database';

interface SettingsFormProps {
  initialSettings: SiteSettings;
  loadError?: string | null;
}

export function SettingsForm({
  initialSettings,
  loadError,
}: SettingsFormProps) {
  const router = useRouter();
  const [className, setClassName] = useState(initialSettings.class_name);
  const [editionLabel, setEditionLabel] = useState(initialSettings.edition_label);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [homeroomTeacher, setHomeroomTeacher] = useState(
    initialSettings.homeroom_teacher
  );
  const [instagramUrl, setInstagramUrl] = useState(
    initialSettings.instagram_url ?? ''
  );
  const [isConfessOpen, setIsConfessOpen] = useState(
    initialSettings.is_confess_open
  );
  const [committee, setCommittee] = useState<CommitteeMember[]>(
    initialSettings.core_committee_json.length > 0
      ? initialSettings.core_committee_json
      : [{ role: 'Ketua Kelas', name: '' }]
  );

  const [heroExistingUrl, setHeroExistingUrl] = useState<string | null>(
    initialSettings.hero_image_url
  );
  const [heroExistingPath, setHeroExistingPath] = useState<string | null>(
    initialSettings.hero_image_path
  );
  const [heroPendingBlob, setHeroPendingBlob] = useState<Blob | null>(null);
  const [heroPreviewUrl, setHeroPreviewUrl] = useState<string | null>(null);
  const [heroSizeBytes, setHeroSizeBytes] = useState<number | null>(null);
  const [heroCompressing, setHeroCompressing] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const lastUpdatedAtRef = useRef(initialSettings.updated_at);

  useEffect(() => {
    if (lastUpdatedAtRef.current === initialSettings.updated_at) {
      return;
    }
    lastUpdatedAtRef.current = initialSettings.updated_at;
    setClassName(initialSettings.class_name);
    setEditionLabel(initialSettings.edition_label);
    setTagline(initialSettings.tagline);
    setHomeroomTeacher(initialSettings.homeroom_teacher);
    setInstagramUrl(initialSettings.instagram_url ?? '');
    setIsConfessOpen(initialSettings.is_confess_open);
    setCommittee(
      initialSettings.core_committee_json.length > 0
        ? initialSettings.core_committee_json
        : [{ role: 'Ketua Kelas', name: '' }]
    );
    setHeroExistingUrl(initialSettings.hero_image_url);
    setHeroExistingPath(initialSettings.hero_image_path);
  }, [initialSettings]);

  useEffect(() => {
    return () => {
      if (heroPreviewUrl) {
        URL.revokeObjectURL(heroPreviewUrl);
      }
    };
  }, [heroPreviewUrl]);

  async function handleHeroSelect(file: File | undefined) {
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setHeroError(validation.error ?? 'Format gambar tidak valid.');
      return;
    }

    setHeroCompressing(true);
    setHeroError(null);
    try {
      const compressed = await compressImageToWebP(file);
      const preview = URL.createObjectURL(compressed.blob);
      if (heroPreviewUrl) {
        URL.revokeObjectURL(heroPreviewUrl);
      }
      setHeroPendingBlob(compressed.blob);
      setHeroPreviewUrl(preview);
      setHeroSizeBytes(compressed.blob.size);
      setHeroCompressing(false);
    } catch (error) {
      setHeroCompressing(false);
      setHeroError(
        error instanceof Error
          ? error.message
          : 'Gagal mengompresi foto hero.'
      );
    }
  }

  function handleHeroRemove() {
    if (heroPreviewUrl) {
      URL.revokeObjectURL(heroPreviewUrl);
    }
    setHeroPendingBlob(null);
    setHeroPreviewUrl(null);
    setHeroSizeBytes(null);
    setHeroExistingUrl(null);
    setHeroExistingPath(null);
    setHeroError(null);
  }

  function updateCommitteeRow(
    index: number,
    field: keyof CommitteeMember,
    value: string
  ) {
    setCommittee((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  }

  function addCommitteeRow() {
    setCommittee((prev) => [...prev, { role: '', name: '' }]);
  }

  function removeCommitteeRow(index: number) {
    setCommittee((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loadError) {
      return;
    }
    if (heroCompressing) {
      setStatusMessage({
        type: 'error',
        text: 'Tunggu kompresi foto hero selesai terlebih dahulu.',
      });
      return;
    }

    const hasIncompleteCommitteeRow = committee.some(
      (member) => Boolean(member.role.trim()) !== Boolean(member.name.trim())
    );
    if (hasIncompleteCommitteeRow) {
      setStatusMessage({
        type: 'error',
        text: 'Lengkapi jabatan dan nama pengurus inti, atau kosongkan keduanya.',
      });
      return;
    }

    const trimmedInstagram = instagramUrl.trim();
    const normalizedInstagram = trimmedInstagram
      ? normalizeSocialUrl(trimmedInstagram, 'instagram')
      : null;
    if (trimmedInstagram && !normalizedInstagram) {
      setStatusMessage({
        type: 'error',
        text: 'Format Instagram kelas tidak valid.',
      });
      return;
    }

    setSaving(true);
    setStatusMessage(null);

    const supabase = createBrowserSupabaseClient();
    let finalHeroUrl = heroExistingUrl;
    let finalHeroPath = heroExistingPath;
    let uploadedPath: string | null = null;

    try {
      if (heroPendingBlob) {
        const storagePath = buildStoragePath(
          'site',
          'hero',
          `hero-${Date.now()}`
        );
        const uploaded = await uploadMediaBlob(
          supabase,
          storagePath,
          heroPendingBlob
        );
        uploadedPath = uploaded.storagePath;
        finalHeroUrl = uploaded.publicUrl;
        finalHeroPath = uploaded.storagePath;
      }

      const cleanedCommittee = committee
        .map((member) => ({
          role: member.role.trim(),
          name: member.name.trim(),
        }))
        .filter((member) => member.role.length > 0 && member.name.length > 0);

      const result = await updateSiteSettings({
        class_name: className,
        edition_label: editionLabel,
        tagline,
        homeroom_teacher: homeroomTeacher,
        instagram_url: normalizedInstagram,
        core_committee_json: cleanedCommittee,
        is_confess_open: isConfessOpen,
        hero_image_url: finalHeroUrl,
        hero_image_path: finalHeroPath,
      });

      if (!result.ok) {
        if (uploadedPath) {
          await removeStorageObjects(supabase, [uploadedPath]).catch(
            () => undefined
          );
        }
        setStatusMessage({ type: 'error', text: result.error });
        setSaving(false);
        return;
      }

      if (heroPreviewUrl) {
        URL.revokeObjectURL(heroPreviewUrl);
      }
      setHeroPendingBlob(null);
      setHeroPreviewUrl(null);
      setHeroExistingUrl(result.data.hero_image_url);
      setHeroExistingPath(result.data.hero_image_path);
      setCommittee(result.data.core_committee_json);
      setInstagramUrl(result.data.instagram_url ?? '');
      setSaving(false);
      setStatusMessage({
        type: 'success',
        text: 'Pengaturan website berhasil disimpan dan halaman publik diperbarui.',
      });
      router.refresh();
    } catch (error) {
      if (uploadedPath) {
        await removeStorageObjects(supabase, [uploadedPath]).catch(
          () => undefined
        );
      }
      setSaving(false);
      setStatusMessage({
        type: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Gagal menyimpan pengaturan website.',
      });
    }
  }

  const activeHeroPreview = heroPreviewUrl ?? heroExistingUrl;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-4 py-3 text-sm text-[#B83822]"
        >
          <WarningCircle size={18} weight="regular" className="mt-0.5 shrink-0" />
          <span>{loadError}</span>
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-[#E5E2DC] bg-[#FFFFFF] text-[#1F1C1A]'
              : 'border-[#B83822]/40 bg-[#FDF3F1] text-[#B83822]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle
              size={18}
              weight="regular"
              className="mt-0.5 shrink-0 text-[#B83822]"
            />
          ) : (
            <WarningCircle size={18} weight="regular" className="mt-0.5 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      ) : null}

      <section className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[#1F1C1A]">
          Identitas & Hero Beranda
        </h2>
        <p className="mt-1 text-sm text-[#5C554F]">
          Informasi ini tampil pada bagian masthead, hero, dan kolofon halaman
          utama.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-class-name"
              className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
            >
              Nama Kelas
            </label>
            <input
              id="settings-class-name"
              type="text"
              required
              maxLength={80}
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-edition-label"
              className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
            >
              Label Edisi
            </label>
            <input
              id="settings-edition-label"
              type="text"
              required
              maxLength={80}
              value={editionLabel}
              onChange={(e) => setEditionLabel(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
            />
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="settings-tagline"
            className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
          >
            Tagline Kelas
          </label>
          <textarea
            id="settings-tagline"
            rows={2}
            required
            maxLength={300}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 py-2 text-sm text-[#1F1C1A]"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-homeroom"
              className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
            >
              Wali Kelas
            </label>
            <input
              id="settings-homeroom"
              type="text"
              required
              maxLength={100}
              value={homeroomTeacher}
              onChange={(e) => setHomeroomTeacher(e.target.value)}
              className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
            />
          </div>

          <div>
            <label
              htmlFor="settings-instagram"
              className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
            >
              Tautan Instagram Kelas (Opsional)
            </label>
            <input
              id="settings-instagram"
              type="text"
              maxLength={200}
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/cleverzie"
              className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
            />
          </div>
        </div>

        <div className="mt-5 rounded-lg border border-[#E5E2DC] bg-[#F8F7F5] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#1F1C1A]">
                Foto Hero Kelas
              </p>
              <p className="text-xs text-[#5C554F]">
                Rasio disarankan 3:2 atau 4:3, dikompresi otomatis ke WebP.
              </p>
            </div>
            {heroSizeBytes !== null ? (
              <span className="font-mono text-xs tabular-nums text-[#5C554F]">
                {formatFileSize(heroSizeBytes)} .webp
              </span>
            ) : null}
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative aspect-[3/2] w-full max-w-[240px] overflow-hidden rounded-lg border border-[#E5E2DC] bg-[#FFFFFF]">
              {activeHeroPreview ? (
                <Image
                  src={activeHeroPreview}
                  alt="Pratinjau foto hero kelas"
                  fill
                  unoptimized={Boolean(heroPreviewUrl)}
                  sizes="240px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs text-[#5C554F]">
                  Slot stand-in (belum ada foto hero)
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-4 text-sm font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]">
                {heroCompressing ? (
                  <>
                    <SpinnerGap
                      size={16}
                      weight="regular"
                      className="animate-spin"
                    />
                    <span>Mengompresi...</span>
                  </>
                ) : (
                  <>
                    <UploadSimple size={16} weight="regular" />
                    <span>
                      {activeHeroPreview ? 'Ganti Foto Hero' : 'Unggah Foto Hero'}
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={heroCompressing || saving}
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    void handleHeroSelect(selected);
                    e.target.value = '';
                  }}
                />
              </label>

              {activeHeroPreview ? (
                <button
                  type="button"
                  onClick={handleHeroRemove}
                  disabled={heroCompressing || saving}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-4 text-sm font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
                >
                  <Trash size={16} weight="regular" />
                  <span>Hapus Foto</span>
                </button>
              ) : null}
            </div>
          </div>

          {heroError ? (
            <p className="mt-2 text-xs text-[#B83822]">{heroError}</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1F1C1A]">
              Pengurus Inti Kelas
            </h2>
            <p className="mt-1 text-sm text-[#5C554F]">
              Ditampilkan pada daftar kolofon di halaman utama.
            </p>
          </div>
          <button
            type="button"
            onClick={addCommitteeRow}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
          >
            <Plus size={14} weight="regular" />
            <span>Tambah Baris</span>
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {committee.map((member, index) => (
            <div
              key={`committee-${index}`}
              className="grid grid-cols-1 gap-3 sm:grid-cols-12"
            >
              <input
                type="text"
                aria-label={`Jabatan pengurus ${index + 1}`}
                placeholder="Jabatan (mis. Ketua Kelas)"
                maxLength={50}
                value={member.role}
                onChange={(e) =>
                  updateCommitteeRow(index, 'role', e.target.value)
                }
                className="h-10 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A] sm:col-span-5"
              />
              <input
                type="text"
                aria-label={`Nama pengurus ${index + 1}`}
                placeholder="Nama siswa"
                maxLength={80}
                value={member.name}
                onChange={(e) =>
                  updateCommitteeRow(index, 'name', e.target.value)
                }
                className="h-10 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A] sm:col-span-6"
              />
              <button
                type="button"
                aria-label={`Hapus baris pengurus ${index + 1}`}
                onClick={() => removeCommitteeRow(index)}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] text-[#B83822] transition-colors hover:bg-[#FDF3F1] sm:col-span-1"
              >
                <Trash size={16} weight="regular" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#1F1C1A]">
              Status Pengiriman Confess
            </h2>
            <p className="mt-1 text-sm text-[#5C554F]">
              Jika dimatikan, pengunjung masih dapat membaca confess yang ada
              namun form kirim baru ditutup sementara.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#1F1C1A]">
            <input
              type="checkbox"
              checked={isConfessOpen}
              onChange={(e) => setIsConfessOpen(e.target.checked)}
              className="h-4 w-4 accent-[#B83822]"
            />
            <span>{isConfessOpen ? 'Terbuka' : 'Ditutup'}</span>
          </label>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || heroCompressing || Boolean(loadError)}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#B83822] px-6 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <>
              <SpinnerGap size={16} weight="regular" className="animate-spin" />
              <span>Menyimpan Pengaturan...</span>
            </>
          ) : (
            <span>Simpan Pengaturan</span>
          )}
        </button>
      </div>
    </form>
  );
}
