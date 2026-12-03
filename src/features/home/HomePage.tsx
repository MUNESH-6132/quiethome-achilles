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
import { BookCover, BookDetailModal } from '../books/BookDetailModal'
import type { BookUpdate } from '../books/BookDetailModal'
import { createFocusRepo, listDemoFocusActivities } from '../focus/focusRepo'
import { createJournalRepo, listDemoJournalActivities } from '../journal/journalRepo'
import { createTitlesRepo, listDemoTitleActivities } from '../movies/titlesRepo'
import type { TitleRecord } from '../movies/titlesRepo'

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

function HomeActivityList({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <p className="rounded-card border border-divider bg-surface p-5 text-sm text-muted">
        Your recent activity will appear here.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2">
      {activities.map((activity) => (
        <li
          key={activity.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-divider bg-surface p-4"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted">{activityLabel(activity.section)}</span>
            <span className="text-sm text-fg">{activity.summary}</span>
          </div>
          <time className="text-xs text-muted" dateTime={activity.timestamp}>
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
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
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
        setState('populated')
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

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <PageTitle>{label('nav.home')}</PageTitle>
        <p className="max-w-prose text-sm text-muted">What deserves your attention today?</p>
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

      {state === 'populated' && data ? (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="currently-reading-heading" className="flex flex-col gap-3">
            <h2 id="currently-reading-heading" className="text-xl font-semibold text-fg">
              Currently Reading
            </h2>
            {reading ? (
              <article className="flex flex-col gap-4 rounded-card border border-divider bg-surface p-5 sm:flex-row sm:items-center">
                <BookCover
                  title={reading.title}
                  coverId={reading.cover_id}
                  className="h-28 w-20 shrink-0"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                  <div>
                    <h3 className="text-lg font-medium text-fg">{reading.title}</h3>
                    <p className="text-sm text-muted">{reading.creator ?? 'Unknown author'}</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <progress
                      aria-label={`${reading.title} reading progress`}
                      value={progressById[reading.id] ?? reading.progress ?? 0}
                      max={100}
                      className="h-2 w-full accent-accent"
                    />
                    <span className="text-xs text-muted">
                      {progressById[reading.id] ?? reading.progress ?? 0}% read
                    </span>
                  </div>
                  <Button
                    variant="accent"
                    className="min-h-[44px] self-start"
                    onClick={() => setSelectedBook(reading)}
                  >
                    Update page
                  </Button>
                </div>
              </article>
            ) : (
              <div className="rounded-card border border-divider bg-surface p-5">
                <p className="text-sm text-muted">Pick up a book and make time to read.</p>
                <Link
                  to="/books"
                  className="mt-3 inline-flex min-h-[44px] items-center text-sm text-fg underline underline-offset-2"
                >
                  Choose a book
                </Link>
              </div>
            )}
          </section>

          <section aria-labelledby="watchlist-heading" className="flex flex-col gap-3">
            <h2 id="watchlist-heading" className="text-xl font-semibold text-fg">
              Watchlist
            </h2>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {posterSlots.map((title, index) => (
                <li key={title?.id ?? `empty-poster-${index}`}>
                  <article className="flex min-h-56 flex-col justify-end rounded-card border border-divider bg-surface-raised p-4">
                    <div className="flex min-h-28 flex-1 items-center justify-center">
                      <span aria-hidden="true" className="text-2xl text-muted">
                        {title ? title.title.slice(0, 1).toUpperCase() : '+'}
                      </span>
                    </div>
                    {title ? (
                      <>
                        <h3 className="font-medium text-fg">{title.title}</h3>
                        <p className="text-xs text-muted">
                          {title.year ?? 'Year not set'}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="font-medium text-fg">Add a movie</h3>
                        <p className="text-xs text-muted">Year not set</p>
                      </>
                    )}
                  </article>
                </li>
              ))}
            </ul>
            <Link
              to="/movies"
              className="inline-flex min-h-[44px] items-center self-start text-sm text-fg underline underline-offset-2"
            >
              Open watchlist
            </Link>
          </section>

          <section aria-labelledby="timeline-heading" className="flex flex-col gap-3">
            <h2 id="timeline-heading" className="text-xl font-semibold text-fg">
              Timeline
            </h2>
            <HomeActivityList activities={data.activities} />
          </section>
          {message ? (
            <p aria-live="polite" className="text-sm text-muted">
              {message}
            </p>
          ) : null}
        </div>
      ) : null}

      <BookDetailModal
        book={selectedBook}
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
