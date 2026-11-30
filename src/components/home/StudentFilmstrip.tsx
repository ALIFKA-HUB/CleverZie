import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, User } from '@phosphor-icons/react/dist/ssr';
import type { HomeStudentPreview } from '@/lib/public-data';
import { formatAbsentNumber } from '@/components/students/student-helpers';

interface StudentFilmstripProps {
  students: HomeStudentPreview[];
  totalCount: number;
}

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
      ? '-rotate-[1.8deg]'
      : index % 3 === 1
        ? 'rotate-[1.5deg]'
        : '-rotate-[0.8deg]';
  const useBlueTape = index % 3 === 1;

  return (
    <Link
      href="/siswa"
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative ? true : undefined}
      className={`group relative mt-4 w-[186px] sm:w-[212px] shrink-0 block bg-surface p-2.5 pb-4 border border-hairline rounded-[2px] polaroid-shadow transition-transform duration-300 ease-out hover:rotate-0 hover:-translate-y-1.5 motion-reduce:transform-none ${tiltClass}`}
    >
      <span
        aria-hidden="true"
        className={`washi-tape pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-10 h-5 w-14 ${
          useBlueTape ? 'washi-tape-blue rotate-2' : '-rotate-2'
        }`}
      />

      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[1px] bg-subtle border border-hairline/70">
        {photo ? (
          <Image
            src={photo}
            alt={decorative ? '' : `Potret ${student.full_name}`}
            fill
            sizes="212px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-ink-muted bg-subtle">
            <User size={24} weight="regular" aria-hidden="true" />
            <span className="font-mono text-[11px]">
              {formatAbsentNumber(student.absent_number)}
            </span>
          </div>
        )}

        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-[2px] bg-surface/90 border border-hairline font-mono tabular-nums text-[10px] text-ink">
          #{formatAbsentNumber(student.absent_number)}
        </span>

        {student.quote && (
          <div className="absolute inset-x-1.5 bottom-1.5 rounded-[2px] bg-[var(--sticky-yellow)]/95 border border-[#E5D488] px-2.5 py-2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 motion-reduce:transition-none">
            <p className="font-hand text-base leading-tight text-ink line-clamp-3">
              &ldquo;{student.quote}&rdquo;
            </p>
          </div>
        )}
      </div>

      <div className="mt-3 px-0.5 space-y-0.5">
        <p className="font-hand text-[1.4rem] leading-none text-ink group-hover:text-accent transition-colors truncate">
          {student.full_name}
        </p>
        <p className="text-[11px] text-ink-muted truncate">
          {student.role_title || student.nickname}
        </p>
      </div>
    </Link>
  );
}

export function StudentFilmstrip({
  students,
  totalCount,
}: StudentFilmstripProps) {
  if (students.length === 0) {
    return null;
  }

  const featured = selectFilmstripStudents(students);
  const canMarquee = featured.length >= 6;

  return (
    <section className="py-14 sm:py-18 border-t border-dashed border-hairline">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-hand text-2xl text-accent -rotate-1 inline-block motion-reduce:transform-none">
            jemuran polaroid sekelas
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
            {totalCount} Wajah, Satu Ruangan
          </h2>
          <p className="text-sm sm:text-base text-ink-muted max-w-[52ch]">
            Arahkan kursor ke polaroid untuk baca kutipannya, lalu buka halaman siswa untuk lihat foto sisi lain semua anak.
          </p>
        </div>

        <Link
          href="/siswa"
          className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent underline decoration-dashed decoration-ink/40 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
        >
          <span>Lihat semua {totalCount} siswa</span>
          <ArrowRight size={16} weight="regular" aria-hidden="true" />
        </Link>
      </div>

      {canMarquee ? (
        <div className="relative overflow-hidden filmstrip-track motion-reduce:overflow-x-auto pt-3 pb-6">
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
    </section>
  );
}
