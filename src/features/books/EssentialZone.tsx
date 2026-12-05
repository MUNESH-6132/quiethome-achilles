import { memo } from 'react'
import type { Ref } from 'react'
import type { BookRecord } from './booksRepo'

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export const EssentialZone = memo(function EssentialZone({
  book,
  progress,
  percentage,
  onUpdateProgress,
  onPin,
  onClose,
  closeRef,
  page,
  totalPages,
  pageError,
  onPageChange,
}: {
  book: BookRecord
  progress: number
  percentage: number | null
  onUpdateProgress: (progress: number) => void
  onPin: () => void
  onClose: () => void
  closeRef?: Ref<HTMLButtonElement>
  page?: string
  totalPages?: string
  pageError?: string
  saveStatus?: SaveStatus
  onPageChange?: (field: 'page' | 'total', value: string) => void
}) {
  return (
    <section
      aria-label="Essential book actions"
      className="relative flex shrink-0 flex-col gap-4 p-6"
    >
      <button
        ref={closeRef}
        type="button"
        aria-label="Close book details"
        onClick={onClose}
        className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>

      <h2
        id={`book-title-${book.id}`}
        className="mb-1 pr-10 text-4xl tracking-tight text-fg"
        style={{ fontFamily: "'Bebas Neue', sans-serif" }}
      >
        {book.title}
      </h2>
      <p className="text-sm text-muted">{book.creator ?? 'Unknown author'}</p>

      {onPageChange ? (
        <div className="mt-2">
          <div className="mb-2">
            <label htmlFor={`book-page-${book.id}`} className="text-sm text-muted">
              Page
            </label>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={`book-page-${book.id}`} className="sr-only">
              Current page
            </label>
            <input
              id={`book-page-${book.id}`}
              aria-label="Current page"
              type="number"
              min={0}
              inputMode="numeric"
              value={page ?? ''}
              onChange={(event) => onPageChange('page', event.target.value)}
              className="h-11 w-24 rounded-xl border border-divider bg-fg/5 text-center text-base font-medium text-fg outline-none transition-colors focus:border-fg [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <span className="text-sm text-muted">of</span>
            <label htmlFor={`book-total-pages-${book.id}`} className="sr-only">
              Total pages
            </label>
            <input
              id={`book-total-pages-${book.id}`}
              aria-label="Total pages"
              type="number"
              min={1}
              inputMode="numeric"
              value={totalPages ?? ''}
              onChange={(event) => onPageChange('total', event.target.value)}
              className="h-11 w-24 rounded-xl border border-divider bg-fg/5 text-center text-base font-medium text-fg outline-none transition-colors focus:border-fg [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
          {pageError ? (
            <p role="alert" className="mt-2 text-sm text-danger">
              {pageError}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="relative mt-4">
        <label htmlFor={`book-progress-${book.id}`} className="sr-only">
          Reading progress
        </label>
        {percentage !== null ? (
          <span className="absolute right-0 top-[-20px] text-xs text-muted">
            {percentage}%
          </span>
        ) : null}
        <input
          id={`book-progress-${book.id}`}
          aria-label="Reading progress"
          type="range"
          min={0}
          max={100}
          value={progress}
          onChange={(event) => onUpdateProgress(Number(event.target.value))}
          className="reading-progress-slider h-11 w-full cursor-pointer appearance-none rounded-full bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
      </div>

      <button
        type="button"
        aria-label="Pin to Home"
        aria-pressed={book.pinned ?? false}
        onClick={onPin}
        className="mt-2 inline-flex min-h-11 items-center gap-3 self-start rounded-xl text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex h-[31px] w-[51px] items-center rounded-full p-0.5 transition-colors ${
            book.pinned
              ? 'bg-[var(--color-fg)]'
              : 'bg-divider'
          }`}
        >
          <span
              className={`h-[27px] w-[27px] rounded-full bg-surface shadow-sm transition-transform ${
              book.pinned ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </span>
        Pin to Home
      </button>
    </section>
  )
})
