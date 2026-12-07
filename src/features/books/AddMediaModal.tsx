import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { TriangleAlert } from 'lucide-react'
import { z } from 'zod'
import type { BookRecord, BooksRepo, NewBookInput } from './booksRepo'
import type { NewTitleInput, TitleRecord, TitlesRepo } from '../movies/titlesRepo'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import { Button } from '../../shared/ui/Button'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { NetworkError, RateLimitError, searchBooks } from '../../lib/googleBooks'

const OFFLINE_NOTICE =
  'Saved on this device. We will find it when you are back online.'

const candidateSchema = z.object({
  external_id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().nullable(),
  year: z.number().int().nullable(),
  cover_id: z.string().nullable(),
})

type Candidate = z.infer<typeof candidateSchema>
type Tab = 'search' | 'manual' | 'paste'
type MediaType = 'movie' | 'series'

const tabs: { value: Tab; label: string }[] = [
  { value: 'search', label: 'Search' },
  { value: 'manual', label: 'Manual Entry' },
  { value: 'paste', label: 'Paste List' },
]

const mediaTypeOptions: { value: MediaType; label: string }[] = [
  { value: 'movie', label: 'Movie' },
  { value: 'series', label: 'Series' },
]

function newClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function parsePaste(text: string) {
  return text
    .split(/[\n,]+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const byIndex = line.toLowerCase().indexOf(' by ')
      if (byIndex > 0) {
        return {
          title: line.slice(0, byIndex).trim(),
          creator: line.slice(byIndex + 4).trim() || null,
        }
      }
      return { title: line, creator: null }
    })
    .filter((item) => item.title.length > 0)
}

