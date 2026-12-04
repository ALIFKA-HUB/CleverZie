'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { cleanupUnreferencedStoragePaths } from '@/lib/media/server-cleanup';
import { requireAdminUser } from '@/lib/security/require-admin';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import {
  siteSettingsInputSchema,
  type SiteSettingsInput,
} from '@/lib/validations/schemas';
import type { SiteSettings } from '@/types/database';

const optionalMediaString = z
  .string()
  .trim()
  .max(500, 'Path media maksimal 500 karakter.')
  .optional()
  .nullable()
  .transform((value) => (value ? value : null));

const siteSettingsActionSchema = siteSettingsInputSchema.extend({
  hero_image_url: optionalMediaString,
  hero_image_path: optionalMediaString,
});

export interface SiteSettingsActionInput extends SiteSettingsInput {
  hero_image_url?: string | null;
  hero_image_path?: string | null;
}

export type SiteSettingsActionResult =
  | { ok: true; data: SiteSettings }
  | { ok: false; error: string };

/**
 * Updates the singleton site_settings row (id = 1), cleans up any replaced hero photo,
 * and revalidates all affected public routes.
 */
export async function updateSiteSettings(
  payload: SiteSettingsActionInput
): Promise<SiteSettingsActionResult> {
  try {
    await requireAdminUser();
  } catch {
    return { ok: false, error: 'Unauthorized' };
  }

  const parsed = siteSettingsActionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Pengaturan web tidak valid.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from('site_settings')
    .select('id, hero_image_path')
    .eq('id', 1)
    .maybeSingle();

  const { data: updated, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        id: 1,
        class_name: parsed.data.class_name,
        edition_label: parsed.data.edition_label,
        tagline: parsed.data.tagline,
        homeroom_teacher: parsed.data.homeroom_teacher,
        instagram_url: parsed.data.instagram_url,
        core_committee_json: parsed.data.core_committee_json,
        is_confess_open: parsed.data.is_confess_open,
        hero_image_url: parsed.data.hero_image_url,
        hero_image_path: parsed.data.hero_image_path,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single();

  if (error || !updated) {
    return {
      ok: false,
      error: error?.message ?? 'Gagal menyimpan pengaturan website.',
    };
  }

  if (
    existing?.hero_image_path &&
    existing.hero_image_path !== parsed.data.hero_image_path
  ) {
    await cleanupUnreferencedStoragePaths(supabase, [existing.hero_image_path]);
  }

  revalidatePath('/', 'layout');
  revalidatePath('/');
  revalidatePath('/siswa');
  revalidatePath('/galeri');
  revalidatePath('/confess');
  revalidatePath('/admin/settings');
  revalidatePath('/admin/confess');

  return { ok: true, data: updated as SiteSettings };
}
