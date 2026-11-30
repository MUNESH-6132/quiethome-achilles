import { z } from 'zod'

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

function keyFor(userId: string) {
  return `offline_queue_${userId}`
}

function readQueue(userId: string): OfflineMediaItem[] {
  if (typeof localStorage === 'undefined') return []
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
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(keyFor(userId), JSON.stringify(items))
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

export function getQueue(userId: string): OfflineMediaItem[] {
  return readQueue(userId)
}

export function removeFromQueue(userId: string, clientId: string): OfflineMediaItem[] {
  const next = readQueue(userId).filter((entry) => entry.client_id !== clientId)
  writeQueue(userId, next)
  return next
}

export function clearQueue(userId: string): void {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(keyFor(userId))
}
