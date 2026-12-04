'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { cleanupUnreferencedStoragePaths } from '@/lib/media/server-cleanup';
import { requireAdminUser } from '@/lib/security/require-admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { studentInputSchema, type StudentInput } from '@/lib/validations/schemas';
import type { Student } from '@/types/database';

const optionalMediaString = z
  .string()
  .trim()
  .max(500, 'Path media maksimal 500 karakter.')
  .optional()
  .nullable()
  .transform((value) => (value ? value : null));

const studentActionSchema = studentInputSchema.extend({
  formal_photo_url: optionalMediaString,
  formal_photo_path: optionalMediaString,
  candid_photo_url: optionalMediaString,
  candid_photo_path: optionalMediaString,
});

const studentIdSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'ID siswa tidak valid.'
  );

export interface StudentActionInput extends StudentInput {
  formal_photo_url?: string | null;
  formal_photo_path?: string | null;
  candid_photo_url?: string | null;
  candid_photo_path?: string | null;
}

export type StudentActionResult<T = Student> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

function revalidateStudentRoutes(): void {
  revalidatePath('/');
  revalidatePath('/siswa');
  revalidatePath('/admin/siswa');
}

function formatStudentDbError(error: { code?: string; message: string }): string {
  if (error.code === '23505') {
    return 'Nomor absen tersebut sudah dipakai siswa lain.';
  }
  return error.message || 'Gagal menyimpan data siswa.';
}

/**
 * Creates a new student profile after verifying the admin session.
 */
export async function createStudent(
  payload: StudentActionInput
): Promise<StudentActionResult<Student>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = studentActionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data siswa tidak valid.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from('students')
    .insert({
      absent_number: parsed.data.absent_number,
      full_name: parsed.data.full_name,
      nickname: parsed.data.nickname,
      birth_date: parsed.data.birth_date,
      role_title: parsed.data.role_title,
      quote: parsed.data.quote,
      social_links_json: parsed.data.social_links_json,
      formal_photo_url: parsed.data.formal_photo_url,
      formal_photo_path: parsed.data.formal_photo_path,
      candid_photo_url: parsed.data.candid_photo_url,
      candid_photo_path: parsed.data.candid_photo_path,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: formatStudentDbError(error ?? { message: 'Gagal menambahkan siswa.' }),
    };
  }

  revalidateStudentRoutes();
  return { ok: true, data: data as Student };
}

/**
 * Updates an existing student profile and cleans up replaced or removed photos in class-media.
 */
export async function updateStudent(
  id: string,
  payload: StudentActionInput
): Promise<StudentActionResult<Student>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = studentIdSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID siswa tidak valid.' };
  }

  const parsed = studentActionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Data siswa tidak valid.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('students')
    .select('id, formal_photo_path, candid_photo_path')
    .eq('id', idParsed.data)
    .single();

  if (fetchError || !existing) {
    return { ok: false, error: 'Siswa tidak ditemukan.' };
  }

  const { data: updated, error: updateError } = await supabase
    .from('students')
    .update({
      absent_number: parsed.data.absent_number,
      full_name: parsed.data.full_name,
      nickname: parsed.data.nickname,
      birth_date: parsed.data.birth_date,
      role_title: parsed.data.role_title,
      quote: parsed.data.quote,
      social_links_json: parsed.data.social_links_json,
      formal_photo_url: parsed.data.formal_photo_url,
      formal_photo_path: parsed.data.formal_photo_path,
      candid_photo_url: parsed.data.candid_photo_url,
      candid_photo_path: parsed.data.candid_photo_path,
    })
    .eq('id', idParsed.data)
    .select('*')
    .single();

  if (updateError || !updated) {
    return {
      ok: false,
      error: formatStudentDbError(updateError ?? { message: 'Gagal memperbarui siswa.' }),
    };
  }

  const obsoletePaths: string[] = [];
  if (
    existing.formal_photo_path &&
    existing.formal_photo_path !== parsed.data.formal_photo_path
  ) {
    obsoletePaths.push(existing.formal_photo_path);
  }
  if (
    existing.candid_photo_path &&
    existing.candid_photo_path !== parsed.data.candid_photo_path
  ) {
    obsoletePaths.push(existing.candid_photo_path);
  }

  if (obsoletePaths.length > 0) {
    await cleanupUnreferencedStoragePaths(supabase, obsoletePaths);
  }

  revalidateStudentRoutes();
  return { ok: true, data: updated as Student };
}

/**
 * Deletes a student profile and cleans up any formal/candid storage objects in class-media.
 */
export async function deleteStudent(id: string): Promise<StudentActionResult<void>> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = studentIdSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID siswa tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing, error: fetchError } = await supabase
    .from('students')
    .select('id, formal_photo_path, candid_photo_path')
    .eq('id', idParsed.data)
    .single();

  if (fetchError || !existing) {
    return { ok: false, error: 'Siswa tidak ditemukan.' };
  }

  const { error: deleteError } = await supabase
    .from('students')
    .delete()
    .eq('id', idParsed.data);

  if (deleteError) {
    return { ok: false, error: 'Gagal menghapus data siswa.' };
  }

  await cleanupUnreferencedStoragePaths(supabase, [
    existing.formal_photo_path,
    existing.candid_photo_path,
  ]);

  revalidateStudentRoutes();
  return { ok: true };
}
