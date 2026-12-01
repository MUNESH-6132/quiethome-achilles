import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type {
  HabitConfig,
  HabitInput,
  HabitLogRecord,
  HabitRecord,
  HabitsRepo,
  HabitType,
  RepoMode,
} from './habitsRepo'
import {
  computeStreak,
  createHabitsRepo,
  daysClean,
  isoDayOfWeek,
  todayKey,
} from './habitsRepo'
import { HoldButton } from './HoldButton'
import { HabitHeatmap } from './HabitHeatmap'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const typeLabels: Record<HabitType, string> = {
  boolean: 'Observance',
  counted: 'Counted',
  timed: 'Timed',
  frequency: 'Scheduled',
  quit: 'Abstinence',
  checklist: 'Checklist',
}

const allTypes = Object.keys(typeLabels) as HabitType[]

function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function useHabitsRepo(repoOverride?: HabitsRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode: RepoMode = auth?.session ? 'authenticated' : 'demo'
  const timezone = browserTimezone()
  const repo = useMemo(
    () => repoOverride ?? createHabitsRepo({ mode, userId, timezone }),
    [repoOverride, mode, userId, timezone],
  )
  return { repo, userId, timezone }
}

function scheduleSummary(habit: HabitRecord): string {
  if (habit.type === 'frequency') {
    const days = habit.config.days
      .map((day) => weekdayLabels[day - 1])
      .filter(Boolean)
      .join(', ')
    return days ? `Scheduled ${days}` : 'Schedule not set'
  }
  if (habit.type === 'counted' || habit.type === 'timed') {
    return `${habit.target_value ?? 0} ${habit.unit ?? ''} target`.trim()
  }
  if (habit.type === 'checklist') {
    return `${habit.config.items.length} steps`
  }
  if (habit.type === 'quit') {
    return 'One day at a time'
  }
  return 'Daily observance'
}

function HabitCard({
  habit,
  logs,
  today,
  timezone,
  now,
  onToggle,
  onChangeValue,
  onToggleChecklist,
}: {
  habit: HabitRecord
  logs: HabitLogRecord[]
  today: string
  timezone: string
  now: Date
  onToggle: (habit: HabitRecord, completed: boolean) => void
  onChangeValue: (habit: HabitRecord, delta: number) => void
  onToggleChecklist: (habit: HabitRecord, itemId: string) => void
}) {
  const todayLog = logs.find(
    (log) => log.habit_id === habit.id && log.date === today,
  )
  const completed = todayLog?.completed ?? false
  const streak = computeStreak(logs, timezone, { habit, now })
  const nextCompleted = !completed

  return (
    <article className="flex h-full flex-col gap-4 rounded-card border border-divider bg-surface p-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium text-fg">{habit.name}</h3>
          <p className="text-xs uppercase tracking-[0.12em] text-muted">
            {typeLabels[habit.type]}
          </p>
        </div>
        <span className="shrink-0 text-xs text-muted">{streak} day streak</span>
      </header>

      <p className="text-sm text-muted">{scheduleSummary(habit)}</p>

      {habit.type === 'boolean' || habit.type === 'frequency' || habit.type === 'quit' ? (
        habit.type === 'frequency' &&
        !habit.config.days.includes(isoDayOfWeek(today)) ? (
          <p className="text-sm text-muted">Rest day</p>
        ) : (
          <HoldButton
            aria-label={`Toggle ${habit.name} for today`}
            onComplete={() => onToggle(habit, nextCompleted)}
          >
            {completed ? 'Completed today' : 'Hold to confirm'}
          </HoldButton>
        )
      ) : null}

      {habit.type === 'counted' || habit.type === 'timed' ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-fg">
            {habit.config.progress[today] ?? 0} of {habit.target_value ?? 0}{' '}
            {habit.unit ?? ''}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              aria-label={`Decrease ${habit.name}`}
              className="min-w-[44px] px-0"
              disabled={(habit.config.progress[today] ?? 0) <= 0}
              onClick={() => onChangeValue(habit, -1)}
            >
              <span aria-hidden="true">-</span>
            </Button>
            <Button
              variant="outline"
              aria-label={`Increase ${habit.name}`}
              className="min-w-[44px] px-0"
              onClick={() => onChangeValue(habit, 1)}
            >
              <span aria-hidden="true">+</span>
            </Button>
          </div>
        </div>
      ) : null}

      {habit.type === 'quit' ? (
        <p className="text-sm text-accent-text">
          {daysClean(habit, logs, timezone, now)} days clean
        </p>
      ) : null}

      {habit.type === 'checklist' ? (
        <ul className="flex flex-col gap-1">
          {habit.config.items.map((item) => {
            const checked = (habit.config.checked[today] ?? []).includes(item.id)
            return (
              <li key={item.id}>
                <label className="flex min-h-[44px] items-center gap-3 text-sm text-fg">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(habit, item.id)}
                    className="h-4 w-4 accent-accent"
                  />
                  {item.label}
                </label>
              </li>
            )
          })}
        </ul>
      ) : null}
    </article>
  )
}

