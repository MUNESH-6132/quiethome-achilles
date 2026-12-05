export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error'

export type BookRow = {
  id: string
  user_id: string
  title: string
  author: string | null
  status: 'reading' | 'wishlist' | 'read'
  current_page: number | null
  total_pages: number | null
  progress: number | null
  cover_url: string | null
  created_at: string
  updated_at: string
}

export type MovieRow = {
  id: string
  user_id: string
  title: string
  media_type: 'movie' | 'series'
  year: number | null
  director: string | null
  status: 'watchlist' | 'watched'
  poster_url: string | null
  created_at: string
  updated_at: string
}

export type JournalRow = {
  id: string
  user_id: string
  title: string | null
  content: string | null
  entry_date: string
  visibility: 'private' | 'public'
  picture_url: string | null
  prompts: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

export type TaskRow = {
  id: string
  user_id: string
  title: string
  is_completed: boolean
  linked_to: string | null
  tags: string[] | null
  sort_order: number | null
  created_at: string
  updated_at: string
}
