import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

function cleanEnv(val: string | undefined): string {
  return (val || '')
    .replace(/[\r\n\t\s]+/g, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\/$/, '');
}

export async function createServerSupabase() {
  const cookieStore = await cookies();
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) || 'https://placeholder.supabase.co';
  const key = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || 'placeholder-anon-key';

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component; safe to ignore when middleware refreshes sessions
        }
      },
    },
  });
}
