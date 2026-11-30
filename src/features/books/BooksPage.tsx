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
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { StateView } from '../../shared/ui/StateView'

type Filter = 'all' | 'reading' | 'want' | 'finished'

const filterOptions: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'reading', label: 'Reading' },
  { value: 'want', label: 'Want to Read' },
  { value: 'finished', label: 'Finished' },
]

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

function BookCard({
  book,
  progress,
  pinned,
  onOpen,
}: {
  book: BookRecord
  progress: number
  pinned: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[44px] w-full items-start gap-4 rounded-card border border-divider bg-surface p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <BookCover
        title={book.title}
        coverId={book.cover_id}
        className="h-28 w-20 shrink-0"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="font-medium text-fg">{book.title}</span>
        <span className="text-sm text-muted">
          {book.creator ?? 'Unknown creator'}
          {book.year != null ? `, ${book.year}` : ''}
        </span>
        {pinned ? (
          <span className="text-xs uppercase tracking-[0.12em] text-accent-text">
            Pinned
          </span>
        ) : null}
        {book.status === 'reading' ? (
          <>
            <progress
              aria-label={`${book.title} reading progress`}
              value={progress}
              max={100}
              className="mt-2 h-2 w-full accent-accent"
            />
            <span className="text-xs text-muted">{progress}% read</span>
            <span className="text-xs font-medium text-accent-text">Open Reader</span>
          </>
        ) : null}
        {book.status === 'finished' ? (
          <span className="text-xs text-muted">Finished</span>
        ) : null}
      </span>
    </button>
  )
}

function BookShelf({
  title,
  books,
  progressById,
  pinnedById,
  onOpen,
}: {
  title: string
  books: BookRecord[]
  progressById: Record<string, number>
  pinnedById: Record<string, boolean>
  onOpen: (book: BookRecord) => void
}) {
  const headingId = `shelf-${title.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold text-fg">
        {title}
      </h2>
      {books.length === 0 ? (
        <p className="text-sm text-muted">No books on this shelf.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <li key={book.id}>
              <BookCard
                book={book}
                progress={progressById[book.id] ?? (book.status === 'finished' ? 100 : 0)}
                pinned={pinnedById[book.id] ?? false}
                onOpen={() => onOpen(book)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function BooksPage({ repo: repoOverride }: { repo?: BooksRepo }) {
  const label = useLabel()
  const { repo, userId } = useBooksRepo(repoOverride)
  const [books, setBooks] = useState<BookRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<BookRecord | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [progressById, setProgressById] = useState<Record<string, number>>({})
  const [pinnedById, setPinnedById] = useState<Record<string, boolean>>({})
  const [notesById, setNotesById] = useState<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false

    repo
      .list()
      .then((rows) => {
        if (cancelled) return
        setBooks(rows)
        setState('populated')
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

  const showReading = filter === 'all' || filter === 'reading'
  const showWant = filter === 'all' || filter === 'want'
  const showFinished = filter === 'all' || filter === 'finished'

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
          <Button onClick={() => setAddOpen(true)}>+ Add Book</Button>
        </div>
      </div>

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

      {state === 'populated' && allBooks.length === 0 ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">
            Your Archival Codex is Vacant
          </h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Begin with one title. The shelf will keep what you give your attention.
          </p>
          <Button className="mt-4" onClick={() => setAddOpen(true)}>
            Add a book
          </Button>
        </div>
      ) : null}

      {state === 'populated' && allBooks.length > 0 ? (
        <>
          <div className="overflow-x-auto pb-1">
            <SegmentedControl
              aria-label="Filter books"
              options={filterOptions}
              value={filter}
              onChange={setFilter}
            />
          </div>

          <div className="flex flex-col gap-8">
            {showReading ? (
              <BookShelf
                title="Currently Reading"
                books={reading}
                progressById={progressById}
                pinnedById={pinnedById}
                onOpen={setSelected}
              />
            ) : null}
            {showWant ? (
              <BookShelf
                title="Want to Read"
                books={want}
                progressById={progressById}
                pinnedById={pinnedById}
                onOpen={setSelected}
              />
            ) : null}
            {showFinished ? (
              <BookShelf
                title="Finished"
                books={finished}
                progressById={progressById}
                pinnedById={pinnedById}
                onOpen={setSelected}
              />
            ) : null}
          </div>
        </>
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
