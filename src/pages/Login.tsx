import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { useAuthOptional } from '../app/AuthContext'
import { useAuthStore } from '../store/useAuthStore'

export function Login() {
  const login = useAuthStore((state) => state.login)
  const loginDemo = useAuthStore((state) => state.loginDemo)
  const auth = useAuthOptional()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    login(email)
    auth?.enterDemo()
    navigate('/')
  }

  return (
    <main
      data-theme="light"
      className="flex min-h-screen items-center justify-center bg-bg px-5 py-12 text-fg"
    >
      <section className="w-full max-w-md rounded-2xl border border-border-strong bg-surface p-7 sm:p-10">
        <p className="mb-8 mt-6 text-base uppercase tracking-[0.24em] text-fg/75">
          A PRACTICE OF ATTENTION
        </p>
        <h1 className="mb-8 text-5xl leading-none font-bebas">
          SIGN IN
        </h1>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-2 text-base text-fg">
            Email
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 min-h-[44px] w-full rounded-xl border border-transparent bg-ink/5 px-4 text-base text-ink placeholder:text-ink/40 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ink/20"
            />
          </label>
          <label className="flex flex-col gap-2 text-base text-fg">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              className="h-11 min-h-[44px] w-full rounded-xl border border-transparent bg-ink/5 px-4 text-base text-ink placeholder:text-ink/40 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-ink/20"
            />
          </label>
          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-fg bg-fg px-5 text-base font-medium tracking-wide text-surface transition-all duration-200 hover:bg-fg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Sign In
          </motion.button>
        </form>
        <Link
          to="/signup"
          className="mt-4 inline-flex min-h-[44px] items-center justify-center text-center text-base font-medium text-fg/75 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          New here? Create an account
        </Link>
        <div className="mt-4 border-t border-divider pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              loginDemo()
              auth?.enterDemo()
              navigate('/')
            }}
            className="inline-flex min-h-[44px] items-center justify-center px-3 text-base font-medium text-fg/75 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Explore in Demo Mode
          </button>
        </div>
      </section>
    </main>
  )
}
