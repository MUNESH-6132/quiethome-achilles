import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { TodoTimerPage } from '../../src/features/todo/TodoTimerPage'
import type {
  TodoRepo,
  TodoTask,
  TodoTaskInput,
  TodoTaskUpdate,
} from '../../src/features/todo/todoRepo'

function makeTask(id: string, title: string, details = ''): TodoTask {
  return {
    id,
    title,
    details,
    completed: false,
    tag: null,
    linkedRef: null,
  }
}

function makeRepo(initial: TodoTask[] = []) {
  let rows = [...initial]

  const listTasks = vi.fn(async () => [...rows])
  const listMentions = vi.fn(async () => [
    { kind: 'book' as const, id: 'book-1', label: 'Meditations' },
    { kind: 'title' as const, id: 'title-1', label: 'The Seventh Seal' },
  ])
  const addTask = vi.fn(async (input: TodoTaskInput) => {
    const task: TodoTask = {
      id: `task-${rows.length + 1}`,
      title: input.title,
      details: input.details ?? '',
      completed: false,
      tag: input.tag ?? null,
      linkedRef: input.linkedRef ?? null,
    }
    rows = [task, ...rows]
    return task
  })
  const updateTask = vi.fn(async (id: string, input: TodoTaskUpdate) => {
    const current = rows.find((task) => task.id === id)
    if (!current) throw new Error('Task was not found.')
    const updated: TodoTask = {
      ...current,
      title: typeof input.title === 'string' ? input.title : current.title,
      details: typeof input.details === 'string' ? input.details : current.details,
      tag: input.tag === undefined ? current.tag : input.tag,
      linkedRef:
        input.linkedRef === undefined ? current.linkedRef : input.linkedRef,
    }
    rows = rows.map((task) => (task.id === id ? updated : task))
    return updated
  })
  const completeTask = vi.fn(async (id: string) => {
    const current = rows.find((task) => task.id === id)
    if (!current) throw new Error('Task was not found.')
    const updated: TodoTask = { ...current, completed: true }
    rows = rows.map((task) => (task.id === id ? updated : task))
    return updated
  })
  const logTimerSession = vi.fn(async () => undefined)

  const repo: TodoRepo = {
    listTasks,
    addTask,
    updateTask,
    completeTask,
    listMentions,
    logTimerSession,
  }

  return {
    repo,
    listTasks,
    listMentions,
    addTask,
    updateTask,
    completeTask,
    logTimerSession,
  }
}

async function flush() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function renderPage(repo: TodoRepo) {
  render(
    <LabelStyleProvider>
      <MemoryRouter>
        <TodoTimerPage repo={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
  await flush()
}

describe('todo timer UI', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T00:00:00.000Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('applies the focus and break presets', async () => {
    const { repo } = makeRepo([makeTask('task-1', 'Read ten pages')])
    await renderPage(repo)

    expect(screen.getByRole('timer').textContent).toBe('25:00')
    fireEvent.click(screen.getByRole('button', { name: '5m Break' }))
    expect(screen.getByRole('timer').textContent).toBe('05:00')
    fireEvent.click(screen.getByRole('button', { name: '25m Focus' }))
    expect(screen.getByRole('timer').textContent).toBe('25:00')
  })

  it('shifts the timer by five minutes', async () => {
    const { repo } = makeRepo([makeTask('task-1', 'Read ten pages')])
    await renderPage(repo)

    fireEvent.click(screen.getByRole('button', { name: '+5 minutes' }))
    expect(screen.getByRole('timer').textContent).toBe('30:00')
    fireEvent.click(screen.getByRole('button', { name: '-5 minutes' }))
    expect(screen.getByRole('timer').textContent).toBe('25:00')
  })

  it('selects a tag and a book or movie mention', async () => {
    const { repo } = makeRepo([makeTask('task-1', 'Read ten pages')])
    await renderPage(repo)

    fireEvent.click(screen.getByRole('button', { name: 'Study' }))
    expect(screen.getByRole('button', { name: 'Study' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Meditations' }))
    expect(screen.getByRole('button', { name: 'Meditations' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Meditations' })).toHaveTextContent(
      '@Meditations',
    )
    expect(screen.getByRole('button', { name: 'The Seventh Seal' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('completes a task after holding the row for 800ms', async () => {
    const { repo, completeTask } = makeRepo([makeTask('task-1', 'Read ten pages')])
    await renderPage(repo)

    const row = screen.getByRole('button', { name: 'Hold to complete Read ten pages' })
    fireEvent.pointerDown(row, { button: 0, pointerId: 1 })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(799)
    })
    expect(completeTask).not.toHaveBeenCalled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(completeTask).toHaveBeenCalledWith('task-1')
    expect(screen.getByText('Completed')).toBeTruthy()
  })

  it('completes a task with its leading circle control', async () => {
    const { repo, completeTask } = makeRepo([makeTask('task-1', 'Read ten pages')])
    await renderPage(repo)

    fireEvent.click(screen.getByRole('button', { name: 'Complete Read ten pages' }))

    expect(completeTask).toHaveBeenCalledWith('task-1')
    expect(screen.getByRole('button', { name: 'Read ten pages completed' })).toBeDisabled()
  })

  it('edits a task title and details', async () => {
    const { repo, updateTask } = makeRepo([
      makeTask('task-1', 'Read ten pages', 'A chapter before bed.'),
    ])
    await renderPage(repo)

    fireEvent.click(screen.getByRole('button', { name: 'Edit Read ten pages' }))
    fireEvent.change(screen.getByLabelText('Edit task title'), {
      target: { value: 'Read twenty pages' },
    })
    fireEvent.change(screen.getByLabelText('Edit task details'), {
      target: { value: 'Two chapters before bed.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await flush()

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(updateTask).toHaveBeenCalledWith('task-1', {
      title: 'Read twenty pages',
      details: 'Two chapters before bed.',
    })
    expect(screen.getByText('Read twenty pages')).toBeTruthy()
    expect(screen.getByText('Two chapters before bed.')).toBeTruthy()
  })
})
