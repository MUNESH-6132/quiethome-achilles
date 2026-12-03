import { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { createJournalRepo } from './journalRepo'
import type { JournalEntry, JournalEntryInput, JournalRepo } from './journalRepo'

const AUTOSAVE_DELAY = 700
const BODY_PREFIX = 'journal-entry-v1:'
const DAILY_QUESTION_KEY = 'daily-questions-v1'
const questions = [
  'What deserves your attention today?',
  'What are you grateful for today?',
  'What can you set aside for now?',
] as const
type QuestionAnswers = [string, string, string]

const storedBodySchema = z.object({
  version: z.literal(1),
  body: z.string(),
  answers: z.tuple([z.string(), z.string(), z.string()]),
})

type EditorDraft = Omit<JournalEntry, 'title'> & {
  title: string
  answers: QuestionAnswers
}
type EditableDraft = Partial<
  Pick<EditorDraft, 'title' | 'body' | 'visibility' | 'daily_question_key' | 'answers'>
>

function decodeBody(body: string): { body: string; answers: QuestionAnswers } {
  if (!body.startsWith(BODY_PREFIX)) return { body, answers: ['', '', ''] }
  let stored: unknown
  try {
    stored = JSON.parse(body.slice(BODY_PREFIX.length))
  } catch {
    return { body, answers: ['', '', ''] }
  }
  const parsed = storedBodySchema.safeParse(stored)
  if (!parsed.success) return { body, answers: ['', '', ''] }
  return { body: parsed.data.body, answers: parsed.data.answers }
}

function encodeBody(body: string, answers: QuestionAnswers) {
  return `${BODY_PREFIX}${JSON.stringify({ version: 1, body, answers })}`
}

function toDraft(entry: JournalEntry): EditorDraft {
  const decoded = decodeBody(entry.body)
  return {
    ...entry,
    title: entry.title ?? '',
    body: decoded.body,
    answers: decoded.answers,
  }
}

function toEntryInput(draft: EditorDraft): JournalEntryInput {
  return {
    title: draft.title,
    body: encodeBody(draft.body, draft.answers),
    visibility: draft.visibility,
    daily_question_key: draft.daily_question_key,
  }
}

export function useJournalRepo(repoOverride?: JournalRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createJournalRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo }
}

