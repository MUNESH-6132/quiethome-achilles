import { z } from 'zod'
import { getSupabaseClient } from '../../shared/supabase/client'
import { createBooksRepo } from '../books/booksRepo'
import { createTitlesRepo } from '../movies/titlesRepo'
import { DEMO_USER_ID } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'

export const todoLinkedRefSchema = z.object({
  kind: z.enum(['book', 'title']),
  id: z.string().min(1),
  label: z.string().trim().min(1).max(300),
})

export type TodoLinkedRef = z.infer<typeof todoLinkedRefSchema>

export const todoTaskSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(300),
  details: z.string().max(5000),
  completed: z.boolean(),
  tag: z.string().trim().max(60).nullable(),
  linkedRef: todoLinkedRefSchema.nullable(),
})

export type TodoTask = z.infer<typeof todoTaskSchema>

export const todoTaskInputSchema = z.object({
  title: z.string().trim().min(1).max(300),
  details: z.string().max(5000).default(''),
  tag: z.string().trim().max(60).nullable().default(null),
  linkedRef: todoLinkedRefSchema.nullable().default(null),
})

export type TodoTaskInput = z.input<typeof todoTaskInputSchema>

export const todoTaskUpdateSchema = todoTaskInputSchema.partial()

export type TodoTaskUpdate = z.input<typeof todoTaskUpdateSchema>

export const timerPresetSchema = z.enum(['focus', 'break'])

export type TimerPreset = z.infer<typeof timerPresetSchema>

export type TimerSessionInput = {
  minutes: number
  preset: TimerPreset
}

export type TodoRepo = {
  listTasks: () => Promise<TodoTask[]>
  addTask: (input: TodoTaskInput) => Promise<TodoTask>
  updateTask: (id: string, input: TodoTaskUpdate) => Promise<TodoTask>
  completeTask: (id: string) => Promise<TodoTask>
  listMentions: () => Promise<TodoLinkedRef[]>
  logTimerSession: (input: TimerSessionInput) => Promise<void>
}

type TodoActivity = {
  type: 'task_completed' | 'timer_session'
  ref_id: string | null
  section: 'todo'
  summary: string
  visibility: 'private'
  timestamp: string
}

const demoTasks = new Map<string, TodoTask[]>()
const demoActivities = new Map<string, TodoActivity[]>()
const taskColumns = 'id,title,details,completed,tag,linked_ref'

