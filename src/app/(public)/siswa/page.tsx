import { ScrapbookPageHeader } from '@/components/scrapbook/ScrapbookPageHeader';
import { StudentGrid } from '@/components/students/StudentGrid';
import { getStudents } from '@/lib/public-data';

export default async function StudentsPage() {
  const students = await getStudents();

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 space-y-8">
      <ScrapbookPageHeader
        title="Profil Siswa"
        description="Arahkan kursor atau ketuk tombol balik pada kartu untuk melihat sisi lain dan kutipan masing-masing teman sekelas."
        note={`${students.length} penghuni kelas`}
        motif="siswa"
      />

      <StudentGrid students={students} />
    </section>
  );
}
