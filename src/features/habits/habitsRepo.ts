import { z } from 'zod'
import { getSupabaseClient } from '../../shared/supabase/client'
import { DEMO_USER_ID } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'

export const habitTypeSchema = z.enum([
  'boolean',
  'counted',
  'timed',
  'frequency',
  'quit',
  'checklist',
])

export type HabitType = z.infer<typeof habitTypeSchema>
export type RepoMode = 'demo' | 'authenticated'

const isoDaySchema = z.number().int().min(1).max(7)

const checklistItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(200),
})

export const habitConfigSchema = z.object({
  days: z.array(isoDaySchema).default([]),
  items: z.array(checklistItemSchema).default([]),
  progress: z.record(z.string(), z.number().nonnegative()).default({}),
  checked: z.record(z.string(), z.array(z.string())).default({}),
})

export type HabitConfig = z.infer<typeof habitConfigSchema>

export const habitInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: habitTypeSchema,
  target_value: z.number().positive().nullable().optional(),
  unit: z.string().trim().max(40).nullable().optional(),
  config: habitConfigSchema.optional(),
  quit_started_at: z.string().nullable().optional(),
})

export type HabitInput = z.input<typeof habitInputSchema>

export const habitRecordSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  name: z.string().min(1),
  type: habitTypeSchema,
  target_value: z.number().positive().nullable(),
  unit: z.string().nullable(),
  config: habitConfigSchema,
  quit_started_at: z.string().nullable(),
  created_at: z.string(),
})

export type HabitRecord = z.infer<typeof habitRecordSchema>

export const habitLogSchema = z.object({
  id: z.string().min(1),
  user_id: z.string().min(1),
  habit_id: z.string().min(1),
  date: z.string(),
  completed: z.boolean(),
  created_at: z.string(),
})

export type HabitLogRecord = z.infer<typeof habitLogSchema>

export type HabitsRepo = {
  list: () => Promise<HabitRecord[]>
  logs: () => Promise<HabitLogRecord[]>
  create: (input: HabitInput) => Promise<HabitRecord>
  setLog: (
    habitId: string,
    date: string,
    completed: boolean,
  ) => Promise<HabitLogRecord>
  saveConfig: (
    habitId: string,
    config: HabitConfig,
  ) => Promise<HabitRecord | null>
}

type DemoActivity = {
  type: string
  ref_id: string
  section: string
  summary: string
  visibility: 'private'
  timestamp: string
}

const demoHabits = new Map<string, HabitRecord[]>()
const demoLogs = new Map<string, HabitLogRecord[]>()
const demoActivities = new Map<string, DemoActivity[]>()

export function listDemoHabitActivities(userId: string): DemoActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function numberRecord(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {}
  const result: Record<string, number> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'number' && Number.isFinite(item) && item >= 0) {
      result[key] = item
    }
  }
  return result
}

function stringArrayRecord(value: unknown): Record<string, string[]> {
  if (!isRecord(value)) return {}
  const result: Record<string, string[]> = {}
  for (const [key, item] of Object.entries(value)) {
    if (Array.isArray(item)) {
      result[key] = item.filter(
        (entry): entry is string => typeof entry === 'string',
      )
    }
  }
  return result
}

function checklistItems(value: unknown): { id: string; label: string }[] {
  if (!Array.isArray(value)) return []
  const items: { id: string; label: string }[] = []
  value.forEach((entry, index) => {
    if (typeof entry === 'string' && entry.trim()) {
      items.push({ id: `item-${index + 1}`, label: entry.trim() })
      return
    }
    if (
      isRecord(entry) &&
      typeof entry.id === 'string' &&
      typeof entry.label === 'string' &&
      entry.label.trim()
    ) {
      items.push({ id: entry.id, label: entry.label.trim() })
    }
  })
  return items
}