export function listDemoTodoActivities(userId: string): TodoActivity[] {
  return [...(demoActivities.get(userId) ?? [])]
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function addDemoActivity(userId: string, activity: TodoActivity) {
  const rows = demoActivities.get(userId) ?? []
  rows.push(activity)
  demoActivities.set(userId, rows)
}

function taskFromRow(row: Record<string, unknown>): TodoTask {
  return todoTaskSchema.parse({
    id: row.id,
    title: row.title,
    details: typeof row.details === 'string' ? row.details : '',
    completed: row.completed === true,
    tag: typeof row.tag === 'string' ? row.tag : null,
    linkedRef: row.linked_ref ?? null,
  })
}

function updatePatch(input: TodoTaskUpdate): Record<string, unknown> {
  const parsed = todoTaskUpdateSchema.parse(input)
  const patch: Record<string, unknown> = {}
  if (parsed.title !== undefined) patch.title = parsed.title
  if (parsed.details !== undefined) patch.details = parsed.details
  if (parsed.tag !== undefined) patch.tag = parsed.tag
  if (parsed.linkedRef !== undefined) patch.linked_ref = parsed.linkedRef
  return patch
}

export function createTodoRepo({
  mode,
  userId: requestedUserId,
}: {
  mode: 'demo' | 'authenticated'
  userId: string
}): TodoRepo {
  const isDemoMode = useAuthStore.getState().isDemoMode
  const userId = isDemoMode ? DEMO_USER_ID : requestedUserId
  const effectiveMode = isDemoMode ? 'demo' : mode
  const booksRepo = createBooksRepo({ mode: effectiveMode, userId })
  const titlesRepo = createTitlesRepo({ mode: effectiveMode, userId })

  async function listMentions(): Promise<TodoLinkedRef[]> {
    const [books, titles] = await Promise.all([booksRepo.list(), titlesRepo.list()])
    return [
      ...books.map((book) =>
        todoLinkedRefSchema.parse({ kind: 'book', id: book.id, label: book.title }),
      ),
      ...titles.map((title) =>
        todoLinkedRefSchema.parse({ kind: 'title', id: title.id, label: title.title }),
      ),
    ]
  }

  if (effectiveMode === 'demo') {
    return {
      async listTasks() {
        return [...(demoTasks.get(userId) ?? [])]
      },
      async addTask(input) {
        const parsed = todoTaskInputSchema.parse(input)
        const task = todoTaskSchema.parse({
          id: makeId(),
          title: parsed.title,
          details: parsed.details,
          completed: false,
          tag: parsed.tag,
          linkedRef: parsed.linkedRef,
        })
        const tasks = demoTasks.get(userId) ?? []
        tasks.unshift(task)
        demoTasks.set(userId, tasks)
        return task
      },
      async updateTask(id, input) {
        const parsed = todoTaskUpdateSchema.parse(input)
        const tasks = demoTasks.get(userId) ?? []
        const index = tasks.findIndex((task) => task.id === id)
        const current = tasks[index]
        if (!current) throw new Error('Task was not found.')
        const updated = todoTaskSchema.parse({
          ...current,
          title: parsed.title ?? current.title,
          details: parsed.details ?? current.details,
          tag: parsed.tag === undefined ? current.tag : parsed.tag,
          linkedRef:
            parsed.linkedRef === undefined ? current.linkedRef : parsed.linkedRef,
        })
        tasks[index] = updated
        return updated
      },
      async completeTask(id) {
        const tasks = demoTasks.get(userId) ?? []
        const index = tasks.findIndex((task) => task.id === id)
        const current = tasks[index]
        if (!current) throw new Error('Task was not found.')
        const updated = todoTaskSchema.parse({ ...current, completed: true })
        tasks[index] = updated
        addDemoActivity(userId, {
          type: 'task_completed',
          ref_id: updated.id,
          section: 'todo',
          summary: `Completed ${updated.title}`,
          visibility: 'private',
          timestamp: new Date().toISOString(),
        })
        return updated
      },
      listMentions,
      async logTimerSession(input) {
        addDemoActivity(userId, {
          type: 'timer_session',
          ref_id: null,
          section: 'todo',
          summary: `${input.minutes} min ${input.preset}`,
          visibility: 'private',
          timestamp: new Date().toISOString(),
        })
      },
    }
  }

  return {
    async listTasks() {
      const client = getSupabaseClient()
      if (!client) return []
      const { data, error } = await client
        .from('tasks')
        .select(taskColumns)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (error) throw new Error(error.message)
      return ((data ?? []) as Record<string, unknown>[]).map((row) => taskFromRow(row))
    },
    async addTask(input) {
      const parsed = todoTaskInputSchema.parse(input)
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('tasks')
        .insert({
          user_id: userId,
          title: parsed.title,
          details: parsed.details,
          completed: false,
          tag: parsed.tag,
          linked_ref: parsed.linkedRef,
        })
        .select(taskColumns)
        .single()
      if (error) throw new Error(error.message)
      return taskFromRow(data as Record<string, unknown>)
    },
    async updateTask(id, input) {
      const patch = updatePatch(input)
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('tasks')
        .update(patch)
        .eq('id', id)
        .eq('user_id', userId)
        .select(taskColumns)
        .single()
      if (error) throw new Error(error.message)
      return taskFromRow(data as Record<string, unknown>)
    },
    async completeTask(id) {
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { data, error } = await client
        .from('tasks')
        .update({ completed: true })
        .eq('id', id)
        .eq('user_id', userId)
        .select(taskColumns)
        .single()
      if (error) throw new Error(error.message)
      const task = taskFromRow(data as Record<string, unknown>)
      const { error: activityError } = await client.from('activities').insert({
        user_id: userId,
        type: 'task_completed',
        ref_id: task.id,
        section: 'todo',
        summary: `Completed ${task.title}`,
        visibility: 'private',
      })
      if (activityError) throw new Error(activityError.message)
      return task
    },
    listMentions,
    async logTimerSession(input) {
      const client = getSupabaseClient()
      if (!client) throw new Error('Supabase is not configured.')
      const { error } = await client.from('activities').insert({
        user_id: userId,
        type: 'timer_session',
        ref_id: null,
        section: 'todo',
        summary: `${input.minutes} min ${input.preset}`,
        visibility: 'private',
      })
      if (error) throw new Error(error.message)
    },
  }
}
