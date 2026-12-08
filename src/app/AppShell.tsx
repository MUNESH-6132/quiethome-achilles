import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router'
import { Suspense, useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react'
import {
  BookOpen,
  Check,
  CloudOff,
  Film,
  Home as HomeIcon,
  NotebookPen,
  RefreshCw,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react'
import { useLabelStyle } from './LabelStyleContext'
import { useAuthOptional } from './AuthContext'
import { isPublicPath } from './RequireAuth'
import { GreekLexiconModal } from './GreekLexiconModal'
import { WhatsNewModal } from '../features/shell/WhatsNewModal'
import { useLabel } from '../i18n/useLabel'
import { IntroPopup } from './IntroPopup'
import { FirstTimeSetupModal } from './FirstTimeSetupModal'
import { useAuthStore } from '../store/useAuthStore'
import { useUIStore } from '../store/useUIStore'
import { useDataStore } from '../store/useDataStore'
import { useSyncQueue } from '../store/useSyncQueue'
import { currentVersion } from '../data/changelog'

const primaryNavLinks = [
  { to: '/', label: 'nav.home' as const, icon: HomeIcon, end: true },
  { to: '/books', label: 'nav.books' as const, icon: BookOpen },
  { to: '/movies', label: 'nav.screen' as const, icon: Film },
  { to: '/journal', label: 'nav.journal' as const, icon: NotebookPen },
  { to: '/todo', label: 'nav.todo' as const, icon: Timer },
]

function Wordmark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-baseline gap-0 leading-none">
      <span className="font-bebas-neue text-[32px] text-fg">{name.slice(0, 1)}</span>
      <span className="font-bebas-neue text-2xl tracking-wider text-fg">{name.slice(1)}</span>
    </span>
  )
}

