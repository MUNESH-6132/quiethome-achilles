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
  season: z.number().int().min(0).default(1),
  episode: z.number().int().min(0).default(0),
  runtime_min: z.number().int().min(0).nullable().default(null),
  genre: z.string().nullable().default(null),
  notes: z.string().nullable().default(null),
  source: sourceSchema,
  match_state: matchStateSchema,
  external_id: z.string().nullable(),
  cover_id: z.string().nullable(),
})

export const titleUpdateSchema = z.object({
  title: z.string().trim().min(1).max(300).optional(),
  creator: z.string().trim().max(300).nullable().optional(),
  year: z.number().int().min(0).max(9999).nullable().optional(),
  media_type: mediaTypeSchema.optional(),
  status: statusSchema.optional(),
  season: z.number().int().min(0).optional(),
  episode: z.number().int().min(0).optional(),
  runtime_min: z.number().int().min(0).nullable().optional(),
  genre: z.string().nullable().optional(),
  notes: z.string().max(20000).nullable().optional(),
  source: sourceSchema.optional(),
  match_state: matchStateSchema.optional(),
  external_id: z.string().max(200).nullable().optional(),
  cover_id: z.string().max(200).nullable().optional(),
})

export type NewTitleInput = z.input<typeof newTitleSchema>
export type TitleRecord = z.infer<typeof titleRecordSchema>
export type TitleUpdate = z.infer<typeof titleUpdateSchema>

export type TitlesRepo = {
  list: () => Promise<TitleRecord[]>
  add: (input: NewTitleInput) => Promise<TitleRecord | null>
  updateTitle: (id: string, updates: Partial<TitleRecord>) => Promise<TitleRecord | null>
  remove: (id: string) => Promise<void>
}

type DemoActivity = {
  type: string
  ref_id: string
  section: string
  summary: string
  visibility: 'private'
  timestamp: string
}

const demoStore = new Map<string, TitleRecord[]>()
const demoActivities = new Map<string, DemoActivity[]>()

export function listDemoTitleActivities(userId: string): DemoActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

function writeDemoActivity(userId: string, type: string, refId: string, summary: string) {
  const rows = demoActivities.get(userId) ?? []
  rows.push({
    type,
    ref_id: refId,
    section: 'screen',
    summary,
    visibility: 'private',
    timestamp: new Date().toISOString(),
  })
  demoActivities.set(userId, rows)
}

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
      season: 1,
      episode: 0,
      runtime_min: null,
      genre: null,
      notes: null,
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
    creator: typeof row.creator === 'string' ? row.creator : null,
    year: typeof row.year === 'number' ? row.year : null,
    media_type: row.media_type ?? 'movie',
    status: row.status ?? 'watchlist',
    season: typeof row.season === 'number' ? row.season : 1,
    episode: typeof row.episode === 'number' ? row.episode : 0,
    runtime_min: typeof row.runtime_min === 'number' ? row.runtime_min : null,
    genre: typeof row.genre === 'string' ? row.genre : null,
    notes: typeof row.notes === 'string' ? row.notes : null,
    source: row.source ?? 'manual',
    match_state: row.match_state ?? 'none',
    external_id: typeof row.external_id === 'string' ? row.external_id : null,
    cover_id: typeof row.cover_id === 'string' ? row.cover_id : null,
  })
}

function toTitleRowPatch(updates: TitleUpdate): Record<string, unknown> {
  const patch: Record<string, unknown> = {}
  if (updates.title !== undefined) patch.title = updates.title
  if (updates.creator !== undefined) patch.creator = updates.creator
  if (updates.year !== undefined) patch.year = updates.year
  if (updates.media_type !== undefined) patch.media_type = updates.media_type
  if (updates.status !== undefined) patch.status = updates.status
  if (updates.season !== undefined) patch.season = updates.season
  if (updates.episode !== undefined) patch.episode = updates.episode
  if (updates.runtime_min !== undefined) patch.runtime_min = updates.runtime_min
  if (updates.genre !== undefined) patch.genre = updates.genre
  if (updates.notes !== undefined) patch.notes = updates.notes
  if (updates.source !== undefined) patch.source = updates.source
  if (updates.match_state !== undefined) patch.match_state = updates.match_state
  if (updates.external_id !== undefined) patch.external_id = updates.external_id
  if (updates.cover_id !== undefined) patch.cover_id = updates.cover_id
  return patch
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
          season: 1,
          episode: 0,
          runtime_min: null,
          genre: null,
          notes: null,
          source: parsed.source,
          match_state: parsed.match_state,
          external_id: parsed.external_id ?? null,
          cover_id: parsed.cover_id ?? null,
        }
        seedDemoTitles(userId).push(record)
        return record
      },
      async updateTitle(id, updates) {
        const parsed = titleUpdateSchema.parse(updates)
        const titles = seedDemoTitles(userId)
        const index = titles.findIndex((title) => title.id === id)
        const current = titles[index]
        if (!current) return null

        const updated = titleRecordSchema.parse({ ...current, ...parsed })
        titles[index] = updated

        const type =
          parsed.status !== undefined
            ? 'title_status'
            : parsed.season !== undefined || parsed.episode !== undefined
              ? 'episode_watched'
              : 'title_updated'
        writeDemoActivity(userId, type, updated.id, `Updated ${updated.title}`)
        return updated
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
          creator: parsed.creator ?? null,
          year: parsed.year ?? null,
          media_type: parsed.media_type,
          status: parsed.status,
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
    async updateTitle(id, updates) {
      const parsed = titleUpdateSchema.parse(updates)
      const client = getSupabaseClient()
      if (!client) return null

      const patch = toTitleRowPatch(parsed)
      if (Object.keys(patch).length === 0) return null

      const { data, error } = await client
        .from('titles')
        .update(patch)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single()
      if (error) throw new Error(error.message)

      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Title update returned no row')

      const record = titleFromRow(row, userId)
      const type =
        parsed.status !== undefined
          ? 'title_status'
          : parsed.season !== undefined || parsed.episode !== undefined
            ? 'episode_watched'
            : 'title_updated'
      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type,
        ref_id: record.id,
        section: 'screen',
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
        .from('titles')
        .delete()
        .eq('id', id)
        .eq('user_id', userId)
      if (error) throw new Error(error.message)
    },
  }
}
