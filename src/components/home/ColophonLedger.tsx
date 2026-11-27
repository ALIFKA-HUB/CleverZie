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
    <section className="border-t-2 border-ink bg-paper">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl text-ink">
              Catatan Kolofon
            </h2>
            <div className="space-y-1">
              <p className="text-sm text-ink-muted">Wali kelas</p>
              <p className="text-lg font-medium text-ink">
                {settings.homeroom_teacher}
              </p>
            </div>
            <p className="text-sm text-ink-muted max-w-[36ch]">
              {settings.edition_label}. Disusun bersama untuk dibuka kembali setelah lulus nanti.
            </p>
          </div>

          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-ink-muted pb-3 border-b border-hairline">
              Pengurus inti kelas
            </p>
            {settings.core_committee_json.length > 0 ? (
              <ul className="divide-y divide-hairline">
                {settings.core_committee_json.map((member, index) => (
                  <li
                    key={`${member.role}-${index}`}
                    className="py-3 flex items-baseline justify-between gap-4"
                  >
                    <span className="text-sm text-ink-muted">{member.role}</span>
                    <span className="text-base font-medium text-ink text-right">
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

          <div className="lg:col-span-3 lg:border-l lg:border-hairline lg:pl-8 grid grid-cols-2 lg:grid-cols-1 gap-6">
            <div className="space-y-1">
              <p className="font-mono tabular-nums text-4xl sm:text-5xl text-ink">
                {studentCount}
              </p>
              <p className="text-sm text-ink-muted">Siswa terarsip</p>
            </div>
            <div className="space-y-1">
              <p className="font-mono tabular-nums text-4xl sm:text-5xl text-ink">
                {albumCount}
              </p>
              <p className="text-sm text-ink-muted">Album kenangan</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