function FloatingDock() {
  const label = useLabel()
  const reducedMotion = useReducedMotion() ?? false

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] left-1/2 z-30 w-[90%] max-w-sm -translate-x-1/2 rounded-full border border-border-strong/20 bg-surface px-3 py-2 shadow-lg lg:bottom-auto lg:left-8 lg:top-1/2 lg:w-auto lg:max-w-none lg:-translate-y-1/2 lg:translate-x-0 lg:p-2"
    >
      <ul className="flex items-center justify-between gap-2 sm:gap-3 lg:flex-col lg:justify-start lg:gap-1">
        {primaryNavLinks.map(({ to, label: key, icon: Icon, end }) => {
          const translatedLabel = label(key)
          const displayLabel =
            translatedLabel === 'To Do and Timer' ? 'Timer' : translatedLabel

          return (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                aria-label={translatedLabel}
                className={({ isActive }) =>
                  `relative inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:w-full lg:justify-start lg:px-3 ${
                    isActive ? 'text-fg font-medium' : 'text-muted hover:text-fg'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive ? (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 380, damping: 32 }
                        }
                        className="absolute inset-1 rounded-full bg-fg/10"
                      />
                    ) : null}
                    <Icon aria-hidden="true" className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10 sr-only whitespace-nowrap text-xs lg:not-sr-only">
                      {displayLabel}
                    </span>
                  </>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function SyncIndicator() {
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === 'undefined' || navigator.onLine,
  )
  const syncStatus = useDataStore((state) => state.syncStatus)
  const queueStatus = useSyncQueue((state) => state.queueStatus)
  const queueLength = useSyncQueue((state) => state.queue.length)
  const processQueue = useSyncQueue((state) => state.processQueue)

  useEffect(() => {
    function goOnline() {
      setIsOnline(true)
    }
    function goOffline() {
      setIsOnline(false)
    }
    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  if (!isOnline) {
    return (
      <output
        aria-label="Offline"
        title="Offline"
        className="inline-flex h-11 w-11 items-center justify-center text-muted"
      >
        <CloudOff aria-hidden="true" className="h-4 w-4" />
      </output>
    )
  }

  if (queueStatus === 'error') {
    return (
      <button
        type="button"
        aria-label="Sync failed. Click to retry."
        title="Sync failed. Click to retry."
        onClick={() => void processQueue()}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs text-danger hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <CloudOff aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">Sync failed. Click to retry.</span>
      </button>
    )
  }

  if (syncStatus === 'syncing' || queueLength > 0) {
    return (
      <output
        aria-label="Syncing"
        title="Syncing"
        className="inline-flex h-11 w-11 items-center justify-center text-muted"
      >
        <RefreshCw
          aria-hidden="true"
          className="h-4 w-4 animate-spin motion-reduce:animate-none"
        />
      </output>
    )
  }

  if (syncStatus === 'synced') {
    return (
      <output
        aria-label="Synced"
        title="Synced"
        className="inline-flex h-11 w-11 items-center justify-center text-muted"
      >
        <Check aria-hidden="true" className="h-4 w-4" />
      </output>
    )
  }

  return null
}

function ProfileMenu() {
  const [open, setOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const reducedMotion = useReducedMotion() ?? false
  const auth = useAuthOptional()
  const triggerIntro = useAuthStore((state) => state.triggerIntro)
  const logout = useAuthStore((state) => state.logout)
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const isDemoBannerVisible = useAuthStore((state) => state.isDemoBannerVisible)
  const navigate = useNavigate()
  const label = useLabel()
  const setWhatsNewOpen = useUIStore((state) => state.setWhatsNewOpen)

  async function handleSignOut() {
    if (isDemoMode) {
      logout()
      navigate('/login')
      return
    }

    try {
      await auth?.signOut()
      logout()
      navigate('/login')
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Sign out failed.')
    }
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        {isDemoMode && !isDemoBannerVisible ? (
          <span className="text-[10px] tracking-[0.16em] text-muted">DEMO</span>
        ) : null}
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
      </div>
      <AnimatePresence>
        {open ? (
        <motion.div
          initial={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
          transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
          className="absolute right-0 top-full z-20 mt-2 min-w-40 rounded-xl border border-divider bg-surface p-1"
        >
          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center rounded-lg px-4 py-2 text-sm text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            Settings
          </Link>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              setWhatsNewOpen(true)
            }}
            className="flex min-h-[44px] w-full items-center rounded-lg px-4 py-2 text-left text-sm text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            What&apos;s New
          </button>
          <div className="mt-1 border-t border-divider pt-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                triggerIntro()
              }}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-4 py-2 text-left text-sm text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4 text-muted" />
              <span>Replay Intro</span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setOpen(false)
              void handleSignOut()
            }}
            className="flex min-h-[44px] w-full items-center rounded-lg px-4 py-2 text-left text-sm text-fg hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {label('nav.signout')}
          </button>
          {signOutError && (
            <p role="alert" className="px-3 py-2 text-sm text-accent-text">
              {signOutError}
            </p>
          )}
        </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

export function AppShell() {
  const label = useLabel()
  const { lexiconOpen, closeLexicon } = useLabelStyle()
  const auth = useAuthOptional()
  const logout = useAuthStore((state) => state.logout)
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const isDemoBannerVisible = useAuthStore((state) => state.isDemoBannerVisible)
  const dismissDemoBanner = useAuthStore((state) => state.dismissDemoBanner)
  const isDemo = auth?.isDemo ?? false
  const [introOpen, setIntroOpen] = useState(
    () => localStorage.getItem('introSeen') !== '1',
  )
  const [setupOpen, setSetupOpen] = useState(
    () =>
      localStorage.getItem('introSeen') === '1' &&
      localStorage.getItem('setupDone') !== '1',
  )
  const location = useLocation()
  const publicPage = isPublicPath(location.pathname)
  const appName = label('app.name')
  const setWhatsNewOpen = useUIStore((state) => state.setWhatsNewOpen)

  useEffect(() => {
    if (
      !isDemoMode &&
      localStorage.getItem('achilles_last_seen_version') !== currentVersion
    ) {
      setWhatsNewOpen(true)
    }
  }, [isDemoMode, setWhatsNewOpen])

  useEffect(() => {
    function openWhatsNew() {
      setWhatsNewOpen(true)
    }

    window.addEventListener('achilles:open-whats-new', openWhatsNew)
    return () => window.removeEventListener('achilles:open-whats-new', openWhatsNew)
  }, [setWhatsNewOpen])

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] font-sans text-fg has-[dialog[open]]:[&>nav]:hidden">
      {/* Skip link */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {label('nav.skip')}
      </a>

      {isDemoMode && isDemoBannerVisible ? (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-divider bg-surface-raised px-4 py-2 md:px-6">
          <output className="min-w-0 flex-1 text-sm leading-5 text-fg">
            Demo Mode: Changes are temporary.
          </output>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={logout}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-transparent bg-fg px-4 text-sm font-medium text-bg transition-colors hover:bg-fg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Exit Demo
            </button>
            <button
              type="button"
              aria-label="Dismiss demo mode banner"
              onClick={dismissDemoBanner}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-0 bg-transparent text-muted transition-colors hover:bg-fg/5 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Desktop header */}
      <header className="hidden border-b border-divider bg-bg lg:block">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-8 px-6">
          <Link to="/" aria-label={`${appName} Home`} className="shrink-0">
            <Wordmark name={appName} />
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <SyncIndicator />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Mobile header */}
      <header className="border-b border-divider bg-bg lg:hidden">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
          <Link to="/" aria-label={`${appName} Home`}>
            <Wordmark name={appName} />
          </Link>
          <div className="flex items-center gap-2">
            <SyncIndicator />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main
        id="main"
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-4 md:px-6 md:pt-12 lg:pl-24 lg:pr-8 ${
          publicPage ? 'pb-8 md:pb-12' : 'pb-32 lg:pb-12'
        }`}
      >
        <MotionConfig reducedMotion="user">
          <div key={location.pathname} className="animate-page-enter">
            <Suspense
              fallback={
                <div className="bg-bg p-8 text-center text-muted animate-pulse motion-reduce:animate-none">
                  Loading...
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </MotionConfig>
      </main>

      {!publicPage ? <FloatingDock /> : null}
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
      {!introOpen && !setupOpen && !lexiconOpen ? <WhatsNewModal /> : null}
    </div>
  )
}
