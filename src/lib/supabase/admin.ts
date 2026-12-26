import { createClient } from '@supabase/supabase-js';

function cleanEnv(val: string | undefined): string {
  return (val || '')
    .replace(/[\r\n\t\s]+/g, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\/$/, '');
}

export function createAdminSupabase() {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
