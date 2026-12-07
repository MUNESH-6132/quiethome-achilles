import { z } from 'zod'

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url().optional(),
  VITE_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  VITE_APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
  VITE_GOOGLE_BOOKS_KEY: z.string().min(1).optional(),
})

export type AppEnv = z.infer<typeof envSchema>

export type RawEnv = {
  VITE_SUPABASE_URL?: string | undefined
  VITE_SUPABASE_ANON_KEY?: string | undefined
  VITE_APP_ENV?: string | undefined
  VITE_GOOGLE_BOOKS_KEY?: string | undefined
}

function blankToUndefined(value: string | undefined): string | undefined {
  if (value === undefined) return undefined
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

export function parseEnv(raw: RawEnv): AppEnv {
  const parsed = envSchema.parse({
    VITE_SUPABASE_URL: blankToUndefined(raw.VITE_SUPABASE_URL),
    VITE_SUPABASE_ANON_KEY: blankToUndefined(raw.VITE_SUPABASE_ANON_KEY),
    VITE_APP_ENV: blankToUndefined(raw.VITE_APP_ENV),
    VITE_GOOGLE_BOOKS_KEY: blankToUndefined(raw.VITE_GOOGLE_BOOKS_KEY),
  })

  const hasUrl = Boolean(parsed.VITE_SUPABASE_URL)
  const hasKey = Boolean(parsed.VITE_SUPABASE_ANON_KEY)

  if (hasUrl !== hasKey) {
    const missing = hasUrl ? 'VITE_SUPABASE_ANON_KEY' : 'VITE_SUPABASE_URL'
    throw new Error(`Supabase env misconfigured: ${missing} is missing.`)
  }

  return parsed
}

export const env: AppEnv = parseEnv({
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_APP_ENV: import.meta.env.VITE_APP_ENV,
  VITE_GOOGLE_BOOKS_KEY: import.meta.env.VITE_GOOGLE_BOOKS_KEY,
})

export const hasSupabaseEnv = Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
