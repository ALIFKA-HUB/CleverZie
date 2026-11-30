'use client';

import { useEffect, useId, useState } from 'react';
import Image from 'next/image';
import {
  ArrowSquareOut,
  ArrowsClockwise,
  User,
  X,
} from '@phosphor-icons/react';
import type { Student } from '@/types/database';
import {
  extractSafeSocialLinks,
  formatAbsentNumber,
  formatBirthDate,
  resolveStudentPhotos,
} from '@/components/students/student-helpers';

interface StudentDetailModalProps {
  student: Student | null;
  onClose: () => void;
}

export function StudentDetailModal({
  student,
  onClose,
}: StudentDetailModalProps) {
  const [mode, setMode] = useState<'formal' | 'candid'>('formal');
  const headingId = useId();

  useEffect(() => {
    setMode('formal');
  }, [student?.id]);

  useEffect(() => {
    if (!student) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [student, onClose]);

  if (!student) return null;

  const photos = resolveStudentPhotos(
    student.formal_photo_url,
    student.candid_photo_url
  );
  const activePhoto =
    mode === 'candid' ? photos.candid ?? photos.formal : photos.formal ?? photos.candid;
  const birthDateLabel = formatBirthDate(student.birth_date);
  const socialLinks = extractSafeSocialLinks(student.social_links_json);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-2xl rounded-xl bg-surface border border-hairline shadow-[0_24px_60px_-15px_rgba(38,28,18,0.35)] overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-hairline">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-mono tabular-nums text-sm text-ink-muted shrink-0">
              {formatAbsentNumber(student.absent_number)}
            </span>
            <h2
              id={headingId}
              className="font-serif text-xl sm:text-2xl text-ink truncate"
            >
              {student.full_name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail siswa"
            className="h-11 w-11 shrink-0 rounded-lg border border-hairline bg-paper text-ink hover:border-ink transition-colors inline-flex items-center justify-center"
          >
            <X size={18} weight="regular" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
          <div className="sm:col-span-5 space-y-3">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-subtle border border-hairline">
              {activePhoto ? (
                <Image
                  src={activePhoto}
                  alt={
                    mode === 'candid'
                      ? `Foto sisi lain ${student.full_name}`
                      : `Foto formal ${student.full_name}`
                  }
                  fill
                  sizes="(min-width: 640px) 260px, 100vw"
                  className="object-cover"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-4 text-center text-ink-muted">
                  <User size={32} weight="regular" aria-hidden="true" />
                  <span className="text-xs">Foto belum diunggah</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('formal')}
                aria-pressed={mode === 'formal'}
                className={`h-11 px-3 rounded-lg text-xs font-medium border transition-colors ${
                  mode === 'formal'
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-paper text-ink border-hairline hover:border-ink'
                }`}
              >
                Foto Formal
              </button>
              <button
                type="button"
                onClick={() => setMode('candid')}
                aria-pressed={mode === 'candid'}
                disabled={!photos.hasDistinctCandid}
                className={`h-11 px-3 rounded-lg text-xs font-medium border transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed ${
                  mode === 'candid'
                    ? 'bg-accent text-accent-ink border-accent'
                    : 'bg-paper text-ink border-hairline hover:border-ink'
                }`}
              >
                <ArrowsClockwise size={14} weight="regular" aria-hidden="true" />
                <span>Sisi Lain</span>
              </button>
            </div>
          </div>

          <div className="sm:col-span-7 space-y-5">
            <dl className="divide-y divide-hairline border-y border-hairline text-sm">
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-ink-muted">Panggilan</dt>
                <dd className="font-medium text-ink text-right">
                  {student.nickname}
                </dd>
              </div>
              {student.role_title && (
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-ink-muted">Jabatan kelas</dt>
                  <dd className="font-medium text-ink text-right">
                    {student.role_title}
                  </dd>
                </div>
              )}
              {birthDateLabel && (
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-ink-muted">Tanggal lahir</dt>
                  <dd className="font-medium text-ink text-right">
                    {birthDateLabel}
                  </dd>
                </div>
              )}
            </dl>

            {student.quote && (
              <blockquote className="bg-paper border border-hairline rounded-sm p-4">
                <p className="font-serif italic text-lg leading-[1.15] pb-1 text-ink">
                  &ldquo;{student.quote}&rdquo;
                </p>
              </blockquote>
            )}

            {socialLinks.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-ink-muted">
                  Tautan sosial
                </p>
                <div className="flex flex-wrap gap-2">
                  {socialLinks.map((item) => (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-11 px-3.5 rounded-lg border border-hairline bg-paper text-ink hover:border-ink transition-colors inline-flex items-center gap-1.5 text-sm font-medium"
                    >
                      <span>{item.label}</span>
                      <ArrowSquareOut
                        size={15}
                        weight="regular"
                        aria-hidden="true"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
