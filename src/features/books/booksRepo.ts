import { z } from 'zod'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import type { OfflineMediaItem } from '../../shared/lib/offlineQueue'
import { getSupabaseClient } from '../../shared/supabase/client'
import { DEMO_USER_ID, demoData } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'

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
  progress: z.number().int().min(0).max(100).optional(),
  pinned: z.boolean().optional(),
  notes: z.string().nullable().optional(),
  source: sourceSchema,
  match_state: matchStateSchema,
  external_id: z.string().nullable(),
  cover_id: z.string().nullable(),
})

export const bookUpdateSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  creator: z.string().trim().max(300).nullable().optional(),
  year: z.number().int().min(0).max(9999).nullable().optional(),
  status: statusSchema.optional(),
  progress: z.number().int().min(0).max(100).optional(),
  pinned: z.boolean().optional(),
  notes: z.string().max(20000).nullable().optional(),
  source: sourceSchema.optional(),
  match_state: matchStateSchema.optional(),
  external_id: z.string().max(200).nullable().optional(),
  cover_id: z.string().max(200).nullable().optional(),
})

export type NewBookInput = z.input<typeof newBookSchema>
export type BookRecord = z.infer<typeof bookRecordSchema>
export type BookUpdate = z.infer<typeof bookUpdateSchema>
export type RepoMode = 'demo' | 'authenticated'

export type UpdateBook = (
  id: string,
  updates: Partial<BookRecord>,
) => Promise<BookRecord | null>

export type BooksRepo = {
  list: () => Promise<BookRecord[]>
  add: (input: NewBookInput) => Promise<BookRecord | null>
  updateBook?: UpdateBook
  remove: (id: string) => Promise<void>
}

export type FullBooksRepo = BooksRepo & { updateBook: UpdateBook }

type DemoActivity = {
  type: string
  ref_id: string
  section: string
  summary: string
  visibility: 'private'
  timestamp: string
}

const demoStore = new Map<string, BookRecord[]>()
const demoActivities = new Map<string, DemoActivity[]>()

export function listDemoBookActivities(userId: string): DemoActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

function writeDemoActivity(userId: string, type: string, refId: string, summary: string) {
  const rows = demoActivities.get(userId) ?? []
  rows.push({
    type,
    ref_id: refId,
    section: 'books',
    summary,
    visibility: 'private',
    timestamp: new Date().toISOString(),
  })
  demoActivities.set(userId, rows)
}

function seedDemoBooks(userId: string): BookRecord[] {
  const authState = useAuthStore.getState()
  if (authState.isDemoMode && userId === DEMO_USER_ID) {
    return authState.demoData.books
  }

  const existing = demoStore.get(userId)
  if (existing) return existing
  const seeded = demoData.books.map((book) => ({ ...book, user_id: userId }))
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
  const creator =
    typeof row.author === 'string'
      ? row.author
      : typeof row.creator === 'string'
        ? row.creator
        : null

  return bookRecordSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    client_id: String(row.client_id ?? row.id ?? ''),
    title: String(row.title ?? 'Untitled'),
    creator,
    year: typeof row.year === 'number' ? row.year : null,
    status: row.status ?? 'want',
    progress: typeof row.progress_pct === 'number' ? row.progress_pct : undefined,
    pinned: typeof row.pinned === 'boolean' ? row.pinned : undefined,
    notes: typeof row.notes === 'string' ? row.notes : null,
    source: row.source ?? 'manual',
    match_state: row.match_state ?? 'none',
    external_id: typeof row.external_id === 'string' ? row.external_id : null,
    cover_id: typeof row.cover_id === 'string' ? row.cover_id : null,
  })
}

function toBookRowPatch(updates: BookUpdate): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  if (updates.title !== undefined) patch.title = updates.title
  if (updates.creator !== undefined) patch.author = updates.creator
  if (updates.year !== undefined) patch.year = updates.year
  if (updates.status !== undefined) patch.status = updates.status
  if (updates.progress !== undefined) patch.progress_pct = updates.progress
  if (updates.pinned !== undefined) patch.pinned = updates.pinned
  if (updates.notes !== undefined) patch.notes = updates.notes
  if (updates.source !== undefined) patch.source = updates.source
  if (updates.match_state !== undefined) patch.match_state = updates.match_state
  if (updates.external_id !== undefined) patch.external_id = updates.external_id
  if (updates.cover_id !== undefined) patch.cover_id = updates.cover_id
  return patch
}

export function createBooksRepo({
  mode,
  userId: requestedUserId,
}: {
  mode: RepoMode
  userId: string
}): FullBooksRepo {
  const isDemoMode = useAuthStore.getState().isDemoMode
  const userId = isDemoMode ? DEMO_USER_ID : requestedUserId

  if (mode === 'demo' || isDemoMode) {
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
      async updateBook(id, updates) {
        const parsed = bookUpdateSchema.parse(updates)
        const books = seedDemoBooks(userId)
        const index = books.findIndex((book) => book.id === id)
        const current = books[index]
        if (!current) return null

        const updated = bookRecordSchema.parse({ ...current, ...parsed })
        books[index] = updated

        const type =
          parsed.status === 'finished'
            ? 'book_finished'
            : parsed.status
              ? 'book_status'
              : 'book_updated'
        writeDemoActivity(userId, type, updated.id, `Updated ${updated.title}`)
        return updated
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
    async updateBook(id, updates) {
      const parsed = bookUpdateSchema.parse(updates)
      const client = getSupabaseClient()
      if (!client) return null

      const patch = toBookRowPatch(parsed)
      if (Object.keys(patch).length === 0) return null

      const { data, error } = await client
        .from('books')
        .update(patch)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()
      if (error) throw new Error(error.message)

      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Book update returned no row')

      const record = bookFromRow(row, userId)
      const type =
        parsed.status === 'finished'
          ? 'book_finished'
          : parsed.status
            ? 'book_status'
            : 'book_updated'
      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type,
        ref_id: record.id,
        section: 'books',
        summary: `Updated ${record.title}`,
        visibility: 'private',
      })
      if (activityError) throw new Error(activityError.message)

      return record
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
