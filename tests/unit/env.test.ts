import { describe, it, expect } from 'vitest'
import { parseEnv } from '../../src/shared/lib/env'

describe('parseEnv', () => {
  it('accepts a complete Supabase configuration', () => {
    const parsed = parseEnv({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key',
      VITE_APP_ENV: 'staging',
    })
    expect(parsed.VITE_SUPABASE_URL).toBe('https://example.supabase.co')
    expect(parsed.VITE_SUPABASE_ANON_KEY).toBe('anon-key')
    expect(parsed.VITE_APP_ENV).toBe('staging')
  })

  it('defaults VITE_APP_ENV to local when absent', () => {
    const parsed = parseEnv({})
    expect(parsed.VITE_APP_ENV).toBe('local')
    expect(parsed.VITE_SUPABASE_URL).toBeUndefined()
    expect(parsed.VITE_SUPABASE_ANON_KEY).toBeUndefined()
  })

  it('treats blank strings as absent', () => {
    const parsed = parseEnv({ VITE_SUPABASE_URL: '  ', VITE_SUPABASE_ANON_KEY: '' })
    expect(parsed.VITE_SUPABASE_URL).toBeUndefined()
    expect(parsed.VITE_SUPABASE_ANON_KEY).toBeUndefined()
  })

  it('rejects a malformed Supabase URL', () => {
    expect(() =>
      parseEnv({ VITE_SUPABASE_URL: 'not-a-url', VITE_SUPABASE_ANON_KEY: 'anon-key' }),
    ).toThrow()
  })

  it('rejects a half configured pair naming the missing variable', () => {
    expect(() => parseEnv({ VITE_SUPABASE_URL: 'https://example.supabase.co' })).toThrow(
      /VITE_SUPABASE_ANON_KEY/,
    )
    expect(() => parseEnv({ VITE_SUPABASE_ANON_KEY: 'anon-key' })).toThrow(
      /VITE_SUPABASE_URL/,
    )
  })

  it('rejects an unknown VITE_APP_ENV', () => {
    expect(() => parseEnv({ VITE_APP_ENV: 'qa' })).toThrow()
  })

  it('leaves VITE_GOOGLE_BOOKS_KEY unset without throwing', () => {
    expect(parseEnv({}).VITE_GOOGLE_BOOKS_KEY).toBeUndefined()
    expect(parseEnv({ VITE_GOOGLE_BOOKS_KEY: '' }).VITE_GOOGLE_BOOKS_KEY).toBeUndefined()
    expect(parseEnv({ VITE_GOOGLE_BOOKS_KEY: '   ' }).VITE_GOOGLE_BOOKS_KEY).toBeUndefined()
  })
})
