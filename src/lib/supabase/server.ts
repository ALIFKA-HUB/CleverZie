import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import {
  UNCONFIGURED_SUPABASE_KEY,
  UNCONFIGURED_SUPABASE_URL,
  isSupabaseConfigured,
  unconfiguredFetch,
} from './config';

export async function createServerSupabaseClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  const configured = isSupabaseConfigured();

  return createServerClient(
    configured
      ? process.env.NEXT_PUBLIC_SUPABASE_URL!
      : UNCONFIGURED_SUPABASE_URL,
    configured
      ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      : UNCONFIGURED_SUPABASE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component where cookies cannot be mutated.
          }
        },
      },
      ...(configured ? {} : { global: { fetch: unconfiguredFetch } }),
    }
  );
}
