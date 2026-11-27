'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/security/require-admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const uuidSchema = z.string().uuid('ID tidak valid.');

export type ConfessAdminResult =
  | { ok: true }
  | { ok: false; error: string };

function revalidateConfessRoutes(confessId?: string): void {
  revalidatePath('/');
  revalidatePath('/confess');
  revalidatePath('/admin/confess');
  if (confessId) {
    revalidatePath(`/confess/${confessId}`);
  }
}

/**
 * Deletes a confess post (and cascades its replies) after admin verification.
 */
export async function deleteConfess(id: string): Promise<ConfessAdminResult> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID confess tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('confesses')
    .delete()
    .eq('id', idParsed.data);

  if (error) {
    return { ok: false, error: 'Gagal menghapus confess.' };
  }

  revalidateConfessRoutes(idParsed.data);
  return { ok: true };
}

/**
 * Deletes an individual reply from a confess thread after admin verification.
 */
export async function deleteReply(id: string): Promise<ConfessAdminResult> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const idParsed = uuidSchema.safeParse(id);
  if (!idParsed.success) {
    return { ok: false, error: 'ID balasan tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from('replies')
    .select('id, confess_id')
    .eq('id', idParsed.data)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: 'Balasan tidak ditemukan.' };
  }

  const { error } = await supabase
    .from('replies')
    .delete()
    .eq('id', idParsed.data);

  if (error) {
    return { ok: false, error: 'Gagal menghapus balasan.' };
  }

  revalidateConfessRoutes(existing.confess_id);
  return { ok: true };
}

/**
 * Toggles site_settings.is_confess_open after admin verification.
 */
export async function toggleConfessOpen(
  isOpen: boolean
): Promise<ConfessAdminResult> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = z.boolean().safeParse(isOpen);
  if (!parsed.success) {
    return { ok: false, error: 'Nilai status confess tidak valid.' };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('site_settings')
    .update({ is_confess_open: parsed.data })
    .eq('id', 1);

  if (error) {
    return { ok: false, error: 'Gagal mengubah status pengiriman confess.' };
  }

  revalidateConfessRoutes();
  revalidatePath('/admin/settings');
  return { ok: true };
}
