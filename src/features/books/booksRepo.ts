import { z } from 'zod'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import type { OfflineMediaItem } from '../../shared/lib/offlineQueue'
import { getSupabaseClient } from '../../shared/supabase/client'

const sourceSchema = z.enum(['manual', 'search', 'import'])
const matchStateSchema = z.enum(['none', 'pending', 'suggested', 'confirmed', 'kept'])
const statusSchema = z.enum(['want', 'reading', 'finished'])

export const newBookSchema = z.object({
  client_id: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  creator: z.string().trim().max(300).nullable().optional(),
  year: z.number().int().min(0).max(9999).nullable().optional(),
  status: statusSchema.default('want'),
  source: sourceSchema.default('manual'),
  match_state: matchStateSchema.default('none'),
  external_id: z.string().max(200).nullable().optional(),
  cover_id: z.string().max(200).nullable().optional(),
})

export const bookRecordSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  client_id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().nullable(),
  year: z.number().int().nullable(),
  status: statusSchema,
  source: sourceSchema,
  match_state: matchStateSchema,
  external_id: z.string().nullable(),
  cover_id: z.string().nullable(),
})

export type NewBookInput = z.input<typeof newBookSchema>
export type BookRecord = z.infer<typeof bookRecordSchema>
export type RepoMode = 'demo' | 'authenticated'

export type BooksRepo = {
  list: () => Promise<BookRecord[]>
  add: (input: NewBookInput) => Promise<BookRecord | null>
  remove: (id: string) => Promise<void>
}

const demoStore = new Map<string, BookRecord[]>()

function seedDemoBooks(userId: string): BookRecord[] {
  const existing = demoStore.get(userId)
  if (existing) return existing
  const seeded: BookRecord[] = [
    {
      id: '00000000-0000-4000-8000-000000000101',
      user_id: userId,
      client_id: '00000000-0000-4000-8000-000000000101',
      title: 'Meditations',
      creator: 'Marcus Aurelius',
      year: 180,
      status: 'reading',
      source: 'manual',
      match_state: 'none',
      external_id: null,
      cover_id: null,
    },
  ]
  demoStore.set(userId, seeded)
  return seeded
}

function toOfflineBook(
  input: z.output<typeof newBookSchema>,
  userId: string
): OfflineMediaItem {
  return {
    client_id: input.client_id,
    user_id: userId,
    kind: 'book',
    title: input.title,
    creator: input.creator ?? null,
    year: input.year ?? null,
    status: input.status,
    source: input.source,
    match_state: input.match_state,
  }
}

function bookFromRow(row: Record<string, unknown>, userId: string): BookRecord {
  return bookRecordSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    client_id: String(row.client_id ?? row.id ?? ''),
    title: String(row.title ?? 'Untitled'),
    creator: typeof row.author === 'string' ? row.author : null,
    year: null,
    status: 'want',
    source: row.source ?? 'manual',
    match_state: row.match_state ?? 'none',
    external_id: typeof row.external_id === 'string' ? row.external_id : null,
    cover_id: typeof row.cover_id === 'string' ? row.cover_id : null,
  })
}

export function createBooksRepo({
  mode,
  userId,
}: {
  mode: RepoMode
  userId: string
}): BooksRepo {
  if (mode === 'demo') {
    return {
      async list() {
        return [...seedDemoBooks(userId)]
      },
      async add(input) {
        const parsed = newBookSchema.parse(input)
        const record: BookRecord = {
          id: parsed.client_id,
          user_id: userId,
          client_id: parsed.client_id,
          title: parsed.title,
          creator: parsed.creator ?? null,
          year: parsed.year ?? null,
          status: parsed.status,
          source: parsed.source,
          match_state: parsed.match_state,
          external_id: parsed.external_id ?? null,
          cover_id: parsed.cover_id ?? null,
        }
        seedDemoBooks(userId).push(record)
        return record
      },
      async remove(id) {
        const books = seedDemoBooks(userId)
        const index = books.findIndex((book) => book.id === id)
        if (index >= 0) books.splice(index, 1)
      },
    }
  }

  return {
    async list() {
      const client = getSupabaseClient()
      if (!client) return []
      const { data, error } = await client
        .from('books')
        .select('*')
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) =>
        bookFromRow(row, userId)
      )
    },
    async add(input) {
      const parsed = newBookSchema.parse(input)
      const client = getSupabaseClient()
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      if (!client || offline) {
        enqueueItem(toOfflineBook(parsed, userId))
        return null
      }

      const { data, error } = await client
        .from('books')
        .insert({
          user_id: userId,
          client_id: parsed.client_id,
          title: parsed.title,
          author: parsed.creator ?? null,
          source: parsed.source,
          match_state: parsed.match_state,
          external_id: parsed.external_id ?? null,
          cover_id: parsed.cover_id ?? null,
        })
        .select()
        .single()
      if (error) throw new Error(error.message)

      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Book insert returned no row')

      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type: 'book_added',
        ref_id: row.id,
        section: 'books',
        summary: `Added ${parsed.title}`,
        visibility: 'private',
      })
      if (activityError) throw new Error(activityError.message)

      return bookFromRow(row, userId)
    },
    async remove(id) {
      const client = getSupabaseClient()
      if (!client) return
      const { error } = await client
        .from('books')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
    },
  }
}
