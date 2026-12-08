import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { ComponentProps } from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { WelcomeModal } from '../../src/features/shell/WelcomeModal'
import { useAuthStore } from '../../src/store/useAuthStore'

const { mockUpsertBooks, mockUpsertTitles, mockUpdateUser, reducedMotionMock, capturedDivProps } =
  vi.hoisted(() => ({
    mockUpsertBooks: vi.fn(),
    mockUpsertTitles: vi.fn(),
    mockUpdateUser: vi.fn(),
    reducedMotionMock: vi.fn(() => false),
    capturedDivProps: [] as Array<Record<string, unknown>>,
  }))

vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  const ActualDiv = actual.motion.div
  const WrappedDiv = (props: ComponentProps<typeof ActualDiv>) => {
    capturedDivProps.push(props as Record<string, unknown>)
    return <ActualDiv {...props} />
  }
  return {
    ...actual,
    useReducedMotion: () => reducedMotionMock(),
    motion: new Proxy(actual.motion, {
      get(target, prop, receiver) {
        if (prop === 'div') return WrappedDiv
        return Reflect.get(target, prop, receiver)
      },
    }),
  }
})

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
    reducedMotionMock.mockReturnValue(false)
    capturedDivProps.length = 0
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
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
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
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: /Start with the Classics/i }))

    await waitFor(() => {
      expect(onComplete).toHaveBeenCalledTimes(1)
    })

    expect(errorSpy).toHaveBeenCalledTimes(2)
    expect(localStorage.getItem('achilles_onboarded')).toBe('true')
  })

  it('staggers mount elements when motion is allowed and skips stagger under reduced motion', () => {
    reducedMotionMock.mockReturnValue(false)
    const { rerender } = render(
      <WelcomeModal
        open={true}
        bookCount={0}
        movieCount={0}
        journalCount={0}
        onComplete={vi.fn()}
      />,
    )

    expect(screen.getByText('A PRACTICE OF ATTENTION')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'WELCOME TO ACHILLES' })).toBeInTheDocument()
    expect(
      capturedDivProps.some(
        (p) =>
          p.initial === 'hidden' &&
          p.animate === 'visible' &&
          typeof p.variants === 'object' &&
          p.variants !== null,
      ),
    ).toBe(true)

    capturedDivProps.length = 0
    reducedMotionMock.mockReturnValue(true)
    rerender(
      <WelcomeModal
        open={true}
        bookCount={0}
        movieCount={0}
        journalCount={0}
        onComplete={vi.fn()}
      />,
    )

    expect(
      capturedDivProps.some((p) => p.initial === 'hidden'),
    ).toBe(false)
    expect(screen.getByText('A PRACTICE OF ATTENTION')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'WELCOME TO ACHILLES' })).toBeVisible()
  })

  it('saves the birthday and advances to the curated choice', () => {
    render(
      <WelcomeModal
        open={true}
        bookCount={0}
        movieCount={0}
        journalCount={0}
        onComplete={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Begin' }))
    fireEvent.change(screen.getByLabelText('When were you born?'), {
      target: { value: '1990-05-15' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    expect(localStorage.getItem('achilles_birthday')).toBe('1990-05-15')
    expect(
      screen.getByRole('heading', { name: /how would you like to begin/i }),
    ).toBeInTheDocument()
  })
})
