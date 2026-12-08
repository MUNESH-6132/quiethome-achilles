import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'
import { X } from 'lucide-react'
import { Link } from 'react-router'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { calculateDaysLived, isBirthday } from '../../shared/lib/dateUtils'
import { getSupabaseClient } from '../../shared/supabase/client'
import { DEMO_USER_ID } from '../../data/demoData'
import { useAuthStore } from '../../store/useAuthStore'
import { WelcomeModal } from '../shell/WelcomeModal'
import { createBooksRepo, listDemoBookActivities } from '../books/booksRepo'
import type { BookRecord } from '../books/booksRepo'
import { BookDetailModal } from '../books/BookDetailModal'
import type { BookUpdate } from '../books/BookDetailModal'
import { AddMediaModal } from '../books/AddMediaModal'
import { createFocusRepo, listDemoFocusActivities } from '../focus/focusRepo'
import { createJournalRepo, listDemoJournalActivities } from '../journal/journalRepo'
import { createTitlesRepo, listDemoTitleActivities } from '../movies/titlesRepo'
import type { TitleRecord } from '../movies/titlesRepo'

const HOME_DATE_LABEL = new Date().toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})

const springCalm = { type: 'spring' as const, stiffness: 300, damping: 33 }

const homeContentVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.045 },
  },
}

const homeSectionVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: springCalm,
  },
}

const cardHoverMotion = {
  zIndex: 1,
  y: -2,
  scale: 1.01,
  borderColor: 'var(--color-border-strong)',
  transition: {
    ...springCalm,
    zIndex: { duration: 0 },
    borderColor: { ...springCalm, delay: 0.03 },
  },
}

const tapMotion = { scale: 0.98, transition: springCalm }

const stoicQuotes = [
  {
    text: 'You have power over your mind - not outside events. Realize this, and you will find strength.',
    author: 'Marcus Aurelius',
  },
  {
    text: 'We suffer more often in imagination than in reality.',
    author: 'Seneca',
  },
  {
    text: 'No man is free who is not master of himself.',
    author: 'Epictetus',
  },
] as const

const dailyStoicQuote = stoicQuotes[new Date().getDate() % stoicQuotes.length]!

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

function newClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function AddWatchlistModal({
  open,
  reducedMotion,
  onClose,
  onSave,
}: {
  open: boolean
  reducedMotion: boolean
  onClose: () => void
  onSave: (title: string) => Promise<void>
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const closeCallbackRef = useRef(onClose)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    closeCallbackRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeCallbackRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled])',
      )
      if (!focusable?.length) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (!dialogRef.current?.contains(active)) {
        event.preventDefault()
        first?.focus()
      } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [open])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle || saving) return

    setSaving(true)
    setError('')
    try {
      await onSave(trimmedTitle)
      closeCallbackRef.current()
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Could not add this movie.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-fg/30 md:items-center md:p-4"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
          >
            <motion.dialog
              open
              ref={dialogRef}
              aria-modal="true"
              aria-labelledby="add-watchlist-title"
              tabIndex={-1}
              initial={reducedMotion ? false : { y: '100%' }}
              animate={{ y: 0 }}
              exit={reducedMotion ? undefined : { y: '100%' }}
              transition={{ duration: reducedMotion ? 0 : 0.25, ease: 'easeOut' }}
              className="static m-0 w-full max-w-md rounded-t-2xl border border-divider bg-surface p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:rounded-2xl"
            >
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 id="add-watchlist-title" className="text-xl font-semibold text-fg">
                  Add to Watchlist
                </h2>
                <button
                  type="button"
                  aria-label="Close Add to Watchlist"
                  onClick={onClose}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:bg-fg/5 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
              <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
                <div className="flex flex-col gap-2">
                  <label htmlFor="watchlist-movie-title" className="text-sm text-fg">
                    Movie title
                  </label>
                  <input
                    ref={inputRef}
                    id="watchlist-movie-title"
                    type="text"
                    autoComplete="off"
                    maxLength={300}
                    required
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Movie title"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'watchlist-movie-error' : undefined}
                    className="min-h-11 w-full rounded-xl border border-divider bg-fg/5 px-4 text-base text-fg placeholder:text-muted focus:border-focus focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </div>
                {error ? (
                  <p id="watchlist-movie-error" role="alert" className="text-sm text-danger">
                    {error}
                  </p>
                ) : null}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!title.trim() || saving}
                    className="inline-flex min-h-11 min-w-20 items-center justify-center rounded-xl bg-fg px-5 text-sm font-medium text-bg transition-colors hover:bg-fg/90 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </motion.dialog>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>
  )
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

