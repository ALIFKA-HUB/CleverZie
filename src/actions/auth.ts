'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdminUser } from '@/lib/security/require-admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

const signInSchema = z.object({
  email: z.string().trim().email('Alamat email admin tidak valid.'),
  password: z.string().min(1, 'Kata sandi wajib diisi.'),
});

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Authenticates an admin account created in Supabase Auth.
 */
export async function signInAdmin(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Email atau kata sandi tidak valid.',
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: 'Konfigurasi Supabase belum diatur pada environment server.',
    };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      error: 'Email atau kata sandi salah, atau akun belum terdaftar.',
    };
  }

  revalidatePath('/admin', 'layout');
  return { ok: true };
}

/**
 * Signs out the active admin session and redirects to /admin/login.
 */
export async function signOutAdmin(): Promise<void> {
  try {
    await requireAdminUser();
  } catch {
    // Still attempt signOut below so expired/partial session cookies are cleared.
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Best-effort cleanup before redirecting to login.
    }
  }

  revalidatePath('/admin', 'layout');
  redirect('/admin/login');
}
