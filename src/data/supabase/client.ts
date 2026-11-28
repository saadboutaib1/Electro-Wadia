import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

/**
 * Browser Supabase client using the PUBLIC anon key only.
 * All access control is enforced by Row Level Security and by the
 * security-definer RPCs in `supabase/migrations`. The service-role key
 * must never be used in this codebase.
 */
let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  if (!client) {
    if (!env.supabaseUrl || !env.supabaseAnonKey)
      throw new Error('Supabase is not configured (see .env.example).')
    client = createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'ew-auth' },
      global: { headers: { 'x-client-info': 'electro-wadia-web' } },
    })
  }
  return client
}

export const MEDIA_BUCKET = 'media'
