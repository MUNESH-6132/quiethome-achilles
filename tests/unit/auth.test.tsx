import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, useNavigate } from 'react-router'
import { ThemeProvider } from '../../src/app/ThemeContext'
import { LabelStyleProvider } from '../../src/app/LabelStyleContext'
import { AuthProvider, useAuth } from '../../src/app/AuthContext'
import { RequireAuth } from '../../src/app/RequireAuth'
import { isMockMode } from '../../src/shared/supabase/client'

function DemoProbe() {
  const { isDemo, enterDemo, exitDemo } = useAuth()
  return (
    <div>
      <span data-testid="demo-flag">{isDemo ? 'demo' : 'real'}</span>
      <button type="button" onClick={enterDemo}>
        Enter demo
      </button>
      <button type="button" onClick={exitDemo}>
        Exit demo
      </button>
    </div>
  )
}

function renderProbe() {
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <AuthProvider>
          <DemoProbe />
        </AuthProvider>
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

function LoginProbe() {
  const { enterDemo } = useAuth()
  const navigate = useNavigate()

  return (
    <>
      <p>login screen</p>
      <button
        type="button"
        onClick={() => {
          enterDemo()
          navigate('/')
        }}
      >
        Enter demo mode
      </button>
    </>
  )
}

function renderGuarded(initialEntry: string) {
  const memRouter = createMemoryRouter(
    [
      { path: '/login', element: <LoginProbe /> },
      {
        element: <RequireAuth />,
        children: [{ path: '/', element: <p>private home</p> }],
      },
    ],
    { initialEntries: [initialEntry] },
  )
  return render(
    <ThemeProvider>
      <LabelStyleProvider>
        <AuthProvider>
          <RouterProvider router={memRouter} />
        </AuthProvider>
      </LabelStyleProvider>
    </ThemeProvider>,
  )
}

describe('supabase client factory', () => {
  it('reports mock mode when env is absent', () => {
    expect(isMockMode).toBe(true)
  })
})

describe('AuthContext demo session', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts outside demo mode', () => {
    renderProbe()
    expect(screen.getByTestId('demo-flag').textContent).toBe('real')
  })

  it('enterDemo and exitDemo toggle state without touching localStorage', () => {
    renderProbe()
    const before = Object.keys(localStorage).sort()

    fireEvent.click(screen.getByRole('button', { name: 'Enter demo' }))
    expect(screen.getByTestId('demo-flag').textContent).toBe('demo')
    expect(Object.keys(localStorage).sort()).toEqual(before)

    fireEvent.click(screen.getByRole('button', { name: 'Exit demo' }))
    expect(screen.getByTestId('demo-flag').textContent).toBe('real')
    expect(Object.keys(localStorage).sort()).toEqual(before)
  })
})

describe('RequireAuth', () => {
  it('redirects to login without a session, even in mock mode', async () => {
    expect(isMockMode).toBe(true)
    renderGuarded('/')
    expect(await screen.findByText('login screen')).toBeTruthy()
  })

  it('allows the private route after entering demo mode', async () => {
    renderGuarded('/')
    fireEvent.click(await screen.findByRole('button', { name: 'Enter demo mode' }))
    expect(await screen.findByText('private home')).toBeTruthy()
  })
})
