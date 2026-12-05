import { z } from 'zod'
import { useAuthStore } from '../../store/useAuthStore'

export const offlineMediaItemSchema = z.object({
  client_id: z.string().min(1),
  user_id: z.string().min(1),
  kind: z.enum(['book', 'title']),
  title: z.string().trim().min(1).max(300),
  creator: z.string().trim().max(300).nullable(),
  year: z.number().int().min(0).max(9999).nullable(),
  status: z.enum(['want', 'reading', 'finished', 'watchlist', 'watching', 'watched']),
  source: z.enum(['manual', 'search', 'import']),
  match_state: z.enum(['none', 'pending', 'suggested', 'confirmed', 'kept']),
})

export type OfflineMediaItem = z.infer<typeof offlineMediaItemSchema>

const offlineBookUpdateSchema = z.object({
  client_id: z.string().min(1),
  user_id: z.string().min(1),
  book_id: z.string().min(1),
  updates: z.object({
    progress: z.number().int().min(0).max(100).optional(),
    pinned: z.boolean().optional(),
    notes: z.string().max(20000).optional(),
  }),
})

export type OfflineBookUpdate = z.infer<typeof offlineBookUpdateSchema>

function keyFor(userId: string) {
  return `offline_queue_${userId}`
}

function updateKeyFor(userId: string) {
  return `offline_book_updates_${userId}`
}

function readQueue(userId: string): OfflineMediaItem[] {
  if (useAuthStore.getState().isDemoMode || typeof localStorage === 'undefined') {
    return []
  }
  const raw = localStorage.getItem(keyFor(userId))
  if (!raw) return []
  try {
    const parsed = z.array(offlineMediaItemSchema).safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

function writeQueue(userId: string, items: OfflineMediaItem[]) {
  if (useAuthStore.getState().isDemoMode || typeof localStorage === 'undefined') {
    return
  }
  localStorage.setItem(keyFor(userId), JSON.stringify(items))
}

function readBookUpdateQueue(userId: string): OfflineBookUpdate[] {
  if (useAuthStore.getState().isDemoMode || typeof localStorage === 'undefined') {
    return []
  }
  const raw = localStorage.getItem(updateKeyFor(userId))
  if (!raw) return []
  try {
    const parsed = z.array(offlineBookUpdateSchema).safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

function writeBookUpdateQueue(userId: string, items: OfflineBookUpdate[]) {
  if (useAuthStore.getState().isDemoMode || typeof localStorage === 'undefined') {
    return
  }
  localStorage.setItem(updateKeyFor(userId), JSON.stringify(items))
}

export function enqueueItem(item: OfflineMediaItem): OfflineMediaItem[] {
  const parsed = offlineMediaItemSchema.parse(item)
  const queue = readQueue(parsed.user_id).filter(
    (entry) => entry.client_id !== parsed.client_id
  )
  const next = [...queue, parsed]
  writeQueue(parsed.user_id, next)
  return next
}

export function enqueueBookUpdate(update: OfflineBookUpdate): OfflineBookUpdate[] {
  const parsed = offlineBookUpdateSchema.parse(update)
  const queue = readBookUpdateQueue(parsed.user_id)
  const previous = queue.find((entry) => entry.book_id === parsed.book_id)
  const next = [
    ...queue.filter((entry) => entry.book_id !== parsed.book_id),
    {
      ...parsed,
      updates: { ...previous?.updates, ...parsed.updates },
    },
  ]
  writeBookUpdateQueue(parsed.user_id, next)
  return next
}

export function getBookUpdateQueue(userId: string): OfflineBookUpdate[] {
  return readBookUpdateQueue(userId)
}

export function removeBookUpdate(userId: string, clientId: string): OfflineBookUpdate[] {
  const next = readBookUpdateQueue(userId).filter((entry) => entry.client_id !== clientId)
  writeBookUpdateQueue(userId, next)
  return next
}

export function getQueue(userId: string): OfflineMediaItem[] {
  return readQueue(userId)
}

export function removeFromQueue(userId: string, clientId: string): OfflineMediaItem[] {
  const next = readQueue(userId).filter((entry) => entry.client_id !== clientId)
  writeQueue(userId, next)
  return next
}

export function clearQueue(userId: string): void {
  if (useAuthStore.getState().isDemoMode || typeof localStorage === 'undefined') {
    return
  }
  localStorage.removeItem(keyFor(userId))
}
