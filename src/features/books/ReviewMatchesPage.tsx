import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { z } from 'zod'
import type { BookRecord, BooksRepo } from './booksRepo'
import { useBooksRepo } from './BooksPage'
import { BookCover } from './BookDetailModal'
import { getSupabaseClient } from '../../shared/supabase/client'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'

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

function isPending(book: BookRecord) {
  return book.match_state === 'pending' || book.match_state === 'suggested'
}

export function ReviewMatchesPage({ repo: repoOverride }: { repo?: BooksRepo }) {
  const { repo } = useBooksRepo(repoOverride)
  const [books, setBooks] = useState<BookRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
  const [candidates, setCandidates] = useState<Record<string, Candidate[]>>({})
  const [message, setMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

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

  useEffect(() => {
    const items = (books ?? []).filter(isPending)
    if (items.length === 0) return

    const client = getSupabaseClient()
    if (!client) return

    let cancelled = false

    Promise.all(
      items.map(async (book) => {
        const { data, error } = await client.functions.invoke('media-search', {
          body: { kind: 'book', query: book.title },
        })
        if (error) return [book.id, []] as const
        const parsed = searchResponseSchema.safeParse(data)
        return [
          book.id,
          parsed.success ? parsed.data.candidates.slice(0, 3) : [],
        ] as const
      }),
    ).then((entries) => {
      if (!cancelled) setCandidates(Object.fromEntries(entries))
    })

    return () => {
      cancelled = true
    }
  }, [books])

  function updateBook(id: string, patch: Partial<BookRecord>) {
    setBooks((previous) =>
      previous
        ? previous.map((book) => (book.id === id ? { ...book, ...patch } : book))
        : previous,
    )
    setMessage('Match reviewed')
  }

  function applyMatch(book: BookRecord, candidate: Candidate) {
    updateBook(book.id, {
      title: candidate.title,
      creator: candidate.creator,
      year: candidate.year,
      external_id: candidate.external_id,
      cover_id: candidate.cover_id,
      match_state: 'confirmed',
    })
  }

  const pending = (books ?? []).filter(isPending)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>Review Matches</PageTitle>
        <Link
          to="/books"
          className="inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Back to books
        </Link>
      </div>

      <p aria-live="polite" className="text-sm text-muted">
        {message}
      </p>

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

      {state === 'populated' && pending.length === 0 ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">No matches waiting for review</h2>
          <p className="mt-2 text-sm text-muted">
            Imported books that need a match will appear here.
          </p>
          <Link
            to="/books"
            className="mt-4 inline-flex min-h-[44px] items-center text-sm text-fg underline underline-offset-2"
          >
            Return to shelves
          </Link>
        </div>
      ) : null}

      {state === 'populated' && pending.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {pending.map((book) => {
            const matches = candidates[book.id] ?? []
            return (
              <li
                key={book.id}
                className="rounded-card border border-divider bg-surface p-5"
              >
                <div className="flex flex-col gap-1">
                  <h2 className="text-lg font-semibold text-fg">{book.title}</h2>
                  <p className="text-sm text-muted">
                    {book.creator ?? 'Unknown creator'}
                    {book.year != null ? `, ${book.year}` : ''}
                  </p>
                  <p className="text-xs uppercase tracking-[0.12em] text-muted">
                    {book.match_state}
                  </p>
                </div>

                {matches.length > 0 ? (
                  <ul className="mt-4 flex flex-col gap-2">
                    {matches.map((candidate) => (
                      <li
                        key={candidate.external_id}
                        className="flex flex-wrap items-center gap-3 rounded-card border border-divider bg-surface-raised p-3"
                      >
                        <BookCover
                          title={candidate.title}
                          coverId={candidate.cover_id}
                          className="h-24 w-16 shrink-0"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium text-fg">
                            {candidate.title}
                          </span>
                          <span className="block text-xs text-muted">
                            {candidate.creator ?? 'Unknown creator'}
                            {candidate.year != null ? `, ${candidate.year}` : ''}
                          </span>
                        </span>
                        <Button
                          variant="outline"
                          onClick={() => applyMatch(book, candidate)}
                        >
                          Use this match
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted">No candidates returned.</p>
                )}

                <div className="mt-4 flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => updateBook(book.id, { match_state: 'kept' })}>
                    Keep as entered
                  </Button>
                  <Button variant="outline" onClick={() => updateBook(book.id, { match_state: 'none' })}>
                    Dismiss
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
