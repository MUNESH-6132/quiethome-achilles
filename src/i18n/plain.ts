import { APP_NAME } from '../shared/config'

export const plain = {
  'app.name': APP_NAME,
  'nav.home': 'Home',
  'nav.books': 'Books',
  'nav.screen': 'Movies and Shows',
  'nav.journal': 'Journal',
  'nav.habits': 'Habits',
  'nav.focus': 'Focus',
  'nav.letters': 'Letters',
  'nav.friends': 'Friends',
  'nav.timeline': 'Timeline',
  'nav.settings': 'Settings',
} as const

export type LabelKey = keyof typeof plain
export type Labels = Record<LabelKey, string>