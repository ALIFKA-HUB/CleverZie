'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/security/require-admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const uuidSchema = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'ID tidak valid.'
  );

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
  const { data: existing, error: fetchError } = await supabase
    .from('replies')
    .select('id, confess_id')
    .eq('id', idParsed.data)
    .maybeSingle();

  if (fetchError) {
    return { ok: false, error: 'Gagal memeriksa data balasan.' };
  }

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

  const updatedAt = new Date().toISOString();
  const supabase = await createServerSupabaseClient();
  const updateQuery = supabase
    .from('site_settings')
    .update({ is_confess_open: parsed.data, updated_at: updatedAt })
    .eq('id', 1);

  if (typeof updateQuery.select === 'function') {
    const { data, error } = await updateQuery.select('id').maybeSingle();
    if (error) {
      return { ok: false, error: 'Gagal mengubah status pengiriman confess.' };
    }
    if (!data) {
      const { error: upsertError } = await supabase
        .from('site_settings')
        .upsert(
          { id: 1, is_confess_open: parsed.data, updated_at: updatedAt },
          { onConflict: 'id' }
        );
      if (upsertError) {
        return { ok: false, error: 'Gagal mengubah status pengiriman confess.' };
      }
    }
  } else {
    const { error } = await updateQuery;
    if (error) {
      return { ok: false, error: 'Gagal mengubah status pengiriman confess.' };
    }
  }

  revalidatePath('/', 'layout');
  revalidateConfessRoutes();
  revalidatePath('/confess/[id]', 'page');
  revalidatePath('/admin/settings');
  return { ok: true };
}
