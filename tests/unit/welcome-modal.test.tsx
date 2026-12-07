import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WelcomeModal } from '../../src/features/shell/WelcomeModal'
import { useAuthStore } from '../../src/store/useAuthStore'

const mockUpsertBooks = vi.fn()
const mockUpsertTitles = vi.fn()
const mockUpdateUser = vi.fn()

vi.mock('../../src/app/AuthContext', () => ({
  useAuthOptional: () => ({
    user: { id: 'user-123' },
  }),
}))

vi.mock('../../src/shared/supabase/client', () => ({
  getSupabaseClient: () => ({
    from: (table: string) => ({
      upsert: table === 'books' ? mockUpsertBooks : mockUpsertTitles,
    }),
    auth: {
      updateUser: mockUpdateUser,
    },
  }),
}))

describe('WelcomeModal seedDemoData', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.setState({ isDemoMode: false })
    mockUpsertBooks.mockReset().mockResolvedValue({ error: null })
    mockUpsertTitles.mockReset().mockResolvedValue({ error: null })
    mockUpdateUser.mockReset().mockResolvedValue({ data: {}, error: null })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('makes zero fetch calls when seeding classics', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const onComplete = vi.fn()

    render(
      <WelcomeModal
        open={true}
        bookCount={0}
        movieCount={0}
        journalCount={0}
        onComplete={onComplete}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    fireEvent.click(screen.getByRole('button', { name: /Start with the Classics/i }))

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1)
    })

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(mockUpsertBooks).toHaveBeenCalledTimes(1)
    expect(mockUpsertTitles).toHaveBeenCalledTimes(1)
    expect(mockUpsertBooks.mock.calls[0]?.[0]).not.toHaveProperty('cover_url')
    expect(mockUpsertBooks.mock.calls[0]?.[0]).not.toHaveProperty('cover_id')
    expect(mockUpsertTitles.mock.calls[0]?.[0]).not.toHaveProperty('poster_url')
    expect(mockUpsertTitles.mock.calls[0]?.[0]).not.toHaveProperty('cover_id')
    expect(mockUpsertBooks.mock.calls[0]?.[0]).toMatchObject({
      progress_pct: 0,
    })
  })

  it('does not throw or block onboarding when upsert fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockUpsertBooks.mockResolvedValue({ error: { message: 'books upsert failed' } })
    mockUpsertTitles.mockRejectedValue(new Error('titles upsert crashed'))
    const onComplete = vi.fn()

    render(
      <WelcomeModal
        open={true}
        bookCount={0}
        movieCount={0}
        journalCount={0}
        onComplete={onComplete}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    fireEvent.click(screen.getByRole('button', { name: /Start with the Classics/i }))

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1)
    })

    expect(errorSpy).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem('achilles_onboarded')).toBe('true')
  })
})
