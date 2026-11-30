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
    <section className="border-t border-hairline bg-paper py-16 sm:py-20">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                04 / Kredit Kelas
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-ink leading-[1.02]">
                Di Balik Layar
              </h2>
            </div>

            <div className="space-y-1 border-l-2 border-accent pl-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                Wali Kelas
              </p>
              <p className="font-serif text-2xl sm:text-3xl text-ink">
                {settings.homeroom_teacher}
              </p>
            </div>

            <p className="text-sm text-ink-muted max-w-[40ch] leading-relaxed">
              {settings.edition_label}. Disusun bersama untuk dibuka kembali kapan pun rindu suasana kelas setelah lulus nanti.
            </p>

            <div className="flex items-center gap-8 pt-2">
              <div className="space-y-0.5">
                <p className="font-mono tabular-nums text-3xl sm:text-4xl text-ink">
                  {studentCount}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                  Siswa
                </p>
              </div>
              <span
                aria-hidden="true"
                className="h-9 w-px bg-hairline"
              />
              <div className="space-y-0.5">
                <p className="font-mono tabular-nums text-3xl sm:text-4xl text-ink">
                  {albumCount}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                  Album
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-muted pb-3 border-b border-hairline">
              Pengurus Inti Kelas
            </p>
            {settings.core_committee_json.length > 0 ? (
              <ul className="divide-y divide-hairline/80">
                {settings.core_committee_json.map((member, index) => (
                  <li
                    key={`${member.role}-${index}`}
                    className="py-4 flex items-baseline justify-between gap-4"
                  >
                    <span className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                      {member.role}
                    </span>
                    <span className="font-serif text-xl sm:text-2xl text-ink text-right">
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
    </section>
  );
}