export function JournalPage({ repo: repoOverride }: { repo?: JournalRepo }) {
  const label = useLabel()
  const { repo } = useJournalRepo(repoOverride)
  const [entries, setEntries] = useState<JournalEntry[] | null>(null)
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState<EditorDraft | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Saving...' | 'Save failed'>('Saved')
  const [saveError, setSaveError] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const revisionRef = useRef(0)
  const saveInFlightRef = useRef(false)
  const selectedEntry = entries?.find((entry) => entry.id === selectedId) ?? null

  useEffect(() => {
    let cancelled = false
    repo
      .listEntries()
      .then((rows) => {
        if (cancelled) return
        const first = rows[0] ?? null
        setEntries(rows)
        setSelectedId(first?.id ?? null)
        setDraft(first ? toDraft(first) : null)
        setDirty(false)
        setSaveStatus('Saved')
        setSaveError('')
        setState('populated')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })

    return () => {
      cancelled = true
    }
  }, [repo, reloadKey])

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => {
    if (draft?.id === selectedId) return
    setDraft(selectedEntry ? toDraft(selectedEntry) : null)
    setDirty(false)
    setSaveStatus('Saved')
    setSaveError('')
  }, [draft?.id, selectedEntry, selectedId])

  useEffect(() => {
    if (!dirty || !draft) return
    const revision = revisionRef.current
    const timer = window.setTimeout(async () => {
      if (saveInFlightRef.current) return
      saveInFlightRef.current = true
      setSaveStatus('Saving...')
      const input = toEntryInput(draft)
      const entryForUpdate: JournalEntry = { ...draft, body: input.body }
      try {
        const updated = await repo.updateEntry(entryForUpdate, input)
        setEntries((previous) =>
          previous
            ? previous.map((entry) => (entry.id === updated.id ? updated : entry))
            : previous,
        )
        setDraft((previous) =>
          previous?.id === updated.id
            ? { ...previous, version: updated.version, updated_at: updated.updated_at }
            : previous,
        )
        if (revisionRef.current === revision) {
          setDirty(false)
          setSaveStatus('Saved')
        }
      } catch (error) {
        setSaveStatus('Save failed')
        setSaveError(error instanceof Error ? error.message : 'Could not save this entry.')
        setDirty(false)
      } finally {
        saveInFlightRef.current = false
      }
    }, AUTOSAVE_DELAY)

    return () => window.clearTimeout(timer)
  }, [dirty, draft, repo])

  function editDraft(update: EditableDraft) {
    revisionRef.current += 1
    setDraft((previous) => (previous ? { ...previous, ...update } : previous))
    setDirty(true)
    setSaveStatus('Saving...')
    setSaveError('')
  }

  async function createNewEntry() {
    if (creating || dirty) return
    setCreating(true)
    setCreateError('')
    try {
      const entry = await repo.createEntry({
        title: 'Untitled',
        body: encodeBody('', ['', '', '']),
        visibility: 'private',
        daily_question_key: DAILY_QUESTION_KEY,
      })
      setEntries((previous) => (previous ? [entry, ...previous] : [entry]))
      setSelectedId(entry.id)
      setDraft(toDraft(entry))
      setDirty(false)
      setSaveStatus('Saved')
      setSaveError('')
      setState('populated')
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Could not create an entry.')
    } finally {
      setCreating(false)
    }
  }

  function selectEntry(entry: JournalEntry) {
    if (dirty || creating) return
    setSelectedId(entry.id)
    setDraft(toDraft(entry))
    setDirty(false)
    setSaveStatus('Saved')
    setSaveError('')
  }

  const pageHeader = (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <PageTitle>{label('nav.journal')}</PageTitle>
      <Button
        variant="accent"
        className="min-h-[44px]"
        disabled={creating || dirty}
        onClick={() => void createNewEntry()}
      >
        + New entry
      </Button>
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      {pageHeader}

      {createError ? (
        <p role="alert" className="text-sm text-accent-text">
          {createError}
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

      {state === 'populated' && entries?.length === 0 ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">Make room to reflect</h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Start with a thought from today.
          </p>
          <Button
            variant="outline"
            className="mt-4 min-h-[44px]"
            disabled={creating}
            onClick={() => void createNewEntry()}
          >
            New entry
          </Button>
        </div>
      ) : null}

      {state === 'populated' && entries && entries.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="flex flex-col gap-3 lg:col-span-4">
            <h2 className="text-xl font-semibold text-fg">Entries</h2>
            <ul className="flex flex-col gap-2">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={selectedId === entry.id}
                    disabled={dirty || creating}
                    onClick={() => selectEntry(entry)}
                    className={`flex min-h-[44px] w-full flex-col items-start justify-center rounded-card border border-divider px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      selectedId === entry.id ? 'bg-surface-raised text-fg' : 'bg-surface text-muted'
                    }`}
                  >
                    <span className="text-sm font-medium">{entry.title || 'Untitled'}</span>
                    <span className="text-xs">{new Date(entry.updated_at).toLocaleDateString()}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="min-w-0 lg:col-span-8" aria-label="Journal editor">
            {draft ? (
              <div className="flex flex-col gap-6 rounded-card border border-divider bg-surface p-6">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold text-fg">Write</h2>
                  <output aria-live="polite" className="text-xs text-muted">
                    {saveStatus}
                  </output>
                </div>
                {saveError ? (
                  <p role="alert" className="text-sm text-accent-text">
                    {saveError}
                  </p>
                ) : null}
                <label className="flex flex-col gap-2 text-sm text-fg">
                  Title
                  <input
                    aria-label="Entry title"
                    maxLength={300}
                    value={draft.title}
                    onChange={(event) => editDraft({ title: event.target.value })}
                    className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm text-fg">
                  Entry
                  <textarea
                    aria-label="Entry body"
                    value={draft.body}
                    onChange={(event) => editDraft({ body: event.target.value })}
                    rows={10}
                    className="min-h-[240px] w-full max-w-prose rounded-card border border-border-strong bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm text-fg">
                  Visibility
                  <select
                    aria-label="Visibility"
                    value={draft.visibility}
                    onChange={(event) => {
                      const visibility = event.target.value
                      if (visibility === 'private' || visibility === 'hidden') {
                        editDraft({ visibility })
                      }
                    }}
                    className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <option value="private">Private</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </label>

                <section
                  aria-labelledby="picture-heading"
                  className="flex min-h-[96px] flex-col justify-center gap-2 rounded-card border border-divider p-4"
                >
                  <h3 id="picture-heading" className="text-sm font-medium text-fg">
                    Picture of the day
                  </h3>
                  <p className="text-xs text-muted">No picture added today.</p>
                </section>

                <fieldset className="flex flex-col gap-4">
                  <legend className="mb-1 text-sm font-medium text-fg">
                    Three daily questions
                  </legend>
                  {questions.map((question, index) => (
                    <label key={question} className="flex flex-col gap-2 text-sm text-fg">
                      {question}
                      <input
                        aria-label={question}
                        value={draft.answers[index]}
                        onChange={(event) => {
                          const answers: QuestionAnswers = [...draft.answers]
                          answers[index] = event.target.value
                          editDraft({
                            answers,
                            daily_question_key: DAILY_QUESTION_KEY,
                          })
                        }}
                        className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      />
                    </label>
                  ))}
                </fieldset>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  )
}
