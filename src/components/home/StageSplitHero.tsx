import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Camera } from '@phosphor-icons/react/dist/ssr';
import type { SiteSettings } from '@/types/database';

interface StageSplitHeroProps {
  settings: SiteSettings;
  studentCount?: number;
  albumCount?: number;
}

export function StageSplitHero({
  settings,
  studentCount,
  albumCount,
}: StageSplitHeroProps) {
  const hasCounts =
    typeof studentCount === 'number' && typeof albumCount === 'number';

  return (
    <section className="px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4 pb-8">
      <div className="max-w-[1400px] mx-auto">
        <div className="relative min-h-[76dvh] sm:min-h-[82dvh] w-full overflow-hidden rounded-xl border border-hairline/90 bg-surface flex flex-col justify-between shadow-[0_24px_70px_-24px_rgba(0,0,0,0.85)]">
          {settings.hero_image_url ? (
            <>
              <Image
                src={settings.hero_image_url}
                alt={`Foto angkatan ${settings.class_name}`}
                fill
                priority
                sizes="(min-width: 1400px) 1360px, 100vw"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-[#0F0E0D]/95"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0F0E0D] via-[#0F0E0D]/60 to-transparent"
              />
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-subtle/60">
              <div className="h-12 w-12 rounded-full bg-surface border border-hairline flex items-center justify-center text-ink-muted">
                <Camera size={22} weight="regular" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-[36ch]">
                <p className="font-serif text-xl text-ink">
                  Slot foto angkatan
                </p>
                <p className="text-sm text-ink-muted">
                  Foto utama kelas belum diunggah. Pengurus bisa menambahkannya kapan saja lewat panel admin.
                </p>
              </div>
            </div>
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 lg:px-10 pt-5 sm:pt-7">
            <span className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.22em] text-ink/90">
              {settings.edition_label}
            </span>

            <span className="font-mono tabular-nums text-[11px] sm:text-xs uppercase tracking-[0.18em] text-ink/75">
              {hasCounts
                ? `${studentCount} Siswa · ${albumCount} Album`
                : '35MM · Buku Tahunan'}
            </span>
          </div>

          <div className="relative z-10 px-5 sm:px-8 lg:px-10 pb-7 sm:pb-10 lg:pb-12 pt-24 sm:pt-32">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-10">
              <div className="space-y-3 sm:space-y-4 max-w-3xl">
                <h1 className="font-serif text-[3.1rem] sm:text-7xl lg:text-[6.25rem] leading-[0.92] tracking-[-0.02em] text-ink text-balance">
                  {settings.class_name}
                </h1>

                <p className="text-sm sm:text-base lg:text-lg text-ink/80 leading-relaxed max-w-[50ch] text-pretty">
                  {settings.tagline}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 shrink-0">
                <Link
                  href="/siswa"
                  className="h-11 px-6 rounded-full bg-ink text-paper hover:bg-ink/90 active:scale-[0.98] transition-[background-color,transform] inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
                >
                  <span>Jelajahi Siswa</span>
                  <ArrowRight size={17} weight="regular" aria-hidden="true" />
                </Link>

                <Link
                  href="/confess"
                  className="h-11 inline-flex items-center text-sm font-medium text-ink/90 hover:text-ink underline decoration-ink/35 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
                >
                  Buka Confess
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
