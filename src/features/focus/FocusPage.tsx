import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { FocusPlayer } from './FocusPlayer'
import { createFocusRepo } from './focusRepo'
import type { FocusRepo, FocusSession } from './focusRepo'

type HistoryState = 'loading' | 'populated' | 'empty' | 'error'

export function useFocusRepo(repoOverride?: FocusRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createFocusRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo, userId }
}

function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  return `${minutes} min`
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function sessionLink(session: FocusSession): string {
  if (session.book_id) return `Book ${session.book_id.slice(0, 8)}`
  if (session.title_id) return `Title ${session.title_id.slice(0, 8)}`
  return 'Unlinked'
}

export function FocusPage({ repoOverride }: { repoOverride?: FocusRepo }) {
  const label = useLabel()
  const { repo } = useFocusRepo(repoOverride)
  const [sessions, setSessions] = useState<FocusSession[]>([])
  const [state, setState] = useState<HistoryState>('loading')
  const [open, setOpen] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    repo
      .list(20)
      .then((rows) => {
        if (!active) return
        setSessions(rows)
        setState(rows.length ? 'populated' : 'empty')
      })
      .catch(() => {
        if (active) setState('error')
      })
    return () => {
      active = false
    }
  }, [repo, reloadKey])

  const handleSaved = useCallback(() => setReloadKey((value) => value + 1), [])

  return (
    <div className="mx-auto w-full max-w-4xl px-6 pb-16 pt-10">
      <div className="mb-10">
        <PageTitle>{label('nav.focus')}</PageTitle>
      </div>

      <FocusPlayer repo={repo} onSaved={handleSaved} />

      <section className="mt-10 rounded-3xl border border-border-strong bg-panel p-6">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-base font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span>Session History</span>
          <span className="text-sm text-muted">{sessions.length}</span>
        </button>

        {open ? (
          <div className="mt-4">
            {state === 'loading' ? <StateView state="loading" /> : null}
            {state === 'error' ? (
              <StateView state="error" onRetry={handleSaved} />
            ) : null}
            {state === 'empty' ? (
              <p className="text-muted">No sessions yet recorded</p>
            ) : null}
            {state === 'populated' ? (
              <ul className="flex flex-col divide-y divide-border-strong">
                {sessions.map((session) => (
                  <li
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-fg">
                        {session.completed ? 'Completed' : 'Aborted'}
                      </span>
                      <span className="text-muted">{formatDate(session.created_at)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-muted">
                      <span>
                        {formatMinutes(session.actual_duration_seconds)}
                        {session.actual_duration_seconds !== session.duration_seconds
                          ? ` of ${formatMinutes(session.duration_seconds)}`
                          : ''}
                      </span>
                      <span>{sessionLink(session)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            {state === 'populated' ? (
              <Button variant="outline" className="mt-4" onClick={handleSaved}>
                Refresh history
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  )
}
