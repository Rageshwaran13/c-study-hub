import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const isSupabaseConfigured =
  Boolean(rawUrl) &&
  Boolean(rawKey) &&
  !rawUrl.includes('your-project') &&
  !rawUrl.includes('placeholder') &&
  !rawKey.includes('your-supabase-anon-key') &&
  !rawKey.includes('missing-anon-key')

export const supa = createClient(
  rawUrl || 'http://localhost:54321',
  rawKey || 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)
