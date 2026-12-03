import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { getSupabaseClient } from '../../shared/supabase/client'
import { createBooksRepo, listDemoBookActivities } from '../books/booksRepo'
import type { BookRecord } from '../books/booksRepo'
import { BookDetailModal } from '../books/BookDetailModal'
import type { BookUpdate } from '../books/BookDetailModal'
import { createFocusRepo, listDemoFocusActivities } from '../focus/focusRepo'
import { createJournalRepo, listDemoJournalActivities } from '../journal/journalRepo'
import { createTitlesRepo, listDemoTitleActivities } from '../movies/titlesRepo'
import type { TitleRecord } from '../movies/titlesRepo'

const HOME_DATE_LABEL = new Date().toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})

type Activity = {
  id: string
  section: string
  summary: string
  timestamp: string
}

type HomeData = {
  books: BookRecord[]
  titles: TitleRecord[]
  activities: Activity[]
}

function activityLabel(section: string) {
  if (section === 'books') return 'Books'
  if (section === 'screen') return 'Movies'
  if (section === 'journal') return 'Journal'
  if (section === 'focus') return 'Focus'
  return 'Activity'
}

function ActivityIcon({ section }: { section: string }) {
  const paths = {
    books: <><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v17H5.5A1.5 1.5 0 0 1 4 18.5z" /><path d="M4 17h16M8 7h8" /></>,
    screen: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m10 9 5 3-5 3z" /></>,
    journal: <><path d="M5 4h14v16H5zM8 8h8M8 12h8" /><path d="m8 17 2 2 5-5" /></>,
    focus: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  }
  const icon = section === 'books'
    ? paths.books
    : section === 'screen'
      ? paths.screen
      : section === 'journal'
        ? paths.journal
        : paths.focus

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 shrink-0 text-muted"
    >
      {icon}
    </svg>
  )
}

function HomeActivityList({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <p className="px-5 py-4 text-sm text-muted">
        Your recent activity will appear here.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2">
      {activities.map((activity) => (
        <li
          key={activity.id}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-divider px-5 py-4 last:border-b-0"
        >
          <div className="flex min-w-0 items-center gap-4">
            <ActivityIcon section={activity.section} />
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-sm text-fg">{activity.summary}</span>
              <span className="text-xs text-muted">{activityLabel(activity.section)}</span>
            </div>
          </div>
          <time className="shrink-0 text-xs tabular-nums text-muted" dateTime={activity.timestamp}>
            {new Date(activity.timestamp).toLocaleDateString()}
          </time>
        </li>
      ))}
    </ol>
  )
}

