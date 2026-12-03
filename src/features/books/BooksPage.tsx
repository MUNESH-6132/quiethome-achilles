import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import type { BookRecord, BooksRepo, RepoMode } from './booksRepo'
import { createBooksRepo } from './booksRepo'
import { BookCover, BookDetailModal } from './BookDetailModal'
import type { BookUpdate } from './BookDetailModal'
import { AddMediaModal } from './AddMediaModal'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'

export function useBooksRepo(repoOverride?: BooksRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode: RepoMode = auth?.session ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createBooksRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo, userId }
}

export function BooksPage({ repo: repoOverride }: { repo?: BooksRepo }) {
  const label = useLabel()
  const { repo, userId } = useBooksRepo(repoOverride)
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

  function handleUpdate(book: BookRecord, update: BookUpdate) {
    if (update.progress !== undefined) {
      setProgressById((previous) => ({ ...previous, [book.id]: update.progress! }))
    }
    if (update.pinned !== undefined) {
      setPinnedById((previous) => ({ ...previous, [book.id]: update.pinned! }))
    }
    if (update.notes !== undefined) {
      setNotesById((previous) => ({ ...previous, [book.id]: update.notes! }))
    }
  }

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>{label('nav.books')}</PageTitle>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/books/review"
            className="inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Review matches
          </Link>
          <Button
            variant="accent"
            className="min-h-[44px]"
            onClick={() => setAddOpen(true)}
          >
            + Add book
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
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">
            Start your reading list
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Add a book you are reading, planning to read, or have read.
          </p>
          <Button
            variant="outline"
            className="mt-4 min-h-[44px]"
            onClick={() => setAddOpen(true)}
          >
            Add book
          </Button>
        </div>
      ) : null}

      {state === 'populated' ? (
        <div className="flex flex-col gap-8">
          <section aria-labelledby="reading-now-heading" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="reading-now-heading" className="text-2xl font-semibold text-fg">
                Reading now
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
                  <li
                    key={book.id}
                    className="flex flex-col gap-4 rounded-card border border-divider bg-surface p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:p-6"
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
                          className="min-h-[44px] text-left text-xl font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          {book.title}
                        </button>
                        <p className="text-sm text-muted">{book.creator ?? 'Unknown author'}</p>
                        <p className="text-xs tabular-nums text-muted">
                          {book.progress ?? progressById[book.id] ?? 0}% complete
                          {book.year ? `, ${book.year}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                      <span className="hidden text-xs text-muted md:inline">Move to:</span>
                      <Button
                        variant="outline"
                        className="min-h-[44px]"
                        disabled={updatingBookId === book.id}
                        onClick={() => void changeStatus(book, 'finished')}
                      >
                        Move to Read
                      </Button>
                      <Button
                        variant="outline"
                        className="min-h-[44px]"
                        disabled={updatingBookId === book.id}
                        onClick={() => void changeStatus(book, 'want')}
                      >
                        Reading list
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="reading-list-heading" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="reading-list-heading" className="text-2xl font-semibold text-fg">
                Reading list
              </h2>
              <span className="text-xs tabular-nums text-muted">
                {want.length} {want.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            {want.length === 0 ? (
              <p className="text-sm text-muted">No books in your reading list.</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-3">
                {want.map((book) => (
                  <li key={book.id}>
                    <article className="flex h-full flex-col justify-between gap-4 rounded-card border border-divider bg-surface p-4 md:p-6">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted">Reading list</span>
                        <button
                          type="button"
                          onClick={() => setSelected(book)}
                          className="min-h-[44px] text-left text-lg font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        >
                          {book.title}
                        </button>
                        <p className="text-sm text-muted">{book.creator ?? 'Unknown author'}</p>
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
                    </article>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="read-heading" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 id="read-heading" className="text-2xl font-semibold text-fg">
                Read
              </h2>
              <span className="text-xs tabular-nums text-muted">
                {finished.length} {finished.length === 1 ? 'book' : 'books'}
              </span>
            </div>
            {finished.length === 0 ? (
              <p className="text-sm text-muted">No books read yet.</p>
            ) : (
              <ul className="divide-y divide-divider overflow-hidden rounded-card border border-divider bg-surface">
                {finished.map((book) => (
                  <li
                    key={book.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6"
                  >
                    <button
                      type="button"
                      onClick={() => setSelected(book)}
                      className="flex min-h-[44px] min-w-0 flex-col items-start justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      <span className="font-semibold text-fg">{book.title}</span>
                      <span className="text-xs text-muted">
                        {book.creator ?? 'Unknown author'}
                        {book.year != null ? `, ${book.year}` : ''}
                      </span>
                    </button>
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
          </section>
        </div>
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
