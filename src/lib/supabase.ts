/**
 * Browser Supabase Client (Publishable Anon Key Only)
 * Never uses SUPABASE_SERVICE_ROLE_KEY or server secrets.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

let browserClient: SupabaseClient | null = null;

export function isBrowserSupabaseConfigured(): boolean {
  const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();
  return Boolean(url && anonKey);
}

export function getBrowserSupabase(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (!isBrowserSupabaseConfigured()) return null;
  if (!browserClient) {
    const url = String(import.meta.env.VITE_SUPABASE_URL).trim();
    const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY).trim();
    browserClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return browserClient;
}
