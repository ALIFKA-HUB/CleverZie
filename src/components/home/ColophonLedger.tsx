import type { SiteSettings } from '@/types/database';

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
    <section className="py-12 sm:py-16 pb-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="relative notebook-lined rounded-[2px] border border-hairline p-6 sm:p-10 lg:p-12 polaroid-shadow">
          <span
            aria-hidden="true"
            className="washi-tape pointer-events-none absolute -top-3.5 left-8 h-6 w-24 -rotate-3"
          />
          <span
            aria-hidden="true"
            className="washi-tape washi-tape-blue pointer-events-none absolute -top-3.5 right-8 h-6 w-20 rotate-2"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-12 w-px bg-accent/25"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start lg:pl-8">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-1.5">
                <p className="font-hand text-2xl text-accent -rotate-1 inline-block motion-reduce:transform-none">
                  halaman catatan kelas
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
                  Di Balik Layar
                </h2>
              </div>

              <div className="space-y-0.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                  Wali Kelas
                </p>
                <p className="font-serif text-2xl sm:text-3xl text-ink">
                  {settings.homeroom_teacher}
                </p>
              </div>

              <p className="text-sm text-ink-muted max-w-[40ch] leading-relaxed">
                {settings.edition_label}. Disusun bareng-bareng biar suatu hari nanti pas kangen sekolah tinggal buka lagi halaman ini.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <div className="px-4 py-2 rounded-[2px] border-2 border-dashed border-accent/65 bg-paper/70 -rotate-2 motion-reduce:transform-none">
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-ink leading-none">
                    {studentCount}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                    Siswa
                  </p>
                </div>

                <div className="px-4 py-2 rounded-[2px] border-2 border-dashed border-ink/40 bg-paper/70 rotate-2 motion-reduce:transform-none">
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-medium text-ink leading-none">
                    {albumCount}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-muted">
                    Album
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted pb-3 border-b border-dashed border-hairline">
                Pengurus Inti Kelas
              </p>
              {settings.core_committee_json.length > 0 ? (
                <ul className="divide-y divide-dashed divide-hairline">
                  {settings.core_committee_json.map((member, index) => (
                    <li
                      key={`${member.role}-${index}`}
                      className="py-3.5 flex items-baseline justify-between gap-4"
                    >
                      <span className="font-mono text-xs uppercase tracking-[0.12em] text-ink-muted">
                        {member.role}
                      </span>
                      <span className="font-hand text-2xl sm:text-[1.7rem] text-ink text-right leading-none">
                        {member.name}
                      </span>
                    </li>
                  ))}
                </ul>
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
