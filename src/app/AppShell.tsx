import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router'
import { useState, useRef, useLayoutEffect } from 'react'
import { BrandMark } from '../shared/ui/BrandMark'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useAuthOptional } from './AuthContext'
import { GreekLexiconModal } from './GreekLexiconModal'
import { WhatsNewModal } from './WhatsNewModal'
import { useLabel } from '../i18n/useLabel'
import { IntroPopup } from './IntroPopup'
import { FirstTimeSetupModal } from './FirstTimeSetupModal'

const primaryNavLinks = [
  { to: '/', label: 'nav.home' as const, end: true },
  { to: '/books', label: 'nav.books' as const },
  { to: '/movies', label: 'nav.screen' as const },
  { to: '/journal', label: 'nav.journal' as const },
  { to: '/todo', label: 'nav.todo' as const },
]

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
  const { labelStyle, lexiconOpen, closeLexicon } = useLabelStyle()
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

  // Sliding indicator for desktop nav
  const navRef = useRef<HTMLElement>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })

  useLayoutEffect(() => {
    if (!navRef.current) return
    const navEl = navRef.current
    const navWidth = navEl.getBoundingClientRect().width
    if (navWidth <= 0) return
    const active = navEl.querySelector<HTMLElement>('[aria-current="page"]')
    if (!active) return
    const navRect = navEl.getBoundingClientRect()
    const linkRect = active.getBoundingClientRect()
    setIndicator({
      left: linkRect.left - navRect.left,
      width: linkRect.width,
    })
  }, [location.pathname, labelStyle])

  const indicatorStyle =
    indicator.width > 0
      ? {
          transform: `translateX(${indicator.left}px) scaleX(${indicator.width})`,
          transformOrigin: 'left',
          transition: 'transform 200ms ease',
        }
      : { display: 'none' }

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
      <header className="hidden md:block border-b border-divider bg-surface">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-3 md:px-8">
        <Link to="/" aria-label={label('app.name')}>
          <BrandMark />
        </Link>
        <div className="relative flex flex-1 flex-col">
          <nav ref={navRef} aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {primaryNavLinks.map(({ to, label: key, end }, i) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `min-h-[44px] inline-flex items-center px-3 text-sm rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    isActive ? 'text-fg font-medium' : 'text-muted hover:text-fg'
                  }`
                }
              >
                <span
                  key={`${labelStyle}-${key}`}
                  className="animate-label-swap"
                  style={{ animationDelay: `${i * 35}ms` }}
                >
                  {label(key)}
                </span>
              </NavLink>
            ))}
          </nav>
          {/* Sliding crimson underline indicator */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-px bg-accent motion-reduce:transition-none"
            style={indicatorStyle}
          />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <ProfileMenu />
        </div>
      </div>
      </header>

      {/* Mobile header */}
      <header className="md:hidden border-b border-divider bg-surface">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 md:px-8">
          <Link to="/" aria-label={label('app.name')}>
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {isDemo && (
        <div className="border-b border-divider bg-surface">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-8">
            <p className="text-xs text-muted">Demo Mode: changes reset on reload</p>
            <Button variant="outline" className="min-h-[44px]" onClick={() => { exitDemo?.(); navigate('/login'); }}>
              Exit Demo
            </Button>
          </div>
        </div>
      )}

      {/* Main content */}
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-24 md:px-8 md:pb-12">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-divider bg-surface"
      >
        <div className="flex items-center">
          {primaryNavLinks.map(({ to, label: key, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex-1 min-h-[44px] flex flex-col items-center justify-center text-xs gap-0.5 relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  isActive ? 'text-fg font-medium' : 'text-muted'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-0 right-0 h-[2px] bg-accent"
                    />
                  )}
                  <span
                    key={`${labelStyle}-${key}`}
                    className="animate-label-swap"
                  >
                    {label(key)}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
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
