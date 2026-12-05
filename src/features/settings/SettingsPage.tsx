import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { z } from 'zod'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabelStyle } from '../../app/LabelStyleContext'
import type { LabelStyle } from '../../app/LabelStyleContext'
import { useTheme } from '../../app/ThemeContext'
import type { Theme } from '../../app/ThemeContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { createBooksRepo, bookRecordSchema } from '../books/booksRepo'
import { createFocusRepo, focusSessionSchema } from '../focus/focusRepo'
import { createJournalRepo, journalEntrySchema } from '../journal/journalRepo'
import { createTitlesRepo, titleRecordSchema } from '../movies/titlesRepo'
import { getSupabaseClient } from '../../shared/supabase/client'
import { useAuthStore } from '../../store/useAuthStore'

const archiveSchema = z.object({
  version: z.literal(1),
  exported_at: z.string().datetime(),
  books: z.array(bookRecordSchema),
  titles: z.array(titleRecordSchema),
  entries: z.array(journalEntrySchema),
  focus_sessions: z.array(focusSessionSchema),
})

type Archive = z.infer<typeof archiveSchema>
type ArchiveState = 'loading' | 'empty' | 'populated' | 'error'

function SettingsSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  groupId,
}: {
  options: { label: string; value: T }[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  groupId: string
}) {
  const reducedMotion = useReducedMotion() ?? false

  return (
    <LayoutGroup id={groupId}>
      <div role="radiogroup" aria-label={ariaLabel} className="flex w-fit rounded-lg bg-fg/5 p-1">
        {options.map((option) => {
          const isSelected = option.value === value
          return (
            <label
              key={option.value}
              className="relative inline-flex cursor-pointer rounded-md"
            >
              <input
                type="radio"
                name={groupId}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span
                className={`relative inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus ${
                  isSelected ? 'text-bg' : 'text-muted hover:text-fg'
                }`}
              >
                {isSelected ? (
                  <motion.span
                    aria-hidden="true"
                    layoutId="toggle-bg"
                    className="absolute inset-0 rounded-md bg-fg"
                    transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
                  />
                ) : null}
                <span className="relative z-10">{option.label}</span>
              </span>
            </label>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

export function SettingsPage() {
  const label = useLabel()
  const { theme, setTheme } = useTheme()
  const { labelStyle, setLabelStyle, openLexicon } = useLabelStyle()
  const auth = useAuthOptional()
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const navigate = useNavigate()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const booksRepo = useMemo(() => createBooksRepo({ mode, userId }), [mode, userId])
  const titlesRepo = useMemo(() => createTitlesRepo({ mode, userId }), [mode, userId])
  const journalRepo = useMemo(() => createJournalRepo({ mode, userId }), [mode, userId])
  const focusRepo = useMemo(() => createFocusRepo({ mode, userId }), [mode, userId])
  const [archive, setArchive] = useState<Archive | null>(null)
  const [archiveState, setArchiveState] = useState<ArchiveState>('loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [archiveError, setArchiveError] = useState('')
  const [restoreStatus, setRestoreStatus] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const appearanceOptions: { label: string; value: Theme }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ]
  const labelStyleOptions: { label: string; value: LabelStyle }[] = [
    { value: 'plain', label: 'Plain' },
    { value: 'greek', label: 'Greek' },
  ]

  useEffect(() => {
    let cancelled = false
    Promise.all([
      booksRepo.list(),
      titlesRepo.list(),
      journalRepo.listEntries(),
      focusRepo.list(100),
    ])
      .then(([books, titles, entries, focusSessions]) => {
        if (cancelled) return
        const next = archiveSchema.parse({
          version: 1,
          exported_at: new Date().toISOString(),
          books,
          titles,
          entries,
          focus_sessions: focusSessions,
        })
        setArchive(next)
        setArchiveState(
          books.length + titles.length + entries.length + focusSessions.length === 0
            ? 'empty'
            : 'populated',
        )
        setArchiveError('')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setArchiveError(error instanceof Error ? error.message : 'Could not load archive data.')
        setArchiveState('error')
      })
    return () => {
      cancelled = true
    }
  }, [booksRepo, focusRepo, journalRepo, reloadKey, titlesRepo])

  function exportArchive() {
    if (!archive) return
    const blob = new Blob([JSON.stringify(archive, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'achilles-archive.json'
    anchor.click()
    URL.revokeObjectURL(url)
    setRestoreStatus('Archive exported.')
  }

  async function restoreArchive(file: File | undefined) {
    if (!file) return
    setRestoreStatus('')
    setArchiveError('')
    try {
      const parsed = archiveSchema.parse(JSON.parse(await file.text()))
      const current = archive
      if (!current) throw new Error('Archive data is not ready yet.')

      const bookIds = new Map<string, string>()
      for (const [index, book] of parsed.books.entries()) {
        const existing = current.books.find(
          (item) => item.title === book.title && item.creator === book.creator,
        )
        if (existing) {
          bookIds.set(book.id, existing.id)
          continue
        }
        const added = await booksRepo.add({
          client_id: `restore-${Date.now()}-${index}`,
          title: book.title,
          creator: book.creator,
          year: book.year,
          status: book.status,
          source: book.source,
          match_state: book.match_state,
          external_id: book.external_id,
          cover_id: book.cover_id,
        })
        if (added) {
          bookIds.set(book.id, added.id)
          await booksRepo.updateBook?.(added.id, {
            progress: book.progress,
            pinned: book.pinned,
            notes: book.notes,
          })
        }
      }

      const titleIds = new Map<string, string>()
      for (const [index, title] of parsed.titles.entries()) {
        const existing = current.titles.find(
          (item) =>
            item.title === title.title &&
            item.year === title.year &&
            item.media_type === title.media_type,
        )
        if (existing) {
          titleIds.set(title.id, existing.id)
          continue
        }
        const added = await titlesRepo.add({
          client_id: `restore-${Date.now()}-${index}`,
          title: title.title,
          creator: title.creator,
          year: title.year,
          media_type: title.media_type,
          status: title.status,
          source: title.source,
          match_state: title.match_state,
          external_id: title.external_id,
          cover_id: title.cover_id,
        })
        if (added) {
          titleIds.set(title.id, added.id)
          await titlesRepo.updateTitle(added.id, {
            season: title.season,
            episode: title.episode,
            runtime_min: title.runtime_min,
            genre: title.genre,
            notes: title.notes,
          })
        }
      }

      for (const entry of parsed.entries) {
        const exists = current.entries.some(
          (item) => item.title === entry.title && item.body === entry.body,
        )
        if (!exists) {
          await journalRepo.createEntry({
            title: entry.title ?? '',
            body: entry.body,
            visibility: entry.visibility,
            daily_question_key: entry.daily_question_key,
          })
        }
      }

      for (const session of parsed.focus_sessions) {
        const exists = current.focus_sessions.some(
          (item) =>
            item.created_at === session.created_at &&
            item.duration_seconds === session.duration_seconds &&
            item.completed === session.completed,
        )
        if (!exists) {
          await focusRepo.save({
            duration_seconds: session.duration_seconds,
            actual_duration_seconds: session.actual_duration_seconds,
            completed: session.completed,
            book_id: session.book_id ? bookIds.get(session.book_id) ?? null : null,
            title_id: session.title_id ? titleIds.get(session.title_id) ?? null : null,
            notes: session.notes,
          })
        }
      }

      setRestoreStatus('Archive restored.')
      setReloadKey((key) => key + 1)
    } catch (error) {
      setArchiveError(error instanceof Error ? error.message : 'Could not restore this archive.')
      setRestoreStatus('')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function confirmDeleteAccount() {
    if (isDemoMode) {
      setDeleteOpen(false)
      return
    }

    setDeleteBusy(true)
    setDeleteError('')
    try {
      const client = getSupabaseClient()
      if (!client || !auth?.session) {
        throw new Error('Account deletion requires an authenticated account.')
      }
      const { error } = await client.functions.invoke('delete-account')
      if (error) throw new Error(error.message)
      await auth.signOut()
      navigate('/login')
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete this account.')
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <header className="border-b border-divider pb-4">
          <p className="mb-1 text-xs uppercase tracking-widest text-muted">Preferences</p>
          <PageTitle>{label('nav.settings')}</PageTitle>
      </header>

      <Button
        variant="outline"
        className="rounded-xl border-divider hover:bg-fg/5"
        onClick={() => window.dispatchEvent(new Event('achilles:open-whats-new'))}
      >
        View What&apos;s New
      </Button>

      <section className="rounded-card border border-divider bg-surface p-5">
        <h2 className="mb-4 text-xl font-semibold text-fg">Appearance</h2>
        <SettingsSegmentedControl<Theme>
          ariaLabel="Appearance"
          groupId="appearance"
          options={appearanceOptions}
          value={theme}
          onChange={setTheme}
        />
      </section>

      <section className="rounded-card border border-divider bg-surface p-5">
        <h2 className="mb-4 text-xl font-semibold text-fg">Label style</h2>
        <SettingsSegmentedControl<LabelStyle>
          ariaLabel="Label style"
          groupId="label-style"
          options={labelStyleOptions}
          value={labelStyle}
          onChange={setLabelStyle}
        />
        <p className="mt-4 text-sm text-muted">Live preview</p>
        <p className="mt-2 text-lg font-medium text-fg">
          {label('nav.home')} / {label('nav.settings')}
        </p>
        <Button
          variant="outline"
          className="mt-4 min-h-[44px]"
          onClick={openLexicon}
        >
          {label('settings.lexicon')}
        </Button>
      </section>

      <section className="rounded-card border border-divider bg-surface p-5">
        <h2 className="mb-4 text-xl font-semibold text-fg">Archive backup</h2>
        {archiveState === 'loading' ? <StateView state="loading" /> : null}
        {archiveState === 'error' ? (
          <>
            <p role="alert" className="mb-3 text-sm text-accent-text">
              {archiveError}
            </p>
            <StateView
              state="error"
              onRetry={() => {
                setArchiveState('loading')
                setReloadKey((key) => key + 1)
              }}
            />
          </>
        ) : null}
        {archiveState === 'empty' ? (
          <p className="mb-3 text-sm text-muted">Your archive is empty. Add something or restore a backup.</p>
        ) : null}
        {archiveState === 'populated' ? (
          <p className="mb-3 text-sm text-muted">
            Export or merge a JSON backup of your books, movies, journal, and focus sessions.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="rounded-xl border-divider hover:bg-fg/5"
            disabled={!archive || archiveState === 'loading'}
            onClick={exportArchive}
          >
            Export JSON
          </Button>
          <Button
            variant="outline"
            className="rounded-xl border-divider hover:bg-fg/5"
            disabled={archiveState === 'loading'}
            onClick={() => fileInputRef.current?.click()}
          >
            Restore JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            aria-label="Choose a JSON archive"
            className="sr-only"
            onChange={(event) => void restoreArchive(event.target.files?.[0])}
          />
        </div>
        {restoreStatus ? (
          <p aria-live="polite" className="mt-3 text-sm text-muted">
            {restoreStatus}
          </p>
        ) : null}
      </section>

      {!isDemoMode ? (
      <section className="flex flex-col gap-3 rounded-card border border-divider bg-surface p-5">
        <h2 className="text-xl font-semibold text-fg">Delete Account</h2>
        <p className="max-w-prose text-sm text-muted">
          Permanently remove your account and its data.
        </p>
        <Button
          variant="outline"
          className="min-h-[44px] self-start border-accent-text text-accent-text"
          onClick={() => {
            setDeleteError('')
            setDeleteOpen(true)
          }}
        >
          Delete account
        </Button>
        {deleteError ? (
          <p role="alert" className="text-sm text-accent-text">
            {deleteError}
          </p>
        ) : null}
      </section>
      ) : null}

      {deleteOpen ? (
        <dialog
          open
          aria-modal="true"
          aria-labelledby="delete-account-heading"
          className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
        >
          <div className="w-full max-w-lg rounded-card border border-border-strong bg-surface p-6">
            <h2 id="delete-account-heading" className="text-xl font-semibold text-fg">
              Delete your account?
            </h2>
            <p className="mt-3 text-sm text-muted">
              This permanently removes your account and data. This cannot be undone.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant="outline"
                className="min-h-[44px]"
                disabled={deleteBusy}
                onClick={() => setDeleteOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="accent"
                className="min-h-[44px]"
                disabled={deleteBusy}
                onClick={() => void confirmDeleteAccount()}
              >
                {deleteBusy ? 'Deleting...' : 'Confirm delete account'}
              </Button>
            </div>
          </div>
        </dialog>
      ) : null}
    </div>
  )
}
