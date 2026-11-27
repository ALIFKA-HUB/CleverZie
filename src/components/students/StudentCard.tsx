'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowsClockwise, User } from '@phosphor-icons/react';
import type { Student } from '@/types/database';
import {
  formatAbsentNumber,
  resolveStudentPhotos,
} from '@/components/students/student-helpers';

interface StudentCardProps {
  student: Student;
  index: number;
  onSelect: (student: Student) => void;
}

export function StudentCard({ student, index, onSelect }: StudentCardProps) {
  const [showCandid, setShowCandid] = useState(false);
  const photos = resolveStudentPhotos(
    student.formal_photo_url,
    student.candid_photo_url
  );

  const isEven = index % 2 === 0;
  const tiltClass = showCandid
    ? isEven
      ? 'rotate-1'
      : '-rotate-1'
    : isEven
      ? 'hover:rotate-1 focus-within:rotate-1'
      : 'hover:-rotate-1 focus-within:-rotate-1';

  const basePhoto = photos.formal ?? photos.candid;

  return (
    <article
      className={`group relative bg-surface p-2.5 pb-4 border border-hairline rounded-sm shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)] transition-[transform,box-shadow] duration-300 ease-out motion-reduce:transform-none ${tiltClass}`}
    >
      <button
        type="button"
        onClick={() => onSelect(student)}
        aria-label={`Buka detail ${student.full_name}`}
        className="block w-full text-left rounded-sm"
      >
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm bg-subtle border border-hairline">
          {basePhoto ? (
            <Image
              src={basePhoto}
              alt={`Foto ${student.full_name}`}
              fill
              sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 45vw"
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-4 text-center text-ink-muted">
              <User size={28} weight="regular" aria-hidden="true" />
              <span className="text-xs">Slot foto</span>
            </div>
          )}

          {photos.hasDistinctCandid && photos.candid && (
            <Image
              src={photos.candid}
              alt={`Foto sisi lain ${student.full_name}`}
              fill
              sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 45vw"
              className={`object-cover transition-opacity duration-300 motion-reduce:transition-none ${
                showCandid
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
              }`}
            />
          )}

          {student.quote && (
            <div
              className={`absolute inset-x-0 bottom-0 bg-paper/95 border-t border-hairline px-3 py-2.5 transition-opacity duration-300 motion-reduce:transition-none ${
                showCandid
                  ? 'opacity-100'
                  : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
              }`}
            >
              <p className="font-serif italic text-sm leading-[1.15] pb-1 text-ink line-clamp-3">
                &ldquo;{student.quote}&rdquo;
              </p>
            </div>
          )}
        </div>

        <div className="mt-3 pr-11 px-0.5 space-y-0.5">
          <div className="flex items-baseline gap-2">
            <span className="font-mono tabular-nums text-xs text-ink-muted shrink-0">
              {formatAbsentNumber(student.absent_number)}
            </span>
            <h2 className="font-serif text-base sm:text-lg leading-snug text-ink truncate">
              {student.full_name}
            </h2>
          </div>
          <p className="text-xs text-ink-muted truncate">
            {student.role_title ?? student.nickname}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => setShowCandid((prev) => !prev)}
        aria-pressed={showCandid}
        aria-label={
          showCandid
            ? `Tampilkan foto formal ${student.full_name}`
            : `Lihat sisi lain ${student.full_name}`
        }
        title={showCandid ? 'Tampilkan foto formal' : 'Lihat sisi lain'}
        className={`absolute bottom-3.5 right-2.5 h-9 w-9 rounded-lg border transition-colors inline-flex items-center justify-center ${
          showCandid
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-hairline bg-paper text-ink-muted hover:text-ink hover:border-ink'
        }`}
      >
        <ArrowsClockwise size={16} weight="regular" aria-hidden="true" />
      </button>
    </article>
  );
}
