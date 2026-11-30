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
  return {
    list: async () => rows,
    add: async () => null,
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

  it('renders the three reading shelves', async () => {
    renderBooksPage(makeRepo(books))

    expect(await screen.findByRole('heading', { name: 'Currently Reading' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Want to Read' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Finished' })).toBeTruthy()
  })

  it('switches shelves when a filter pill is selected', async () => {
    renderBooksPage(makeRepo(books))
    await screen.findByRole('heading', { name: 'Currently Reading' })

    fireEvent.click(screen.getByRole('radio', { name: 'Reading' }))
    expect(screen.getByRole('heading', { name: 'Currently Reading' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Want to Read' })).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: 'Finished' }))
    expect(screen.getByRole('heading', { name: 'Finished' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Currently Reading' })).toBeNull()
  })

  it('shows the empty state and opens the add modal from its CTA', async () => {
    renderBooksPage(makeRepo([]))

    expect(await screen.findByText('Your Archival Codex is Vacant')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add a book' }))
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
