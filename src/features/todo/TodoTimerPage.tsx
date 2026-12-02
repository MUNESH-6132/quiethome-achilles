import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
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
      window.clearTimeout(holdTimer.current)
      holdTimer.current = null
    }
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
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null
      completeTask(task)
    }, HOLD_MS)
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
        <PageTitle>{label('nav.todo')}</PageTitle>
        <fieldset aria-label="Timer presets" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={preset === 'focus'}
            onClick={() => applyPreset('focus')}
            className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              preset === 'focus' ? 'bg-surface-raised text-fg' : 'bg-surface text-muted'
            }`}
          >
            25m Focus
          </button>
          <button
            type="button"
            aria-pressed={preset === 'break'}
            onClick={() => applyPreset('break')}
            className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
              preset === 'break' ? 'bg-surface-raised text-fg' : 'bg-surface text-muted'
            }`}
          >
            5m Break
          </button>
        </fieldset>
      </div>

      <section
        aria-label="Timer"
        className="flex flex-col gap-6 border border-divider bg-surface p-6"
      >
        <div className="relative mx-auto flex h-64 w-64 items-center justify-center">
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
              strokeWidth="8"
              className="stroke-divider"
            />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="stroke-accent"
            />
          </svg>
          <span
            role="timer"
            aria-label={`${Math.ceil(remainingSeconds / 60)} minutes remaining`}
            className="tabular-nums text-6xl leading-none text-fg"
          >
            {formatClock(remainingSeconds)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            variant="outline"
            aria-label="-5 minutes"
            className="min-h-[44px] min-w-[44px]"
            onClick={() => shiftMinutes(-5)}
          >
            -5
          </Button>
          <Button variant="accent" onClick={toggleTimer} disabled={remainingSeconds <= 0}>
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button
            variant="outline"
            aria-label="+5 minutes"
            className="min-h-[44px] min-w-[44px]"
            onClick={() => shiftMinutes(5)}
          >
            +5
          </Button>
          <Button variant="outline" onClick={resetTimer}>
            Reset
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <fieldset aria-label="Tag" className="flex flex-wrap gap-2">
            {TAGS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={tag === option}
                onClick={() => setTag(tag === option ? null : option)}
                className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  tag === option ? 'bg-surface-raised text-fg' : 'bg-surface text-muted'
                }`}
              >
                {option}
              </button>
            ))}
          </fieldset>
          {mentions.length > 0 ? (
            <fieldset
              aria-label="Mention a book or movie"
              className="flex flex-wrap gap-2"
            >
              {mentions.map((mention) => {
                const selected =
                  linkedRef?.kind === mention.kind && linkedRef.id === mention.id
                return (
                  <button
                    key={`${mention.kind}-${mention.id}`}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setLinkedRef(selected ? null : mention)}
                    className={`inline-flex min-h-[44px] items-center rounded-full border border-divider px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                      selected ? 'bg-surface-raised text-fg' : 'bg-surface text-muted'
                    }`}
                  >
                    {mention.label}
                  </button>
                )
              })}
            </fieldset>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="tasks-heading" className="flex flex-col gap-4">
        <h2 id="tasks-heading" className="text-xl font-semibold text-fg">
          Tasks
        </h2>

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
          <div className="border border-divider bg-surface p-6">
            <h3 className="text-base font-medium text-fg">No tasks yet</h3>
            <p className="mt-2 text-sm text-muted">Add the first thing for today.</p>
          </div>
        ) : null}

        {state === 'populated' ? (
          <ul className="flex flex-col gap-2">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-stretch border border-divider bg-surface"
              >
                {editingId === task.id ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault()
                      void saveEdit(task)
                    }}
                    className="flex w-full flex-col gap-3 p-3"
                  >
                    <input
                      aria-label="Edit task title"
                      maxLength={300}
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      className="min-h-[44px] w-full border border-divider bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    />
                    <textarea
                      aria-label="Edit task details"
                      value={editDetails}
                      onChange={(event) => setEditDetails(event.target.value)}
                      rows={3}
                      className="min-h-[44px] w-full border border-divider bg-surface-raised p-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit" variant="accent" disabled={!editTitle.trim()}>
                        Save
                      </Button>
                      <Button variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-label={`Hold to complete ${task.title}`}
                      aria-pressed={task.completed}
                      disabled={task.completed}
                      onPointerDown={() => beginHold(task)}
                      onPointerUp={cancelHold}
                      onPointerLeave={cancelHold}
                      onPointerCancel={cancelHold}
                      className="flex min-h-[44px] flex-1 flex-col items-start justify-center gap-1 px-3 py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default"
                    >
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
                      {task.tag || task.linkedRef ? (
                        <span className="text-xs text-muted">
                          {[task.tag, task.linkedRef?.label].filter(Boolean).join(' · ')}
                        </span>
                      ) : null}
                      <span className="text-xs text-muted">
                        {task.completed ? 'Completed' : 'Hold to complete'}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => startEdit(task)}
                      className="min-h-[44px] border-l border-divider px-4 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      Edit
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : null}

        <form onSubmit={(event) => void addTask(event)} className="flex flex-wrap gap-2">
          <input
            aria-label="Add task"
            placeholder="Add a task"
            maxLength={300}
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            className="min-h-[44px] min-w-0 flex-1 border border-divider bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          />
          <Button type="submit" variant="outline" disabled={!newTitle.trim()}>
            Add task
          </Button>
        </form>
      </section>
    </div>
  )
}
