import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BookRow } from '../../src/types/database'

const db = vi.hoisted(() => {
  const state = { fail: false }
  const upsert = vi.fn(async () => ({
    error: state.fail ? new Error('network') : null,
  }))
  const eq = vi.fn(async () => ({
    error: state.fail ? new Error('network') : null,
  }))
  const remove = vi.fn(() => ({ eq }))
  const from = vi.fn(() => ({ upsert, delete: remove }))
  return { state, upsert, eq, remove, from }
})

vi.mock('../../src/shared/supabase/client', () => ({
  isMockMode: false,
  getSupabaseClient: () => ({ from: db.from }),
}))

import { useAuthStore } from '../../src/store/useAuthStore'
import { useDataStore } from '../../src/store/useDataStore'
import { useSyncQueue } from '../../src/store/useSyncQueue'

let online = true

const book: BookRow = {
  id: 'book-1',
  user_id: 'user-1',
  title: 'Meditations',
  author: 'Marcus Aurelius',
  status: 'reading',
  current_page: 42,
  total_pages: 200,
  progress: 21,
  cover_url: null,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
}

function enqueueBook(overrides: Partial<BookRow> = {}, isLocalCreate = false) {
  useSyncQueue.getState().enqueue({
    table: 'books',
    action: 'upsert',
    payload: { ...book, ...overrides },
    isLocalCreate,
  })
}

describe('useSyncQueue', () => {
  beforeEach(() => {
    localStorage.clear()
    online = true
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => online,
    })
    db.state.fail = false
    db.upsert.mockClear()
    db.eq.mockClear()
    db.remove.mockClear()
    db.from.mockClear()
    useAuthStore.getState().login('reader@example.com')
    useDataStore.setState({
      books: [],
      movies: [],
      journals: [],
      tasks: [],
      syncStatus: 'idle',
      lastSyncedAt: null,
    })
    useSyncQueue.setState({
      queue: [],
      isProcessing: false,
      retryCount: 0,
      queueStatus: 'idle',
    })
  })

  it('coalesces upserts by id and table, preserving local creates', () => {
    enqueueBook({}, true)
    enqueueBook({ title: 'Updated title' })

    const queue = useSyncQueue.getState().queue
    expect(queue).toHaveLength(1)
    expect(queue[0]).toMatchObject({
      id: book.id,
      action: 'upsert',
      payload: { ...book, title: 'Updated title' },
      isLocalCreate: true,
    })
  })

  it('removes a queued local create when it is deleted', () => {
    enqueueBook({}, true)
    useSyncQueue.getState().enqueue({
      table: 'books',
      action: 'delete',
      payload: { id: book.id },
    })

    expect(useSyncQueue.getState().queue).toEqual([])
  })

  it('keeps a delete for a record that exists on the server', () => {
    enqueueBook()
    useSyncQueue.getState().enqueue({
      table: 'books',
      action: 'delete',
      payload: { id: book.id },
    })

    expect(useSyncQueue.getState().queue).toEqual([
      expect.objectContaining({
        id: book.id,
        table: 'books',
        action: 'delete',
        payload: { id: book.id },
      }),
    ])
  })

  it('drains sequentially and reconciles the data store status', async () => {
    const setSyncStatus = vi.spyOn(useDataStore.getState(), 'setSyncStatus')
    enqueueBook()
    enqueueBook({ id: 'book-2', title: 'Letters from a Stoic' })

    await useSyncQueue.getState().processQueue()

    expect(db.upsert).toHaveBeenCalledTimes(2)
    expect(useSyncQueue.getState().queue).toEqual([])
    expect(useSyncQueue.getState().queueStatus).toBe('idle')
    expect(setSyncStatus).toHaveBeenCalledWith('syncing')
    expect(setSyncStatus).toHaveBeenCalledWith('synced')
    setSyncStatus.mockRestore()
  })

  it('increments retries and surfaces an error after three failures', async () => {
    db.state.fail = true
    enqueueBook()

    await useSyncQueue.getState().processQueue()
    expect(useSyncQueue.getState()).toMatchObject({
      retryCount: 1,
      queueStatus: 'idle',
    })

    await useSyncQueue.getState().processQueue()
    expect(useSyncQueue.getState()).toMatchObject({
      retryCount: 2,
      queueStatus: 'idle',
    })

    await useSyncQueue.getState().processQueue()
    expect(useSyncQueue.getState()).toMatchObject({
      retryCount: 3,
      queueStatus: 'error',
    })
    expect(useDataStore.getState().syncStatus).toBe('error')
  })

  it('does not queue or drain in demo mode', async () => {
    useAuthStore.getState().loginDemo()
    enqueueBook()

    expect(useSyncQueue.getState().queue).toEqual([])
    await useSyncQueue.getState().processQueue()
    expect(db.upsert).not.toHaveBeenCalled()
  })

  it('queues optimistic writes offline', async () => {
    online = false

    await useDataStore.getState().syncBookUpsert(book)

    expect(useDataStore.getState().books).toEqual([book])
    expect(useDataStore.getState().syncStatus).toBe('offline')
    expect(useSyncQueue.getState().queue).toEqual([
      expect.objectContaining({
        id: book.id,
        action: 'upsert',
        isLocalCreate: true,
      }),
    ])
  })

  it('falls back to the queue when an online write fails', async () => {
    db.state.fail = true

    await useDataStore.getState().syncBookUpsert(book)

    expect(useDataStore.getState().syncStatus).toBe('offline')
    expect(useSyncQueue.getState().queue).toHaveLength(1)
  })

  it('migrates a v0 queue that used the old movies table key', async () => {
    const staleItem = {
      id: 'movie-1',
      table: 'movies',
      action: 'upsert',
      payload: { id: 'movie-1' },
      timestamp: '2026-12-01T00:00:00.000Z',
    }
    localStorage.setItem(
      'achilles-sync-queue',
      JSON.stringify({ state: { queue: [staleItem] }, version: 0 }),
    )

    await useSyncQueue.persist.rehydrate()

    expect(useSyncQueue.getState().queue).toEqual([
      expect.objectContaining({ id: 'movie-1', table: 'titles' }),
    ])
    const raw = localStorage.getItem('achilles-sync-queue')
    const persisted = raw ? (JSON.parse(raw) as { version: number }) : null
    expect(persisted?.version).toBe(1)
  })
})
