import { createBrowserRouter, Navigate, Outlet } from 'react-router'
import { lazy } from 'react'
import { AppShell } from './AppShell'
import { RequireAuth } from './RequireAuth'
import { SectionPage, NotFoundPage } from './SectionPage'
import { Login } from '../pages/Login'
import { SignupPage } from '../features/auth/SignupPage'
import { LegalPage } from '../features/legal/LegalPage'
import { OnboardingPage } from '../features/onboarding/OnboardingPage'
import { UpdatesPage } from '../features/settings/UpdatesPage'
import { useAuthStore } from '../store/useAuthStore'

const HomePage = lazy(() =>
  import('../features/home/HomePage').then(({ HomePage }) => ({ default: HomePage })),
)
const BooksPage = lazy(() =>
  import('../features/books/BooksPage').then(({ BooksPage }) => ({ default: BooksPage })),
)
const ReviewMatchesPage = lazy(() =>
  import('../features/books/ReviewMatchesPage').then(({ ReviewMatchesPage }) => ({
    default: ReviewMatchesPage,
  })),
)
const MoviesPage = lazy(() =>
  import('../features/movies/MoviesPage').then(({ MoviesPage }) => ({ default: MoviesPage })),
)
const JournalPage = lazy(() =>
  import('../features/journal/JournalPage').then(({ JournalPage }) => ({ default: JournalPage })),
)
const TodoTimerPage = lazy(() =>
  import('../features/todo/TodoTimerPage').then(({ TodoTimerPage }) => ({
    default: TodoTimerPage,
  })),
)
const HabitsPage = lazy(() =>
  import('../features/habits/HabitsPage').then(({ HabitsPage }) => ({ default: HabitsPage })),
)
const FocusPage = lazy(() =>
  import('../features/focus/FocusPage').then(({ FocusPage }) => ({ default: FocusPage })),
)
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then(({ SettingsPage }) => ({
    default: SettingsPage,
  })),
)

function PublicRoutes() {
  const user = useAuthStore((state) => state.user)

  if (user) return <Navigate to="/" replace />

  return (
    <div
      data-theme="light"
      className="min-h-[100dvh] bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-fg"
    >
      <Outlet />
    </div>
  )
}

function AppLayoutGate() {
  const user = useAuthStore((state) => state.user)

  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

export const routes = [
  {
    element: <PublicRoutes />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/signup', element: <SignupPage /> },
    ],
  },
  {
    element: <AppLayoutGate />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <HomePage /> },
              { path: 'privacy', element: <LegalPage kind="privacy" /> },
              { path: 'terms', element: <LegalPage kind="terms" /> },
              { path: 'whats-new', element: <UpdatesPage /> },
              { path: 'books', element: <BooksPage /> },
              { path: 'books/review', element: <ReviewMatchesPage /> },
              { path: 'movies', element: <MoviesPage /> },
              { path: 'journal', element: <JournalPage /> },
              { path: 'todo', element: <TodoTimerPage /> },
              { path: 'habits', element: <HabitsPage /> },
              { path: 'focus', element: <FocusPage /> },
              { path: 'letters', element: <SectionPage titleKey="nav.letters" /> },
              { path: 'settings', element: <SettingsPage /> },
              { path: 'onboarding', element: <OnboardingPage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
