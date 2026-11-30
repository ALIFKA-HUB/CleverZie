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
  // Sample evenly across absen 01..34 so the full roster feels represented without loading 68 images
  return students.filter((_, index) => index % 2 === 0);
}

function StudentFrame({
  student,
  decorative = false,
}: {
  student: HomeStudentPreview;
  decorative?: boolean;
}) {
  const photo = student.formal_photo_url ?? student.candid_photo_url;

  return (
    <Link
      href="/siswa"
      tabIndex={decorative ? -1 : undefined}
      aria-hidden={decorative ? true : undefined}
      className="group relative w-[184px] sm:w-[216px] shrink-0 block"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-hairline/90 bg-surface">
        {photo ? (
          <Image
            src={photo}
            alt={decorative ? '' : `Potret ${student.full_name}`}
            fill
            sizes="220px"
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

        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-sm bg-black/65 backdrop-blur-xs font-mono tabular-nums text-[11px] text-ink/90">
          {formatAbsentNumber(student.absent_number)}
        </span>

        {student.quote && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-3 pt-8 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300 motion-reduce:transition-none">
            <p className="font-serif italic text-sm leading-snug text-ink line-clamp-3">
              &ldquo;{student.quote}&rdquo;
            </p>
          </div>
        )}
      </div>

      <div className="mt-2.5 space-y-0.5 px-0.5">
        <p className="font-serif text-lg leading-tight text-ink group-hover:text-accent transition-colors truncate">
          {student.full_name}
        </p>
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
}: StudentFilmstripProps) {
  if (students.length === 0) {
    return null;
  }

  const featured = selectFilmstripStudents(students);
  const canMarquee = featured.length >= 6;

  return (
    <section className="py-14 sm:py-20 border-t border-hairline/70">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 mb-8 sm:mb-10 flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
            01 / Penghuni Kelas
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
            {totalCount} Wajah, Satu Ruangan
          </h2>
          <p className="text-sm sm:text-base text-ink-muted max-w-[52ch]">
            Arahkan kursor ke potret untuk membaca kutipan singkatnya, atau buka direktori lengkap untuk lihat foto sisi lain semua anak.
          </p>
        </div>

        <Link
          href="/siswa"
          className="h-10 inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent transition-colors whitespace-nowrap"
        >
          <span>Lihat semua {totalCount} siswa</span>
          <ArrowRight size={16} weight="regular" aria-hidden="true" />
        </Link>
      </div>

      {canMarquee ? (
        <div className="relative overflow-hidden filmstrip-track motion-reduce:overflow-x-auto">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-20 bg-gradient-to-r from-paper to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-20 bg-gradient-to-l from-paper to-transparent"
          />

          <div className="flex w-max gap-4 sm:gap-5 px-4 animate-filmstrip">
            {featured.map((student) => (
              <StudentFrame key={student.id} student={student} />
            ))}
            {featured.map((student) => (
              <StudentFrame
                key={`dup-${student.id}`}
                student={student}
                decorative
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 flex gap-4 sm:gap-5 overflow-x-auto pb-2">
          {featured.map((student) => (
            <StudentFrame key={student.id} student={student} />
          ))}
        </div>
      )}
    </section>
  );
}
