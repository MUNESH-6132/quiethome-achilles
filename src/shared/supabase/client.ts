import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { env, hasSupabaseEnv } from '../lib/env'

export type AppSupabaseClient = SupabaseClient

let cached: AppSupabaseClient | null = null

export const isMockMode = !hasSupabaseEnv

export function getSupabaseClient(): AppSupabaseClient | null {
  if (!hasSupabaseEnv) return null
  if (cached) return cached

  const url = env.VITE_SUPABASE_URL
  const anonKey = env.VITE_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null

  cached = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  })
  return cached
}
