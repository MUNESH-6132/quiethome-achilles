import { z } from 'zod'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import type { OfflineMediaItem } from '../../shared/lib/offlineQueue'
import { getSupabaseClient } from '../../shared/supabase/client'

const sourceSchema = z.enum(['manual', 'search', 'import'])
const matchStateSchema = z.enum(['none', 'pending', 'suggested', 'confirmed', 'kept'])
const statusSchema = z.enum(['watchlist', 'watching', 'watched'])
const mediaTypeSchema = z.enum(['movie', 'tv'])

export const newTitleSchema = z.object({
  client_id: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  creator: z.string().trim().max(300).nullable().optional(),
  year: z.number().int().min(0).max(9999).nullable().optional(),
  media_type: mediaTypeSchema.default('movie'),
  status: statusSchema.default('watchlist'),
  source: sourceSchema.default('manual'),
  match_state: matchStateSchema.default('none'),
  external_id: z.string().max(200).nullable().optional(),
  cover_id: z.string().max(200).nullable().optional(),
})

export const titleRecordSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  client_id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().nullable(),
  year: z.number().int().nullable(),
  media_type: mediaTypeSchema,
  status: statusSchema,
  source: sourceSchema,
  match_state: matchStateSchema,
  external_id: z.string().nullable(),
  cover_id: z.string().nullable(),
})

export type NewTitleInput = z.input<typeof newTitleSchema>
export type TitleRecord = z.infer<typeof titleRecordSchema>

export type TitlesRepo = {
  list: () => Promise<TitleRecord[]>
  add: (input: NewTitleInput) => Promise<TitleRecord | null>
  remove: (id: string) => Promise<void>
}

const demoStore = new Map<string, TitleRecord[]>()

function seedDemoTitles(userId: string): TitleRecord[] {
  const existing = demoStore.get(userId)
  if (existing) return existing
  const seeded: TitleRecord[] = [
    {
      id: '00000000-0000-4000-8000-000000000201',
      user_id: userId,
      client_id: '00000000-0000-4000-8000-000000000201',
      title: 'The Seventh Seal',
      creator: 'Ingmar Bergman',
      year: 1957,
      media_type: 'movie',
      status: 'watchlist',
      source: 'manual',
      match_state: 'none',
      external_id: null,
      cover_id: null,
    },
  ]
  demoStore.set(userId, seeded)
  return seeded
}

function toOfflineTitle(
  input: z.output<typeof newTitleSchema>,
  userId: string
): OfflineMediaItem {
  return {
    client_id: input.client_id,
    user_id: userId,
    kind: 'title',
    title: input.title,
    creator: input.creator ?? null,
    year: input.year ?? null,
    status: input.status,
    source: input.source,
    match_state: input.match_state,
  }
}

function titleFromRow(row: Record<string, unknown>, userId: string): TitleRecord {
  return titleRecordSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    client_id: String(row.client_id ?? row.id ?? ''),
    title: String(row.title ?? 'Untitled'),
    creator: null,
    year: null,
    media_type: row.media_type ?? 'movie',
    status: 'watchlist',
    source: row.source ?? 'manual',
    match_state: row.match_state ?? 'none',
    external_id: typeof row.external_id === 'string' ? row.external_id : null,
    cover_id: typeof row.cover_id === 'string' ? row.cover_id : null,
  })
}

export function createTitlesRepo({
  mode,
  userId,
}: {
  mode: 'demo' | 'authenticated'
  userId: string
}): TitlesRepo {
  if (mode === 'demo') {
    return {
      async list() {
        return [...seedDemoTitles(userId)]
      },
      async add(input) {
        const parsed = newTitleSchema.parse(input)
        const record: TitleRecord = {
          id: parsed.client_id,
          user_id: userId,
          client_id: parsed.client_id,
          title: parsed.title,
          creator: parsed.creator ?? null,
          year: parsed.year ?? null,
          media_type: parsed.media_type,
          status: parsed.status,
          source: parsed.source,
          match_state: parsed.match_state,
          external_id: parsed.external_id ?? null,
          cover_id: parsed.cover_id ?? null,
        }
        seedDemoTitles(userId).push(record)
        return record
      },
      async remove(id) {
        const titles = seedDemoTitles(userId)
        const index = titles.findIndex((title) => title.id === id)
        if (index >= 0) titles.splice(index, 1)
      },
    }
  }

  return {
    async list() {
      const client = getSupabaseClient()
      if (!client) return []
      const { data, error } = await client
        .from('titles')
        .select('*')
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) =>
        titleFromRow(row, userId)
      )
    },
    async add(input) {
      const parsed = newTitleSchema.parse(input)
      const client = getSupabaseClient()
      const offline = typeof navigator !== 'undefined' && navigator.onLine === false
      if (!client || offline) {
        enqueueItem(toOfflineTitle(parsed, userId))
        return null
      }

      const { data, error } = await client
        .from('titles')
        .insert({
          user_id: userId,
          client_id: parsed.client_id,
          title: parsed.title,
          media_type: parsed.media_type,
          source: parsed.source,
          match_state: parsed.match_state,
          external_id: parsed.external_id ?? null,
          cover_id: parsed.cover_id ?? null,
        })
        .select()
        .single()
      if (error) throw new Error(error.message)

      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Title insert returned no row')

      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type: 'title_added',
        ref_id: row.id,
        section: 'screen',
        summary: `Added ${parsed.title}`,
        visibility: 'private',
      })
      if (activityError) throw new Error(activityError.message)

      return titleFromRow(row, userId)
    },
    async remove(id) {
      const client = getSupabaseClient()
      if (!client) return
      const { error } = await client
        .from('titles')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
    },
  }
}