export function AddMediaModal({
  open,
  onClose,
  repo,
  titlesRepo,
  userId,
  onAdded,
  onTitleAdded,
  kind = 'book',
  defaultMediaType = 'movie',
}: {
  open: boolean
  onClose: () => void
  repo?: BooksRepo
  titlesRepo?: TitlesRepo
  userId: string
  kind?: 'book' | 'title'
  onAdded?: (book: BookRecord) => void
  onTitleAdded?: (title: TitleRecord) => void
  defaultMediaType?: MediaType
}) {
  const [tab, setTab] = useState<Tab>('search')
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  )
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Candidate[]>([])
  const [searching, setSearching] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [retryDisabled, setRetryDisabled] = useState(false)
  const retryTimerRef = useRef<number | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const [manualTitle, setManualTitle] = useState('')
  const [manualCreator, setManualCreator] = useState('')
  const [manualYear, setManualYear] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [selectedCover, setSelectedCover] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [mediaTypeOverride, setMediaTypeOverride] = useState<MediaType | null>(null)
  const mediaType = mediaTypeOverride ?? defaultMediaType

  useEffect(() => {
    function goOnline() {
      setOnline(true)
    }
    function goOffline() {
      setOnline(false)
      setResults([])
      setSearching(false)
      setErrorMsg('')
    }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearRetryTimer()
    }
  }, [clearRetryTimer])

  const runSearch = useCallback(async (trimmed: string, controller: AbortController) => {
    setSearching(true)
    setSelectedCover(null)
    try {
      const found = await searchBooks(trimmed, controller.signal)
      if (controller.signal.aborted) return
      setResults(
        found.map((r) => ({
          external_id: r.external_id,
          title: r.title,
          creator: r.author,
          year: null,
          cover_id: r.cover_url,
        })),
      )
      setErrorMsg('')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (controller.signal.aborted) return
      setResults([])
      if (error instanceof RateLimitError) {
        setErrorMsg('Wait a few seconds, then try again.')
      } else if (error instanceof NetworkError) {
        setErrorMsg('Network error. Please check your connection.')
      } else {
        setErrorMsg('Search is unavailable right now.')
      }
    } finally {
      if (!controller.signal.aborted) setSearching(false)
    }
  }, [])

  const beginSearch = useCallback(
    (trimmed: string) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      void runSearch(trimmed, controller)
    },
    [runSearch],
  )

  useEffect(() => {
    if (!open || tab !== 'search') return
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    const timer = window.setTimeout(() => {
      beginSearch(trimmed)
    }, 300)

    return () => {
      window.clearTimeout(timer)
      abortRef.current?.abort()
    }
  }, [open, tab, query, beginSearch])

  function retrySearch() {
    const trimmed = query.trim()
    if (trimmed.length < 2 || retryDisabled) return
    setRetryDisabled(true)
    clearRetryTimer()
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null
      setRetryDisabled(false)
    }, 3000)
    beginSearch(trimmed)
  }

  if (!open) return null

  function resetForm() {
    setTab('search')
    setQuery('')
    setResults([])
    setSearching(false)
    setErrorMsg('')
    setRetryDisabled(false)
    clearRetryTimer()
    setManualTitle('')
    setManualCreator('')
    setManualYear('')
    setSelectedCover(null)
    setPasteText('')
    setSaving(false)
    setError('')
    setNotice('')
    setMediaTypeOverride(null)
  }

  function closeModal() {
    resetForm()
    onClose()
  }

  function queueMedia(input: NewBookInput | NewTitleInput) {
    enqueueItem({
      client_id: input.client_id,
      user_id: userId,
      kind: kind === 'title' ? 'title' : 'book',
      title: input.title,
      creator: input.creator ?? null,
      year: input.year ?? null,
      status: input.status ?? (kind === 'title' ? 'watchlist' : 'want'),
      source: input.source ?? 'manual',
      match_state: input.match_state ?? 'none',
    })
  }

  async function addMedia(input: NewBookInput | NewTitleInput) {
    if (kind === 'title') {
      if (!titlesRepo) throw new Error('Title library is unavailable.')
      const added = await titlesRepo.add(input as NewTitleInput)
      if (added) onTitleAdded?.(added)
      return added
    }

    if (!repo) throw new Error('Book library is unavailable.')
    const added = await repo.add(input as NewBookInput)
    if (added) onAdded?.(added)
    return added
  }

  async function saveMedia(input: NewBookInput | NewTitleInput) {
    setSaving(true)
    setError('')
    try {
      if (!online) {
        queueMedia(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      const added = await addMedia(input)
      if (added === null) {
        queueMedia(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      closeModal()
    } catch (saveError) {
      const noun = kind === 'title' ? 'title' : 'book'
      setError(
        saveError instanceof Error ? saveError.message : `Could not add ${noun}.`,
      )
      setSaving(false)
    }
  }

  function importInput(item: { title: string; creator: string | null }) {
    if (kind === 'title') {
      return {
        client_id: newClientId(),
        title: item.title,
        creator: item.creator,
        year: null,
        status: 'watchlist',
        source: 'import',
        match_state: 'pending',
        media_type: mediaType === 'series' ? 'tv' : 'movie',
      } satisfies NewTitleInput
    }

    return {
      client_id: newClientId(),
      title: item.title,
      creator: item.creator,
      year: null,
      status: 'want',
      source: 'import',
      match_state: 'pending',
    } satisfies NewBookInput
  }

  async function submitManual(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = manualTitle.trim()
    if (!title) {
      setError('Title is required.')
      return
    }

    let year: number | null = null
    if (manualYear.trim()) {
      const parsed = Number(manualYear)
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 9999) {
        setError('Enter a valid year.')
        return
      }
      year = parsed
    }

    if (kind === 'title') {
      await saveMedia({
        client_id: newClientId(),
        title,
        creator: manualCreator.trim() || null,
        year,
        media_type: mediaType === 'series' ? 'tv' : 'movie',
        status: 'watchlist',
        source: 'manual',
        match_state: 'none',
        cover_id: selectedCover,
      })
      return
    }

    await saveMedia({
      client_id: newClientId(),
      title,
      creator: manualCreator.trim() || null,
      year,
      status: 'want',
      source: 'manual',
      match_state: 'none',
      cover_id: selectedCover,
    })
  }

  async function submitPaste(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const items = parsePaste(pasteText)
    if (items.length === 0) {
      setError('Add at least one title.')
      return
    }

    setSaving(true)
    setError('')

    if (!online) {
      for (const item of items) {
        queueMedia(importInput(item))
      }
      setNotice(OFFLINE_NOTICE)
      setSaving(false)
      return
    }

    try {
      let addedCount = 0
      for (const item of items) {
        const input = importInput(item)
        const added = await addMedia(input)
        if (added === null) {
          queueMedia(input)
        } else {
          addedCount += 1
        }
      }

      if (addedCount > 0) {
        closeModal()
      } else {
        setNotice(OFFLINE_NOTICE)
      }
    } catch (saveError) {
      const noun = kind === 'title' ? 'titles' : 'books'
      setError(
        saveError instanceof Error ? saveError.message : `Could not add ${noun}.`,
      )
    } finally {
      setSaving(false)
    }
  }

  async function addCandidate(candidate: Candidate) {
    setManualTitle(candidate.title)
    setManualCreator(candidate.creator ?? '')
    setSelectedCover(candidate.cover_id ?? null)
    setTab('manual')
    setQuery('')
    setResults([])
    clearRetryTimer()
    setRetryDisabled(false)
    setErrorMsg('')
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="add-media-title"
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card border border-border-strong bg-surface p-6 md:p-8">
        <Button
          variant="outline"
          aria-label={`Close add ${kind === 'title' ? 'title' : 'book'}`}
          className="absolute right-3 top-3 min-h-[44px] min-w-[44px] px-0"
          onClick={closeModal}
        >
          <span aria-hidden="true">X</span>
        </Button>

        <h2 id="add-media-title" className="pr-10 font-bebas text-3xl text-ink">
          {kind === 'title' ? 'Add Title' : 'Add Book'}
        </h2>

        <div
          role="tablist"
          aria-label="Add media method"
          className="mt-5 flex bg-ink/5 p-1 rounded-xl"
        >
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => {
                setTab(item.value)
                setError('')
                setNotice('')
              }}
              className={`flex-1 text-center py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                tab === item.value
                  ? 'bg-surface shadow-sm rounded-lg text-ink'
                  : 'text-ink/60 hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {kind === 'title' ? (
          <div className="mt-4">
            <SegmentedControl
              aria-label="Media type"
              options={mediaTypeOptions}
              value={mediaType}
              onChange={setMediaTypeOverride}
            />
          </div>
        ) : null}

        {!online ? (
          <output className="mt-4 block rounded-card border border-divider bg-surface-raised p-3 text-sm text-muted">
            Offline. Search is unavailable. Manual and pasted entries will be saved on this device.
          </output>
        ) : null}

        {error ? (
          <p role="alert" className="mt-4 text-sm text-danger">
            {error}
          </p>
        ) : null}
        {notice ? (
          <output className="mt-4 block text-sm text-muted">{notice}</output>
        ) : null}

        {tab === 'search' ? (
          <div role="tabpanel" className="mt-5 flex flex-col gap-4">
            <label htmlFor="book-search" className="text-sm font-medium text-fg">
              Search books
            </label>
            <input
              id="book-search"
              type="search"
              value={query}
              disabled={!online}
              onChange={(event) => {
                const value = event.target.value
                clearRetryTimer()
                setRetryDisabled(false)
                setErrorMsg('')
                setQuery(value)
                if (value.trim().length < 2) {
                  setResults([])
                  setSearching(false)
                  setErrorMsg('')
                  setSelectedCover(null)
                }
              }}
              placeholder="Title or author"
              className="h-11 w-full rounded-xl border border-line bg-ink/10 px-4 text-ink placeholder:text-ink/40 focus:ring-1 focus:ring-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            />
            {searching ? (
              <div className="flex flex-col gap-3">
                <div className="bg-ink/5 animate-pulse h-16 rounded-xl" />
                <p className="text-sm text-muted">Searching</p>
              </div>
            ) : null}
            {errorMsg ? (
              <div role="alert" className="text-sm text-ink/70 mt-3 flex items-center gap-2">
                <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                <span>{errorMsg}</span>
                <button
                  type="button"
                  disabled={retryDisabled}
                  onClick={retrySearch}
                  className="min-h-[44px] rounded-full border border-border-strong px-5 text-sm font-medium text-fg disabled:opacity-50"
                >
                  Try Again
                </button>
              </div>
            ) : null}
            {results.length > 0 ? (
              <ul className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                {results.map((candidate) => (
                  <li key={candidate.external_id}>
                    <button
                      type="button"
                      onClick={() => addCandidate(candidate)}
                      disabled={saving}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-card border border-divider bg-surface-raised p-3 text-left text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
                    >
                      <span>
                        {candidate.cover_id ? (
                          <img
                            src={candidate.cover_id}
                            alt=""
                            className="h-12 w-12 object-cover rounded-md bg-surface"
                            onError={(e) => {
                              e.currentTarget.className =
                                'h-12 w-12 rounded-md bg-surface flex items-center justify-center text-xl text-muted'
                              e.currentTarget.innerHTML = ''
                              const initials = candidate.title
                                .split(/\s+/)
                                .filter(Boolean)
                                .slice(0, 2)
                                .map((w) => w[0]?.toUpperCase() ?? '')
                                .join('')
                              e.currentTarget.textContent = initials || '?'
                            }}
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-md bg-surface flex items-center justify-center text-xl text-muted">
                            {candidate.title
                              .split(/\s+/)
                              .filter(Boolean)
                              .slice(0, 2)
                              .map((w) => w[0]?.toUpperCase() ?? '')
                              .join('') || '?'}
                          </div>
                        )}
                        <span className="flex flex-col gap-1">
                          <span className="block font-medium">{candidate.title}</span>
                          <span className="block text-xs text-muted">
                            {candidate.creator ?? 'Unknown creator'}
                          </span>
                        </span>
                      </span>
                      <span className="text-xs text-muted">Use</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {tab === 'manual' ? (
          <form role="tabpanel" className="mt-5 flex flex-col gap-4" onSubmit={submitManual}>
            <div className="flex flex-col gap-1">
              <label htmlFor="manual-title" className="text-sm font-medium text-fg">
                Title
              </label>
              <input
                id="manual-title"
                value={manualTitle}
                onChange={(event) => setManualTitle(event.target.value)}
                required
                className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="manual-creator" className="text-sm font-medium text-fg">
                {kind === 'title' ? 'Director / Creator' : 'Author'}
              </label>
              <input
                id="manual-creator"
                value={manualCreator}
                onChange={(event) => setManualCreator(event.target.value)}
                className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="manual-year" className="text-sm font-medium text-fg">
                Year
              </label>
              <input
                id="manual-year"
                inputMode="numeric"
                value={manualYear}
                onChange={(event) => setManualYear(event.target.value)}
                className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </div>
            {selectedCover ? (
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-fg">Cover</span>
                <img
                  src={selectedCover}
                  alt="Cover preview"
                  className="h-24 w-24 object-cover rounded-md border border-border-strong bg-surface"
                  onError={(e) => {
                    e.currentTarget.className =
                      'h-24 w-24 rounded-md border border-border-strong bg-surface flex items-center justify-center text-xl text-muted'
                    e.currentTarget.innerHTML = ''
                    e.currentTarget.textContent = '?'
                  }}
                />
              </div>
            ) : null}
            <Button type="submit" disabled={saving} className="self-start">
              {kind === 'title' ? 'Add title' : 'Add book'}
            </Button>
          </form>
        ) : null}

        {tab === 'paste' ? (
          <form role="tabpanel" className="mt-5 flex flex-col gap-4" onSubmit={submitPaste}>
            <label htmlFor="paste-list" className="text-sm font-medium text-fg">
              Paste list
            </label>
            <textarea
              id="paste-list"
              rows={7}
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              placeholder="One title per line, or separated by commas"
              className="w-full rounded-card border border-border-strong bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
            <Button type="submit" disabled={saving} className="self-start">
              {kind === 'title' ? 'Add titles' : 'Add books'}
            </Button>
          </form>
        ) : null}
      </div>
    </dialog>
  )
}
