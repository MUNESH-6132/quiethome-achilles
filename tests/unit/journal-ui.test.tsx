import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, act, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { JournalPage } from '../../src/features/journal/JournalPage'
import { journalEntrySchema } from '../../src/features/journal/journalRepo'
import type {
  JournalEntry,
  JournalEntryInput,
  JournalRepo,
} from '../../src/features/journal/journalRepo'

function makeEntry(id: string, title: string, body: string): JournalEntry {
  return {
    id,
    title,
    body,
    visibility: 'private',
    daily_question_key: null,
    version: 1,
    updated_at: '2026-12-01T10:00:00.000Z',
  }
}

function makeRepo(entries: JournalEntry[]) {
  let current = [...entries]
  const listEntries = vi.fn(async () => [...current])
  const createEntry = vi.fn(async (input: JournalEntryInput) => {
    const entry = journalEntrySchema.parse({
      id: `entry-${current.length + 1}`,
      ...input,
      version: 1,
      updated_at: '2026-12-02T10:00:00.000Z',
    })
    current = [entry, ...current]
    return entry
  })
  const updateEntry = vi.fn(async (entry: JournalEntry, input: JournalEntryInput) => {
    const updated = journalEntrySchema.parse({
      ...entry,
      ...input,
      version: entry.version + 1,
      updated_at: '2026-12-03T10:00:00.000Z',
    })
    current = current.map((item) => (item.id === entry.id ? updated : item))
    return updated
  })

  const repo: JournalRepo = { listEntries, createEntry, updateEntry }
  return { repo, listEntries, createEntry, updateEntry }
}

function renderJournalPage(repo: JournalRepo) {
  return render(
    <LabelStyleProvider>
      <MemoryRouter>
        <JournalPage repo={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
}

describe('JournalPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('selects an entry from the titles list', async () => {
    const repo = makeRepo([
      makeEntry('entry-one', 'First thought', 'A first reflection.'),
      makeEntry('entry-two', 'Second thought', 'A second reflection.'),
    ])
    renderJournalPage(repo.repo)

    expect(await screen.findByRole('textbox', { name: 'Entry title' })).toHaveValue(
      'First thought',
    )
    fireEvent.click(screen.getByRole('button', { name: /Second thought/ }))

    expect(screen.getByRole('textbox', { name: 'Entry title' })).toHaveValue(
      'Second thought',
    )
    expect(screen.getByRole('textbox', { name: 'Entry body' })).toHaveValue(
      'A second reflection.',
    )
  })

  it('shows the responsive entries toggle and picture prompt', async () => {
    renderJournalPage(makeRepo([makeEntry('entry-one', 'First thought', 'A reflection.')]).repo)

    expect(await screen.findByRole('button', { name: 'Entries (1)' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Entries (1)' }))
    expect(screen.getByRole('button', { name: 'Entries (1)' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    expect(screen.getByText('Photo entries arriving in v1.1')).toBeTruthy()
  })

  it('creates a new entry', async () => {
    const repo = makeRepo([makeEntry('entry-one', 'First thought', 'A reflection.')])
    renderJournalPage(repo.repo)

    await screen.findByRole('textbox', { name: 'Entry title' })
    fireEvent.click(screen.getByRole('button', { name: '+ New entry' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Entry title' })).toHaveValue(
        'Untitled',
      ),
    )
    expect(repo.createEntry).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Untitled', visibility: 'private' }),
    )
  })

  it('debounces autosave and updates the visible status', async () => {
    const repo = makeRepo([makeEntry('entry-one', 'First thought', 'A reflection.')])
    renderJournalPage(repo.repo)
    const body = await screen.findByRole('textbox', { name: 'Entry body' })
    vi.useFakeTimers()
    try {
      fireEvent.change(body, { target: { value: 'A new reflection.' } })

      expect(screen.getByRole('status')).toHaveTextContent('Saving...')
      await act(async () => {
        await vi.advanceTimersByTimeAsync(700)
      })

      expect(screen.getByRole('status')).toHaveTextContent('Saved')
      expect(repo.updateEntry).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'entry-one', version: 1 }),
        expect.objectContaining({ body: expect.stringContaining('A new reflection.') }),
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it('renders three expanding daily question text areas', async () => {
    renderJournalPage(makeRepo([makeEntry('entry-one', 'First thought', 'A reflection.')]).repo)

    expect(await screen.findByText('Three daily questions')).toBeTruthy()
    for (const question of [
      'What deserves your attention today?',
      'What are you grateful for today?',
      'What can you set aside for now?',
    ]) {
      const textarea = screen.getByRole('textbox', { name: question })
      expect(textarea.tagName).toBe('TEXTAREA')
      expect(textarea).toHaveAttribute('placeholder', 'Write a response...')
      expect(textarea.className).toContain('border-b')
      expect(textarea.className).toContain('border-ink/15')
    }
    expect(screen.getByRole('combobox', { name: 'Visibility' })).toBeTruthy()
    expect(screen.getByRole('status')).toHaveTextContent('Saved')

    const firstAnswer = screen.getByRole('textbox', {
      name: 'What deserves your attention today?',
    })
    fireEvent.change(firstAnswer, { target: { value: 'Finishing the schema.' } })
    expect(firstAnswer).toHaveValue('Finishing the schema.')
  })
})
