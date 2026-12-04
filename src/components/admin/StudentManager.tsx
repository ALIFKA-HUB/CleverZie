'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  UserCircle,
  WarningCircle,
} from '@phosphor-icons/react';
import { deleteStudent } from '@/actions/students';
import { formatAbsentNumber } from '@/components/students/student-helpers';
import type { Student } from '@/types/database';
import { StudentFormModal } from './StudentFormModal';

interface StudentManagerProps {
  students: Student[];
}

export function StudentManager({ students }: StudentManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [modalKey, setModalKey] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;

    if (/^#?0\d+$/.test(q)) {
      const normalizedDigits = q.replace(/^#/, '');
      return students.filter((student) => {
        const paddedAbsent = String(student.absent_number).padStart(2, '0');
        const formattedAbsent = formatAbsentNumber(
          student.absent_number
        ).toLowerCase();
        return (
          paddedAbsent === normalizedDigits ||
          formattedAbsent === `#${normalizedDigits}`
        );
      });
    }

    return students.filter((student) => {
      const formattedAbsent = formatAbsentNumber(
        student.absent_number
      ).toLowerCase();
      const paddedAbsent = String(student.absent_number).padStart(2, '0');

      return (
        student.full_name.toLowerCase().includes(q) ||
        student.nickname.toLowerCase().includes(q) ||
        (student.role_title?.toLowerCase().includes(q) ?? false) ||
        formattedAbsent.includes(q) ||
        paddedAbsent.includes(q) ||
        String(student.absent_number).includes(q)
      );
    });
  }, [students, searchQuery]);

  function openCreateModal() {
    setEditingStudent(null);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  function openEditModal(student: Student) {
    setEditingStudent(student);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  }

  async function handleConfirmDelete(id: string) {
    setDeletingId(id);
    setActionError(null);

    try {
      const result = await deleteStudent(id);

      if (!result.ok) {
        setActionError(result.error);
        return;
      }

      setConfirmDeleteId(null);
      router.refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : 'Gagal menghapus siswa.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1F1C1A]">
            Kelola Profil Siswa
          </h1>
          <p className="mt-1 text-sm text-[#5C554F]">
            Total terdaftar:{' '}
            <span className="font-mono font-medium tabular-nums text-[#1F1C1A]">
              {students.length}
            </span>{' '}
            siswa
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B83822] px-4 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18]"
        >
          <Plus size={18} weight="regular" aria-hidden="true" />
          <span>Tambah Siswa</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#E5E2DC] bg-[#FFFFFF] p-4">
        <label
          htmlFor="admin-student-search"
          className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
        >
          Cari siswa
        </label>
        <div className="relative max-w-md">
          <MagnifyingGlass
            size={18}
            weight="regular"
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#5C554F]"
          />
          <input
            id="admin-student-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, panggilan, atau absen..."
            className="h-10 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] pr-3 pl-9 text-sm text-[#1F1C1A]"
          />
        </div>
      </div>

      {actionError ? (
        <div className="flex items-center gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-4 py-3 text-sm text-[#B83822]">
          <WarningCircle size={18} weight="regular" className="shrink-0" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-[#FFFFFF]">
        {filteredStudents.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#5C554F]">
            {students.length === 0
              ? 'Belum ada data siswa. Klik Tambah Siswa untuk mulai mengisi.'
              : 'Tidak ada siswa yang cocok dengan kata kunci pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E2DC] bg-[#F8F7F5] text-[#5C554F]">
                  <th className="px-4 py-3 font-medium">Absen</th>
                  <th className="px-4 py-3 font-medium">Siswa</th>
                  <th className="px-4 py-3 font-medium">Jabatan</th>
                  <th className="px-4 py-3 font-medium">Status Foto</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-[#F8F7F5]/60">
                    <td className="px-4 py-3 font-mono text-sm tabular-nums text-[#5C554F]">
                      #{String(student.absent_number).padStart(2, '0')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded border border-[#E5E2DC] bg-[#F8F7F5]">
                          {student.formal_photo_url ? (
                            <Image
                              src={student.formal_photo_url}
                              alt={student.full_name}
                              fill
                              sizes="36px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#5C554F]">
                              <UserCircle size={20} weight="regular" />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-[#1F1C1A]">
                            {student.full_name}
                          </p>
                          <p className="text-xs text-[#5C554F]">
                            {student.nickname}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#5C554F]">
                      {student.role_title ?? '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span
                          className={`rounded px-2 py-0.5 ${
                            student.formal_photo_url
                              ? 'bg-[#F8F7F5] text-[#1F1C1A] border border-[#E5E2DC]'
                              : 'bg-[#FDF3F1] text-[#B83822]'
                          }`}
                        >
                          {student.formal_photo_url
                            ? 'Formal siap'
                            : 'Formal kosong'}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 ${
                            student.candid_photo_url
                              ? 'bg-[#F8F7F5] text-[#1F1C1A] border border-[#E5E2DC]'
                              : 'bg-[#F8F7F5] text-[#5C554F]'
                          }`}
                        >
                          {student.candid_photo_url
                            ? 'Sisi lain siap'
                            : 'Sisi lain kosong'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteId === student.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingId === student.id}
                            onClick={() => void handleConfirmDelete(student.id)}
                            className="h-8 cursor-pointer whitespace-nowrap rounded-lg bg-[#B83822] px-3 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18] disabled:opacity-60"
                          >
                            {deletingId === student.id
                              ? 'Menghapus...'
                              : 'Ya, Hapus'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === student.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 cursor-pointer rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
                          >
                            <PencilSimple size={14} weight="regular" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(student.id)}
                            aria-label={`Hapus ${student.full_name}`}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-xs font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
                          >
                            <Trash size={14} weight="regular" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <StudentFormModal
        key={modalKey}
        open={modalOpen}
        student={editingStudent}
        onClose={() => setModalOpen(false)}
        onSaved={() => router.refresh()}
      />
    </div>
  );
}
