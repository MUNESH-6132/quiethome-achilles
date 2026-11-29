import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider, useLabelStyle } from '../../src/app/LabelStyleContext'
import { AuthProvider } from '../../src/app/AuthContext'
import { OnboardingPage } from '../../src/features/onboarding/OnboardingPage'

function LexiconOpenProbe() {
  const { lexiconOpen } = useLabelStyle()
  return <span data-testid="lexicon-open">{String(lexiconOpen)}</span>
}

function renderOnboarding() {
  const memRouter = createMemoryRouter(
    [
      { path: '/onboarding', element: <OnboardingPage /> },
      { path: '/', element: <p>home screen</p> },
    ],
    { initialEntries: ['/onboarding'] },
  )
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <LexiconOpenProbe />
        <AuthProvider>
          <RouterProvider router={memRouter} />
        </AuthProvider>
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

describe('onboarding flow', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('steps through all three questions', () => {
    renderOnboarding()
    expect(screen.getByText('What deserves your attention today?')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Choose your sanctuary aesthetic')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Select your vocabulary style')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Enter Sanctuary' })).toBeTruthy()
  })

  it('toggles theme and language inside the flow', () => {
    renderOnboarding()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))

    const light = screen.getByRole('radio', { name: 'Light' })
    fireEvent.click(light)
    expect(document.documentElement.dataset.theme).toBe('light')

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    const greek = screen.getByRole('radio', { name: 'Greek' })
    fireEvent.click(greek)
    expect(screen.getByText('Agora')).toBeTruthy()
  })

  it('Enter Sanctuary navigates home', () => {
    renderOnboarding()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter Sanctuary' }))
    expect(screen.getByText('home screen')).toBeTruthy()
  })

  it('clicking Learn the Greek names triggers lexicon open state', () => {
    renderOnboarding()
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByTestId('lexicon-open').textContent).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: 'Learn the Greek names' }))
    expect(screen.getByTestId('lexicon-open').textContent).toBe('true')
  })
})
