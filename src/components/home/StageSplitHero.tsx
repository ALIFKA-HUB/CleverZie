import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Camera } from '@phosphor-icons/react/dist/ssr';
import type { SiteSettings } from '@/types/database';

interface StageSplitHeroProps {
  settings: SiteSettings;
}

export function StageSplitHero({ settings }: StageSplitHeroProps) {
  return (
    <section className="min-h-[calc(100dvh-4rem)] flex items-center pt-6 pb-10 lg:py-10">
      <div className="max-w-[1360px] mx-auto w-full px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-hairline pb-3 text-sm text-ink-muted">
              <span>Arsip kelas</span>
              <span>{settings.edition_label}</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.02] text-ink">
              {settings.class_name}
            </h1>

            <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-[44ch]">
              {settings.tagline}
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/siswa"
                className="h-11 px-6 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
              >
                <span>Jelajahi Siswa</span>
                <ArrowRight size={18} weight="regular" aria-hidden="true" />
              </Link>

              <Link
                href="/confess"
                className="h-11 inline-flex items-center text-sm font-medium text-ink underline decoration-hairline underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
              >
                Buka Confess
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <figure className="bg-surface p-3 pb-6 sm:p-4 sm:pb-7 border border-hairline rounded-sm shadow-[0_8px_22px_-10px_rgba(31,28,26,0.14)]">
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-sm bg-subtle border border-hairline">
                {settings.hero_image_url ? (
                  <Image
                    src={settings.hero_image_url}
                    alt={`Foto angkatan ${settings.class_name}`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center">
                    <div className="h-12 w-12 rounded-lg bg-surface border border-hairline flex items-center justify-center text-ink-muted">
                      <Camera size={24} weight="regular" aria-hidden="true" />
                    </div>
                    <div className="space-y-1 max-w-[34ch]">
                      <p className="font-serif text-lg text-ink">
                        Slot foto angkatan
                      </p>
                      <p className="text-sm text-ink-muted">
                        Foto utama kelas belum diunggah. Pengurus bisa menambahkannya kapan saja lewat panel admin.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
                <span>
                  {settings.hero_image_url
                    ? `Dokumentasi utama ${settings.class_name}`
                    : `Bingkai utama ${settings.class_name}`}
                </span>
                <span>Arsip buku tahunan</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
