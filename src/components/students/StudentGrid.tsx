'use client';

import { useMemo, useState } from 'react';
import { MagnifyingGlass, UsersThree } from '@phosphor-icons/react';
import type { Student } from '@/types/database';
import { filterStudents } from '@/components/students/student-helpers';
import { StudentCard } from '@/components/students/StudentCard';
import { StudentDetailModal } from '@/components/students/StudentDetailModal';

interface StudentGridProps {
  students: Student[];
}

export function StudentGrid({ students }: StudentGridProps) {
  const [query, setQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const filtered = useMemo(
    () => filterStudents(students, query),
    [students, query]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-hairline">
        <div className="w-full max-w-md">
          <label
            htmlFor="student-search"
            className="block text-sm font-medium text-ink mb-2"
          >
            Cari nama lengkap atau panggilan
          </label>
          <div className="relative">
            <MagnifyingGlass
              size={18}
              weight="regular"
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="student-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Contoh: Alifka atau Nony"
              className="h-11 w-full rounded-lg border border-hairline bg-surface pl-10 pr-4 text-base text-ink placeholder:text-ink-muted"
            />
          </div>
        </div>

        <p className="text-sm text-ink-muted">
          <span className="font-mono tabular-nums text-ink font-medium">
            {filtered.length}
          </span>{' '}
          siswa ditampilkan
        </p>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-7">
          {filtered.map((student, index) => (
            <StudentCard
              key={student.id}
              student={student}
              index={index}
              onSelect={setSelectedStudent}
            />
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-hairline rounded-sm p-8 text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-lg bg-subtle border border-hairline flex items-center justify-center text-ink-muted">
            <UsersThree size={22} weight="regular" aria-hidden="true" />
          </div>
          <p className="font-serif text-xl text-ink">
            {students.length === 0
              ? 'Daftar siswa belum tersedia'
              : 'Tidak ada siswa yang cocok'}
          </p>
          <p className="text-sm text-ink-muted">
            {students.length === 0
              ? 'Pengurus kelas bisa menambahkan profil siswa lewat panel admin.'
              : 'Coba periksa kembali ejaan nama lengkap atau nama panggilan.'}
          </p>
        </div>
      )}

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </div>
  );
}
