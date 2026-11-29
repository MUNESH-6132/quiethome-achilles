import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { AuthCard } from './AuthCard'
import { Button } from '../../shared/ui/Button'
import { useAuth } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'

const inputClass =
  'min-h-[44px] w-full rounded-card border border-divider bg-bg px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

export function LoginPage() {
  const label = useLabel()
  const navigate = useNavigate()
  const { signInWithEmail, signInWithGoogle, enterDemo } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </label>
        {error ? <p className="text-sm text-accent-text">{error}</p> : null}
        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          {label('auth.signin')}
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <span className="h-px flex-1 bg-divider" />
        <span className="text-xs text-muted">or</span>
        <span className="h-px flex-1 bg-divider" />
      </div>

      <div className="flex flex-col gap-3">
        <Button variant="outline" className="w-full" onClick={onGoogle}>
          {label('auth.google')}
        </Button>
        <Button variant="outline" className="w-full" onClick={onDemo}>
          {label('auth.demo')}
        </Button>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        {label('auth.noAccount')}{' '}
        <Link to="/signup" className="underline">
          {label('auth.signup')}
        </Link>
      </p>
    </AuthCard>
  )
}
