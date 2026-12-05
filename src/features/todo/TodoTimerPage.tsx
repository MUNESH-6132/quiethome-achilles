import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Check } from 'lucide-react'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { StateView } from '../../shared/ui/StateView'
import { createTodoRepo } from './todoRepo'
import type {
  TimerPreset,
  TodoLinkedRef,
  TodoRepo,
  TodoTask,
  TodoTaskUpdate,
} from './todoRepo'

const FOCUS_SECONDS = 25 * 60
const BREAK_SECONDS = 5 * 60
const MIN_SECONDS = 5 * 60
const MAX_SECONDS = 180 * 60
const HOLD_MS = 800
const TAGS = ['Work', 'Study', 'Life']
const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type TasksState = 'loading' | 'populated' | 'empty' | 'error'

function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function clampSeconds(seconds: number): number {
  return Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, seconds))
}

function presetSeconds(preset: TimerPreset): number {
  return preset === 'focus' ? FOCUS_SECONDS : BREAK_SECONDS
}

export function useTodoRepo(repoOverride?: TodoRepo) {
  const auth = useAuthOptional()
  const userId = auth?.user?.id ?? auth?.demoUser?.id ?? 'demo-user'
  const mode = auth?.session ? 'authenticated' : 'demo'
  const repo = useMemo(
    () => repoOverride ?? createTodoRepo({ mode, userId }),
    [repoOverride, mode, userId],
  )
  return { repo }
}

