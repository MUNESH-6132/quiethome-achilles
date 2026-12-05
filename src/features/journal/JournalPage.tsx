import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Lock } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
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

const entryDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: '2-digit',
})

function formatEntryDate(value: string) {
  return entryDateFormatter.format(new Date(value))
}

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
  const reducedMotion = useReducedMotion() ?? false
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
  const [showEntries, setShowEntries] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const revisionRef = useRef(0)
  const saveInFlightRef = useRef(false)
  const questionsRef = useRef<HTMLFieldSetElement | null>(null)

  useEffect(() => {
    questionsRef.current?.querySelectorAll('textarea').forEach((textarea) => {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight}px`
    })
  }, [draft?.answers])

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

  function selectEntry(id: string) {
    if (dirty || creating) return
    const entry = entries?.find((candidate) => candidate.id === id)
    if (!entry) return
    setSelectedId(id)
    setDraft(toDraft(entry))
    setDirty(false)
    setSaveStatus('Saved')
    setSaveError('')
    setShowEntries(false)
  }

  const pageHeader = (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-divider pb-4">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-widest text-muted">
          Daily reflection
        </p>
        <PageTitle>{label('nav.journal')}</PageTitle>
      </div>
      <div className="flex items-center gap-2">
        {entries && entries.length > 0 ? (
          <Button
            variant="outline"
            className="min-h-[44px] lg:hidden"
            aria-expanded={showEntries}
            onClick={() => setShowEntries((shown) => !shown)}
          >
            Entries ({entries.length})
          </Button>
        ) : null}
        <Button
          variant="primary"
          className="min-h-[44px]"
          disabled={creating || dirty}
          onClick={() => void createNewEntry()}
        >
          + New entry
        </Button>
      </div>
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
        <div className="rounded-card border border-divider bg-surface p-8 shadow-card">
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
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside
            aria-label="Journal entries"
            className={`${showEntries ? 'flex' : 'hidden'} flex-col gap-3 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100 motion-reduce:transition-none lg:col-span-4 lg:flex ${
              dirty ? 'opacity-[0.55]' : 'opacity-100'
            }`}
          >
            <motion.ul
              initial={reducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
              className="flex flex-col divide-y divide-divider border border-divider bg-surface shadow-card"
            >
              {entries.map((entry) => (
                <motion.li
                  key={entry.id}
                  layout={!reducedMotion}
                  initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reducedMotion ? { duration: 0 } : { duration: 0.16, ease: 'easeOut' }}
                >
                  <motion.button
                    type="button"
                    aria-pressed={selectedId === entry.id}
                    disabled={dirty || creating}
                    onClick={() => selectEntry(entry.id)}
                    whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                    transition={{ duration: 0.12 }}
                    className={`flex min-h-[64px] w-full flex-col items-start justify-center gap-1 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      selectedId === entry.id
                        ? 'rounded-lg bg-ink/10 font-medium text-fg'
                        : 'text-muted hover:bg-surface-raised'
                    }`}
                  >
                    <span className="text-xs tabular-nums">{formatEntryDate(entry.updated_at)}</span>
                    <span className="font-editorial text-sm font-medium">
                      {entry.title || 'Untitled'}
                    </span>
                  </motion.button>
                </motion.li>
              ))}
            </motion.ul>
          </aside>

          <section className="min-w-0 lg:col-span-8" aria-label="Journal editor">
            {draft ? (
              <div className="mx-auto flex max-w-3xl flex-col gap-6 rounded-card border border-divider bg-surface p-4 shadow-card sm:p-6">
                <div className="flex items-center justify-between gap-4 border-b border-divider pb-4">
                  <p className="text-xs tabular-nums text-muted">
                    {formatEntryDate(draft.updated_at)}
                  </p>
                  <div className="flex items-center gap-2">
                    <output aria-live="polite" className="text-xs text-muted">
                      {saveStatus}
                    </output>
                    <label className="relative">
                      <span className="sr-only">Visibility</span>
                      <select
                        aria-label="Visibility"
                        value={draft.visibility}
                        onChange={(event) => {
                          const visibility = event.target.value
                          if (visibility === 'private' || visibility === 'hidden') {
                            editDraft({ visibility })
                          }
                        }}
                        className="min-h-11 appearance-none rounded-full border border-divider bg-transparent py-1 pl-3 pr-8 text-sm text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                      >
                        <option value="private">Private</option>
                        <option value="hidden">Hidden</option>
                      </select>
                      <ChevronDown
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2 text-muted"
                      />
                    </label>
                  </div>
                </div>
                {saveError ? (
                  <p role="alert" className="text-sm text-accent-text">
                    {saveError}
                  </p>
                ) : null}
                <label className="flex flex-col gap-2 text-sm text-fg">
                  <span className="sr-only">Title</span>
                  <input
                    aria-label="Entry title"
                    maxLength={300}
                    value={draft.title}
                    onChange={(event) => editDraft({ title: event.target.value })}
                    className="min-h-[44px] w-full border-0 bg-transparent p-0 font-editorial text-2xl font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm text-fg">
                  <span className="sr-only">Entry</span>
                  <textarea
                    aria-label="Entry body"
                    value={draft.body}
                    onChange={(event) => editDraft({ body: event.target.value })}
                    rows={7}
                    className="min-h-[200px] w-full max-w-prose resize-none border-0 bg-transparent p-0 text-sm leading-7 text-fg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  />
                </label>
                <section
                  aria-labelledby="picture-heading"
                  className="flex flex-col gap-3 border-t border-divider pt-4"
                >
                  <h3 id="picture-heading" className="text-sm font-medium text-fg">
                    Picture of the day
                  </h3>
                  <div className="flex h-32 flex-col items-center justify-center rounded-xl border border-line bg-ink/5 text-ink/60">
                    <Lock aria-hidden="true" className="mb-2 size-5" />
                    <span className="text-sm">Photo entries arriving in v1.1</span>
                  </div>
                </section>

                <fieldset
                  ref={questionsRef}
                  className="flex flex-col gap-4 border-t border-divider pt-4"
                >
                  <legend className="mb-1 text-sm font-medium text-fg">
                    Three daily questions
                  </legend>
                  <div>
                    {questions.map((question, index) => (
                      <label key={question} className="flex flex-col gap-2 text-sm text-fg">
                        {question}
                        <textarea
                          aria-label={question}
                          value={draft.answers[index]}
                          rows={1}
                          placeholder="Write a response..."
                          onChange={(event) => {
                            const answers: QuestionAnswers = [...draft.answers]
                            answers[index] = event.target.value
                            editDraft({
                              answers,
                              daily_question_key: DAILY_QUESTION_KEY,
                            })
                          }}
                          className="min-h-11 w-full resize-none overflow-hidden border-b border-ink/15 bg-transparent px-0 pb-2 mb-4 text-base leading-6 text-fg transition-colors focus:border-ink/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                        />
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </div>
  )
}