export function HomePage() {
  const label = useLabel()
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const booksRepo = useMemo(() => createBooksRepo({ mode, userId }), [mode, userId])
  const titlesRepo = useMemo(() => createTitlesRepo({ mode, userId }), [mode, userId])
  const journalRepo = useMemo(() => createJournalRepo({ mode, userId }), [mode, userId])
  const focusRepo = useMemo(() => createFocusRepo({ mode, userId }), [mode, userId])
  const [data, setData] = useState<HomeData | null>(null)
  const [state, setState] = useState<'loading' | 'empty' | 'populated' | 'error'>('loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedBook, setSelectedBook] = useState<BookRecord | null>(null)
  const [progressById, setProgressById] = useState<Record<string, number>>({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const [books, titles, entries, sessions] = await Promise.all([
          booksRepo.list(),
          titlesRepo.list(),
          journalRepo.listEntries(),
          focusRepo.list(20),
        ])
        const client = getSupabaseClient()
        let activities: Activity[] = []
        if (mode === 'authenticated') {
          if (!client) throw new Error('Supabase is not configured.')
          const { data: rows, error } = await client
            .schema('public')
            .from('activities')
            .select('id,section,summary,timestamp,visibility')
            .eq('user_id', userId)
            .neq('visibility', 'hidden')
            .order('timestamp', { ascending: false })
            .limit(12)
          if (error) throw new Error(error.message)
          activities = (rows ?? []).flatMap((row) =>
            row.section && row.summary && row.timestamp
              ? [{
                  id: row.id,
                  section: row.section,
                  summary: row.summary,
                  timestamp: row.timestamp,
                }]
              : [],
          )
        } else {
          activities = [
            ...listDemoBookActivities(userId),
            ...listDemoTitleActivities(userId),
            ...listDemoJournalActivities(userId),
            ...listDemoFocusActivities(userId),
          ]
            .filter((activity) => activity.visibility !== 'hidden')
            .map((activity, index) => ({
              id: `${activity.section}-${activity.ref_id}-${index}`,
              section: activity.section,
              summary: activity.summary,
              timestamp: activity.timestamp,
            }))
            .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
          for (const entry of entries) {
            if (!activities.some((activity) => activity.section === 'journal' && activity.id.includes(entry.id))) {
              activities.push({
                id: `journal-${entry.id}`,
                section: 'journal',
                summary: `Updated ${entry.title || 'Untitled'}`,
                timestamp: entry.updated_at,
              })
            }
          }
          for (const session of sessions) {
            if (!activities.some((activity) => activity.section === 'focus' && activity.id.includes(session.id))) {
              activities.push({
                id: `focus-${session.id}`,
                section: 'focus',
                summary: `${session.completed ? 'Completed' : 'Stopped'} a focus session`,
                timestamp: session.created_at,
              })
            }
          }
          activities.sort((left, right) => right.timestamp.localeCompare(left.timestamp))
          activities = activities.slice(0, 12)
        }
        if (cancelled) return
        setData({ books, titles, activities })
        setState(
          books.length + titles.length + activities.length === 0 ? 'empty' : 'populated',
        )
      } catch {
        if (!cancelled) setState('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [booksRepo, focusRepo, journalRepo, mode, reloadKey, titlesRepo, userId])

  const reading = data?.books.find((book) => book.status === 'reading') ?? null
  const watchlist = (data?.titles.filter(
    (title) => title.status === 'watchlist' && title.media_type === 'movie',
  ) ?? []).slice(0, 3)
  const posterSlots = Array.from({ length: 3 }, (_, index) => watchlist[index] ?? null)

  async function saveBookUpdate(update: BookUpdate) {
    if (!reading?.id || !booksRepo.updateBook) return
    setMessage('')
    try {
      const saved = await booksRepo.updateBook(reading.id, update)
      if (!saved) throw new Error('Could not update reading progress.')
      setData((previous) =>
        previous
          ? {
              ...previous,
              books: previous.books.map((book) => (book.id === saved.id ? saved : book)),
            }
          : previous,
      )
      if (update.progress !== undefined) {
        setProgressById((previous) => ({ ...previous, [saved.id]: update.progress! }))
      }
      setSelectedBook(saved)
      setMessage('Progress updated.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update reading progress.')
    }
  }

  const showContent = state === 'empty' || state === 'populated'

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 border-b border-divider pb-4 md:flex-row md:items-end md:justify-between md:pb-6">
        <div>
          <p className="mb-1 text-xs uppercase tracking-widest tabular-nums text-muted">
            {HOME_DATE_LABEL}
          </p>
          <PageTitle>{label('nav.home')}</PageTitle>
        </div>
        <p className="max-w-sm text-sm text-muted md:text-right">
          One book in hand, films queued, and a steady record of your days.
        </p>
      </header>

      {state === 'loading' ? <StateView state="loading" /> : null}
      {state === 'error' ? (
        <StateView
          state="error"
          onRetry={() => {
            setState('loading')
            setReloadKey((key) => key + 1)
          }}
        />
      ) : null}

      {showContent && data ? (
        <div className="flex flex-col gap-8">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <section
              aria-labelledby="currently-reading-heading"
              className="flex flex-col gap-4 lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 id="currently-reading-heading" className="text-2xl font-semibold text-fg">
                  Currently Reading
                </h2>
                <Link
                  to="/books"
                  className="text-xs text-muted underline underline-offset-2"
                >
                  All books
                </Link>
              </div>
              {reading ? (
                <article className="flex flex-col gap-4 rounded-card border border-divider bg-surface p-4 md:p-6">
                  <div className="flex min-w-0 items-start gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-24 w-16 shrink-0 flex-col items-center justify-center gap-2 rounded border border-divider bg-surface-raised text-muted"
                    >
                      <span className="text-xl font-medium">{reading.title.slice(0, 1)}</span>
                      <span className="h-px w-8 bg-divider" />
                      <span className="h-px w-6 bg-divider" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-xs tabular-nums text-muted">
                        {reading.progress ?? progressById[reading.id] ?? 0}% complete
                      </span>
                      <h3 className="text-xl font-semibold text-fg">{reading.title}</h3>
                      <p className="text-sm text-muted">{reading.creator ?? 'Unknown author'}</p>
                    </div>
                  </div>
                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-3">
                    <span className="text-xs tabular-nums text-muted">
                      {progressById[reading.id] ?? reading.progress ?? 0}% complete
                    </span>
                    <Button
                      variant="primary"
                      className="min-h-[44px] whitespace-nowrap"
                      onClick={() => setSelectedBook(reading)}
                    >
                      Update page
                    </Button>
                  </footer>
                </article>
              ) : (
                <div className="rounded-card border border-divider bg-surface p-5">
                  <p className="text-sm text-muted">Choose a book to keep your place as you read.</p>
                  <Link
                    to="/books"
                    className="mt-3 inline-flex min-h-[44px] items-center text-sm text-fg underline underline-offset-2"
                  >
                    Find a book
                  </Link>
                </div>
              )}
            </section>

            <section
              aria-labelledby="watchlist-heading"
              className="flex flex-col gap-4 lg:col-span-7"
            >
              <div className="flex items-center justify-between">
                <h2 id="watchlist-heading" className="text-2xl font-semibold text-fg">
                  Watchlist
                </h2>
                <Link
                  to="/movies"
                  className="text-xs text-muted underline underline-offset-2"
                >
                  Full queue
                </Link>
              </div>
              <ul className="grid grid-cols-3 items-stretch gap-2 sm:gap-4">
                {posterSlots.map((title, index) => (
                  <li key={title?.id ?? `empty-poster-${index}`}>
                    <article className="flex h-full flex-col gap-2 rounded-card border border-divider bg-surface p-2 sm:p-4">
                      <div
                        aria-hidden="true"
                        className="flex aspect-[2/3] items-center justify-center rounded border border-divider bg-surface-raised text-2xl text-muted"
                      >
                        {title ? title.title.slice(0, 1).toUpperCase() : ''}
                      </div>
                      <h3 className="font-medium text-fg">
                        {title?.title ?? 'No film queued'}
                      </h3>
                      <p className="text-xs tabular-nums text-muted">
                        {title?.year ?? 'Movie'}
                      </p>
                    </article>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-labelledby="timeline-heading" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="timeline-heading" className="text-2xl font-semibold text-fg">
                Timeline
              </h2>
              <span className="text-xs text-muted">Recent activity</span>
            </div>
            <div className="overflow-hidden rounded-card border border-divider bg-surface">
              <HomeActivityList activities={data.activities.slice(0, 4)} />
            </div>
          </section>
          {message ? (
            <p aria-live="polite" className="text-sm text-muted">
              {message}
            </p>
          ) : null}
        </div>
      ) : null}

      <BookDetailModal
        book={selectedBook ? { ...selectedBook, cover_id: null } : null}
        open={selectedBook !== null}
        onClose={() => setSelectedBook(null)}
        progress={
          selectedBook
            ? progressById[selectedBook.id] ?? selectedBook.progress ?? 0
            : 0
        }
        pinned={selectedBook?.pinned ?? false}
        notes={selectedBook?.notes ?? ''}
        onUpdate={(update) => void saveBookUpdate(update)}
      />
    </div>
  )
}
