import { StudentGrid } from '@/components/students/StudentGrid';
import { getStudents } from '@/lib/public-data';

export default async function StudentsPage() {
  const students = await getStudents();

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 space-y-8">
      <header className="space-y-2 max-w-[60ch]">
        <h1 className="font-serif text-4xl sm:text-5xl tracking-tight text-ink">
          Profil Siswa
        </h1>
        <p className="text-base sm:text-lg text-ink-muted">
          Arahkan kursor atau ketuk tombol balik pada kartu untuk melihat sisi lain dan kutipan masing-masing teman sekelas.
        </p>
      </header>

      <StudentGrid students={students} />
    </section>
  );
}