export function normalizeConfig(value: unknown): HabitConfig {
  if (Array.isArray(value)) {
    const days = value.filter(
      (entry): entry is number =>
        typeof entry === 'number' &&
        Number.isInteger(entry) &&
        entry >= 1 &&
        entry <= 7,
    )
    return habitConfigSchema.parse({ days, items: checklistItems(value) })
  }

  if (isRecord(value)) {
    const days = Array.isArray(value.days)
      ? value.days.filter(
          (entry): entry is number =>
            typeof entry === 'number' &&
            Number.isInteger(entry) &&
            entry >= 1 &&
            entry <= 7,
        )
      : []
    return habitConfigSchema.parse({
      days,
      items: checklistItems(value.items),
      progress: numberRecord(value.progress),
      checked: stringArrayRecord(value.checked),
    })
  }

  return habitConfigSchema.parse({})
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}

function fallbackDateKey(now: Date): string {
  return `${now.getUTCFullYear()}-${twoDigits(now.getUTCMonth() + 1)}-${twoDigits(
    now.getUTCDate(),
  )}`
}

export function todayKey(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now)
    const year = parts.find((part) => part.type === 'year')?.value
    const month = parts.find((part) => part.type === 'month')?.value
    const day = parts.find((part) => part.type === 'day')?.value
    if (year && month && day) return `${year}-${month}-${day}`
  } catch {
    return fallbackDateKey(now)
  }
  return fallbackDateKey(now)
}

function parseDateKey(key: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null
  }
  return [year, month, day]
}

function keyToUtc(key: string): number | null {
  const parsed = parseDateKey(key)
  if (!parsed) return null
  return Date.UTC(parsed[0], parsed[1] - 1, parsed[2])
}

export function shiftDateKey(key: string, days: number): string {
  const parsed = parseDateKey(key)
  if (!parsed) return key
  const date = new Date(Date.UTC(parsed[0], parsed[1] - 1, parsed[2]))
  date.setUTCDate(date.getUTCDate() + days)
  return `${date.getUTCFullYear()}-${twoDigits(date.getUTCMonth() + 1)}-${twoDigits(
    date.getUTCDate(),
  )}`
}

export function isoDayOfWeek(key: string): number {
  const time = keyToUtc(key)
  if (time === null) return 1
  const day = new Date(time).getUTCDay()
  return day === 0 ? 7 : day
}

function dateDistance(from: string, to: string): number {
  const start = keyToUtc(from)
  const end = keyToUtc(to)
  if (start === null || end === null) return 0
  return Math.round((end - start) / 86_400_000)
}

export function computeStreak(
  logs: HabitLogRecord[],
  timezone: string,
  options: { habit?: HabitRecord; now?: Date } = {},
): number {
  const today = todayKey(timezone, options.now)
  const byDate = new Map<string, boolean>()
  for (const log of logs) {
    if (options.habit && log.habit_id !== options.habit.id) continue
    byDate.set(log.date, log.completed)
  }

  const schedule =
    options.habit?.type === 'frequency'
      ? new Set(options.habit.config.days)
      : null
  if (schedule && schedule.size === 0) return 0

  let cursor = today
  let streak = 0
  for (let index = 0; index < 4_000; index += 1) {
    if (schedule && !schedule.has(isoDayOfWeek(cursor))) {
      cursor = shiftDateKey(cursor, -1)
      continue
    }
    const completed = byDate.get(cursor)
    if (cursor === today && completed === undefined) {
      cursor = shiftDateKey(cursor, -1)
      continue
    }
    if (completed === true) {
      streak += 1
      cursor = shiftDateKey(cursor, -1)
      continue
    }
    break
  }
  return streak
}

