import type { SiteSettings } from '@/types/database';
import { TornPaperEdge } from '@/components/scrapbook/TornPaperEdge';

interface ColophonLedgerProps {
  settings: SiteSettings;
  studentCount: number;
  albumCount: number;
}

export function ColophonLedger({
  settings,
  studentCount,
  albumCount,
}: ColophonLedgerProps) {
  return (
    <section className="py-12 sm:py-16 pb-24">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        <TornPaperEdge position="top" fillClass="bg-surface" />
        <div className="relative notebook-lined rounded-b-sm polaroid-print p-6 sm:p-10 lg:p-12">
          <span
            aria-hidden="true"
            className="washi-tape pointer-events-none absolute top-2 left-8 h-5 w-24 -rotate-3"
          />
          <span
            aria-hidden="true"
            className="washi-tape-alt pointer-events-none absolute top-2 right-8 h-5 w-20 rotate-2"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-12 w-px notebook-margin-rule"
          />

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10 lg:gap-12 items-start lg:pl-8">
            <div className="space-y-6 min-w-0">
              <h2 className="display-head font-bold text-3xl sm:text-5xl tracking-[-0.025em] text-ink leading-[1.04]">
                Di Balik Layar
              </h2>

              <div className="space-y-1">
                <p className="text-sm text-ink-muted">Wali kelas</p>
                <p className="font-display font-semibold text-2xl sm:text-3xl text-ink leading-tight">
                  {settings.homeroom_teacher}
                </p>
              </div>

              <p className="text-base text-ink-muted max-w-[40ch] leading-relaxed text-pretty">
                {settings.edition_label}. Disusun bersama agar suatu hari nanti saat rindu suasana sekolah, cukup buka kembali halaman ini.
              </p>

              <div className="flex items-center gap-8 pt-2">
                <div className="space-y-0.5">
                  <p className="font-display font-bold tabular-nums text-3xl sm:text-4xl text-ink leading-none">
                    {studentCount}
                  </p>
                  <p className="text-sm text-ink-muted">Siswa</p>
                </div>

                <span
                  aria-hidden="true"
                  className="h-10 w-px bg-hairline"
                />

                <div className="space-y-0.5">
                  <p className="font-display font-bold tabular-nums text-3xl sm:text-4xl text-ink leading-none">
                    {albumCount}
                  </p>
                  <p className="text-sm text-ink-muted">Album</p>
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink pb-3 border-b border-dashed border-hairline">
                Pengurus inti kelas
              </p>
              {settings.core_committee_json.length > 0 ? (
                <dl className="divide-y divide-dashed divide-hairline">
                  {settings.core_committee_json.map((member, index) => (
                    <div
                      key={`${member.role}-${index}`}
                      className="py-3.5 flex items-baseline justify-between gap-4"
                    >
                      <dt className="text-sm text-ink-muted">{member.role}</dt>
                      <dd className="font-hand text-2xl sm:text-[1.75rem] text-ink text-right leading-none">
                        {member.name}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="py-4 text-sm text-ink-muted">
                  Susunan pengurus inti belum diisi.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
