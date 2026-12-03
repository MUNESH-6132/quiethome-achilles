import { createBrowserRouter } from 'react-router'
import { AppShell } from './AppShell'
import { RequireAuth } from './RequireAuth'
import { SectionPage, NotFoundPage } from './SectionPage'
import { LoginPage } from '../features/auth/LoginPage'
import { SignupPage } from '../features/auth/SignupPage'
import { LegalPage } from '../features/legal/LegalPage'
import { OnboardingPage } from '../features/onboarding/OnboardingPage'
import { UpdatesPage } from '../features/settings/UpdatesPage'
import { BooksPage } from '../features/books/BooksPage'
import { ReviewMatchesPage } from '../features/books/ReviewMatchesPage'
import { MoviesPage } from '../features/movies/MoviesPage'
import { HabitsPage } from '../features/habits/HabitsPage'
import { FocusPage } from '../features/focus/FocusPage'
import { JournalPage } from '../features/journal/JournalPage'
import { TodoTimerPage } from '../features/todo/TodoTimerPage'
import { HomePage } from '../features/home/HomePage'
import { SettingsPage } from '../features/settings/SettingsPage'

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { path: 'login', element: <LoginPage /> },
      { path: 'signup', element: <SignupPage /> },
      { path: 'privacy', element: <LegalPage kind="privacy" /> },
      { path: 'terms', element: <LegalPage kind="terms" /> },
      { path: 'whats-new', element: <UpdatesPage /> },
      {
        element: <RequireAuth />,
        children: [
          { index: true, element: <HomePage /> },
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
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
