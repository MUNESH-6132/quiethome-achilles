import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthCard } from './AuthCard'
import { Button } from '../../shared/ui/Button'
import { useAuth } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'

const inputClass =
  'h-12 w-full rounded-xl border border-divider bg-bg px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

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
  const { signInWithEmail, signInWithGoogle, enterDemo } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ageConfirmed) return
    setError(null)
    setBusy(true)
    try {
      await signInWithEmail(email, password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    } finally {
      setBusy(false)
    }
  }

  async function onGoogle() {
    if (!ageConfirmed) return
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    }
  }

  function onDemo() {
    enterDemo()
    navigate('/')
  }

  return (
    <AuthCard title={label('auth.signin')} subtitle={label('app.tagline')}>
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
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
        <Button
          type="submit"
          variant="primary"
          className="w-full"
          disabled={!ageConfirmed || busy}
          aria-busy={busy}
        >
          {busy ? (
            <>
              <Spinner />
              <span className="ms-2">{label('auth.signin')}</span>
            </>
          ) : (
            label('auth.signin')
          )}
        </Button>
        <Button variant="outline" className="w-full" onClick={onGoogle} disabled={!ageConfirmed}>
          {label('auth.google')}
        </Button>
        <Button variant="outline" className="w-full" onClick={onDemo}>
          {label('auth.demo')}
        </Button>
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
        <p>
          <Link to="/signup" className="underline">
            {label('auth.signup')}
          </Link>
          <span aria-hidden="true"> · </span>
          <Link to="/privacy" className="underline">
            {label('settings.privacy')}
          </Link>
        </p>
      </div>
    </AuthCard>
  )
}
