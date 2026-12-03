import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthCard } from './AuthCard'
import { Button } from '../../shared/ui/Button'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'

const inputClass =
  'h-12 w-full rounded-full border border-border-strong bg-bg px-5 text-sm text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  )
}

export function LoginPage() {
  const label = useLabel()
  const navigate = useNavigate()
  const auth = useAuthOptional()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ageConfirmed || !auth) return
    setError(null)
    setBusy(true)
    try {
      await auth.signInWithEmail(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    if (!ageConfirmed || !auth) return
    setError(null)
    try {
      await auth.signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    }
  }

  function onDemo() {
    if (!auth) return
    auth.enterDemo()
    navigate('/')
  }

  return (
    <AuthCard title={label('auth.signin')} subtitle={label('app.tagline')}>
      <form className="flex flex-col" onSubmit={onSubmit}>
        <div className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm text-muted">
            {label('auth.email')}
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            {label('auth.password')}
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <Button
            type="submit"
            variant="primary"
            className="h-12 w-full rounded-full bg-fg text-bg font-medium"
            disabled={!ageConfirmed || busy}
            aria-busy={busy}
          >
            {busy ? (
              <>
                <Spinner />
                <span className="ms-2">{label('auth.signin')}</span>
              </>
            ) : (
              'Enter Sanctuary'
            )}
          </Button>
          <Button
            variant="outline"
            className="h-12 w-full rounded-full border border-border-strong bg-surface text-fg font-medium"
            onClick={onGoogle}
            disabled={!ageConfirmed}
          >
            {label('auth.google')}
          </Button>
          <Button
            variant="outline"
            className="h-12 w-full rounded-full border border-border-strong bg-surface text-fg font-medium"
            onClick={onDemo}
          >
            {label('auth.demo')}
          </Button>
        </div>
      </form>

      <div className="mt-6 flex flex-col gap-2 border-t border-divider pt-4 text-center text-sm text-muted">
        <label className="flex min-h-[44px] items-center justify-center gap-2">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => setAgeConfirmed(event.target.checked)}
            className="h-4 w-4"
          />
          {label('auth.ageGate')}
        </label>
        <p className="flex min-h-[44px] items-center justify-center">
          <Link to="/signup" className="inline-flex min-h-[44px] items-center px-2 underline">
            {label('auth.signup')}
          </Link>
          <span aria-hidden="true"> · </span>
          <Link to="/privacy" className="inline-flex min-h-[44px] items-center px-2 underline">
            {label('settings.privacy')}
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}
