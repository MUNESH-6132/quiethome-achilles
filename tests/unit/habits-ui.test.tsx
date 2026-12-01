import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import type {
  HabitConfig,
  HabitLogRecord,
  HabitRecord,
  HabitsRepo,
} from '../../src/features/habits/habitsRepo'
import { computeStreak, todayKey } from '../../src/features/habits/habitsRepo'
import { HoldButton } from '../../src/features/habits/HoldButton'
import { HabitsPage } from '../../src/features/habits/HabitsPage'

function config(overrides: Partial<HabitConfig> = {}): HabitConfig {
  return {
    days: [],
    items: [],
    progress: {},
    checked: {},
    ...overrides,
  }
}

const habits: HabitRecord[] = [
  {
    id: 'habit-boolean',
    user_id: 'user-1',
    name: 'Morning Reading',
    type: 'boolean',
    target_value: null,
    unit: null,
    config: config(),
    quit_started_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'habit-counted',
    user_id: 'user-1',
    name: 'Push-ups',
    type: 'counted',
    target_value: 5,
    unit: 'reps',
    config: config(),
    quit_started_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'habit-timed',
    user_id: 'user-1',
    name: 'Meditation',
    type: 'timed',
    target_value: 10,
    unit: 'min',
    config: config(),
    quit_started_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'habit-frequency',
    user_id: 'user-1',
    name: 'Running',
    type: 'frequency',
    target_value: 1,
    unit: 'session',
    config: config({ days: [1, 3, 5] }),
    quit_started_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'habit-quit',
    user_id: 'user-1',
    name: 'No Sugar',
    type: 'quit',
    target_value: null,
    unit: null,
    config: config(),
    quit_started_at: '2026-11-20T00:00:00.000Z',
    created_at: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'habit-checklist',
    user_id: 'user-1',
    name: 'Evening Ritual',
    type: 'checklist',
    target_value: null,
    unit: null,
    config: config({
      items: [
        { id: 'reflect', label: 'Reflect on the day' },
        { id: 'read', label: 'Read one page' },
      ],
    }),
    quit_started_at: null,
    created_at: '2026-11-01T00:00:00.000Z',
  },
]

function log(habitId: string, date: string, completed = true): HabitLogRecord {
  return {
    id: `${habitId}-${date}`,
    user_id: 'user-1',
    habit_id: habitId,
    date,
    completed,
    created_at: '2026-11-01T00:00:00.000Z',
  }
}

function makeRepo(rows: HabitRecord[], initialLogs: HabitLogRecord[] = []) {
  let currentHabits = [...rows]
  let currentLogs = [...initialLogs]

  const repo: HabitsRepo = {
    list: async () => currentHabits,
    logs: async () => currentLogs,
    create: async (input) => {
      const record: HabitRecord = {
        id: 'created-habit',
        user_id: 'user-1',
        name: input.name,
        type: input.type,
        target_value: input.target_value ?? null,
        unit: input.unit ?? null,
        config: config(input.config),
        quit_started_at: input.quit_started_at ?? null,
        created_at: '2026-12-01T00:00:00.000Z',
      }
      currentHabits = [record, ...currentHabits]
      return record
    },
    setLog: async (habitId, date, completed) => {
      const existing = currentLogs.find(
        (row) => row.habit_id === habitId && row.date === date,
      )
      const record: HabitLogRecord = {
        id: existing?.id ?? `${habitId}-${date}`,
        user_id: 'user-1',
        habit_id: habitId,
        date,
        completed,
        created_at: existing?.created_at ?? '2026-12-01T00:00:00.000Z',
      }
      currentLogs = existing
        ? currentLogs.map((row) => (row === existing ? record : row))
        : [...currentLogs, record]
      return record
    },
    saveConfig: async (habitId, nextConfig) => {
      currentHabits = currentHabits.map((habit) =>
        habit.id === habitId ? { ...habit, config: nextConfig } : habit,
      )
      return currentHabits.find((habit) => habit.id === habitId) ?? null
    },
  }

  return { repo }
}

function renderPage(repo: HabitsRepo) {
  return render(
    <LabelStyleProvider>
      <MemoryRouter>
        <HabitsPage repo={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
}

describe('HabitsPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders all six disciplines, metrics, and the twelve week heatmap', async () => {
    renderPage(makeRepo(habits).repo)

    expect(await screen.findByText('Morning Reading')).toBeTruthy()
    expect(screen.getByText('Push-ups')).toBeTruthy()
    expect(screen.getByText('Meditation')).toBeTruthy()
    expect(screen.getByText('Running')).toBeTruthy()
    expect(screen.getByText('No Sugar')).toBeTruthy()
    expect(screen.getByText('Evening Ritual')).toBeTruthy()
    expect(screen.getByText('Ritual Disciplines')).toBeTruthy()
    expect(screen.getByText('Twelve Weeks')).toBeTruthy()
    expect(screen.getByText('Active')).toBeTruthy()
    expect(screen.getByText('Today completed')).toBeTruthy()
    expect(screen.getByText('Best streak')).toBeTruthy()
    expect(
      screen.getByRole('button', { name: '+ Create Discipline' }),
    ).toBeTruthy()
  })

  it('increments a counted discipline with the stepper', async () => {
    renderPage(makeRepo(habits).repo)
    await screen.findByText('Push-ups')

    fireEvent.click(screen.getByRole('button', { name: 'Increase Push-ups' }))
    expect(await screen.findByText('1 of 5 reps')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Increase Push-ups' }))
    expect(await screen.findByText('2 of 5 reps')).toBeTruthy()
  })
})

describe('HoldButton', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal(
      'requestAnimationFrame',
      (callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(Date.now()), 16),
    )
    vi.stubGlobal('cancelAnimationFrame', (handle: number) =>
      window.clearTimeout(handle),
    )
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('fires onComplete after an 800ms hold, not before', () => {
    const onComplete = vi.fn()

    render(<HoldButton onComplete={onComplete}>Hold to confirm</HoldButton>)

    const button = screen.getByRole('button', { name: /Hold to confirm/ })
    fireEvent.pointerDown(button, {
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    })

    act(() => {
      vi.advanceTimersByTime(700)
    })
    expect(onComplete).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(120)
    })
    expect(onComplete).toHaveBeenCalledTimes(1)
  })

  it('cancels the hold when the pointer is released early', () => {
    const onComplete = vi.fn()

    render(<HoldButton onComplete={onComplete}>Hold to confirm</HoldButton>)

    const button = screen.getByRole('button', { name: /Hold to confirm/ })
    fireEvent.pointerDown(button, {
      button: 0,
      pointerId: 1,
      clientX: 0,
      clientY: 0,
    })
    fireEvent.pointerUp(button)

    act(() => {
      vi.advanceTimersByTime(900)
    })
    expect(onComplete).not.toHaveBeenCalled()
  })
})

describe('computeStreak', () => {
  it('counts consecutive completed days in the user timezone', () => {
    const now = new Date('2026-12-01T12:00:00.000Z')
    const logs = [
      log('habit-boolean', '2026-11-29'),
      log('habit-boolean', '2026-11-30'),
      log('habit-boolean', '2026-12-01'),
    ]

    expect(todayKey('UTC', now)).toBe('2026-12-01')
    expect(computeStreak(logs, 'UTC', { now })).toBe(3)
  })

  it('stops at a missing day', () => {
    const now = new Date('2026-12-01T12:00:00.000Z')
    const logs = [
      log('habit-boolean', '2026-11-29'),
      log('habit-boolean', '2026-12-01'),
    ]

    expect(computeStreak(logs, 'UTC', { now })).toBe(1)
  })
})
