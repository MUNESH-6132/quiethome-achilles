import { z } from 'zod'
import { getSupabaseClient } from '../../shared/supabase/client'
import { DEMO_USER_ID } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'

export const focusSessionInputSchema = z
  .object({
    duration_seconds: z.number().int().positive(),
    actual_duration_seconds: z.number().int().nonnegative(),
    completed: z.boolean(),
    book_id: z.string().min(1).nullable().optional(),
    title_id: z.string().min(1).nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
  })
  .refine(
    (value) => value.actual_duration_seconds <= value.duration_seconds,
    { message: 'Actual duration cannot exceed planned duration' },
  )

export type FocusSessionInput = z.input<typeof focusSessionInputSchema>

export const focusSessionSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  duration_seconds: z.number().int().positive(),
  actual_duration_seconds: z.number().int().nonnegative(),
  completed: z.boolean(),
  book_id: z.string().nullable(),
  title_id: z.string().nullable(),
  notes: z.string().nullable(),
  created_at: z.string(),
})

export type FocusSession = z.infer<typeof focusSessionSchema>

export type FocusRepo = {
  list: (limit?: number) => Promise<FocusSession[]>
  save: (input: FocusSessionInput) => Promise<FocusSession>
}

type DemoActivity = {
  type: string
  ref_id: string
  section: string
  summary: string
  visibility: 'private'
  timestamp: string
}

const demoStore = new Map<string, FocusSession[]>()
const demoActivities = new Map<string, DemoActivity[]>()

export function listDemoFocusActivities(userId: string): DemoActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `focus-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function writeDemoActivity(userId: string, session: FocusSession) {
  const rows = demoActivities.get(userId) ?? []
  rows.push({
    type: 'focus_session',
    ref_id: session.id,
    section: 'focus',
    summary: `${session.completed ? 'Completed' : 'Aborted'} focus session: ${Math.round(
      session.actual_duration_seconds / 60,
    )} min`,
    visibility: 'private',
    timestamp: session.created_at,
  })
  demoActivities.set(userId, rows)
}

function sessionFromRow(
  row: Record<string, unknown>,
  userId: string,
): FocusSession {
  return focusSessionSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    duration_seconds:
      typeof row.duration_seconds === 'number' ? row.duration_seconds : 1,
    actual_duration_seconds:
      typeof row.actual_duration_seconds === 'number'
        ? row.actual_duration_seconds
        : 0,
    completed: row.completed === true,
    book_id: typeof row.book_id === 'string' ? row.book_id : null,
    title_id: typeof row.title_id === 'string' ? row.title_id : null,
    notes: typeof row.notes === 'string' ? row.notes : null,
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  })
}

export function createFocusRepo({
  mode,
  userId: requestedUserId,
}: {
  mode: 'demo' | 'authenticated'
  userId: string
}): FocusRepo {
  const isDemoMode = useAuthStore.getState().isDemoMode
  const userId = isDemoMode ? DEMO_USER_ID : requestedUserId

  if (mode === 'demo' || isDemoMode) {
    return {
      async list(limit = 20) {
        const rows = demoStore.get(userId) ?? []
        return [...rows]
          .sort((left, right) => right.created_at.localeCompare(left.created_at))
          .slice(0, limit)
      },
      async save(input) {
        const parsed = focusSessionInputSchema.parse(input)
        const record: FocusSession = {
          id: newId(),
          user_id: userId,
          duration_seconds: parsed.duration_seconds,
          actual_duration_seconds: parsed.actual_duration_seconds,
          completed: parsed.completed,
          book_id: parsed.book_id ?? null,
          title_id: parsed.title_id ?? null,
          notes: parsed.notes ?? null,
          created_at: new Date().toISOString(),
        }
        const rows = demoStore.get(userId) ?? []
        rows.push(record)
        demoStore.set(userId, rows)
        writeDemoActivity(userId, record)
        return record
      },
    }
  }

  const client = getSupabaseClient()

  return {
    async list(limit = 20) {
      if (!client) return []
      const { data, error } = await client
        .from('focus_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) =>
        sessionFromRow(row, userId),
      )
    },
    async save(input) {
      const parsed = focusSessionInputSchema.parse(input)
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('focus_sessions')
        .insert({
          user_id: userId,
          duration_seconds: parsed.duration_seconds,
          actual_duration_seconds: parsed.actual_duration_seconds,
          completed: parsed.completed,
          book_id: parsed.book_id ?? null,
          title_id: parsed.title_id ?? null,
          notes: parsed.notes ?? null,
        })
        .select()
        .single()
      if (error) throw new Error(error.message)
      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Focus session insert returned no row')
      const record = sessionFromRow(row, userId)

      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type: 'focus_session',
        ref_id: record.id,
        section: 'focus',
        summary: `${record.completed ? 'Completed' : 'Aborted'} focus session: ${Math.round(
          record.actual_duration_seconds / 60,
        )} min`,
        visibility: 'private',
      })
      if (activityError) throw new Error(activityError.message)

      return record
    },
  }
}
