import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { z } from 'zod'
import type { BookRecord, BooksRepo, NewBookInput } from './booksRepo'
import { enqueueItem } from '../../shared/lib/offlineQueue'
import { getSupabaseClient } from '../../shared/supabase/client'
import { Button } from '../../shared/ui/Button'

const OFFLINE_NOTICE =
  'Saved on this device. We will find it when you are back online.'

const candidateSchema = z.object({
  external_id: z.string().min(1),
  title: z.string().min(1),
  creator: z.string().nullable(),
  year: z.number().int().nullable(),
  cover_id: z.string().nullable(),
})

const searchResponseSchema = z.object({
  candidates: z.array(candidateSchema).max(10),
})

type Candidate = z.infer<typeof candidateSchema>
type Tab = 'search' | 'manual' | 'paste'

const tabs: { value: Tab; label: string }[] = [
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
  userId,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  repo: BooksRepo
  userId: string
  onAdded?: (book: BookRecord) => void
}) {
  const [tab, setTab] = useState<Tab>('search')
  const [online, setOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  )
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Candidate[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [manualTitle, setManualTitle] = useState('')
  const [manualCreator, setManualCreator] = useState('')
  const [manualYear, setManualYear] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    function goOnline() {
      setOnline(true)
    }
    function goOffline() {
      setOnline(false)
      setResults([])
      setSearching(false)
      setSearchError('')
    }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  useEffect(() => {
    if (!open || tab !== 'search' || !online) return
    const trimmed = query.trim()
    if (trimmed.length < 2) return

    let cancelled = false

    const timer = window.setTimeout(async () => {
      if (cancelled) return
      setSearching(true)
      setSearchError('')

      const client = getSupabaseClient()
      if (!client) {
        if (!cancelled) {
          setSearchError('Search is unavailable. Add manually or paste a list.')
          setSearching(false)
        }
        return
      }

      const { data, error: invokeError } = await client.functions.invoke(
        'media-search',
        { body: { kind: 'book', query: trimmed } },
      )
      if (cancelled) return
      if (invokeError) {
        setSearchError('Search is unavailable right now.')
        setResults([])
        setSearching(false)
        return
      }

      const parsed = searchResponseSchema.safeParse(data)
      if (!parsed.success) {
        setSearchError('Search returned an unexpected response.')
        setResults([])
        setSearching(false)
        return
      }

      setResults(parsed.data.candidates.slice(0, 5))
      setSearching(false)
    }, 300)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open, tab, query, online])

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
    setPasteText('')
    setSaving(false)
    setError('')
    setNotice('')
  }

  function closeModal() {
    resetForm()
    onClose()
  }

  function queueBook(input: NewBookInput) {
    enqueueItem({
      client_id: input.client_id,
      user_id: userId,
      kind: 'book',
      title: input.title,
      creator: input.creator ?? null,
      year: input.year ?? null,
      status: input.status ?? 'want',
      source: input.source ?? 'manual',
      match_state: input.match_state ?? 'none',
    })
  }

  async function saveBook(input: NewBookInput) {
    setSaving(true)
    setError('')
    try {
      if (!online) {
        queueBook(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      const added = await repo.add(input)
      if (added === null) {
        queueBook(input)
        setNotice(OFFLINE_NOTICE)
        setSaving(false)
        return
      }

      onAdded?.(added)
      closeModal()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not add book.')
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

    await saveBook({
      client_id: newClientId(),
      title,
      creator: manualCreator.trim() || null,
      year,
      status: 'want',
      source: 'manual',
      match_state: 'none',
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
        queueBook({
          client_id: newClientId(),
          title: item.title,
          creator: item.creator,
          year: null,
          status: 'want',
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
        const added = await repo.add({
          client_id: newClientId(),
          title: item.title,
          creator: item.creator,
          year: null,
          status: 'want',
          source: 'import',
          match_state: 'pending',
        })
        if (added === null) {
          queueBook({
            client_id: newClientId(),
            title: item.title,
            creator: item.creator,
            year: null,
            status: 'want',
            source: 'import',
            match_state: 'pending',
          })
        } else {
          addedCount += 1
          onAdded?.(added)
        }
      }

      if (addedCount > 0) {
        closeModal()
      } else {
        setNotice(OFFLINE_NOTICE)
      }
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not add books.')
    } finally {
      setSaving(false)
    }
  }

  async function addCandidate(candidate: Candidate) {
    await saveBook({
      client_id: newClientId(),
      title: candidate.title,
      creator: candidate.creator,
      year: candidate.year,
      status: 'want',
      source: 'search',
      match_state: 'confirmed',
      external_id: candidate.external_id,
      cover_id: candidate.cover_id,
    })
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby="add-book-title"
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-card border border-border-strong bg-surface p-6 md:p-8">
        <Button
          variant="outline"
          aria-label="Close add book"
          className="absolute right-3 top-3 min-h-[44px] min-w-[44px] px-0"
          onClick={closeModal}
        >
          <span aria-hidden="true">X</span>
        </Button>

        <h2 id="add-book-title" className="pr-10 text-2xl font-semibold text-fg">
          Add Book
        </h2>

        <div role="tablist" aria-label="Add book method" className="mt-5 flex gap-1 overflow-x-auto">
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
                  ? 'bg-fg text-bg'
                  : 'bg-transparent text-muted hover:text-fg'
              }`}
            >
              {item.label}
            </button>
          ))}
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
                setQuery(value)
                if (value.trim().length < 2) {
                  setResults([])
                  setSearching(false)
                  setSearchError('')
                }
              }}
              placeholder="Title or author"
              className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            />
            {searching ? <p className="text-sm text-muted">Searching</p> : null}
            {searchError ? <p className="text-sm text-muted">{searchError}</p> : null}
            {results.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {results.map((candidate) => (
                  <li key={candidate.external_id}>
                    <button
                      type="button"
                      onClick={() => addCandidate(candidate)}
                      disabled={saving}
                      className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-card border border-divider bg-surface-raised p-3 text-left text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
                    >
                      <span>
                        <span className="block font-medium">{candidate.title}</span>
                        <span className="block text-xs text-muted">
                          {candidate.creator ?? 'Unknown creator'}
                          {candidate.year != null ? `, ${candidate.year}` : ''}
                        </span>
                      </span>
                      <span className="text-xs text-muted">Add</span>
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
                Author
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
            <Button type="submit" disabled={saving} className="self-start">
              Add book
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
              Add books
            </Button>
          </form>
        ) : null}
      </div>
    </dialog>
  )
}
