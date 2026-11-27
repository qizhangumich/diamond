'use client'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { site, hasBackend } from '@/config/site'

let client: SupabaseClient | null = null

/** Browser Supabase client (anon key). Returns null when no backend is configured. */
export function getSupabase(): SupabaseClient | null {
  if (!hasBackend) return null
  if (!client) {
    client = createClient(site.supabaseUrl, site.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'gld-admin-auth' },
    })
  }
  return client
}