export function TodoTimerPage({ repo: repoOverride }: { repo?: TodoRepo }) {
  const label = useLabel()
  const { repo } = useTodoRepo(repoOverride)
  const [preset, setPreset] = useState<TimerPreset>('focus')
  const [durationSeconds, setDurationSeconds] = useState(FOCUS_SECONDS)
  const [remainingSeconds, setRemainingSeconds] = useState(FOCUS_SECONDS)
  const [running, setRunning] = useState(false)
  const [tag, setTag] = useState<string | null>(null)
  const [linkedRef, setLinkedRef] = useState<TodoLinkedRef | null>(null)
  const [mentions, setMentions] = useState<TodoLinkedRef[]>([])
  const [tasks, setTasks] = useState<TodoTask[]>([])
  const [state, setState] = useState<TasksState>('loading')
  const [reloadKey, setReloadKey] = useState(0)
  const [newTitle, setNewTitle] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDetails, setEditDetails] = useState('')
  const [actionError, setActionError] = useState('')
  const [holdingTaskId, setHoldingTaskId] = useState<string | null>(null)
  const [holdProgress, setHoldProgress] = useState(0)
  const finishedRef = useRef(false)
  const holdTimer = useRef<number | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([repo.listTasks(), repo.listMentions()])
      .then(([rows, options]) => {
        if (!active) return
        setTasks(rows)
        setMentions(options)
        setState(rows.length > 0 ? 'populated' : 'empty')
      })
      .catch(() => {
        if (active) setState('error')
      })
    return () => {
      active = false
    }
  }, [repo, reloadKey])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setRemainingSeconds((value) => Math.max(0, value - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (remainingSeconds !== 0 || finishedRef.current) return
    finishedRef.current = true
    setRunning(false)
    void repo.logTimerSession({
      minutes: Math.round(durationSeconds / 60),
      preset,
    })
  }, [remainingSeconds, durationSeconds, preset, repo])

  useEffect(() => {
    return () => {
      if (holdTimer.current !== null) window.clearTimeout(holdTimer.current)
    }
  }, [])

  function applyPreset(next: TimerPreset) {
    setPreset(next)
    setRunning(false)
    const seconds = presetSeconds(next)
    setDurationSeconds(seconds)
    setRemainingSeconds(seconds)
    finishedRef.current = false
  }

  function shiftMinutes(deltaMinutes: number) {
    const next = clampSeconds(durationSeconds + deltaMinutes * 60)
    setRunning(false)
    setDurationSeconds(next)
    setRemainingSeconds(next)
    finishedRef.current = false
  }

  function toggleTimer() {
    if (remainingSeconds <= 0) return
    setRunning((value) => !value)
  }

  function resetTimer() {
    setRunning(false)
    setRemainingSeconds(durationSeconds)
    finishedRef.current = false
  }

  function cancelHold() {
    if (holdTimer.current !== null) {
      window.clearInterval(holdTimer.current)
      holdTimer.current = null
    }
    setHoldingTaskId(null)
    setHoldProgress(0)
  }

  function completeTask(task: TodoTask) {
    if (task.completed) return
    setActionError('')
    setTasks((previous) =>
      previous.map((item) =>
        item.id === task.id ? { ...item, completed: true } : item,
      ),
    )
    repo
      .completeTask(task.id)
      .then((updated) =>
        setTasks((previous) =>
          previous.map((item) => (item.id === updated.id ? updated : item)),
        ),
      )
      .catch(() => {
        setTasks((previous) =>
          previous.map((item) =>
            item.id === task.id ? { ...item, completed: false } : item,
          ),
        )
        setActionError('Could not complete this task.')
      })
  }

  function beginHold(task: TodoTask) {
    if (task.completed) return
    cancelHold()
    const startedAt = Date.now()
    setHoldingTaskId(task.id)
    holdTimer.current = window.setInterval(() => {
      const progress = Math.min((Date.now() - startedAt) / HOLD_MS, 1)
      setHoldProgress(progress)
      if (progress === 1) {
        cancelHold()
        completeTask(task)
      }
    }, 10)
  }

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title) return
    setActionError('')
    try {
      const task = await repo.addTask({ title, tag, linkedRef })
      setTasks((previous) => [task, ...previous])
      setState('populated')
      setNewTitle('')
    } catch {
      setActionError('Could not add this task.')
    }
  }

  function startEdit(task: TodoTask) {
    setEditingId(task.id)
    setEditTitle(task.title)
    setEditDetails(task.details)
    setActionError('')
  }

  async function saveEdit(task: TodoTask) {
    const input: TodoTaskUpdate = {
      title: editTitle.trim(),
      details: editDetails,
    }
    if (!input.title) return
    setActionError('')
    try {
      const updated = await repo.updateTask(task.id, input)
      setTasks((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      )
      setEditingId(null)
    } catch {
      setActionError('Could not save this task.')
    }
  }

  const progress = durationSeconds > 0 ? remainingSeconds / durationSeconds : 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs uppercase tracking-widest text-muted">
            25m Focus, 5m Break
          </p>
          <PageTitle>{label('nav.todo')}</PageTitle>
        </div>
        <fieldset aria-label="Timer presets" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={preset === 'focus'}
            onClick={() => applyPreset('focus')}
            className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              preset === 'focus' ? 'bg-fg text-bg' : 'bg-surface text-muted'
            }`}
          >
            25m Focus
          </button>
          <button
            type="button"
            aria-pressed={preset === 'break'}
            onClick={() => applyPreset('break')}
            className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              preset === 'break' ? 'bg-fg text-bg' : 'bg-surface text-muted'
            }`}
          >
            5m Break
          </button>
        </fieldset>
      </div>

      <section
        aria-label="Timer"
        className="flex flex-col items-center gap-6 rounded-card border border-divider bg-surface p-4 shadow-card sm:p-6"
      >
        <div className="relative mx-auto flex h-48 w-48 items-center justify-center sm:h-64 sm:w-64">
          {running ? (
            <div
              aria-hidden="true"
              className="absolute inset-6 rounded-full bg-accent/10 blur-2xl animate-pulse motion-reduce:animate-none"
            />
          ) : null}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth={4}
              className="stroke-divider"
            />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="stroke-fg transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-8 sm:p-12">
            <span className="text-xs uppercase tracking-widest text-muted">
              {preset === 'focus' ? 'Focus' : 'Break'}
            </span>
            <span
              role="timer"
              aria-label={`${Math.ceil(remainingSeconds / 60)} minutes remaining`}
              className="font-bebas-neue text-[32px] leading-9 tracking-wide tabular-nums text-fg sm:text-5xl sm:leading-[48px]"
            >
              {formatClock(remainingSeconds)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="-5 minutes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-xs text-muted hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                onClick={() => shiftMinutes(-5)}
              >
                -5
              </button>
              <button
                type="button"
                aria-label="+5 minutes"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-xs text-muted hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                onClick={() => shiftMinutes(5)}
              >
                +5
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" onClick={toggleTimer} disabled={remainingSeconds <= 0}>
            {running ? 'Pause' : 'Start focus'}
          </Button>
          <Button variant="outline" className="min-h-[44px]" onClick={resetTimer}>
            Reset
          </Button>
        </div>

        <div className="flex w-full flex-col gap-4">
          <fieldset
            aria-label="Link to a book or movie"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            <legend className="sr-only">Link to a book or movie</legend>
            <span className="mr-1 text-xs text-muted">Link to:</span>
            {mentions.map((mention) => {
              const selected =
                linkedRef?.kind === mention.kind && linkedRef.id === mention.id
              return (
                <button
                  key={`${mention.kind}-${mention.id}`}
                  type="button"
                  aria-label={mention.label}
                  aria-pressed={selected}
                  onClick={() => setLinkedRef(selected ? null : mention)}
                  className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    selected ? 'border-fg bg-surface-raised text-fg' : 'bg-surface text-muted'
                  }`}
                >
                  @{mention.label}
                </button>
              )
            })}
          </fieldset>
          <fieldset aria-label="Tag" className="flex flex-wrap justify-center gap-2">
            <legend className="sr-only">Tag</legend>
            {TAGS.map((option) => (
              <button
                key={option}
                type="button"
                aria-label={option}
                aria-pressed={tag === option}
                onClick={() => setTag(tag === option ? null : option)}
                className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  tag === option ? 'border-fg bg-surface-raised text-fg' : 'bg-surface text-muted'
                }`}
              >
                #{option}
              </button>
            ))}
          </fieldset>
        </div>
      </section>

      <section aria-labelledby="tasks-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="tasks-heading" className="text-xl font-semibold text-fg">
            Tasks
          </h2>
          <span className="text-xs text-muted">
            Tap the circle to complete, or press and hold a task.
          </span>
        </div>

        <form
          onSubmit={(event) => void addTask(event)}
          className="flex flex-wrap gap-2 rounded-card border border-divider bg-surface p-2 shadow-card"
        >
          <input
            aria-label="Add task"
            placeholder="Add a task"
            maxLength={300}
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            className="min-h-[44px] min-w-0 flex-1 border-0 bg-transparent px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          <Button type="submit" variant="outline" disabled={!newTitle.trim()}>
            Add task
          </Button>
        </form>

        {actionError ? (
          <p role="alert" className="text-sm text-accent-text">
            {actionError}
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
        {state === 'empty' ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-fg/20 bg-surface p-6 text-center">
            <h3 className="text-base font-medium text-fg">No tasks yet</h3>
            <p className="mt-2 text-sm text-muted">Add the first thing for today.</p>
          </div>
        ) : null}

        {state === 'populated' ? (
          <ul className="divide-y divide-divider overflow-hidden rounded-card border border-divider bg-surface shadow-card">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="relative"
              >
                <div className="relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-surface-raised transition-[width] duration-100 ease-out motion-reduce:transition-none"
                    style={{
                      width: holdingTaskId === task.id ? `${holdProgress * 100}%` : '0%',
                    }}
                  />
                  <div className="relative flex items-stretch">
                    <button
                      type="button"
                      aria-label={task.completed ? `${task.title} completed` : `Complete ${task.title}`}
                      aria-pressed={task.completed}
                      disabled={task.completed}
                      onClick={() => completeTask(task)}
                      className="flex min-h-11 min-w-11 shrink-0 items-center justify-center self-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-6 w-6 items-center justify-center rounded-full border border-divider ${
                          task.completed ? 'bg-fg text-bg' : 'text-transparent'
                        }`}
                      >
                        <Check className="size-4" />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Hold to complete ${task.title}`}
                      disabled={task.completed}
                      onPointerDown={() => beginHold(task)}
                      onPointerUp={cancelHold}
                      onPointerLeave={cancelHold}
                      onPointerCancel={cancelHold}
                      className="flex min-h-[64px] flex-1 items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex min-w-0 flex-col gap-1">
                          <span
                            className={`text-sm font-medium ${
                              task.completed ? 'text-muted line-through' : 'text-fg'
                            }`}
                          >
                            {task.title}
                          </span>
                          {task.details ? (
                            <span className="text-xs text-muted">{task.details}</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted">
                        {task.completed
                          ? (
                              <>
                                Done<span className="sr-only">Completed</span>
                              </>
                            )
                          : [task.linkedRef ? `@${task.linkedRef.label}` : null, task.tag ? `#${task.tag}` : null]
                              .filter(Boolean)
                              .join(' ')}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => startEdit(task)}
                      className="min-h-[44px] self-center border-l border-divider px-4 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}

      </section>

      {editingId ? (
        <dialog
          open
          aria-modal="true"
          aria-labelledby="edit-task-heading"
          className="fixed inset-0 z-30 m-0 flex h-full w-full max-h-none max-w-none items-end justify-center border-0 bg-fg/40 p-0 sm:items-center sm:p-4"
        >
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const task = tasks.find((item) => item.id === editingId)
              if (task) void saveEdit(task)
            }}
            className="flex w-full flex-col gap-4 rounded-t-card border border-divider bg-surface p-5 sm:max-w-lg sm:rounded-card sm:p-6"
          >
            <h2 id="edit-task-heading" className="text-lg font-semibold text-fg">
              Edit task
            </h2>
            <label className="flex flex-col gap-2 text-sm text-fg">
              Title
              <input
                aria-label="Edit task title"
                maxLength={300}
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
                className="min-h-[44px] w-full border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm text-fg">
              Details
              <textarea
                aria-label="Edit task details"
                value={editDetails}
                onChange={(event) => setEditDetails(event.target.value)}
                rows={3}
                className="min-h-[88px] w-full border border-border-strong bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingId(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={!editTitle.trim()}>
                Save
              </Button>
            </div>
          </form>
        </dialog>
      ) : null}
    </div>
  )
}
