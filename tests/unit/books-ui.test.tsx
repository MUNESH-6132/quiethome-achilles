import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import type { BookRecord, BooksRepo } from '../../src/features/books/booksRepo'
import { BooksPage } from '../../src/features/books/BooksPage'
import { BookDetailModal } from '../../src/features/books/BookDetailModal'

const books: BookRecord[] = [
  {
    id: 'book-reading',
    user_id: 'user-1',
    client_id: 'client-reading',
    title: 'Meditations',
    creator: 'Marcus Aurelius',
    year: 180,
    status: 'reading',
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
  {
    id: 'book-want',
    user_id: 'user-1',
    client_id: 'client-want',
    title: 'The Discourses',
    creator: 'Epictetus',
    year: 108,
    status: 'want',
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
  {
    id: 'book-finished',
    user_id: 'user-1',
    client_id: 'client-finished',
    title: 'Letters from a Stoic',
    creator: 'Seneca',
    year: 65,
    status: 'finished',
    source: 'manual',
    match_state: 'none',
    external_id: null,
    cover_id: null,
  },
]

function makeRepo(rows: BookRecord[]): BooksRepo {
  let current = rows.map((book) => ({ ...book }))
  return {
    list: async () => current,
    add: async () => null,
    updateBook: vi.fn(async (id: string, updates: Partial<BookRecord>) => {
      const book = current.find((item) => item.id === id)
      if (!book) return null
      const updated = { ...book, ...updates }
      current = current.map((item) => (item.id === id ? updated : item))
      return updated
    }),
    remove: async () => {},
  }
}

function renderBooksPage(repo: BooksRepo) {
  return render(
    <LabelStyleProvider>
      <MemoryRouter>
        <BooksPage repo={repo} />
      </MemoryRouter>
    </LabelStyleProvider>,
  )
}

describe('BooksPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the three reading sections and their status actions', async () => {
    renderBooksPage(makeRepo(books))

    expect(await screen.findByRole('heading', { name: 'Reading now' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Reading list' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Read' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move to Read' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reading list' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start reading' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Re-read' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move to Read' }).className).toContain(
      'min-h-[44px]',
    )
    expect(screen.getByRole('button', { name: 'Start reading' }).className).toContain(
      'min-h-[44px]',
    )
  })

  it('moves a reading book to Read', async () => {
    const repo = makeRepo(books)
    renderBooksPage(repo)
    await screen.findByRole('heading', { name: 'Reading now' })

    fireEvent.click(screen.getByRole('button', { name: 'Move to Read' }))

    expect(await screen.findByText('Book updated.')).toBeTruthy()
    expect(repo.updateBook).toHaveBeenCalledWith('book-reading', { status: 'finished' })
  })

  it('shows the empty state and opens the add modal from its CTA', async () => {
    renderBooksPage(makeRepo([]))

    expect(await screen.findByText('Start your reading list')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add book' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})

describe('BookDetailModal', () => {
  it('allows updating reading progress', () => {
    const onUpdate = vi.fn()

    render(
      <BookDetailModal
        book={books[0]!}
        open
        onClose={() => {}}
        onUpdate={onUpdate}
      />,
    )

    const slider = screen.getByLabelText('Reading progress') as HTMLInputElement
    fireEvent.change(slider, { target: { value: '60' } })
    expect(screen.getByText('60% read')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Update progress' }))
    expect(onUpdate).toHaveBeenCalledWith({ progress: 60 })
  })
})
