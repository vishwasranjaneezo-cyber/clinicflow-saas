import { createBrowserClient } from '@supabase/ssr';

function cleanEnv(val: string | undefined): string {
  return (val || '')
    .replace(/[^\x21-\x7E]/g, '')
    .replace(/^["']|["']$/g, '')
    .replace(/\/$/, '');
}

export function createClient() {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL) || 'https://placeholder.supabase.co';
  const key = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) || 'placeholder-anon-key';
  return createBrowserClient(url, key);
}
