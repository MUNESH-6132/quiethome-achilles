import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import type { BookRecord, BooksRepo } from '../../src/features/books/booksRepo'
import { BooksPage } from '../../src/features/books/BooksPage'
import { BookDetailModal } from '../../src/features/books/BookDetailModal'
import { AddMediaModal } from '../../src/features/books/AddMediaModal'
import {
  NetworkError,
  RateLimitError,
  searchBooks,
} from '../../src/lib/googleBooks'

vi.mock('../../src/lib/googleBooks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/googleBooks')>()
  return { ...actual, searchBooks: vi.fn() }
})

afterEach(() => {
  vi.useRealTimers()
})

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

    expect(await screen.findByTestId('currently-reading-section')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Reading list' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Read' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move to Read' })).toBeTruthy()
    fireEvent.click(screen.getByLabelText('More actions for Meditations'))
    expect(screen.getByRole('button', { name: 'Reading list' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Start reading' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Re-read' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Move to Read' }).className).toContain(
      'min-h-11',
    )
    expect(screen.getByRole('button', { name: 'Move to Read' }).className).toContain(
      'rounded-full border',
    )
    expect(screen.getByRole('button', { name: 'Start reading' }).className).toContain(
      'min-h-[44px]',
    )
  })

  it('moves a reading book to Read', async () => {
    const repo = makeRepo(books)
    renderBooksPage(repo)
    await screen.findByTestId('currently-reading-section')

    fireEvent.click(screen.getByRole('button', { name: 'Move to Read' }))

    expect(await screen.findByText('Book updated.')).toBeTruthy()
    expect(repo.updateBook).toHaveBeenCalledWith('book-reading', { status: 'finished' })
  })

  it('shows the empty state and opens the add modal from its CTA', async () => {
    renderBooksPage(makeRepo([]))

    expect(await screen.findByText('Add a book to your reading list')).toBeTruthy()
    fireEvent.click(screen.getAllByTestId('add-book-btn')[0]!)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it.each([390, 1440])('keeps the Add book trigger in the DOM at %i px', async (width) => {
    const previousWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
    const view = renderBooksPage(makeRepo(books))

    await screen.findByTestId('currently-reading-section')
    const button = screen.getByTestId('add-book-btn')
    expect(button.getAttribute('aria-label')).toBe('Add book')
    expect(button.textContent).toBe('Add book')

    view.unmount()
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: previousWidth,
    })
  })
})

describe('BookDetailModal', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('autosaves page progress and keeps the page value after reopening', async () => {
    vi.useFakeTimers()
    const onUpdate = vi.fn()

    const view = render(
      <BookDetailModal
        book={books[0]!}
        open
        onClose={() => {}}
        onUpdate={onUpdate}
      />,
    )

    fireEvent.change(screen.getByLabelText('Current page'), {
      target: { value: '23' },
    })
    fireEvent.change(screen.getByLabelText('Total pages'), {
      target: { value: '100' },
    })
    await vi.advanceTimersByTimeAsync(500)

    expect(onUpdate).toHaveBeenCalledWith({ progress: 23 })
    expect(localStorage.getItem('book-pages-book-reading')).toBe(
      JSON.stringify({ page: '23', total: '100' }),
    )

    view.unmount()
    render(
      <BookDetailModal
        book={books[0]!}
        open
        onClose={() => {}}
        onUpdate={onUpdate}
      />,
    )
    expect((screen.getByLabelText('Current page') as HTMLInputElement).value).toBe('23')
  })

  it('shows an inline error when the current page exceeds the total', () => {
    render(
      <BookDetailModal
        book={books[0]!}
        open
        onClose={() => {}}
      />,
    )

    fireEvent.change(screen.getByLabelText('Current page'), {
      target: { value: '101' },
    })
    fireEvent.change(screen.getByLabelText('Total pages'), {
      target: { value: '100' },
    })

    expect(screen.getByRole('alert').textContent).toContain(
      'Current page cannot exceed total pages.',
    )
  })
})

describe('AddMediaModal search errors', () => {
  const searchBooksMock = vi.mocked(searchBooks)

  beforeEach(() => {
    searchBooksMock.mockReset()
  })

  function renderModal() {
    return render(
      <AddMediaModal open onClose={() => {}} userId="user-1" kind="book" />,
    )
  }

  function typeQuery(value: string) {
    fireEvent.change(screen.getByLabelText('Search books'), {
      target: { value },
    })
  }

  it('shows the rate limit message', async () => {
    searchBooksMock.mockRejectedValue(new RateLimitError('Rate limited'))
    renderModal()

    typeQuery('meditations')

    expect(
      await screen.findByText('Wait a few seconds, then try again.'),
    ).toBeTruthy()
  })

  it('shows the network message', async () => {
    searchBooksMock.mockRejectedValue(new NetworkError('Network request failed'))
    renderModal()

    typeQuery('meditations')

    expect(
      await screen.findByText('Network error. Please check your connection.'),
    ).toBeTruthy()
  })

  it('shows the generic message for an unexpected error', async () => {
    searchBooksMock.mockRejectedValue(new Error('boom'))
    renderModal()

    typeQuery('meditations')

    expect(
      await screen.findByText('Search is unavailable right now.'),
    ).toBeTruthy()
  })

  it('does not show an error for an AbortError', async () => {
    searchBooksMock.mockRejectedValue(
      new DOMException('Aborted', 'AbortError'),
    )
    renderModal()

    typeQuery('meditations')

    await waitFor(() => expect(searchBooksMock).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByText('Search is unavailable right now.')).toBeNull()
  })

  it('keeps Manual Entry reachable while an error is shown', async () => {
    searchBooksMock.mockRejectedValue(new NetworkError('Network request failed'))
    renderModal()

    typeQuery('meditations')
    await screen.findByText('Network error. Please check your connection.')

    fireEvent.click(screen.getByRole('tab', { name: 'Manual Entry' }))
    expect(screen.getByLabelText('Title')).toBeTruthy()
  })

  it('disables Try Again for 3 seconds and re-runs the search', async () => {
    vi.useFakeTimers()
    searchBooksMock.mockRejectedValue(new NetworkError('Network request failed'))
    renderModal()

    typeQuery('meditations')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })

    const retry = screen.getByRole('button', { name: 'Try Again' }) as HTMLButtonElement
    expect(searchBooksMock).toHaveBeenCalledTimes(1)

    fireEvent.click(retry)
    expect(searchBooksMock).toHaveBeenCalledTimes(2)
    expect(retry.disabled).toBe(true)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2999)
    })
    expect(retry.disabled).toBe(true)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(retry.disabled).toBe(false)
  })
})
