import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { getSupabaseClient } from '../shared/supabase/client'
import { useLabel } from '../i18n/useLabel'
import { useAuthStore } from '../store/useAuthStore'

const inputClass =
  'h-11 min-h-[44px] w-full rounded-xl border border-transparent bg-ink/5 px-4 text-base text-ink placeholder:text-ink/40 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ink/20'

export function SignupPage() {
  const label = useLabel()
  const navigate = useNavigate()
  const login = useAuthStore((state) => state.login)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (password !== confirm) {
      setError(label('auth.passwordsMismatch'))
      return
    }
    setBusy(true)
    try {
      const supabase = getSupabaseClient()
      if (!supabase) throw new Error('Supabase is not configured.')
      const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
      if (signUpError) throw signUpError
      if (data.session) {
        login(email)
        navigate('/', { replace: true })
        return
      }
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    } finally {
      setBusy(false)
    }
  }

  async function handleResend() {
    setError(null)
    setNotice(null)
    try {
      const supabase = getSupabaseClient()
      if (!supabase) throw new Error('Supabase is not configured.')
      const { error: resendError } = await supabase.auth.resend({ type: 'signup', email })
      if (resendError) throw resendError
      setNotice('Confirmation email resent.')
    } catch (err) {
      setError(err instanceof Error ? err.message : label('state.error'))
    }
  }

  return (
    <main
      data-theme="light"
      className="flex min-h-screen items-center justify-center bg-bg px-5 py-12 text-fg"
    >
      <section className="w-full max-w-md rounded-2xl border border-border-strong bg-surface p-7 sm:p-10">
        <span className="font-bebas text-5xl leading-none text-ink">A</span>
        <p className="mb-8 mt-6 text-base uppercase tracking-[0.24em] text-fg/75">
          A PRACTICE OF ATTENTION
        </p>
        <h1
          className="mb-8 text-5xl leading-none"
          style={{ fontFamily: '"Bebas Neue", sans-serif' }}
        >
          SIGN UP
        </h1>

        {sent ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-fg">{label('auth.checkEmail')}</p>
            <button
              type="button"
              onClick={handleResend}
              className="inline-flex min-h-[44px] items-center justify-start text-sm font-medium text-fg/75 underline hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Didn&apos;t receive it? Resend
            </button>
            {notice ? <p className="text-sm text-fg/75">{notice}</p> : null}
            {error ? <p className="text-sm text-accent-text">{error}</p> : null}
          </div>
        ) : (
          <form className="flex flex-col gap-4" onSubmit={handleSignup}>
            <label className="flex flex-col gap-2 text-base text-fg">
              {label('auth.email')}
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-base text-fg">
              {label('auth.password')}
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-2 text-base text-fg">
              {label('auth.passwordConfirm')}
              <input
                type="password"
                name="confirm-password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex min-h-[44px] items-center gap-2 text-base text-fg">
              <input
                type="checkbox"
                checked={ageConfirmed}
                onChange={(event) => setAgeConfirmed(event.target.checked)}
                className="h-4 w-4"
              />
              {label('auth.ageGate')}
            </label>
            {error ? <p className="text-sm text-accent-text">{error}</p> : null}
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={!ageConfirmed || busy}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-fg bg-fg px-5 text-base font-medium tracking-wide text-surface transition-all duration-200 hover:bg-fg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-50"
            >
              {label('auth.signup')}
            </motion.button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          {label('auth.hasAccount')}{' '}
          <Link
            to="/login"
            className="inline-flex min-h-11 items-center justify-center px-2 text-sm font-medium text-fg/75 underline hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {label('auth.signin')}
          </Link>
        </p>
      </section>
    </main>
  )
}
