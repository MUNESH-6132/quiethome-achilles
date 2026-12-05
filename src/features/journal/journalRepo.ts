import { z } from 'zod'
import { getSupabaseClient } from '../../shared/supabase/client'
import { DEMO_USER_ID, demoData } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'

export const journalEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string().max(300).nullable(),
  body: z.string(),
  visibility: z.enum(['private', 'hidden']),
  daily_question_key: z.string().nullable(),
  version: z.number().int().min(1),
  updated_at: z.string().datetime(),
})

export const journalEntryInputSchema = z.object({
  title: z.string().max(300),
  body: z.string(),
  visibility: z.enum(['private', 'hidden']),
  daily_question_key: z.string().nullable(),
})

export type JournalEntry = z.infer<typeof journalEntrySchema>
export type JournalEntryInput = z.infer<typeof journalEntryInputSchema>

export type JournalRepo = {
  listEntries: () => Promise<JournalEntry[]>
  createEntry: (input: JournalEntryInput) => Promise<JournalEntry>
  updateEntry: (entry: JournalEntry, input: JournalEntryInput) => Promise<JournalEntry>
}

type JournalActivity = {
  type: 'journal_entry_created' | 'journal_entry_updated'
  ref_id: string
  section: 'journal'
  summary: string
  visibility: 'private' | 'hidden'
  timestamp: string
}

const demoEntries = new Map<string, JournalEntry[]>()
const demoActivities = new Map<string, JournalActivity[]>()
const entryColumns = 'id,title,body,visibility,daily_question_key,version,updated_at'

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `journal-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function seedEntries(userId: string): JournalEntry[] {
  const authState = useAuthStore.getState()
  if (authState.isDemoMode && userId === DEMO_USER_ID) {
    return authState.demoData.journalEntries
  }

  const existing = demoEntries.get(userId)
  if (existing) return existing

  const seeded = demoData.journalEntries.map((entry) => ({
    ...entry,
    id: `demo-entry-${userId}-1`,
  }))
  demoEntries.set(userId, seeded)
  return seeded
}

function addDemoActivity(
  userId: string,
  entry: JournalEntry,
  type: JournalActivity['type'],
) {
  const activities = demoActivities.get(userId) ?? []
  activities.push({
    type,
    ref_id: entry.id,
    section: 'journal',
    summary: `${type === 'journal_entry_created' ? 'Created' : 'Updated'} ${entry.title || 'Untitled'}`,
    visibility: entry.visibility,
    timestamp: new Date().toISOString(),
  })
  demoActivities.set(userId, activities)
}

async function writeActivity(
  client: NonNullable<ReturnType<typeof getSupabaseClient>>,
  userId: string,
  entry: JournalEntry,
  type: JournalActivity['type'],
) {
  const { error } = await client.schema('public').from('activities').insert({
    user_id: userId,
    type,
    ref_id: entry.id,
    section: 'journal',
    summary: `${type === 'journal_entry_created' ? 'Created' : 'Updated'} ${entry.title || 'Untitled'}`,
    visibility: entry.visibility,
  })
  if (error) throw new Error(error.message)
}

export function listDemoJournalActivities(userId: string): JournalActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

export function createJournalRepo({
  mode,
  userId: requestedUserId,
}: {
  mode: 'demo' | 'authenticated'
  userId: string
}): JournalRepo {
  const isDemoMode = useAuthStore.getState().isDemoMode
  const userId = isDemoMode ? DEMO_USER_ID : requestedUserId

  if (mode === 'demo' || isDemoMode) {
    return {
      async listEntries() {
        return [...seedEntries(userId)]
      },
      async createEntry(input) {
        const parsedInput = journalEntryInputSchema.parse(input)
        const entry = journalEntrySchema.parse({
          id: makeId(),
          ...parsedInput,
          version: 1,
          updated_at: new Date().toISOString(),
        })
        seedEntries(userId).unshift(entry)
        addDemoActivity(userId, entry, 'journal_entry_created')
        return entry
      },
      async updateEntry(entry, input) {
        const parsedInput = journalEntryInputSchema.parse(input)
        const entries = seedEntries(userId)
        const index = entries.findIndex((item) => item.id === entry.id)
        const current = entries[index]
        if (!current) throw new Error('Journal entry was not found.')
        if (current.version !== entry.version) {
          throw new Error('Journal entry changed elsewhere. Refresh and try again.')
        }

        const updated = journalEntrySchema.parse({
          ...current,
          ...parsedInput,
          version: current.version + 1,
          updated_at: new Date().toISOString(),
        })
        entries[index] = updated
        addDemoActivity(userId, updated, 'journal_entry_updated')
        return updated
      },
    }
  }

  return {
    async listEntries() {
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .schema('public')
        .from('entries')
        .select(entryColumns)
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)
      return journalEntrySchema.array().parse(data ?? [])
    },
    async createEntry(input) {
      const parsedInput = journalEntryInputSchema.parse(input)
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .schema('public')
        .from('entries')
        .insert({ user_id: userId, ...parsedInput })
        .select(entryColumns)
        .single()
      if (error) throw new Error(error.message)
      const entry = journalEntrySchema.parse(data)
      await writeActivity(client, userId, entry, 'journal_entry_created')
      return entry
    },
    async updateEntry(entry, input) {
      const parsedInput = journalEntryInputSchema.parse(input)
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .schema('public')
        .from('entries')
        .update({ ...parsedInput, version: entry.version + 1 })
        .eq('id', entry.id)
        .eq('user_id', userId)
        .eq('version', entry.version)
        .select(entryColumns)
        .maybeSingle()
      if (error) throw new Error(error.message)
      if (!data) {
        throw new Error('Journal entry changed elsewhere. Refresh and try again.')
      }
      const updated = journalEntrySchema.parse(data)
      await writeActivity(client, userId, updated, 'journal_entry_updated')
      return updated
    },
  }
}
