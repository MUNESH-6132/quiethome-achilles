import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { MoreHorizontal, Plus } from 'lucide-react'
import type { BookRecord, BooksRepo, RepoMode } from './booksRepo'
import { createBooksRepo } from './booksRepo'
import { BookCover, BookDetailModal } from './BookDetailModal'
import type { BookUpdate } from './BookDetailModal'
import { AddMediaModal } from './AddMediaModal'
import {
  enqueueBookUpdate,
  getBookUpdateQueue,
  removeBookUpdate,
} from '../../shared/lib/offlineQueue'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { useAuthStore } from '../../store/useAuthStore'

const springCalm = { type: 'spring' as const, stiffness: 300, damping: 33 }

const cascadeVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.045 } },
}

const cascadeItemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: springCalm },
}

const liftMotion = { y: -2, transition: springCalm }
const pressMotion = { scale: 0.98, transition: springCalm }

export function useBooksRepo(repoOverride?: BooksRepo) {
  const auth = useAuthOptional()
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode: RepoMode = auth?.session && !isDemoMode ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createBooksRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo, userId, isDemoMode }
}

export function BooksPage({ repo: repoOverride }: { repo?: BooksRepo }) {
  const label = useLabel()
  const reducedMotion = useReducedMotion() ?? false
  const { repo, userId, isDemoMode } = useBooksRepo(repoOverride)
  const [books, setBooks] = useState<BookRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'empty' | 'populated' | 'error'>('loading')
  const [selected, setSelected] = useState<BookRecord | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [progressById, setProgressById] = useState<Record<string, number>>({})
  const [pinnedById, setPinnedById] = useState<Record<string, boolean>>({})
  const [notesById, setNotesById] = useState<Record<string, string>>({})
  const [statusMessage, setStatusMessage] = useState('')
  const [updatingBookId, setUpdatingBookId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    repo
      .list()
      .then((rows) => {
        if (cancelled) return
        setBooks(rows)
        setState(rows.length === 0 ? 'empty' : 'populated')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })

    return () => {
      cancelled = true
    }
  }, [repo, reloadKey])

  const allBooks = books ?? []
  const reading = allBooks.filter((book) => book.status === 'reading')
  const want = allBooks.filter((book) => book.status === 'want')
  const finished = allBooks.filter((book) => book.status === 'finished')

  async function handleUpdate(book: BookRecord, update: BookUpdate) {
    if (update.progress !== undefined) {
      setProgressById((previous) => ({ ...previous, [book.id]: update.progress! }))
    }
    if (update.pinned !== undefined) {
      setPinnedById((previous) => ({ ...previous, [book.id]: update.pinned! }))
    }
    if (update.notes !== undefined) {
      setNotesById((previous) => ({ ...previous, [book.id]: update.notes! }))
    }

    setBooks((previous) =>
      previous
        ? previous.map((item) => (item.id === book.id ? { ...item, ...update } : item))
        : previous,
    )

    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('Offline')
      }
      const updated = await repo.updateBook?.(book.id, update)
      if (!updated) throw new Error('Book update returned no record.')
      setBooks((previous) =>
        previous
          ? previous.map((item) => (item.id === book.id ? updated : item))
          : previous,
      )
      setStatusMessage('')
    } catch (error) {
      if (isDemoMode) {
        setStatusMessage(
          error instanceof Error ? error.message : 'Could not update book.',
        )
        return
      }
      enqueueBookUpdate({
        client_id: `book-update-${book.id}`,
        user_id: userId,
        book_id: book.id,
        updates: update,
      })
      setStatusMessage('Saved on this device. Will sync when online.')
    }
  }

  useEffect(() => {
    let cancelled = false

    async function syncQueuedUpdates() {
      if (isDemoMode) return
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return
      for (const queued of getBookUpdateQueue(userId)) {
        try {
          const updated = await repo.updateBook?.(queued.book_id, queued.updates)
          if (!updated) throw new Error('Book update returned no record.')
          removeBookUpdate(userId, queued.client_id)
          if (!cancelled) {
            setBooks((previous) =>
              previous
                ? previous.map((item) => (item.id === updated.id ? updated : item))
                : previous,
            )
            setStatusMessage('')
          }
        } catch {
          break
        }
      }
    }

    window.addEventListener('online', syncQueuedUpdates)
    void syncQueuedUpdates()
    return () => {
      cancelled = true
      window.removeEventListener('online', syncQueuedUpdates)
    }
  }, [isDemoMode, repo, userId])

  function handleAdded(book: BookRecord) {
    setBooks((previous) => (previous ? [book, ...previous] : [book]))
    setState('populated')
  }

  async function changeStatus(book: BookRecord, status: BookRecord['status']) {
    if (!repo.updateBook) {
      setStatusMessage('Could not update book.')
      return
    }

    setUpdatingBookId(book.id)
    setStatusMessage('')
    try {
      const updated = await repo.updateBook(book.id, { status })
      if (!updated) throw new Error('Book update returned no record.')
      setBooks((previous) =>
        previous ? previous.map((item) => (item.id === book.id ? updated : item)) : previous,
      )
      setStatusMessage('Book updated.')
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Could not update book.')
    } finally {
      setUpdatingBookId(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-divider pb-6">
        <div>
          <p className="mb-1 text-xs uppercase tracking-widest text-muted">
            {allBooks.length} {allBooks.length === 1 ? 'Volume' : 'Volumes'} Archived
          </p>
          <PageTitle>{label('nav.books')}</PageTitle>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/books/review"
            className="inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Review matches
          </Link>
          <Button
            variant="primary"
            className="min-h-[44px]"
            aria-label="Add book"
            data-testid="add-book-btn"
            onClick={() => setAddOpen(true)}
          >
            Add book
          </Button>
        </div>
      </div>

      {statusMessage ? (
        <p aria-live="polite" className="text-sm text-muted">
          {statusMessage}
        </p>
      ) : null}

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

      {state === 'empty' ? (
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 text-left text-sm text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          aria-label="Add a book to your reading list"
          data-testid="add-book-btn"
          onClick={() => setAddOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          <span>Add a book to your reading list</span>
        </button>
      ) : null}

      {state === 'populated' ? (
        <motion.div
          variants={cascadeVariants}
          initial={reducedMotion ? false : 'hidden'}
          animate="visible"
          className="flex flex-col gap-8"
        >
          <motion.section
            variants={cascadeItemVariants}
            aria-labelledby="reading-now-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2
                id="reading-now-heading"
                data-testid="currently-reading-section"
                className="text-2xl font-semibold text-fg"
              >
                Currently Reading
              </h2>
              <span className="text-xs tabular-nums text-muted">
                {reading.length} {reading.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            {reading.length === 0 ? (
              <p className="text-sm text-muted">No books being read right now.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {reading.map((book) => (
                  <motion.li
                    key={book.id}
                    whileHover={reducedMotion ? undefined : liftMotion}
                    whileTap={reducedMotion ? undefined : pressMotion}
                    className="flex flex-col gap-4 rounded-card border border-divider bg-surface p-4 shadow-card md:flex-row md:items-center md:justify-between md:gap-6 md:p-6"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setSelected(book)}
                        aria-label={`View ${book.title}`}
                        className="shrink-0 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <BookCover title={book.title} coverId={book.cover_id} className="h-20 w-14" />
                      </button>
                      <div className="flex min-w-0 flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => setSelected(book)}
                          className="min-h-[44px] text-left font-editorial text-xl font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          {book.title}
                        </button>
                        <p className="text-sm text-muted">{book.creator ?? 'Unknown author'}</p>
                        <p className="text-xs tabular-nums text-muted">
                          {progressById[book.id] ?? book.progress ?? 0}% complete
                          {book.year ? `, ${book.year}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                      <button
                        type="button"
                        className="inline-flex min-h-11 items-center rounded-full border border-divider px-4 py-1.5 text-sm text-fg/70 transition-colors hover:bg-fg/5 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
                        disabled={updatingBookId === book.id}
                        onClick={() => void changeStatus(book, 'finished')}
                      >
                        Move to Read
                      </button>
                      <details className="relative">
                        <summary
                          aria-label={`More actions for ${book.title}`}
                          className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-full border border-divider px-4 py-1.5 text-sm text-muted hover:bg-fg/5 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus [&::-webkit-details-marker]:hidden"
                        >
                          <MoreHorizontal aria-hidden="true" className="size-4" />
                        </summary>
                        <div className="absolute right-0 top-full z-10 mt-1 min-w-44 rounded-xl border border-divider bg-surface p-1 shadow-lg">
                          <button
                            type="button"
                            className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
                            disabled={updatingBookId === book.id}
                            onClick={() => void changeStatus(book, 'want')}
                          >
                            Reading list
                          </button>
                        </div>
                      </details>
                    </div>
                  </motion.li>
                ))}
              </ul>
            )}
          </motion.section>

          <motion.section
            variants={cascadeItemVariants}
            aria-labelledby="reading-list-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="reading-list-heading" className="text-2xl font-semibold text-fg">
                Reading list
              </h2>
              <span className="text-xs tabular-nums text-muted">
                {want.length} {want.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            {want.length === 0 ? (
              <button
                type="button"
                aria-label="Add a book to your reading list"
                onClick={() => setAddOpen(true)}
                className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2 text-left text-sm text-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span>Add a book to your reading list</span>
              </button>
            ) : (
              <ul className="grid gap-3 md:grid-cols-3">
                {want.map((book) => (
                  <li key={book.id}>
                    <motion.article
                      whileHover={reducedMotion ? undefined : liftMotion}
                      whileTap={reducedMotion ? undefined : pressMotion}
                      className="flex h-full flex-col justify-between gap-4 rounded-card border border-divider bg-surface p-4 shadow-card md:p-6"
                    >
                      <div className="flex items-start gap-4">
                        <BookCover
                          title={book.title}
                          coverId={book.cover_id}
                          className="h-24 w-16 shrink-0"
                        />
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="text-xs text-muted">Reading list</span>
                          <button
                            type="button"
                            onClick={() => setSelected(book)}
                            className="min-h-[44px] text-left font-editorial text-lg font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                          >
                            {book.title}
                          </button>
                          <p className="text-sm text-muted">{book.creator ?? 'Unknown author'}</p>
                        </div>
                      </div>
                      <footer className="border-t border-divider pt-3">
                        <Button
                          variant="outline"
                          className="min-h-[44px]"
                          disabled={updatingBookId === book.id}
                          onClick={() => void changeStatus(book, 'reading')}
                        >
                          Start reading
                        </Button>
                      </footer>
                    </motion.article>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>

          <motion.section
            variants={cascadeItemVariants}
            aria-labelledby="read-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="read-heading" className="text-2xl font-semibold text-fg">
                Read
              </h2>
              <span className="text-xs tabular-nums text-muted">
                {finished.length} {finished.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            {finished.length === 0 ? (
              <button
                type="button"
                aria-label="Add a book to your read shelf"
                onClick={() => setAddOpen(true)}
                className="inline-flex min-h-11 w-full cursor-pointer items-center gap-2 text-left text-sm text-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span>Add a book to your read shelf</span>
              </button>
            ) : (
              <ul className="divide-y divide-divider overflow-hidden rounded-card border border-divider bg-surface shadow-card">
                {finished.map((book) => (
                  <li
                    key={book.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <BookCover
                        title={book.title}
                        coverId={book.cover_id}
                        className="h-16 w-11 shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => setSelected(book)}
                        className="flex min-h-[44px] min-w-0 flex-col items-start justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <span className="font-editorial font-semibold text-fg">{book.title}</span>
                        <span className="text-xs text-muted">
                          {book.creator ?? 'Unknown author'}
                          {book.year != null ? `, ${book.year}` : ''}
                        </span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs tabular-nums text-muted">
                        {book.year ? `Published ${book.year}` : 'Finished'}
                      </span>
                      <Button
                        variant="outline"
                        className="min-h-[44px]"
                        disabled={updatingBookId === book.id}
                        onClick={() => void changeStatus(book, 'reading')}
                      >
                        Re-read
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>
        </motion.div>
      ) : null}

      <BookDetailModal
        book={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
        progress={
          selected
            ? progressById[selected.id] ?? (selected.status === 'finished' ? 100 : 0)
            : 0
        }
        pinned={selected ? pinnedById[selected.id] ?? false : false}
        notes={selected ? notesById[selected.id] ?? '' : ''}
        onUpdate={(update) => {
          if (selected) handleUpdate(selected, update)
        }}
      />

      <AddMediaModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        repo={repo}
        userId={userId}
        onAdded={handleAdded}
      />
    </div>
  )
}
