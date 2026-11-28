import { NavLink, Outlet, Link, useLocation } from 'react-router'
import { useState, useRef, useLayoutEffect } from 'react'
import { BrandMark } from '../shared/ui/BrandMark'
import { Button } from '../shared/ui/Button'
import { useTheme } from './ThemeContext'
import { useLabelStyle } from './LabelStyleContext'
import { useLabel } from '../i18n/useLabel'

const release1NavLinks = [
  { to: '/', label: 'nav.home' as const, end: true },
  { to: '/books', label: 'nav.books' as const },
  { to: '/movies', label: 'nav.screen' as const },
  { to: '/journal', label: 'nav.journal' as const },
  { to: '/habits', label: 'nav.habits' as const },
  { to: '/focus', label: 'nav.focus' as const },
  { to: '/letters', label: 'nav.letters' as const },
  { to: '/settings', label: 'nav.settings' as const },
]

const mobileBottomLinks = [
  { to: '/', label: 'nav.home' as const, end: true },
  { to: '/books', label: 'nav.books' as const },
  { to: '/journal', label: 'nav.journal' as const },
  { to: '/habits', label: 'nav.habits' as const },
  { to: '/focus', label: 'nav.focus' as const },
]

const mobileMoreLinks = [
  { to: '/movies', label: 'nav.screen' as const },
  { to: '/letters', label: 'nav.letters' as const },
  { to: '/settings', label: 'nav.settings' as const },
]

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const label = useLabel()
  return (
    <Button
      variant="outline"
      aria-label={theme === 'dark' ? label('theme.light') : label('theme.dark')}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      {theme === 'dark' ? label('theme.light') : label('theme.dark')}
    </Button>
  )
}

function LabelToggle() {
  const { labelStyle, setLabelStyle } = useLabelStyle()
  const label = useLabel()
  return (
    <Button
      variant="outline"
      aria-label={labelStyle === 'plain' ? label('label.greek') : label('label.plain')}
      onClick={() => setLabelStyle(labelStyle === 'plain' ? 'greek' : 'plain')}
    >
      {labelStyle === 'plain' ? label('label.greek') : label('label.plain')}
    </Button>
  )
}

export function AppShell() {
  const label = useLabel()
  const { labelStyle } = useLabelStyle()
  const [moreOpen, setMoreOpen] = useState(false)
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
      <header className="hidden md:flex items-center gap-6 border-b border-border bg-surface px-6 py-3">
        <Link to="/" aria-label={label('app.name')}>
          <BrandMark />
        </Link>
        <div className="relative flex flex-1 flex-col">
          <nav ref={navRef} aria-label="Main navigation" className="flex items-center gap-1">
            {release1NavLinks.map(({ to, label: key, end }, i) => (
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
          <LabelToggle />
        </div>
      </header>

      {/* Mobile header */}
      <header className="md:hidden flex items-center justify-between border-b border-border bg-surface px-4 py-3">
        <Link to="/" aria-label={label('app.name')}>
          <BrandMark />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LabelToggle />
        </div>
      </header>

      {/* Main content */}
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-24 md:px-8 md:pb-12">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-surface"
      >
        <div className="flex items-center">
          {mobileBottomLinks.map(({ to, label: key, end }) => (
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
          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((o) => !o)}
            className="flex-1 min-h-[44px] flex flex-col items-center justify-center text-xs gap-0.5 text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {label('nav.more')}
          </button>
        </div>

        {moreOpen && (
          <div className="border-t border-border bg-surface">
            {mobileMoreLinks.map(({ to, label: key }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] flex items-center px-5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    isActive ? 'text-fg font-medium' : 'text-muted hover:text-fg'
                  }`
                }
              >
                {label(key)}
              </NavLink>
            ))}
          </div>
        )}
      </nav>
    </div>
  )
}
