import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useDragControls,
  useReducedMotion,
} from 'motion/react'
import type { BookRecord } from './booksRepo'
import { EssentialZone } from './EssentialZone'
import { PillowZone } from './PillowZone'
import { useAuthStore } from '../../store/useAuthStore'

export type BookUpdate = {
  progress?: number
  pinned?: boolean
  notes?: string
}

type BookUpdateHandler = (update: BookUpdate) => void | Promise<void>
type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error'
type PageDraft = { page: string; total: string }
type ReadingDraft = PageDraft & {
  progress: number
  shouldUpdateProgress: boolean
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
      className={`relative overflow-hidden rounded-xl border border-divider bg-surface-raised shadow-cover ${className}`}
    >
      {coverId && !failed ? (
        <img
          src={
            coverId.startsWith('http')
              ? coverId
              : `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
          }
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
      <span aria-hidden="true" className="book-spine" />
    </div>
  )
}

function clampProgress(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)))
}

function pageDraftError(draft: PageDraft): string {
  const page = draft.page === '' ? null : Number(draft.page)
  const total = draft.total === '' ? null : Number(draft.total)
  if (total !== null && (!Number.isInteger(total) || total < 1)) {
    return 'Total pages must be a positive whole number.'
  }
  if (page !== null && (!Number.isInteger(page) || page < 0)) {
    return 'Page must be a whole number at or above 0.'
  }
  if (page !== null && total !== null && page > total) {
    return 'Current page cannot exceed total pages.'
  }
  return ''
}

function readPageDraft(bookId: string): PageDraft {
  if (typeof localStorage === 'undefined') return { page: '', total: '' }
  try {
    const saved = localStorage.getItem(`book-pages-${bookId}`)
    if (!saved) return { page: '', total: '' }
    const parsed: unknown = JSON.parse(saved)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'page' in parsed &&
      'total' in parsed &&
      typeof parsed.page === 'string' &&
      typeof parsed.total === 'string'
    ) {
      return { page: parsed.page, total: parsed.total }
    }
  } catch {
    return { page: '', total: '' }
  }
  return { page: '', total: '' }
}

function readNotes(bookId: string, fallback: string) {
  if (typeof localStorage === 'undefined') return fallback
  try {
    return localStorage.getItem(`book-notes-${bookId}`) ?? fallback
  } catch {
    return fallback
  }
}

function useAutoSave<T>(
  value: T,
  onSave: (value: T) => void | Promise<void>,
  debounceMs = 500,
) {
  const [status, setStatus] = useState<AutoSaveStatus>('idle')
  const saveRef = useRef(onSave)
  const firstRender = useRef(true)

  useEffect(() => {
    saveRef.current = onSave
  }, [onSave])

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }

    setStatus('idle')
    let cancelled = false
    const timeout = window.setTimeout(() => {
      async function save() {
        setStatus('saving')
        for (let attempt = 0; attempt < 3; attempt += 1) {
          if (cancelled) return
          try {
            await saveRef.current(value)
            if (!cancelled) setStatus('saved')
            return
          } catch {
            if (attempt < 2) {
              await new Promise((resolve) => window.setTimeout(resolve, 250))
            } else if (!cancelled) {
              setStatus('error')
            }
          }
        }
      }

      void save()
    }, debounceMs)

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [value, debounceMs])

  return status
}

const springCalm = { type: 'spring' as const, stiffness: 300, damping: 33 }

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
  onUpdate?: BookUpdateHandler
}) {
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const closeCallbackRef = useRef(onClose)
  const dragControls = useDragControls()
  const reducedMotion = useReducedMotion() ?? false
  const [isMobile, setIsMobile] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(max-width: 767px)').matches,
  )
  const [readingDraft, setReadingDraft] = useState<ReadingDraft>(() => {
    const pages = isDemoMode ? { page: '', total: '' } : readPageDraft(book.id)
    const page = pages.page === '' ? null : Number(pages.page)
    const total = pages.total === '' ? null : Number(pages.total)
    const pageProgress =
      page !== null &&
      total !== null &&
      total > 0 &&
      !pageDraftError(pages)
        ? clampProgress((page / total) * 100)
        : clampProgress(progress)
    return { ...pages, progress: pageProgress, shouldUpdateProgress: false }
  })
  const [isPinned, setIsPinned] = useState(pinned)
  const [draftNotes, setDraftNotes] = useState(() =>
    isDemoMode ? notes : readNotes(book.id, notes),
  )
  const [message, setMessage] = useState('')

  useEffect(() => {
    closeCallbackRef.current = onClose
  }, [onClose])

  const pageDraft: PageDraft = {
    page: readingDraft.page,
    total: readingDraft.total,
  }
  const currentProgress = readingDraft.progress
  const page = pageDraft.page === '' ? null : Number(pageDraft.page)
  const total = pageDraft.total === '' ? null : Number(pageDraft.total)
  const pageError = pageDraftError(pageDraft)
  const percentage =
    page !== null && total !== null && !pageError
      ? clampProgress((page / total) * 100)
      : null

  async function saveReadingDraft(value: ReadingDraft) {
    if (!isDemoMode) {
      localStorage.setItem(
        `book-pages-${book.id}`,
        JSON.stringify({ page: value.page, total: value.total }),
      )
    }
    if (
      !value.shouldUpdateProgress ||
      pageDraftError(value) ||
      !Number.isInteger(value.progress) ||
      value.progress < 0 ||
      value.progress > 100
    ) {
      return
    }
    await onUpdate?.({ progress: clampProgress(value.progress) })
  }

  async function saveNotes(value: string) {
    if (!isDemoMode) localStorage.setItem(`book-notes-${book.id}`, value)
    await onUpdate?.({ notes: value })
  }

  const updatePage = useCallback((field: 'page' | 'total', value: string) => {
    setReadingDraft((previous) => {
      const next = { ...previous, [field]: value, shouldUpdateProgress: false }
      const nextPage = next.page === '' ? null : Number(next.page)
      const nextTotal = next.total === '' ? null : Number(next.total)
      return !pageDraftError(next) && nextPage !== null && nextTotal !== null
        ? {
            ...next,
            progress: clampProgress((nextPage / nextTotal) * 100),
            shouldUpdateProgress: true,
          }
        : next
    })
  }, [])

  const updateProgress = useCallback((value: number) => {
    setReadingDraft((previous) => {
      const nextProgress = clampProgress(value)
      const nextTotal = previous.total === '' ? null : Number(previous.total)
      return nextTotal !== null && Number.isInteger(nextTotal) && nextTotal > 0
        ? {
            ...previous,
            page: String(Math.round((nextTotal * nextProgress) / 100)),
            progress: nextProgress,
            shouldUpdateProgress: true,
          }
        : {
            ...previous,
            progress: nextProgress,
            shouldUpdateProgress: true,
          }
    })
  }, [])

  const readingSaveStatus = useAutoSave(readingDraft, saveReadingDraft)
  const notesSaveStatus = useAutoSave(draftNotes, saveNotes)

  const togglePinned = useCallback(async () => {
    const next = !isPinned
    setIsPinned(next)
    try {
      await onUpdate?.({ pinned: next })
      setMessage('')
    } catch {
      setMessage('Could not save the Pin to Home setting.')
    }
  }, [isPinned, onUpdate])

  const handlePin = useCallback(() => {
    void togglePinned()
  }, [togglePinned])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mediaQuery = window.matchMedia('(max-width: 767px)')
    const updateViewport = () => setIsMobile(mediaQuery.matches)
    mediaQuery.addEventListener('change', updateViewport)
    return () => mediaQuery.removeEventListener('change', updateViewport)
  }, [])

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeCallbackRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
  }, [])

  const titleId = `book-title-${book.id}`
  const notesId = `book-notes-${book.id}`
  const bookForZone = useMemo(
    () => ({ ...book, pinned: isPinned }),
    [book, isPinned],
  )
  const metadata = useMemo(() => {
    const values: Record<string, string> = {
      'Reading status': book.status,
      'Added via': book.source,
    }
    if (book.year !== null) values['Publication year'] = String(book.year)
    if (book.external_id) values['Catalog ID'] = book.external_id
    return values
  }, [book])
  const saveError =
    message ||
    (readingSaveStatus === 'error' || notesSaveStatus === 'error'
      ? 'Could not save your latest changes.'
      : '')

  return (
    <motion.dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-labelledby={titleId}
      initial={reducedMotion ? false : isMobile ? { y: '100%' } : { opacity: 0, scale: 0.98 }}
      animate={
        reducedMotion
          ? { opacity: 1, scale: 1, y: 0 }
          : isMobile
            ? { opacity: 1, y: 0 }
            : { opacity: 1, scale: 1 }
      }
      exit={
        reducedMotion
          ? undefined
          : isMobile
            ? { opacity: 0, y: '100%' }
            : { opacity: 0, scale: 0.95 }
      }
      transition={springCalm}
      className="relative z-50 m-0 flex h-[90dvh] max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-border bg-surface p-0 pb-[env(safe-area-inset-bottom)] will-change-transform md:h-auto md:max-h-[82vh] md:rounded-2xl"
      drag={isMobile ? 'y' : false}
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={0}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        if (info.offset.y > 100) {
          closeCallbackRef.current()
        }
      }}
      >
        <div
          aria-hidden="true"
          className="flex h-11 w-full shrink-0 touch-none cursor-grab items-center justify-center active:cursor-grabbing md:hidden"
          onPointerDown={(event) => {
            if (isMobile) dragControls.start(event)
          }}
        >
          <div className="h-1 w-12 rounded-full bg-divider" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <EssentialZone
            book={bookForZone}
            progress={currentProgress}
            percentage={percentage}
            onUpdateProgress={updateProgress}
            onPin={handlePin}
            onClose={onClose}
            closeRef={closeRef}
            page={pageDraft.page}
            totalPages={pageDraft.total}
            pageError={pageError}
            saveStatus={readingSaveStatus}
            onPageChange={updatePage}
          />
          <PillowZone
            notes={draftNotes}
            onNotesChange={setDraftNotes}
            metadata={metadata}
            saveStatus={notesSaveStatus}
            notesId={notesId}
          />
        </div>
        {saveError ? (
          <output
            aria-live="polite"
            className="border-t border-divider px-6 py-2 text-xs text-muted"
          >
            {saveError}
          </output>
        ) : null}
    </motion.dialog>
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
  onUpdate?: BookUpdateHandler
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`fixed inset-0 z-50 flex h-full w-full items-end justify-center md:items-center md:p-4 ${
          open && book ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {open && book ? (
          <div
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 z-0 bg-fg/20"
          />
        ) : null}
        <AnimatePresence>
          {open && book ? (
            <BookDetailDialog
              key={book.id}
              book={book}
              onClose={onClose}
              progress={progress}
              pinned={pinned}
              notes={notes}
              onUpdate={onUpdate}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