function EmptyPlaceholderIcon({
  reducedMotion,
}: {
  reducedMotion: boolean
}) {
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-8 w-8 text-muted"
      animate={reducedMotion ? { y: 0 } : { y: [-3, 3] }}
      transition={
        reducedMotion
          ? undefined
          : { ...springCalm, repeat: Infinity, repeatType: 'reverse' as const }
      }
    >
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
      <path d="M4 17h16M8 8h7" />
    </motion.svg>
  )
}

function HomeActivityList({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <p className="p-4 text-sm text-muted md:p-6">
        Your recent activity will appear here.
      </p>
    )
  }

  return (
    <ol className="flex flex-col gap-2">
      {activities.map((activity) => {
        const content = (
          <>
            <div className="flex min-w-0 items-center gap-4">
              <ActivityIcon section={activity.section} />
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-sm text-fg">{activity.summary}</span>
                <span className="text-xs text-muted">{activityLabel(activity.section)}</span>
              </div>
            </div>
            <time
              className="shrink-0 text-xs tabular-nums text-muted"
              dateTime={activity.timestamp}
            >
              {new Date(activity.timestamp).toLocaleDateString()}
            </time>
          </>
        )
        const rowClassName =
          'flex min-h-11 flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-4'

        return (
          <li key={activity.id} className="border-b border-divider last:border-b-0">
            {activity.section === 'journal' ? (
              <Link
                to="/journal"
                className={`${rowClassName} cursor-pointer transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`}
              >
                {content}
              </Link>
            ) : (
              <div className={rowClassName}>{content}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export function HomePage() {
  const label = useLabel()
  const reducedMotion = useReducedMotion() ?? false
  const auth = useAuthOptional()
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const userId = isDemoMode
    ? DEMO_USER_ID
    : auth?.user?.id ?? auth?.demoUser?.id ?? DEMO_USER_ID
  const mode = auth?.session && !isDemoMode ? 'authenticated' : 'demo'
  const booksRepo = useMemo(() => createBooksRepo({ mode, userId }), [mode, userId])
  const titlesRepo = useMemo(() => createTitlesRepo({ mode, userId }), [mode, userId])
  const journalRepo = useMemo(() => createJournalRepo({ mode, userId }), [mode, userId])
  const focusRepo = useMemo(() => createFocusRepo({ mode, userId }), [mode, userId])
  const [data, setData] = useState<HomeData | null>(null)
  const [state, setState] = useState<'loading' | 'empty' | 'populated' | 'error'>('loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedBook, setSelectedBook] = useState<BookRecord | null>(null)
  const [addMovieOpen, setAddMovieOpen] = useState(false)
  const [progressById, setProgressById] = useState<Record<string, number>>({})
  const [message, setMessage] = useState('')
  const [welcomeShown, setWelcomeShown] = useState(false)
  const [addBookOpen, setAddBookOpen] = useState(false)
  const [journalEntryCount, setJournalEntryCount] = useState(0)
  const [birthday] = useState(() => localStorage.getItem('achilles_birthday'))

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
        setJournalEntryCount(entries.length)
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
  const readingProgress = Math.min(
    100,
    Math.max(0, reading ? progressById[reading.id] ?? reading.progress ?? 0 : 0),
  )
  const watchlist = (data?.titles.filter(
    (title) => title.status === 'watchlist' && title.media_type === 'movie',
  ) ?? []).slice(0, 3)
  async function saveBookUpdate(update: BookUpdate) {
    if (!reading?.id || !booksRepo.updateBook) return
    setMessage('Saving...')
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
      setMessage('Saved')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update reading progress.')
    }
  }

  const closeAddMovieModal = useCallback(() => setAddMovieOpen(false), [])

  const addMovieToWatchlist = useCallback(
    async (movieTitle: string) => {
      const clientId = newClientId()
      let addedTitle: TitleRecord = {
        id: clientId,
        user_id: userId,
        client_id: clientId,
        title: movieTitle,
        creator: null,
        year: null,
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
      }
      let confirmation = 'Added to Watchlist.'

      if (isDemoMode) {
        useAuthStore.setState((current) => ({
          demoData: {
            ...current.demoData,
            titles: [addedTitle, ...current.demoData.titles],
          },
        }))
      } else {
        const savedTitle = await titlesRepo.add({
          client_id: clientId,
          title: movieTitle,
          media_type: 'movie',
          status: 'watchlist',
          source: 'manual',
          match_state: 'none',
        })
        if (savedTitle) {
          addedTitle = savedTitle
        } else if (mode === 'authenticated') {
          confirmation = 'Saved on this device. We will find it when you are back online.'
        } else {
          throw new Error('Could not add this movie.')
        }
      }

      setData((previous) =>
        previous
          ? { ...previous, titles: [addedTitle, ...previous.titles] }
          : previous,
      )
      setMessage(confirmation)
    },
    [isDemoMode, mode, titlesRepo, userId],
  )

  const showContent = state === 'empty' || state === 'populated'

  return (
    <div className="mx-auto -mt-2 w-full space-y-6 md:-mt-3 md:space-y-10">
      <div className="grid grid-cols-1 items-end gap-3 border-b border-divider pb-3 md:gap-6 md:pb-6 lg:grid-cols-12">
        <header className="lg:col-span-7">
          <p className="mb-0.5 text-xs uppercase tracking-widest tabular-nums text-muted md:mb-1">
            {HOME_DATE_LABEL}
          </p>
          <PageTitle>{label('nav.home')}</PageTitle>
          {birthday ? (
            <p className="mt-1 max-w-prose text-sm font-medium text-ink/60 md:mt-2">
              {isBirthday(birthday)
                ? 'Happy Birthday. Make it count.'
                : `Day ${calculateDaysLived(birthday).toLocaleString('en-US')}. Make it count.`}
            </p>
          ) : (
            <p className="mt-1 max-w-prose text-sm text-muted md:mt-2">
              Books to read, films to watch, and a steady record of your days.
            </p>
          )}
        </header>

        <section
          aria-label="Daily Stoic quote"
          className="lg:col-span-5 lg:border-l lg:border-line lg:pl-6"
        >
          <motion.blockquote
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { duration: 3, ease: 'easeInOut' }
            }
            className="font-editorial text-sm italic leading-snug text-fg/70 break-words md:text-base md:leading-relaxed"
          >
            <p>“{dailyStoicQuote.text}”</p>
            <footer className="mt-1 text-xs not-italic text-muted md:mt-2 md:text-sm">
              {dailyStoicQuote.author}
            </footer>
          </motion.blockquote>
        </section>
      </div>

      {state === 'loading' ? (
        <div>
          <StateView state="loading" />
        </div>
      ) : null}
      {state === 'error' ? (
        <div>
          <StateView
            state="error"
            onRetry={() => {
              setState('loading')
              setReloadKey((key) => key + 1)
            }}
          />
        </div>
      ) : null}

      {showContent && data ? (
        <MotionConfig reducedMotion="user">
          <motion.div
            variants={homeContentVariants}
            initial={reducedMotion ? false : 'hidden'}
            animate="visible"
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <motion.section
              variants={homeSectionVariants}
              aria-labelledby="currently-reading-heading"
              className={`flex flex-col gap-4 ${
                watchlist.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 id="currently-reading-heading" className="text-2xl font-semibold text-fg">
                  Currently Reading
                </h2>
                <Link
                  to="/books"
                  className="inline-flex min-h-11 items-center text-xs text-muted underline underline-offset-2"
                >
                  All books
                </Link>
              </div>
              {reading ? (
                <motion.article
                  whileHover={reducedMotion ? undefined : cardHoverMotion}
                  whileTap={reducedMotion ? undefined : tapMotion}
                  className="relative z-0 flex flex-col gap-3 rounded-xl border border-divider bg-surface p-4 shadow-card md:p-6"
                >
                  <div className="flex min-w-0 items-start gap-4">
                    <div
                      aria-hidden="true"
                      className="relative flex h-24 w-16 shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-divider bg-surface-raised text-muted shadow-cover"
                    >
                      <span className="book-spine" />
                      <span className="text-xl font-medium">{reading.title.slice(0, 1)}</span>
                      <span className="h-px w-8 bg-divider" />
                      <span className="h-px w-6 bg-divider" />
                    </div>
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-xs tabular-nums text-muted">
                        {readingProgress}% complete
                      </span>
                      <h3 className="font-editorial text-xl font-semibold text-fg">
                        {reading.title}
                      </h3>
                      <p className="text-sm text-muted">{reading.creator ?? 'Unknown author'}</p>
                    </div>
                  </div>
                  <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-divider">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${readingProgress}%` }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 100, damping: 20 }
                      }
                      className="h-full rounded-full bg-fg"
                    />
                  </div>
                  <progress
                    className="sr-only"
                    aria-label={`${reading.title} reading progress`}
                    value={readingProgress}
                    max={100}
                  />
                  <footer className="flex justify-end border-t border-divider pt-2">
                    <motion.div
                    whileTap={reducedMotion ? undefined : tapMotion}
                      className="inline-flex"
                    >
                      <button
                        type="button"
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-strong/30 px-4 py-2 text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        onClick={() => setSelectedBook(reading)}
                      >
                        Update page
                      </button>
                    </motion.div>
                  </footer>
                </motion.article>
              ) : (
                <motion.div
                  whileHover={reducedMotion ? undefined : cardHoverMotion}
                  className="relative z-0 flex items-start gap-4 rounded-xl border border-divider bg-surface p-4 shadow-card md:p-6"
                >
                  <EmptyPlaceholderIcon reducedMotion={reducedMotion} />
                  <div className="min-w-0">
                  <p className="text-sm text-muted">Your library is waiting. Add your first book.</p>
                  <button
                    type="button"
                    onClick={() => setAddBookOpen(true)}
                    className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-strong bg-transparent px-4 text-sm font-medium text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Add Book
                  </button>
                  </div>
                </motion.div>
              )}
            </motion.section>

            {watchlist.length > 0 ? (
              <motion.section
                variants={homeSectionVariants}
                aria-labelledby="watchlist-heading"
                className="flex flex-col gap-4 lg:col-span-5"
              >
                <div className="flex items-center justify-between">
                  <h2 id="watchlist-heading" className="text-2xl font-semibold text-fg">
                    Watchlist
                  </h2>
                  <Link
                    to="/movies"
                    className="inline-flex min-h-11 items-center text-xs text-muted underline underline-offset-2"
                  >
                    Full queue
                  </Link>
                </div>
                <ul className="flex flex-col gap-3">
                  {watchlist.map((title) => (
                    <li key={title.id}>
                      <motion.article
                        whileHover={reducedMotion ? undefined : cardHoverMotion}
                        whileTap={reducedMotion ? undefined : tapMotion}
                        className="relative z-0 flex items-center gap-4 rounded-xl border border-divider bg-surface p-4 shadow-card md:p-6"
                      >
                        <div
                          aria-hidden="true"
                          className="relative flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-divider bg-surface-raised font-medium text-muted shadow-cover"
                        >
                          <span className="book-spine" />
                          {title.title.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-editorial font-semibold text-fg">{title.title}</h3>
                          <p className="text-xs tabular-nums text-muted">{title.year ?? 'Movie'}</p>
                        </div>
                      </motion.article>
                    </li>
                  ))}
                </ul>
              </motion.section>
            ) : null}

          <motion.section
            variants={homeSectionVariants}
            aria-labelledby="timeline-heading"
            className="flex flex-col gap-4 lg:col-span-12"
          >
            <div className="flex items-center justify-between">
              <h2 id="timeline-heading" className="text-2xl font-semibold text-fg">
                Timeline
              </h2>
              <span className="text-xs text-muted">Recent activity</span>
            </div>
            <motion.div
              whileHover={reducedMotion ? undefined : cardHoverMotion}
              className="relative z-0 overflow-hidden rounded-xl border border-divider bg-surface shadow-card"
            >
              <HomeActivityList activities={data.activities.slice(0, 4)} />
            </motion.div>
          </motion.section>
          {message ? (
            <motion.p
              key={message}
              aria-live="polite"
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={
                message === 'Saving...' && !reducedMotion
                  ? { opacity: [0.7, 1, 0.7] }
                  : { opacity: 1 }
              }
              transition={
                message === 'Saving...' && !reducedMotion
                  ? { ...springCalm, repeat: Infinity }
                  : springCalm
              }
              className="text-sm text-muted lg:col-span-12"
            >
              {message}
            </motion.p>
          ) : null}
          </motion.div>
        </MotionConfig>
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
      {addMovieOpen ? (
        <AddWatchlistModal
          open
          reducedMotion={reducedMotion}
          onClose={closeAddMovieModal}
          onSave={addMovieToWatchlist}
        />
      ) : null}
      <WelcomeModal
        open={!welcomeShown}
        bookCount={data?.books.length ?? 0}
        movieCount={data?.titles.length ?? 0}
        journalCount={journalEntryCount}
        onComplete={() => setWelcomeShown(true)}
      />
      {addBookOpen ? (
        <AddMediaModal
          open={addBookOpen}
          onClose={() => setAddBookOpen(false)}
          repo={booksRepo}
          titlesRepo={titlesRepo}
          userId={userId}
          kind="book"
        />
      ) : null}
    </div>
  )
}
