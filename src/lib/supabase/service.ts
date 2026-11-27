import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  UNCONFIGURED_SUPABASE_KEY,
  UNCONFIGURED_SUPABASE_URL,
  isServiceRoleConfigured,
  unconfiguredFetch,
} from './config';

export function createServiceSupabaseClient(): SupabaseClient {
  const configured = isServiceRoleConfigured();

  return createClient(
    configured
      ? process.env.NEXT_PUBLIC_SUPABASE_URL!
      : UNCONFIGURED_SUPABASE_URL,
    configured
      ? process.env.SUPABASE_SERVICE_ROLE_KEY!
      : UNCONFIGURED_SUPABASE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      ...(configured ? {} : { global: { fetch: unconfiguredFetch } }),
    }
  );
}
