import type { BookRecord } from '../features/books/booksRepo'
import type { JournalEntry } from '../features/journal/journalRepo'
import type { TitleRecord } from '../features/movies/titlesRepo'

export const DEMO_USER_ID = 'demo-user'

export type DemoData = {
  books: BookRecord[]
  titles: TitleRecord[]
  journalEntries: JournalEntry[]
}

export const demoData: DemoData = {
  books: [
    {
      id: '00000000-0000-4000-8000-000000000101',
      user_id: DEMO_USER_ID,
      client_id: '00000000-0000-4000-8000-000000000101',
      title: 'Meditations',
      creator: 'Marcus Aurelius',
      year: 180,
      status: 'reading',
      progress: 40,
      pinned: false,
      notes: null,
      source: 'manual',
      match_state: 'none',
      external_id: null,
      cover_id: null,
    },
  ],
  titles: [
    {
      id: '00000000-0000-4000-8000-000000000201',
      user_id: DEMO_USER_ID,
      client_id: '00000000-0000-4000-8000-000000000201',
      title: 'The Seventh Seal',
      creator: 'Ingmar Bergman',
      year: 1957,
      media_type: 'movie',
      status: 'watchlist',
      season: 1,
      episode: 0,
      runtime_min: null,
      genre: null,
      notes: null,
      source: 'manual',
      match_state: 'none',
      external_id: null,
      cover_id: null,
    },
  ],
  journalEntries: [
    {
      id: 'demo-entry-demo-user-1',
      title: 'A quiet moment',
      body: 'A little space to notice the day.',
      visibility: 'private',
      daily_question_key: null,
      version: 1,
      updated_at: '2026-12-04T08:00:00.000Z',
    },
  ],
}

export function createDemoData(): DemoData {
  return {
    books: demoData.books.map((book) => ({ ...book })),
    titles: demoData.titles.map((title) => ({ ...title })),
    journalEntries: demoData.journalEntries.map((entry) => ({ ...entry })),
  }
}
