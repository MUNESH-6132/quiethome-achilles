import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useAuthOptional } from './AuthContext'
import { isPublicPath } from './RequireAuth'
import { GreekLexiconModal } from './GreekLexiconModal'
import { WhatsNewModal } from './WhatsNewModal'
import { useLabel } from '../i18n/useLabel'
import { IntroPopup } from './IntroPopup'
import { FirstTimeSetupModal } from './FirstTimeSetupModal'

const primaryNavLinks = [
  { to: '/', label: 'nav.home' as const, mobileLabel: 'Home', icon: 'home', end: true },
  { to: '/books', label: 'nav.books' as const, mobileLabel: 'Books', icon: 'books' },
  { to: '/movies', label: 'nav.screen' as const, mobileLabel: 'Movies', icon: 'movies' },
  { to: '/journal', label: 'nav.journal' as const, mobileLabel: 'Journal', icon: 'journal' },
  { to: '/todo', label: 'nav.todo' as const, mobileLabel: 'To Do', icon: 'todo' },
]

type NavIcon = (typeof primaryNavLinks)[number]['icon']

function NavigationIcon({ name }: { name: NavIcon }) {
  const paths: Record<NavIcon, ReactNode> = {
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
    books: (
      <>
        <path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v17H5.5A1.5 1.5 0 0 1 4 18.5z" />
        <path d="M4 17h16M8 7h8M8 10h8" />
      </>
    ),
    movies: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v4m5-4v4m5-4v4M7 16h.01M12 16h.01M17 16h.01" />
      </>
    ),
    journal: (
      <>
        <path d="M5 4h14v16H5zM8 8h8M8 12h8" />
        <path d="m8 17 2 2 5-5" />
      </>
    ),
    todo: (
      <>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l3 2M9 2h6M12 5V2" />
      </>
    ),
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
    >
      {paths[name]}
    </svg>
  )
}

function Wordmark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-baseline gap-0 leading-none">
      <span className="text-3xl text-accent-text">{name.slice(0, 1)}</span>
      <span className="text-xl tracking-wider text-fg">{name.slice(1)}</span>
    </span>
  )
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const isDark = theme === 'dark'
  const action = isDark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <span className="group relative inline-flex">
      <Button
        variant="outline"
        className="min-h-[44px] min-w-[44px] px-0"
        aria-label={action}
        title={action}
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
      >
      {isDark ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
      </Button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full mt-2 whitespace-nowrap rounded-card border border-divider bg-surface px-2 py-1 text-xs text-fg opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {action}
      </span>
    </span>
  )
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const auth = useAuthOptional()
  const navigate = useNavigate()
  const label = useLabel()

  async function handleSignOut() {
    try {
      await auth?.signOut()
      navigate('/login')
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Sign out failed.')
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Profile"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-border-strong bg-transparent text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21a7 7 0 0 1 14 0" />
        </svg>
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-2 min-w-40 rounded-card border border-border-strong bg-surface p-1">
          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center rounded px-3 text-sm text-fg hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Settings
          </Link>
          <Link
            to="/whats-new"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center rounded px-3 text-sm text-fg hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            What's New
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              void handleSignOut()
            }}
            className="flex min-h-[44px] w-full items-center rounded px-3 text-left text-sm text-fg hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {label('nav.signout')}
          </button>
          {signOutError && (
            <p role="alert" className="px-3 py-2 text-sm text-accent-text">
              {signOutError}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export function AppShell() {
  const label = useLabel()
  const { lexiconOpen, closeLexicon } = useLabelStyle()
  const auth = useAuthOptional()
  const isDemo = auth?.isDemo ?? false
  const exitDemo = auth?.exitDemo
  const [introOpen, setIntroOpen] = useState(
    () => localStorage.getItem('introSeen') !== '1',
  )
  const [setupOpen, setSetupOpen] = useState(
    () =>
      localStorage.getItem('introSeen') === '1' &&
      localStorage.getItem('setupDone') !== '1',
  )
  const navigate = useNavigate()
  const location = useLocation()
  const publicPage = isPublicPath(location.pathname)
  const appName = label('app.name')

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg font-sans">
      {/* Skip link */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {label('nav.skip')}
      </a>

      {/* Desktop header */}
      <header className="hidden border-b border-divider bg-bg lg:block">
        <div className="mx-auto flex h-16 w-full max-w-[1120px] items-center justify-between gap-8 px-6">
          <Link to="/" aria-label={`${appName} Home`} className="shrink-0">
            <Wordmark name={appName} />
          </Link>
          {!publicPage ? (
            <nav aria-label="Main navigation" className="flex items-center gap-8">
              {primaryNavLinks.map(({ to, label: key, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex min-h-[44px] items-center border-b-2 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    isActive
                      ? 'border-fg text-fg'
                      : 'border-transparent text-muted hover:text-fg'
                  }`
                }
              >
                {label(key)}
              </NavLink>
            ))}
            </nav>
          ) : null}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Mobile header */}
      <header className="border-b border-divider bg-bg lg:hidden">
        <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between px-4">
          <Link to="/" aria-label={`${appName} Home`}>
            <Wordmark name={appName} />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {isDemo && (
        <div className="border-b border-divider bg-surface">
          <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-6">
            <p className="text-xs text-muted">Demo Mode: changes reset on reload</p>
            <Button variant="outline" className="min-h-[44px]" onClick={() => { exitDemo?.(); navigate('/login'); }}>
              Exit Demo
            </Button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main
        id="main"
        className={`mx-auto w-full max-w-[1120px] flex-1 px-4 pt-8 md:px-6 md:pt-12 ${
          publicPage ? 'pb-8 md:pb-12' : 'pb-24 md:pb-12'
        }`}
      >
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      {!publicPage ? (
        <nav
          aria-label="Bottom navigation"
          className="fixed inset-x-0 bottom-0 z-20 grid h-16 grid-cols-5 border-t border-divider bg-surface-raised lg:hidden"
        >
          {primaryNavLinks.map(({ to, label: key, mobileLabel, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex min-h-[44px] flex-col items-center justify-center gap-1 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive ? 'text-fg font-medium' : 'text-muted'
                }`
              }
            >
              <NavigationIcon name={icon} />
              <span>{mobileLabel === 'To Do' ? mobileLabel : label(key)}</span>
            </NavLink>
          ))}
        </nav>
      ) : null}
      <GreekLexiconModal open={lexiconOpen} onClose={closeLexicon} />
      <IntroPopup
        open={introOpen}
        isDemo={isDemo}
        onComplete={() => {
          setIntroOpen(false)
          if (localStorage.getItem('setupDone') !== '1') setSetupOpen(true)
        }}
      />
      <FirstTimeSetupModal
        open={setupOpen}
        isDemo={isDemo}
        onComplete={() => setSetupOpen(false)}
      />
      <WhatsNewModal />
    </div>
  )
}
