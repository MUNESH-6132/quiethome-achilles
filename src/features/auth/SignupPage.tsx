import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router'
import { AuthCard } from './AuthCard'
import { Button } from '../../shared/ui/Button'
import { useAuth } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'

const inputClass =
  'min-h-[44px] w-full rounded-card border border-divider bg-bg px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

export function SignupPage() {
  const label = useLabel()
  const { signUpWithEmail } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (password !== confirm) {
      setError(label('auth.passwordsMismatch'))
      return
    }
    setBusy(true)
    try {
      await signUpWithEmail(email, password)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthCard title={label('auth.signup')} subtitle={label('app.tagline')}>
      {sent ? (
        <p className="text-sm text-fg">{label('auth.checkEmail')}</p>
      ) : (
        <form className="flex flex-col gap-3" onSubmit={onSubmit}>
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
              autoComplete="new-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            {label('auth.passwordConfirm')}
            <input
              type="password"
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={ageConfirmed}
              onChange={(event) => setAgeConfirmed(event.target.checked)}
              className="h-4 w-4"
            />
            {label('auth.ageGate')}
          </label>
          {error ? <p className="text-sm text-accent-text">{error}</p> : null}
          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={!ageConfirmed || busy}
          >
            {label('auth.signup')}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        {label('auth.hasAccount')}{' '}
        <Link to="/login" className="underline">
          {label('auth.signin')}
        </Link>
      </p>
    </AuthCard>
  )
}
