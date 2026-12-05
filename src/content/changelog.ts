export type ChangelogItem = {
  kind: 'new' | 'improved' | 'fixed'
  text: string
}

export type ChangelogEntry = {
  version: string
  date: string
  title: string
  items: ChangelogItem[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.0.0',
    date: '2026-12-01',
    title: 'Foundation',
    items: [
      { kind: 'new', text: 'Email and Google sign-in with a 16+ age gate.' },
      { kind: 'new', text: 'Theme and Greek label style switchers.' },
      { kind: 'new', text: 'A changelog and updates page for tracking changes.' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-05',
    title: 'Media Integrations & Sync Reliability',
    items: [
      { kind: 'new', text: 'Integrated TMDB for real movie posters and OpenLibrary for real book covers.' },
      { kind: 'improved', text: 'Improved backend sync reliability and offline queue.' },
      { kind: 'fixed', text: 'Added a 2-step animated onboarding flow and fixed the auth race condition crash on login.' },
    ],
  },
]