function CreateDisciplineDialog({
  repo,
  today,
  onClose,
  onCreated,
}: {
  repo: HabitsRepo
  today: string
  onClose: () => void
  onCreated: (habit: HabitRecord) => void
}) {
  const [name, setName] = useState('')
  const [type, setType] = useState<HabitType>('boolean')
  const [target, setTarget] = useState('')
  const [unit, setUnit] = useState('')
  const [days, setDays] = useState<number[]>([])
  const [itemsText, setItemsText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const titleId = 'create-discipline-title'

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  function toggleDay(day: number) {
    setDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day].sort((left, right) => left - right),
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')

    const items = itemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((label, index) => ({ id: `item-${index + 1}`, label }))

    const input: HabitInput = {
      name,
      type,
      target_value:
        type === 'counted' || type === 'timed' ? Number(target) : null,
      unit:
        type === 'counted' || type === 'timed' ? unit.trim() || null : null,
      config: {
        days: type === 'frequency' ? days : [],
        items: type === 'checklist' ? items : [],
        progress: {},
        checked: {},
      },
      quit_started_at: type === 'quit' ? today : null,
    }

    try {
      const created = await repo.create(input)
      setSaving(false)
      onCreated(created)
      onClose()
    } catch {
      setSaving(false)
      setError('Could not create this discipline.')
    }
  }

  return (
    <dialog
      open
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-0 bg-bg/80 p-4"
    >
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="flex max-h-[90vh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-card border border-border-strong bg-surface p-6"
      >
        <h2 id={titleId} className="text-2xl font-semibold text-fg">
          Create Discipline
        </h2>

        <label className="flex flex-col gap-2 text-sm font-medium text-fg">
          Name
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="min-h-[44px] rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-medium text-fg">
          Type
          <select
            value={type}
            onChange={(event) => setType(event.target.value as HabitType)}
            className="min-h-[44px] rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {allTypes.map((value) => (
              <option key={value} value={value}>
                {typeLabels[value]}
              </option>
            ))}
          </select>
        </label>

        {type === 'counted' || type === 'timed' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-medium text-fg">
              Target
              <input
                type="number"
                min="1"
                required
                value={target}
                onChange={(event) => setTarget(event.target.value)}
                className="min-h-[44px] rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium text-fg">
              Unit
              <input
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                className="min-h-[44px] rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
          </div>
        ) : null}

        {type === 'frequency' ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-fg">Schedule</legend>
            <div className="flex flex-wrap gap-2">
              {weekdayLabels.map((label, index) => {
                const day = index + 1
                return (
                  <label
                    key={label}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border-strong px-3 text-sm text-fg"
                  >
                    <input
                      type="checkbox"
                      checked={days.includes(day)}
                      onChange={() => toggleDay(day)}
                      className="h-4 w-4 accent-accent"
                    />
                    {label}
                  </label>
                )
              })}
            </div>
          </fieldset>
        ) : null}

        {type === 'checklist' ? (
          <label className="flex flex-col gap-2 text-sm font-medium text-fg">
            Items, one per line
            <textarea
              rows={4}
              value={itemsText}
              onChange={(event) => setItemsText(event.target.value)}
              className="rounded-card border border-border-strong bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </label>
        ) : null}

        <p aria-live="polite" className="text-sm text-muted">
          {error}
        </p>

        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Creating' : 'Create'}
          </Button>
        </div>
      </form>
    </dialog>
  )
}

