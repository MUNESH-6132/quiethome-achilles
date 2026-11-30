import { beforeEach, describe, expect, it } from 'vitest'
import {
  bookRecordSchema,
  createBooksRepo,
  newBookSchema,
} from '../../src/features/books/booksRepo'
import {
  createTitlesRepo,
  newTitleSchema,
  titleRecordSchema,
} from '../../src/features/movies/titlesRepo'
import {
  clearQueue,
  enqueueItem,
  getQueue,
  offlineMediaItemSchema,
  removeFromQueue,
} from '../../src/shared/lib/offlineQueue'
import type { OfflineMediaItem } from '../../src/shared/lib/offlineQueue'

const userId = 'user-1'

const validBook = {
  id: 'book-1',
  user_id: userId,
  client_id: 'client-book-1',
  title: 'Meditations',
  creator: 'Marcus Aurelius',
  year: 180,
  status: 'reading',
  source: 'manual',
  match_state: 'none',
  external_id: null,
  cover_id: null,
}

const validTitle = {
  id: 'title-1',
  user_id: userId,
  client_id: 'client-title-1',
  title: 'The Seventh Seal',
  creator: 'Ingmar Bergman',
  year: 1957,
  media_type: 'movie',
  status: 'watchlist',
  source: 'manual',
  match_state: 'none',
  external_id: null,
  cover_id: null,
}

const validQueueItem: OfflineMediaItem = {
  client_id: 'client-1',
  user_id: userId,
  kind: 'book',
  title: 'Meditations',
  creator: 'Marcus Aurelius',
  year: 180,
  status: 'reading',
  source: 'manual',
  match_state: 'none',
}

describe('Book schema', () => {
  it('accepts a valid record', () => {
    expect(bookRecordSchema.parse(validBook).title).toBe('Meditations')
  })

  it('rejects an invalid status', () => {
    expect(() =>
      bookRecordSchema.parse({ ...validBook, status: 'paused' })
    ).toThrow()
  })

  it('applies input defaults and trims the title', () => {
    const parsed = newBookSchema.parse({
      client_id: 'client-book-2',
      title: '  Meditations  ',
    })
    expect(parsed.title).toBe('Meditations')
    expect(parsed.status).toBe('want')
    expect(parsed.source).toBe('manual')
    expect(parsed.match_state).toBe('none')
  })
})

describe('Title schema', () => {
  it('accepts a valid record', () => {
    expect(titleRecordSchema.parse(validTitle).media_type).toBe('movie')
  })

  it('rejects an invalid media type', () => {
    expect(() =>
      titleRecordSchema.parse({ ...validTitle, media_type: 'book' })
    ).toThrow()
  })

  it('defaults media type and status for new titles', () => {
    const parsed = newTitleSchema.parse({
      client_id: 'client-title-2',
      title: 'The Seventh Seal',
    })
    expect(parsed.media_type).toBe('movie')
    expect(parsed.status).toBe('watchlist')
  })
})

describe('OfflineMediaItem schema', () => {
  it('accepts a valid queued item', () => {
    expect(offlineMediaItemSchema.parse(validQueueItem).kind).toBe('book')
  })

  it('rejects an unknown kind', () => {
    expect(() =>
      offlineMediaItemSchema.parse({ ...validQueueItem, kind: 'album' })
    ).toThrow()
  })
})

describe('offlineQueue', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enqueues under the user id key', () => {
    enqueueItem(validQueueItem)
    expect(getQueue(userId)).toHaveLength(1)
    expect(localStorage.getItem(`offline_queue_${userId}`)).not.toBeNull()
  })

  it('deduplicates by client_id', () => {
    enqueueItem(validQueueItem)
    enqueueItem({ ...validQueueItem, title: 'Updated title' })
    const queue = getQueue(userId)
    expect(queue).toHaveLength(1)
    expect(queue[0]?.title).toBe('Updated title')
  })

  it('removes an item by client_id', () => {
    enqueueItem(validQueueItem)
    removeFromQueue(userId, validQueueItem.client_id)
    expect(getQueue(userId)).toHaveLength(0)
  })

  it('clears only the requested user queue', () => {
    enqueueItem(validQueueItem)
    enqueueItem({ ...validQueueItem, user_id: 'user-2', client_id: 'client-2' })
    clearQueue(userId)
    expect(localStorage.getItem(`offline_queue_${userId}`)).toBeNull()
    expect(getQueue('user-2')).toHaveLength(1)
  })
})

describe('Demo Mode isolation', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('updates demo books in memory without touching localStorage', async () => {
    const repo = createBooksRepo({ mode: 'demo', userId: 'demo-books' })
    const before = await repo.list()
    expect(before.length).toBeGreaterThan(0)

    const added = await repo.add({
      client_id: 'client-demo-book',
      title: 'A new book',
    })

    expect(added?.title).toBe('A new book')
    expect(await repo.list()).toHaveLength(before.length + 1)
    expect(localStorage.length).toBe(0)
  })

  it('updates demo titles in memory without touching localStorage', async () => {
    const repo = createTitlesRepo({ mode: 'demo', userId: 'demo-titles' })
    const before = await repo.list()
    expect(before.length).toBeGreaterThan(0)

    await repo.add({
      client_id: 'client-demo-title',
      title: 'A new film',
      media_type: 'movie',
    })

    expect(await repo.list()).toHaveLength(before.length + 1)
    expect(localStorage.length).toBe(0)
  })
})