export function daysClean(
  habit: HabitRecord,
  logs: HabitLogRecord[],
  timezone: string,
  now: Date = new Date(),
): number {
  const today = todayKey(timezone, now)
  const rawStart = habit.quit_started_at ?? habit.created_at
  let start =
    rawStart.length === 10 ? rawStart : todayKey(timezone, new Date(rawStart))

  for (const log of logs) {
    if (log.habit_id !== habit.id || log.completed) continue
    if (log.date >= start && log.date <= today) {
      start = shiftDateKey(log.date, 1)
    }
  }

  return Math.max(0, dateDistance(start, today))
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `habit-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function writeDemoActivity(userId: string, habitId: string, summary: string) {
  const rows = demoActivities.get(userId) ?? []
  rows.push({
    type: 'habit_log',
    ref_id: habitId,
    section: 'habits',
    summary,
    visibility: 'private',
    timestamp: new Date().toISOString(),
  })
  demoActivities.set(userId, rows)
}

function seedDemoHabits(userId: string, timezone: string): HabitRecord[] {
  const existing = demoHabits.get(userId)
  if (existing) return existing

  const today = todayKey(timezone)
  const created = new Date().toISOString()
  const seeded: HabitRecord[] = [
    {
      id: '00000000-0000-4000-8000-000000000301',
      user_id: userId,
      name: 'Morning Reading',
      type: 'boolean',
      target_value: null,
      unit: null,
      config: normalizeConfig({}),
      quit_started_at: null,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000302',
      user_id: userId,
      name: 'Push-ups',
      type: 'counted',
      target_value: 20,
      unit: 'reps',
      config: normalizeConfig({}),
      quit_started_at: null,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000303',
      user_id: userId,
      name: 'Meditation',
      type: 'timed',
      target_value: 10,
      unit: 'min',
      config: normalizeConfig({}),
      quit_started_at: null,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000304',
      user_id: userId,
      name: 'Running',
      type: 'frequency',
      target_value: 1,
      unit: 'session',
      config: normalizeConfig({ days: [1, 3, 5] }),
      quit_started_at: null,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000305',
      user_id: userId,
      name: 'No Sugar',
      type: 'quit',
      target_value: null,
      unit: null,
      config: normalizeConfig({}),
      quit_started_at: shiftDateKey(today, -12),
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000306',
      user_id: userId,
      name: 'Evening Ritual',
      type: 'checklist',
      target_value: null,
      unit: null,
      config: normalizeConfig({
        items: [
          { id: 'reflect', label: 'Reflect on the day' },
          { id: 'read', label: 'Read one page' },
          { id: 'prepare', label: 'Prepare tomorrow' },
        ],
      }),
      quit_started_at: null,
      created_at: created,
    },
  ]

  demoHabits.set(userId, seeded)
  return seeded
}

function seedDemoLogs(userId: string, timezone: string): HabitLogRecord[] {
  const existing = demoLogs.get(userId)
  if (existing) return existing

  const today = todayKey(timezone)
  const habits = seedDemoHabits(userId, timezone)
  const created = new Date().toISOString()
  const logs: HabitLogRecord[] = [
    {
      id: '00000000-0000-4000-8000-000000000401',
      user_id: userId,
      habit_id: habits[0]!.id,
      date: shiftDateKey(today, -2),
      completed: true,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000402',
      user_id: userId,
      habit_id: habits[0]!.id,
      date: shiftDateKey(today, -1),
      completed: true,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000403',
      user_id: userId,
      habit_id: habits[1]!.id,
      date: shiftDateKey(today, -1),
      completed: true,
      created_at: created,
    },
    {
      id: '00000000-0000-4000-8000-000000000404',
      user_id: userId,
      habit_id: habits[5]!.id,
      date: today,
      completed: true,
      created_at: created,
    },
  ]

  demoLogs.set(userId, logs)
  return logs
}

function habitFromRow(row: Record<string, unknown>, userId: string): HabitRecord {
  return habitRecordSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    name: String(row.name ?? 'Untitled'),
    type: typeof row.type === 'string' ? row.type : 'boolean',
    target_value:
      typeof row.target_value === 'number' ? row.target_value : null,
    unit: typeof row.unit === 'string' ? row.unit : null,
    config: normalizeConfig(row.frequency_days),
    quit_started_at:
      typeof row.quit_started_at === 'string' ? row.quit_started_at : null,
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  })
}

function logFromRow(row: Record<string, unknown>, userId: string): HabitLogRecord {
  return habitLogSchema.parse({
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? userId),
    habit_id: String(row.habit_id ?? ''),
    date: String(row.date ?? ''),
    completed: row.completed === true,
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  })
}

export function createHabitsRepo({
  mode,
  userId: requestedUserId,
  timezone,
}: {
  mode: RepoMode
  userId: string
  timezone: string
}): HabitsRepo {
  const isDemoMode = useAuthStore.getState().isDemoMode
  const userId = isDemoMode ? DEMO_USER_ID : requestedUserId

  if (mode === 'demo' || isDemoMode) {
    return {
      async list() {
        return [...seedDemoHabits(userId, timezone)]
      },
      async logs() {
        return [...seedDemoLogs(userId, timezone)]
      },
      async create(input) {
        const parsed = habitInputSchema.parse(input)
        const record: HabitRecord = {
          id: newId(),
          user_id: userId,
          name: parsed.name,
          type: parsed.type,
          target_value: parsed.target_value ?? null,
          unit: parsed.unit ?? null,
          config: normalizeConfig(parsed.config),
          quit_started_at:
            parsed.quit_started_at ??
            (parsed.type === 'quit' ? todayKey(timezone) : null),
          created_at: new Date().toISOString(),
        }
        seedDemoHabits(userId, timezone).push(record)
        return record
      },
      async setLog(habitId, date, completed) {
        const logs = seedDemoLogs(userId, timezone)
        const index = logs.findIndex(
          (log) => log.habit_id === habitId && log.date === date,
        )
        const current = index >= 0 ? logs[index] : undefined
        const record: HabitLogRecord = {
          id: current?.id ?? newId(),
          user_id: userId,
          habit_id: habitId,
          date,
          completed,
          created_at: current?.created_at ?? new Date().toISOString(),
        }
        if (index >= 0) {
          logs[index] = record
        } else {
          logs.push(record)
        }
        if (completed) {
          const habit = seedDemoHabits(userId, timezone).find(
            (row) => row.id === habitId,
          )
          writeDemoActivity(
            userId,
            habitId,
            `${habit?.name ?? 'Discipline'} on ${date}`,
          )
        }
        return record
      },
      async saveConfig(habitId, config) {
        const habits = seedDemoHabits(userId, timezone)
        const index = habits.findIndex((habit) => habit.id === habitId)
        const current = habits[index]
        if (!current) return null
        const updated: HabitRecord = {
          ...current,
          config: normalizeConfig(config),
        }
        habits[index] = updated
        return updated
      },
    }
  }

  const client = getSupabaseClient()

  return {
    async list() {
      if (!client) return []
      const { data, error } = await client
        .from('habits')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) =>
        habitFromRow(row, userId),
      )
    },
    async logs() {
      if (!client) return []
      const { data, error } = await client
        .from('habit_logs')
        .select('*')
        .eq('user_id', userId)
        .order('date', { ascending: true })
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) =>
        logFromRow(row, userId),
      )
    },
    async create(input) {
      const parsed = habitInputSchema.parse(input)
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('habits')
        .insert({
          user_id: userId,
          name: parsed.name,
          type: parsed.type,
          target_value: parsed.target_value ?? null,
          unit: parsed.unit ?? null,
          frequency_days: normalizeConfig(parsed.config),
          quit_started_at:
            parsed.quit_started_at ??
            (parsed.type === 'quit' ? todayKey(timezone) : null),
        })
        .select()
        .single()
      if (error) throw new Error(error.message)
      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Habit insert returned no row')
      return habitFromRow(row, userId)
    },
    async setLog(habitId, date, completed) {
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('habit_logs')
        .upsert(
          { user_id: userId, habit_id: habitId, date, completed },
          { onConflict: 'user_id,habit_id,date' },
        )
        .select()
        .single()
      if (error) throw new Error(error.message)
      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Habit log upsert returned no row')
      const record = logFromRow(row, userId)

      if (completed) {
        const { error: activityError } = await client
          .from('activities')
          .insert({
            user_id: userId,
            type: 'habit_log',
            ref_id: habitId,
            section: 'habits',
            summary: `Habit logged on ${date}`,
            visibility: 'private',
          })
        if (activityError) throw new Error(activityError.message)
      }

      return record
    },
    async saveConfig(habitId, config) {
      if (!client) return null
      const { data, error } = await client
        .from('habits')
        .update({ frequency_days: normalizeConfig(config) })
        .eq('id', habitId)
        .eq('user_id', userId)
        .select()
        .single()
      if (error) throw new Error(error.message)
      const row = data as Record<string, unknown> | null
      if (!row) throw new Error('Habit update returned no row')
      return habitFromRow(row, userId)
    },
  }
}
