'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Pause, Play, User } from '@phosphor-icons/react';
import type { HomeStudentPreview } from '@/lib/public-data';
import { formatAbsentNumber } from '@/components/students/student-helpers';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';
import { TornScrap } from '@/components/scrapbook/TornScrap';

interface StudentFilmstripProps {
  students: HomeStudentPreview[];
  totalCount: number;
  footerSlot?: ReactNode;
}

const POLAROID_TAPES = [
  'washi-tape -rotate-2',
  'washi-tape-alt rotate-2',
  'washi-tape-mint -rotate-1',
] as const;

function selectFilmstripStudents(
  students: HomeStudentPreview[]
): HomeStudentPreview[] {
  if (students.length <= 18) return students;
  return students.filter((_, index) => index % 2 === 0);
}

function PolaroidStudentFrame({
  student,
  index,
  decorative = false,
}: {
  student: HomeStudentPreview;
  index: number;
  decorative?: boolean;
}) {
  const photo = student.formal_photo_url ?? student.candid_photo_url;
  const tiltClass =
    index % 3 === 0
      ? '-rotate-[1.6deg]'
      : index % 3 === 1
        ? 'rotate-[1.4deg]'
        : '-rotate-[0.8deg]';
  const tapeClass = POLAROID_TAPES[index % POLAROID_TAPES.length];

  return (
    <Link
      href="/siswa"
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative ? true : undefined}
      className={`group relative mt-4 w-[188px] sm:w-[214px] shrink-0 block polaroid-print p-2.5 pb-4 rounded-sm transition-transform duration-200 hover:rotate-0 hover:-translate-y-1.5 motion-reduce:transform-none ${tiltClass}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-10 h-5 w-14 ${tapeClass}`}
      />

      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[2px] bg-subtle">
        {photo ? (
          <Image
            src={photo}
            alt={decorative ? '' : `Potret ${student.full_name}`}
            fill
            sizes="214px"
            className="object-cover"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted bg-subtle">
            <User size={24} weight="regular" aria-hidden="true" />
            <span className="text-xs tabular-nums">
              {formatAbsentNumber(student.absent_number)}
            </span>
          </div>
        )}

        {student.quote && (
          <div className="absolute inset-x-1.5 bottom-1.5 rounded-[2px] sticky-yellow border px-2.5 py-2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 motion-reduce:transition-none">
            <p className="font-hand text-base leading-tight text-ink line-clamp-3">
              &ldquo;{student.quote}&rdquo;
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 px-0.5 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-hand text-[1.45rem] leading-tight text-ink group-hover:text-accent transition-colors truncate">
            {student.full_name}
          </p>
          <span className="text-xs tabular-nums text-ink-muted shrink-0">
            {formatAbsentNumber(student.absent_number)}
          </span>
        </div>
        <p className="text-xs text-ink-muted truncate">
          {student.role_title || student.nickname}
        </p>
      </div>
    </Link>
  );
}

export function StudentFilmstrip({
  students,
  totalCount,
  footerSlot,
}: StudentFilmstripProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (students.length === 0) {
    return null;
  }

  const featured = selectFilmstripStudents(students);
  const canMarquee = featured.length >= 6;
  const isPaused = userPaused || !inView;

  return (
    <section
      ref={sectionRef}
      className="relative overflow-x-clip py-16 sm:py-24 border-t border-dashed border-hairline"
    >
      <PaperImprint motif="students-git-keys" />
      <TornScrap
        variant="strip"
        paper="kraft"
        className="hidden sm:block absolute top-8 left-4 h-7 w-28 -rotate-6 opacity-80"
      />
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
            {totalCount} Wajah, Satu Ruangan
          </h2>
          <p className="text-base text-ink-muted max-w-[54ch] text-pretty">
            Arahkan kursor ke polaroid untuk membaca kutipannya, atau buka direktori lengkap untuk melihat sisi lain semua teman sekelas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {canMarquee && (
            <button
              type="button"
              onClick={() => setUserPaused((prev) => !prev)}
              aria-pressed={userPaused}
              data-loop-toggle=""
              className="btn-quiet-zine !min-h-[40px] !px-3.5"
            >
              {userPaused ? (
                <Play size={15} weight="fill" aria-hidden="true" />
              ) : (
                <Pause size={15} weight="fill" aria-hidden="true" />
              )}
              <span>{userPaused ? 'Putar' : 'Jeda'}</span>
            </button>
          )}

          <Link
            href="/siswa"
            className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent underline decoration-dashed decoration-ink/40 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
          >
            <span>Lihat semua {totalCount} siswa</span>
            <ArrowRight size={16} weight="regular" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {canMarquee ? (
        <div
          data-loop={isPaused ? 'paused' : 'running'}
          className="relative overflow-hidden filmstrip-track motion-reduce:overflow-x-auto pt-3 pb-6"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 inset-x-0 border-t-2 border-dashed border-ink/20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-20 w-8 sm:w-16 bg-gradient-to-r from-paper to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 w-8 sm:w-16 bg-gradient-to-l from-paper to-transparent"
          />

          <div className="flex w-max gap-5 sm:gap-6 px-4 animate-filmstrip">
            {featured.map((student, idx) => (
              <PolaroidStudentFrame
                key={student.id}
                student={student}
                index={idx}
              />
            ))}
            {featured.map((student, idx) => (
              <PolaroidStudentFrame
                key={`dup-${student.id}`}
                student={student}
                index={idx}
                decorative
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 flex gap-5 overflow-x-auto pt-2 pb-5">
          {featured.map((student, idx) => (
            <PolaroidStudentFrame
              key={student.id}
              student={student}
              index={idx}
            />
          ))}
        </div>
      )}

      {footerSlot && (
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 mt-8 sm:mt-10">
          {footerSlot}
        </div>
      )}
    </section>
  );
}
