import { createBrowserRouter } from 'react-router'
import { AppShell } from './AppShell'
import { RequireAuth } from './RequireAuth'
import { SectionPage, SettingsPage, NotFoundPage } from './SectionPage'

export const routes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { path: 'login', element: <SectionPage titleKey="auth.signin" /> },
      { path: 'signup', element: <SectionPage titleKey="auth.signup" /> },
      { path: 'privacy', element: <SectionPage titleKey="settings.privacy" /> },
      { path: 'terms', element: <SectionPage titleKey="settings.about" /> },
      {
        element: <RequireAuth />,
        children: [
          { index: true, element: <SectionPage titleKey="nav.home" /> },
          { path: 'books', element: <SectionPage titleKey="nav.books" /> },
          { path: 'movies', element: <SectionPage titleKey="nav.screen" /> },
          { path: 'journal', element: <SectionPage titleKey="nav.journal" /> },
          { path: 'habits', element: <SectionPage titleKey="nav.habits" /> },
          { path: 'focus', element: <SectionPage titleKey="nav.focus" /> },
          { path: 'letters', element: <SectionPage titleKey="nav.letters" /> },
          { path: 'settings', element: <SettingsPage /> },
          { path: 'onboarding', element: <SectionPage titleKey="onboarding.welcome" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
