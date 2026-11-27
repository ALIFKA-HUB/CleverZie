import { isSupabaseConfigured } from '@/lib/supabase/config';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface AdminUser {
  id: string;
  email?: string;
}

/**
 * Pure guard that asserts an authenticated user object exists.
 */
export function assertAuthenticatedUser(
  user: { id?: string | null; email?: string | null } | null | undefined
): AdminUser {
  if (!user || !user.id) {
    throw new Error('Unauthorized');
  }

  return {
    id: user.id,
    email: user.email ?? undefined,
  };
}

/**
 * Verifies the current Supabase Auth session on the server before any admin mutation.
 */
export async function requireAdminUser(): Promise<AdminUser> {
  if (!isSupabaseConfigured()) {
    throw new Error('Unauthorized');
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    throw new Error('Unauthorized');
  }

  return assertAuthenticatedUser(data.user);
}
