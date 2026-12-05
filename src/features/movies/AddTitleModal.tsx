import { useEffect, useState, type FormEvent } from 'react'
import type { NewTitleInput, TitleRecord, TitlesRepo } from '../movies/titlesRepo'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import { Button } from '../../shared/ui/Button'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { searchMovies } from '../../lib/tmdb'

const OFFLINE_NOTICE = 'Saved on this device. We will find it when you are back online.'

const mediaTypeOptions: { value: 'movie' | 'series'; label: string }[] = [
  { value: 'movie', label: 'Movie' },
  { value: 'series', label: 'Series' },
]

const tabs: { value: 'search' | 'manual' | 'paste'; label: string }[] = [
  { value: 'search', label: 'Search' },
  { value: 'manual', label: 'Manual Entry' },
  { value: 'paste', label: 'Paste List' },
]

function newClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function AddTitleModal({
  open,
  onClose,
  titlesRepo,
  userId,
  onTitleAdded,
  defaultMediaType = 'movie',
}: {
  open: boolean
  onClose: () => void
  titlesRepo?: TitlesRepo
  userId: string
  onTitleAdded?: (title: TitleRecord) => void
  defaultMediaType?: 'movie' | 'series'
}) {
  const [tab, setTab] = useState<'search' | 'manual' | 'paste'>('search')
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  )
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Array<{
    id: number
    title: string
    release_date: string
    poster_path: string | null
  }>>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [manualTitle, setManualTitle] = useState('')
  const [manualCreator, setManualCreator] = useState('')
  const [manualYear, setManualYear] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [selectedPoster, setSelectedPoster] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [mediaTypeOverride, setMediaTypeOverride] = useState<'movie' | 'series' | null>(null)
  const mediaType = mediaTypeOverride ?? defaultMediaType

  useEffect(() => {
    function goOnline() {
      setOnline(true)
    }
    function goOffline() {
      setOnline(false)
      setResults([])
      setSearching(false)
      setSearchError('')
      setSelectedPoster(null)
    }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    if (!open || tab !== 'search') return
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    let cancelled = false

    const timer = window.setTimeout(async () => {
      if (cancelled) return
      setSearching(true)
      setSearchError('')
      setSelectedPoster(null)

      try {
        const tmdbResults = await searchMovies(trimmed)
        if (cancelled) return
        setResults(tmdbResults.slice(0, 5))
      } catch {
        if (!cancelled) {
          setSearchError('Search is currently unavailable. Please add manually.')
          setResults([])
        }
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open, tab, query])

  if (!open) return null

  function resetForm() {
    setTab('search')
    setQuery('')
    setResults([])
    setSearching(false)
    setSearchError('')
    setManualTitle('')
    setManualCreator('')
    setManualYear('')
    setSelectedPoster(null)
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

  function queueMedia(input: NewTitleInput) {
    enqueueItem({
      client_id: input.client_id,
      user_id: userId,
      kind: 'title',
      title: input.title,
      creator: input.creator ?? null,
      year: input.year ?? null,
      status: input.status ?? 'watchlist',
      source: input.source ?? 'manual',
      match_state: input.match_state ?? 'none',
    })
  }

  async function addTitle(input: NewTitleInput) {
    if (!titlesRepo) throw new Error('Title library is unavailable.')
    const added = await titlesRepo.add(input)
    if (added) onTitleAdded?.(added)
    return added
  }

  async function saveTitle(input: NewTitleInput) {
    setSaving(true)
    setError('')
    try {
      if (!online) {
        queueMedia(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      const added = await addTitle(input)
      if (added === null) {
        queueMedia(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      closeModal()
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Could not add title.',
      )
      setSaving(false)
    }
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

    await saveTitle({
      client_id: newClientId(),
      title,
      creator: manualCreator.trim() || null,
      year,
      media_type: mediaType === 'series' ? 'tv' : 'movie',
      status: 'watchlist',
      source: 'manual',
      match_state: 'none',
      cover_id: selectedPoster,
    })
  }

  async function submitPaste(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const items = pasteText
      .split(/[\n,]+/)
      .map((line) => line.trim())
      .filter(Boolean)
    if (items.length === 0) {
      setError('Add at least one title.')
      return
    }

    setSaving(true)
    setError('')

    if (!online) {
      for (const item of items) {
        queueMedia({
          client_id: newClientId(),
          title: item,
          creator: null,
          year: null,
          media_type: mediaType === 'series' ? 'tv' : 'movie',
          status: 'watchlist',
          source: 'import',
          match_state: 'pending',
        })
      }
      setNotice(OFFLINE_NOTICE)
      setSaving(false)
      return
    }

    try {
      let addedCount = 0
      for (const item of items) {
        const input: NewTitleInput = {
          client_id: newClientId(),
          title: item,
          creator: null,
          year: null,
          media_type: mediaType === 'series' ? 'tv' : 'movie',
          status: 'watchlist',
          source: 'import',
          match_state: 'pending',
        }
        const added = await addTitle(input)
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
      setError(
        saveError instanceof Error ? saveError.message : 'Could not add titles.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function addCandidate(candidate: {
    id: number
    title: string
    release_date: string
    poster_path: string | null
  }) {
    setManualTitle(candidate.title)
    setManualCreator('')
    const year = candidate.release_date ? Number(candidate.release_date.slice(0, 4)) : null
    if (year && !Number.isNaN(year)) setManualYear(String(year))
    setSelectedPoster(
      candidate.poster_path
        ? `https://image.tmdb.org/t/p/w500${candidate.poster_path}`
        : null,
    )
    setTab('manual')
    setQuery('')
    setResults([])
    setSearchError('')
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="add-title-title"
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card border border-border-strong bg-surface p-6 md:p-8">
        <Button
          variant="outline"
          aria-label="Close add title"
          className="absolute right-3 top-3 min-h-[44px] min-w-[44px] px-0"
          onClick={closeModal}
        >
          <span aria-hidden="true">X</span>
        </Button>

        <h2 id="add-title-title" className="pr-10 font-bebas text-3xl text-ink">
          Add Movie
        </h2>

        <div role="tablist" aria-label="Add media method" className="mt-5 flex gap-1 overflow-x-auto">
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
              className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                tab === item.value
                  ? 'bg-ink text-bg'
                  : 'bg-transparent text-ink/60 hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <SegmentedControl
            aria-label="Media type"
            options={mediaTypeOptions}
            value={mediaType}
            onChange={setMediaTypeOverride}
          />
        </div>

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
            <label htmlFor="title-search" className="text-sm font-medium text-fg">
              Search movies
            </label>
            <input
              id="title-search"
              type="search"
              value={query}
              disabled={!online}
              onChange={(event) => {
                const value = event.target.value
                setQuery(value)
                if (value.trim().length < 2) {
                  setResults([])
                  setSearching(false)
                  setSearchError('')
                  setSelectedPoster(null)
                }
              }}
              placeholder="Movie title"
              className="h-11 w-full rounded-xl border border-line bg-ink/10 px-4 text-ink placeholder:text-ink/40 focus:ring-1 focus:ring-ink/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            />
            {searching ? (
              <div className="flex flex-col gap-3">
                <div className="bg-ink/5 animate-pulse h-16 rounded-xl" />
                <p className="text-sm text-muted">Searching</p>
              </div>
            ) : null}
            {searchError ? <p className="text-sm text-muted">{searchError}</p> : null}
            {results.length > 0 ? (
              <ul className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                {results.map((candidate) => (
                  <li key={candidate.id}>
                    <button
                      type="button"
                      onClick={() => addCandidate(candidate)}
                      disabled={saving}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-card border border-divider bg-surface-raised p-3 text-left text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
                    >
                      <span>
                        {candidate.poster_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w500${candidate.poster_path}`}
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
                            {candidate.release_date ?? 'Unknown year'}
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
                Director / Creator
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
            {selectedPoster ? (
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-fg">Poster</span>
                <img
                  src={selectedPoster}
                  alt="Poster preview"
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
              Add movie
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
              Add titles
            </Button>
          </form>
        ) : null}
      </div>
    </dialog>
  )
}
