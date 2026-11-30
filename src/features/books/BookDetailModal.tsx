import { useEffect, useRef, useState } from 'react'
import type { BookRecord } from './booksRepo'
import { Button } from '../../shared/ui/Button'

export type BookUpdate = {
  progress?: number
  pinned?: boolean
  notes?: string
}

export function BookCover({
  title,
  coverId,
  className = '',
}: {
  title: string
  coverId: string | null
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')

  return (
    <div
      className={`overflow-hidden rounded-card border border-divider bg-surface-raised ${className}`}
    >
      {coverId && !failed ? (
        <img
          src={`https://covers.openlibrary.org/b/id/${coverId}-L.jpg`}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center text-xl tracking-[0.12em] text-muted"
        >
          {initials || '?'}
        </div>
      )}
    </div>
  )
}

function clampProgress(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)))
}

function BookDetailDialog({
  book,
  onClose,
  progress,
  pinned,
  notes,
  onUpdate,
}: {
  book: BookRecord
  onClose: () => void
  progress: number
  pinned: boolean
  notes: string
  onUpdate?: (update: BookUpdate) => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [currentProgress, setCurrentProgress] = useState(clampProgress(progress))
  const [isPinned, setIsPinned] = useState(pinned)
  const [draftNotes, setDraftNotes] = useState(notes)
  const [message, setMessage] = useState('')

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const titleId = `book-title-${book.id}`
  const progressId = `book-progress-${book.id}`
  const notesId = `book-notes-${book.id}`

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card border border-border-strong bg-surface p-6 md:p-8">
        <button
          ref={closeRef}
          type="button"
          aria-label="Close book details"
          className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-strong bg-transparent text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          onClick={onClose}
        >
          <span aria-hidden="true">X</span>
        </button>

        <div className="flex flex-col gap-5 pr-10 sm:flex-row sm:items-start">
          <BookCover
            title={book.title}
            coverId={book.cover_id}
            className="h-48 w-32 shrink-0"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="text-2xl font-semibold text-fg">
              {book.title}
            </h2>
            <p className="text-sm text-muted">
              {book.creator ?? 'Unknown creator'}
              {book.year != null ? `, ${book.year}` : ''}
            </p>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">
              {book.status}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          <section className="flex flex-col gap-2">
            <label htmlFor={progressId} className="text-sm font-medium text-fg">
              Reading progress
            </label>
            <input
              id={progressId}
              type="range"
              min={0}
              max={100}
              value={currentProgress}
              onChange={(event) => setCurrentProgress(Number(event.target.value))}
              className="h-11 w-full"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">{currentProgress}% read</p>
              <Button
                variant="outline"
                onClick={() => {
                  onUpdate?.({ progress: currentProgress })
                  setMessage('Progress updated')
                }}
              >
                Update progress
              </Button>
            </div>
          </section>

          <section className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg">Sanctuary hero</span>
            <button
              type="button"
              role="switch"
              aria-checked={isPinned}
              onClick={() => {
                const next = !isPinned
                setIsPinned(next)
                onUpdate?.({ pinned: next })
                setMessage(next ? 'Pinned to Sanctuary Hero' : 'Removed from Sanctuary Hero')
              }}
              className="inline-flex min-h-[44px] items-center gap-3 self-start text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <span
                aria-hidden="true"
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border border-border-strong transition-colors ${
                  isPinned ? 'bg-accent' : 'bg-surface-raised'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-fg transition-transform ${
                    isPinned ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </span>
              Pin to Sanctuary Hero
            </button>
          </section>

          <section className="flex flex-col gap-2">
            <label htmlFor={notesId} className="text-sm font-medium text-fg">
              Scholia notes
            </label>
            <textarea
              id={notesId}
              rows={4}
              value={draftNotes}
              onChange={(event) => setDraftNotes(event.target.value)}
              className="w-full rounded-card border border-border-strong bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-muted">
                {message}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  onUpdate?.({ notes: draftNotes })
                  setMessage('Scholia saved')
                }}
              >
                Save notes
              </Button>
            </div>
          </section>
        </div>
      </div>
    </dialog>
  )
}

export function BookDetailModal({
  book,
  open,
  onClose,
  progress = 0,
  pinned = false,
  notes = '',
  onUpdate,
}: {
  book: BookRecord | null
  open: boolean
  onClose: () => void
  progress?: number
  pinned?: boolean
  notes?: string
  onUpdate?: (update: BookUpdate) => void
}) {
  if (!open || !book) return null

  return (
    <BookDetailDialog
      key={book.id}
      book={book}
      onClose={onClose}
      progress={progress}
      pinned={pinned}
      notes={notes}
      onUpdate={onUpdate}
    />
  )
}
