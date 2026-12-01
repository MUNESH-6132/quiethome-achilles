import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { playCompletionChime } from '../../src/features/focus/FocusChime'
import { FocusPage } from '../../src/features/focus/FocusPage'
import type {
  FocusRepo,
  FocusSession,
  FocusSessionInput,
} from '../../src/features/focus/focusRepo'

vi.mock('../../src/features/focus/FocusChime', () => ({
  playCompletionChime: vi.fn(() => true),
}))

function makeRepo(initial: FocusSession[] = []) {
  let rows = [...initial]
  const calls: FocusSessionInput[] = []

  const repo: FocusRepo = {
    list: async (limit = 20) => rows.slice(0, limit),
    save: async (input) => {
      calls.push(input)
      const record: FocusSession = {
        id: `session-${calls.length}`,
        user_id: 'user-1',
        duration_seconds: input.duration_seconds,
        actual_duration_seconds: input.actual_duration_seconds,
        completed: input.completed,
        book_id: input.book_id ?? null,
        title_id: input.title_id ?? null,
        notes: input.notes ?? null,
        created_at: '2026-12-01T00:00:00.000Z',
      }
      rows = [record, ...rows]
      return record
    },
  }

  return { repo, calls }
}

async function renderPage(repo: FocusRepo) {
  const result = render(
    <LabelStyleProvider>
      <MemoryRouter>
        <FocusPage repoOverride={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
  await act(async () => {
    await Promise.resolve()
  })
  return result
}

describe('focus UI', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T00:00:00.000Z'))
    vi.mocked(playCompletionChime).mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('ticks down accurately and respects pause and resume', async () => {
    const { repo } = makeRepo()
    await renderPage(repo)

    expect(screen.getByRole('timer').textContent).toBe('25:00')
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByRole('timer').textContent).toBe('24:59')

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    await act(async () => {
      vi.advanceTimersByTime(3000)
    })
    expect(screen.getByRole('timer').textContent).toBe('24:59')

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByRole('timer').textContent).toBe('24:57')
  })

  it('switches presets and custom duration', async () => {
    const { repo } = makeRepo()
    await renderPage(repo)

    fireEvent.click(screen.getByRole('radio', { name: '50m' }))
    expect(screen.getByRole('timer').textContent).toBe('50:00')

    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }))
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '2' } })
    expect(screen.getByRole('timer').textContent).toBe('02:00')
  })

  it('saves a completed session, plays the chime, and adds it to history', async () => {
    const { repo, calls } = makeRepo()
    await renderPage(repo)
    expect(screen.getByText('No sessions yet recorded')).toBeTruthy()

    fireEvent.click(screen.getByRole('radio', { name: 'Custom' }))
    fireEvent.change(screen.getByLabelText('Minutes'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))

    await act(async () => {
      vi.advanceTimersByTime(60_000)
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(playCompletionChime).toHaveBeenCalledTimes(1)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({
      duration_seconds: 60,
      actual_duration_seconds: 60,
      completed: true,
    })
    expect(screen.getByText('Completed')).toBeTruthy()
  })

  it('saves an aborted session on reset', async () => {
    const { repo, calls } = makeRepo()
    await renderPage(repo)

    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
      await Promise.resolve()
    })

    expect(playCompletionChime).not.toHaveBeenCalled()
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({
      duration_seconds: 1500,
      actual_duration_seconds: 2,
      completed: false,
    })
    expect(screen.getByText('Aborted')).toBeTruthy()
  })
})
