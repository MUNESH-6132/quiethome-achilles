import { create } from 'zustand'
import { getSupabaseClient } from '../shared/supabase/client'
import { useSyncQueue } from './useSyncQueue'
import type { BookRow, JournalRow, MovieRow, SyncStatus, TaskRow } from '../types/database'

export type SyncTable = 'books' | 'titles' | 'journals' | 'tasks'

type DataState = {
  books: BookRow[]
  movies: MovieRow[]
  journals: JournalRow[]
  tasks: TaskRow[]
  syncStatus: SyncStatus
  lastSyncedAt: string | null
  setSyncStatus: (status: SyncStatus) => void
  fetchUserData: (userId: string) => Promise<void>
  syncBookUpsert: (book: BookRow) => Promise<void>
  syncMovieUpsert: (movie: MovieRow) => Promise<void>
  syncJournalUpsert: (journal: JournalRow) => Promise<void>
  syncTaskUpsert: (task: TaskRow) => Promise<void>
  syncDelete: (table: SyncTable, id: string) => Promise<void>
}

function isOffline() {
  return typeof navigator !== 'undefined' && !navigator.onLine
}

function shouldQueue() {
  return isOffline() || useSyncQueue.getState().queue.length > 0
}

function syncedPatch(): { syncStatus: SyncStatus; lastSyncedAt: string } {
  return { syncStatus: 'synced', lastSyncedAt: new Date().toISOString() }
}


function upsertRow<T extends { id: string }>(rows: T[], row: T): T[] {
  return rows.some((entry) => entry.id === row.id)
    ? rows.map((entry) => (entry.id === row.id ? row : entry))
    : [row, ...rows]
}

async function pushBook(book: BookRow): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from('books').upsert(book)
  return error === null
}

async function pushMovie(movie: MovieRow): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from('titles').upsert(movie)
  return error === null
}

async function pushJournal(journal: JournalRow): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from('journals').upsert(journal)
  return error === null
}

async function pushTask(task: TaskRow): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from('tasks').upsert(task)
  return error === null
}

async function pushDelete(table: SyncTable, id: string): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false
  const { error } = await supabase.from(table).delete().eq('id', id)
  return error === null
}

export const useDataStore = create<DataState>()((set, get) => ({
  books: [],
  movies: [],
  journals: [],
  tasks: [],
  syncStatus: 'idle',
  lastSyncedAt: null,
  setSyncStatus: (status) => set({ syncStatus: status }),
  fetchUserData: async (userId) => {
    if (!userId) return

    const supabase = getSupabaseClient()
    if (!supabase) {
      set({ syncStatus: 'offline' })
      return
    }

    set({ syncStatus: 'syncing' })
    try {
      const [books, movies, journals, tasks] = await Promise.all([
        supabase.from('books').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
        supabase.from('titles').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
        supabase.from('journals').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
        supabase.from('tasks').select('*').eq('user_id', userId).order('updated_at', { ascending: false }),
      ])

      if (books.error || movies.error || journals.error || tasks.error) {
        set({ syncStatus: 'error' })
        return
      }

      set({
        books: (books.data ?? []) as BookRow[],
        movies: (movies.data ?? []) as MovieRow[],
        journals: (journals.data ?? []) as JournalRow[],
        tasks: (tasks.data ?? []) as TaskRow[],
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
      })
    } catch {
      set({ syncStatus: 'error' })
    }
  },
  syncBookUpsert: async (book) => {
    const isLocalCreate = !get().books.some((row) => row.id === book.id)
    const queued = shouldQueue()
    set((state) => ({
      books: upsertRow(state.books, book),
      syncStatus: queued ? 'offline' : 'syncing',
    }))
    if (queued) {
      useSyncQueue.getState().enqueue({
        table: 'books',
        action: 'upsert',
        payload: book,
        isLocalCreate,
      })
      return
    }
    if (!(await pushBook(book))) {
      useSyncQueue.getState().enqueue({
        table: 'books',
        action: 'upsert',
        payload: book,
        isLocalCreate,
      })
      set({ syncStatus: 'offline' })
      return
    }
    set(syncedPatch())
  },
  syncMovieUpsert: async (movie) => {
    const isLocalCreate = !get().movies.some((row) => row.id === movie.id)
    const queued = shouldQueue()
    set((state) => ({
      movies: upsertRow(state.movies, movie),
      syncStatus: queued ? 'offline' : 'syncing',
    }))
    if (queued) {
      useSyncQueue.getState().enqueue({
        table: 'titles',
        action: 'upsert',
        payload: movie,
        isLocalCreate,
      })
      return
    }
    if (!(await pushMovie(movie))) {
      useSyncQueue.getState().enqueue({
        table: 'titles',
        action: 'upsert',
        payload: movie,
        isLocalCreate,
      })
      set({ syncStatus: 'offline' })
      return
    }
    set(syncedPatch())
  },
  syncJournalUpsert: async (journal) => {
    const isLocalCreate = !get().journals.some((row) => row.id === journal.id)
    const queued = shouldQueue()
    set((state) => ({
      journals: upsertRow(state.journals, journal),
      syncStatus: queued ? 'offline' : 'syncing',
    }))
    if (queued) {
      useSyncQueue.getState().enqueue({
        table: 'journals',
        action: 'upsert',
        payload: journal,
        isLocalCreate,
      })
      return
    }
    if (!(await pushJournal(journal))) {
      useSyncQueue.getState().enqueue({
        table: 'journals',
        action: 'upsert',
        payload: journal,
        isLocalCreate,
      })
      set({ syncStatus: 'offline' })
      return
    }
    set(syncedPatch())
  },
  syncTaskUpsert: async (task) => {
    const isLocalCreate = !get().tasks.some((row) => row.id === task.id)
    const queued = shouldQueue()
    set((state) => ({
      tasks: upsertRow(state.tasks, task),
      syncStatus: queued ? 'offline' : 'syncing',
    }))
    if (queued) {
      useSyncQueue.getState().enqueue({
        table: 'tasks',
        action: 'upsert',
        payload: task,
        isLocalCreate,
      })
      return
    }
    if (!(await pushTask(task))) {
      useSyncQueue.getState().enqueue({
        table: 'tasks',
        action: 'upsert',
        payload: task,
        isLocalCreate,
      })
      set({ syncStatus: 'offline' })
      return
    }
    set(syncedPatch())
  },
  syncDelete: async (table, id) => {
    const queued = shouldQueue()
    set((state) => ({
      books: table === 'books' ? state.books.filter((row) => row.id !== id) : state.books,
      movies: table === 'titles' ? state.movies.filter((row) => row.id !== id) : state.movies,
      journals: table === 'journals' ? state.journals.filter((row) => row.id !== id) : state.journals,
      tasks: table === 'tasks' ? state.tasks.filter((row) => row.id !== id) : state.tasks,
      syncStatus: queued ? 'offline' : 'syncing',
    }))
    if (queued) {
      useSyncQueue.getState().enqueue({
        table,
        action: 'delete',
        payload: { id },
      })
      return
    }
    if (!(await pushDelete(table, id))) {
      useSyncQueue.getState().enqueue({
        table,
        action: 'delete',
        payload: { id },
      })
      set({ syncStatus: 'offline' })
      return
    }
    set(syncedPatch())
  },
}))