export function HabitsPage({ repo: repoOverride }: { repo?: HabitsRepo }) {
  const label = useLabel()
  const { repo, timezone } = useHabitsRepo(repoOverride)
  const [habits, setHabits] = useState<HabitRecord[] | null>(null)
  const [logs, setLogs] = useState<HabitLogRecord[] | null>(null)
  const [state, setState] = useState<'loading' | 'populated' | 'error'>('loading')
  const [createOpen, setCreateOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [message, setMessage] = useState('')
  const [now] = useState(() => new Date())

  const today = todayKey(timezone, now)

  useEffect(() => {
    let cancelled = false

    Promise.all([repo.list(), repo.logs()])
      .then(([habitRows, logRows]) => {
        if (cancelled) return
        setHabits(habitRows)
        setLogs(logRows)
        setState('populated')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })

    return () => {
      cancelled = true
    }
  }, [repo, reloadKey])

  const habitList = habits ?? []
  const logList = logs ?? []
  const active = habitList.length
  const todayCompleted = habitList.filter((habit) =>
    logList.some(
      (log) =>
        log.habit_id === habit.id && log.date === today && log.completed,
    ),
  ).length
  const bestStreak = habitList.reduce(
    (best, habit) =>
      Math.max(best, computeStreak(logList, timezone, { habit, now })),
    0,
  )

  function upsertLog(record: HabitLogRecord) {
    setLogs((previous) => {
      const rows = previous ?? []
      const index = rows.findIndex(
        (log) => log.habit_id === record.habit_id && log.date === record.date,
      )
      if (index < 0) return [...rows, record]
      const next = [...rows]
      next[index] = record
      return next
    })
  }

  function mergeHabit(updated: HabitRecord) {
    setHabits((previous) =>
      previous
        ? previous.map((habit) => (habit.id === updated.id ? updated : habit))
        : previous,
    )
  }

  async function toggleHabit(habit: HabitRecord, completed: boolean) {
    try {
      const record = await repo.setLog(habit.id, today, completed)
      upsertLog(record)
      setMessage(completed ? 'Marked for today' : 'Cleared for today')
    } catch {
      setMessage('Could not save. Retry when connected.')
    }
  }

  async function saveConfigAndLog(
    habit: HabitRecord,
    config: HabitConfig,
    completed: boolean,
  ) {
    try {
      const updated = await repo.saveConfig(habit.id, config)
      if (updated) mergeHabit(updated)
      const record = await repo.setLog(habit.id, today, completed)
      upsertLog(record)
      setMessage(completed ? 'Complete for today' : 'Saved')
    } catch {
      setMessage('Could not save. Retry when connected.')
    }
  }

  function changeValue(habit: HabitRecord, delta: number) {
    const target = habit.target_value ?? 1
    const current = habit.config.progress[today] ?? 0
    const next = Math.min(target, Math.max(0, current + delta))
    const config: HabitConfig = {
      ...habit.config,
      progress: { ...habit.config.progress, [today]: next },
    }
    void saveConfigAndLog(habit, config, next >= target)
  }

  function toggleChecklist(habit: HabitRecord, itemId: string) {
    const current = habit.config.checked[today] ?? []
    const next = current.includes(itemId)
      ? current.filter((value) => value !== itemId)
      : [...current, itemId]
    const config: HabitConfig = {
      ...habit.config,
      checked: { ...habit.config.checked, [today]: next },
    }
    const total = habit.config.items.length
    void saveConfigAndLog(habit, config, total > 0 && next.length >= total)
  }

  function handleCreated(habit: HabitRecord) {
    setHabits((previous) => (previous ? [habit, ...previous] : [habit]))
    setState('populated')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle>{label('nav.habits')}</PageTitle>
        <Button onClick={() => setCreateOpen(true)}>+ Create Discipline</Button>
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

      {state === 'populated' && habitList.length === 0 ? (
        <div className="rounded-card border border-divider bg-surface p-8">
          <h2 className="text-xl font-semibold text-fg">No disciplines yet</h2>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Begin with one practice. Small acts, repeated, become character.
          </p>
          <Button className="mt-4" onClick={() => setCreateOpen(true)}>
            Create a discipline
          </Button>
        </div>
      ) : null}

      {state === 'populated' && habitList.length > 0 ? (
        <>
          <dl
            aria-label="Habit metrics"
            className="grid gap-3 sm:grid-cols-3"
          >
            <div className="rounded-card border border-divider bg-surface p-4">
              <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                Active
              </dt>
              <dd className="text-2xl font-semibold text-fg">{active}</dd>
            </div>
            <div className="rounded-card border border-divider bg-surface p-4">
              <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                Today completed
              </dt>
              <dd className="text-2xl font-semibold text-fg">
                {todayCompleted}
              </dd>
            </div>
            <div className="rounded-card border border-divider bg-surface p-4">
              <dt className="text-xs uppercase tracking-[0.12em] text-muted">
                Best streak
              </dt>
              <dd className="text-2xl font-semibold text-fg">{bestStreak}</dd>
            </div>
          </dl>

          <section aria-labelledby="ritual-disciplines" className="flex flex-col gap-3">
            <h2 id="ritual-disciplines" className="text-xl font-semibold text-fg">
              Ritual Disciplines
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {habitList.map((habit) => (
                <li key={habit.id}>
                  <HabitCard
                    habit={habit}
                    logs={logList}
                    today={today}
                    timezone={timezone}
                    now={now}
                    onToggle={(row, completed) => void toggleHabit(row, completed)}
                    onChangeValue={changeValue}
                    onToggleChecklist={toggleChecklist}
                  />
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-labelledby="habit-consistency"
            className="flex flex-col gap-3 rounded-card border border-divider bg-surface p-4"
          >
            <h2 id="habit-consistency" className="text-xl font-semibold text-fg">
              Twelve Weeks
            </h2>
            <HabitHeatmap
              habits={habitList}
              logs={logList}
              todayKey={today}
            />
          </section>
        </>
      ) : null}

      {createOpen ? (
        <CreateDisciplineDialog
          repo={repo}
          today={today}
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      ) : null}
    </div>
  )
}
