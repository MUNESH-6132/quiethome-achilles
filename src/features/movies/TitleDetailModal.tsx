import { useEffect, useRef, useState } from 'react'
import type { TitleRecord } from './titlesRepo'
import { EpisodeStepper } from './EpisodeStepper'
import { Button } from '../../shared/ui/Button'

const statusOptions = [
  { value: 'watchlist', label: 'Watchlist' },
  { value: 'watching', label: 'Watching' },
  { value: 'watched', label: 'Watched' },
] as const

function TitlePoster({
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

  const src = coverId
    ? coverId.startsWith('http')
      ? coverId
      : `https://image.tmdb.org/t/p/w500${coverId.startsWith('/') ? '' : '/'}${coverId}`
    : null

  return (
    <div
      className={`overflow-hidden rounded-card border border-divider bg-surface-raised shadow-cover ring-1 ring-inset ring-fg/15 ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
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

function TitleDetailDialog({
  title,
  onClose,
  onUpdate,
}: {
  title: TitleRecord
  onClose: () => void
  onUpdate?: (update: Partial<TitleRecord>) => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [draftNotes, setDraftNotes] = useState(title.notes ?? '')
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

  const titleId = `title-detail-${title.id}`
  const notesId = `title-notes-${title.id}`
  const meta = [
    title.year != null ? String(title.year) : null,
    title.runtime_min != null ? `${title.runtime_min} min` : null,
    title.genre,
  ]
    .filter(Boolean)
    .join(', ')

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
          aria-label="Close title details"
          className="absolute right-3 top-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-strong bg-transparent text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          onClick={onClose}
        >
          <span aria-hidden="true">X</span>
        </button>

        <div className="flex flex-col gap-5 pr-10 sm:flex-row sm:items-start">
          <TitlePoster
            title={title.title}
            coverId={title.cover_id}
            className="h-48 w-32 shrink-0"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <h2 id={titleId} className="text-2xl font-semibold text-fg">
              {title.title}
            </h2>
            <p className="text-sm text-muted">
              {title.creator ?? 'Unknown creator'}
            </p>
            {meta ? <p className="text-sm text-muted">{meta}</p> : null}
            <p className="text-xs uppercase tracking-[0.12em] text-muted">
              {title.media_type === 'tv' ? 'TV Show' : 'Film'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-fg">Status</legend>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={title.status === option.value ? 'primary' : 'outline'}
                  aria-pressed={title.status === option.value}
                  onClick={() => onUpdate?.({ status: option.value })}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </fieldset>

          {title.media_type === 'tv' ? (
            <section className="flex flex-col gap-3">
              <h3 className="text-sm font-medium text-fg">Episode progress</h3>
              <EpisodeStepper
                season={title.season}
                episode={title.episode}
                onChange={(next) => onUpdate?.(next)}
              />
            </section>
          ) : null}

          <section className="flex flex-col gap-2">
            <label htmlFor={notesId} className="text-sm font-medium text-fg">
              Notes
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
                  setMessage('Notes saved')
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

export function TitleDetailModal({
  title,
  open,
  onClose,
  onUpdate,
}: {
  title: TitleRecord | null
  open: boolean
  onClose: () => void
  onUpdate?: (update: Partial<TitleRecord>) => void
}) {
  if (!open || !title) return null

  return (
    <TitleDetailDialog
      key={title.id}
      title={title}
      onClose={onClose}
      onUpdate={onUpdate}
    />
  )
}
