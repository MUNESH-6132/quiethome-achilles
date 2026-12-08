import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSupabaseClient, isMockMode } from '../shared/supabase/client'
import { useAuthStore } from './useAuthStore'
import { useDataStore } from './useDataStore'
import type { BookRow, JournalRow, MovieRow, TaskRow } from '../types/database'

export type SyncQueueTable = 'books' | 'titles' | 'journals' | 'tasks'

export type DatabasePayload =
  | BookRow
  | MovieRow
  | JournalRow
  | TaskRow
  | { id: string }

export type SyncQueueItem = {
  id: string
  table: SyncQueueTable
  action: 'upsert' | 'delete'
  payload: DatabasePayload
  timestamp: string
  isLocalCreate?: boolean
}

export type EnqueueInput = Pick<
  SyncQueueItem,
  'table' | 'action' | 'payload' | 'isLocalCreate'
>

type SyncQueueState = {
  queue: SyncQueueItem[]
  isProcessing: boolean
  retryCount: number
  queueStatus: 'idle' | 'syncing' | 'error'
  enqueue: (input: EnqueueInput) => void
  processQueue: () => Promise<void>
}

const MAX_RETRIES = 3

function isOffline() {
  return typeof navigator !== 'undefined' && !navigator.onLine
}

async function pushItem(item: SyncQueueItem): Promise<boolean> {
  const supabase = getSupabaseClient()
  if (!supabase) return false

  if (item.action === 'delete') {
    const { error } = await supabase.from(item.table).delete().eq('id', item.id)
    return error === null
  }

  const { error } = await supabase.from(item.table).upsert(item.payload)
  return error === null
}

export const useSyncQueue = create<SyncQueueState>()(
  persist(
    (set, get) => ({
      queue: [],
      isProcessing: false,
      retryCount: 0,
      queueStatus: 'idle',
      enqueue: (input) => {
        if (useAuthStore.getState().isDemoMode || isMockMode) return

        const timestamp = new Date().toISOString()
        set((state) => {
          const index = state.queue.findIndex(
            (entry) => entry.id === input.payload.id && entry.table === input.table,
          )

          if (index === -1) {
            return {
              queue: [
                ...state.queue,
                {
                  id: input.payload.id,
                  table: input.table,
                  action: input.action,
                  payload: input.payload,
                  timestamp,
                  isLocalCreate: input.isLocalCreate,
                },
              ],
            }
          }

          const existing = state.queue[index]!
          if (input.action === 'delete') {
            if (existing.isLocalCreate) {
              return { queue: state.queue.filter((_, itemIndex) => itemIndex !== index) }
            }
            return {
              queue: state.queue.map((entry, itemIndex) =>
                itemIndex === index
                  ? { ...entry, action: 'delete', payload: input.payload, timestamp }
                  : entry,
              ),
            }
          }

          return {
            queue: state.queue.map((entry, itemIndex) =>
              itemIndex === index
                ? {
                    ...entry,
                    action: 'upsert',
                    payload: input.payload,
                    timestamp,
                    isLocalCreate: existing.isLocalCreate,
                  }
                : entry,
            ),
          }
        })
      },
      processQueue: async () => {
        if (useAuthStore.getState().isDemoMode || isMockMode) return
        if (get().isProcessing || isOffline()) return
        if (get().queue.length === 0) return

        set({ isProcessing: true, queueStatus: 'syncing' })
        useDataStore.getState().setSyncStatus('syncing')

        try {
          while (get().queue.length > 0) {
            const item = get().queue[0]
            if (!item) break

            const ok = await pushItem(item)
            if (!ok) {
              const retryCount = get().retryCount + 1
              const failed = retryCount >= MAX_RETRIES
              set({
                isProcessing: false,
                retryCount,
                queueStatus: failed ? 'error' : 'idle',
              })
              useDataStore.getState().setSyncStatus(failed ? 'error' : 'offline')
              return
            }

            set((state) => ({ queue: state.queue.slice(1) }))
          }

          set({ isProcessing: false, retryCount: 0, queueStatus: 'idle' })
          useDataStore.getState().setSyncStatus('synced')
        } catch {
          const retryCount = get().retryCount + 1
          const failed = retryCount >= MAX_RETRIES
          set({
            isProcessing: false,
            retryCount,
            queueStatus: failed ? 'error' : 'idle',
          })
          useDataStore.getState().setSyncStatus(failed ? 'error' : 'offline')
        }
      },
    }),
    {
      name: 'achilles-sync-queue',
      version: 1,
      partialize: (state) => ({ queue: state.queue }),
      // v0 queued movie rows under 'movies'; the Supabase table is 'titles'.
      migrate: (persisted) => {
        const queue = (persisted as { queue?: { table: string }[] } | undefined)?.queue ?? []
        return {
          queue: queue.map((item) =>
            item.table === 'movies' ? { ...item, table: 'titles' } : item,
          ) as SyncQueueItem[],
        }
      },
    },
  ),
)
