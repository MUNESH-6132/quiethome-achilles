export const currentVersion = '1.1.0'

export const releaseNotes: Record<string, string[]> = {
  [currentVersion]: [
    'Initial Release',
    'Books & Reading Tracker',
    'Journal & Daily Questions',
    'Focus Timer',
    'Offline PWA Support',
    'Integrated TMDB for real movie posters.',
    'Integrated OpenLibrary for real book covers.',
    'Improved backend sync reliability and offline queue.',
    'Added a 2-step animated onboarding flow.',
    'Fixed the auth race condition crash on login.',
  ],
}
