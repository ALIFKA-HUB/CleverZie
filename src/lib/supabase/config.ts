export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export const UNCONFIGURED_SUPABASE_URL = 'https://placeholder.supabase.co';
export const UNCONFIGURED_SUPABASE_KEY = 'placeholder-key';

export const unconfiguredFetch: typeof fetch = async () =>
  new Response(
    JSON.stringify({
      message: 'Supabase environment variables are not configured.',
    }),
    {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    }
  );
