import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/dist/ssr';
import type { SiteSettings } from '@/types/database';
import {
  HeroPolaroidStack,
  type HeroCollagePhoto,
} from '@/components/home/HeroPolaroidStack';
import { PaperImprint } from '@/components/scrapbook/PaperImprint';
import { TornScrap } from '@/components/scrapbook/TornScrap';

export type { HeroCollagePhoto };

interface StageSplitHeroProps {
  settings: SiteSettings;
  studentCount?: number;
  albumCount?: number;
  collagePhotos?: HeroCollagePhoto[];
}

export function StageSplitHero({
  settings,
  studentCount,
  albumCount,
  collagePhotos = [],
}: StageSplitHeroProps) {
  const hasCounts =
    typeof studentCount === 'number' && typeof albumCount === 'number';

  return (
    <section className="relative overflow-x-clip pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-14 lg:pb-24">
      <PaperImprint motif="hero-code-camera" />
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-12 items-center">
          <div className="space-y-6 min-w-0">
            <h1 className="display-head font-bold text-5xl sm:text-6xl lg:text-[4.5rem] leading-[0.98] tracking-[-0.03em] text-ink">
              {settings.class_name}
            </h1>

            <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-[44ch] text-pretty">
              {settings.tagline}
            </p>

            {hasCounts && (
              <div className="relative inline-block">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none torn-scrap-shadow"
                >
                  <TornScrap
                    variant="corner"
                    paper="kraft"
                    className="absolute -bottom-2.5 -right-3.5 h-12 w-24 rotate-3"
                  />
                </div>
                <div className="relative sticky-yellow border px-4 py-2 rounded-sm -rotate-1 motion-reduce:transform-none">
                  <span
                    aria-hidden="true"
                    className="washi-tape pointer-events-none absolute -top-2.5 left-5 h-4 w-12 -rotate-3"
                  />
                  <p className="font-hand text-xl text-ink leading-snug">
                    {studentCount} siswa dan {albumCount} album kenangan dalam satu buku kelas
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Link href="/siswa" className="btn-primary-zine">
                <span>Jelajahi Siswa</span>
                <ArrowRight size={17} weight="regular" aria-hidden="true" />
              </Link>

              <Link
                href="/confess"
                className="h-11 inline-flex items-center font-hand text-2xl text-ink hover:text-accent underline decoration-dashed decoration-ink/40 underline-offset-4 hover:decoration-accent transition-colors whitespace-nowrap"
              >
                Buka Confess
              </Link>
            </div>
          </div>

          <HeroPolaroidStack
            className={settings.class_name}
            editionLabel={settings.edition_label}
            heroImageUrl={settings.hero_image_url}
            collagePhotos={collagePhotos}
          />
        </div>
      </div>
    </section>
  );
}
