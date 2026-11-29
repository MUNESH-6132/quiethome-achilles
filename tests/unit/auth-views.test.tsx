import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { AuthProvider, useAuth } from '../../src/app/AuthContext'
import { LoginPage } from '../../src/features/auth/LoginPage'
import { SignupPage } from '../../src/features/auth/SignupPage'
import { LegalPage } from '../../src/features/legal/LegalPage'

function DemoFlag() {
  const { isDemo } = useAuth()
  return <span data-testid="demo-flag">{isDemo ? 'demo' : 'real'}</span>
}

function renderAt(path: string) {
  const memRouter = createMemoryRouter(
    [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/privacy', element: <LegalPage kind="privacy" /> },
      { path: '/terms', element: <LegalPage kind="terms" /> },
      { path: '/', element: <p>home screen</p> },
    ],
    { initialEntries: [path] },
  )
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <AuthProvider>
          <DemoFlag />
          <RouterProvider router={memRouter} />
        </AuthProvider>
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

describe('signup age gate', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('keeps submit disabled until the age checkbox is checked', () => {
    renderAt('/signup')
    const submit = screen.getByRole('button', { name: 'Sign up' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    fireEvent.click(screen.getByRole('checkbox'))
    expect(submit.disabled).toBe(false)
  })

  it('shows a mismatch error when passwords differ', () => {
    renderAt('/signup')
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.co' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret1' } })
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'secret2' },
    })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByText('Passwords do not match.')).toBeTruthy()
  })
})

describe('login demo entry', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('demo button enters demo mode and navigates home', () => {
    renderAt('/login')
    expect(screen.getByTestId('demo-flag').textContent).toBe('real')
    fireEvent.click(screen.getByRole('button', { name: 'Explore in Demo Mode' }))
    expect(screen.getByTestId('demo-flag').textContent).toBe('demo')
    expect(screen.getByText('home screen')).toBeTruthy()
  })
})

describe('legal pages', () => {
  it('renders the privacy title and body', () => {
    renderAt('/privacy')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Privacy Policy')
    expect(screen.getByText(/private by default/)).toBeTruthy()
  })

  it('renders the terms title and body', () => {
    renderAt('/terms')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Terms of Stewardship')
    expect(screen.getByText(/personal sanctuary/)).toBeTruthy()
  })
})
