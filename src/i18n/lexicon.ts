export type LexiconKey =
  | 'home'
  | 'books'
  | 'screen'
  | 'journal'
  | 'habits'
  | 'focus'
  | 'letters'
  | 'friends'
  | 'timeline'
  | 'settings'

export interface LexiconEntry {
  readonly key: LexiconKey
  readonly number: string
  readonly greek: string
  readonly plain: string
  readonly meaning: string
  readonly inApp: string
  readonly actions: readonly string[]
  readonly released: boolean
}

export const LEXICON: readonly LexiconEntry[] = [
  {
    key: 'home',
    number: '01',
    greek: 'Agora',
    plain: 'Home',
    meaning: 'The open square at the heart of a Greek city, where people met, traded and talked.',
    inApp: 'Your starting point. What you are reading, watching, writing and building gathers here.',
    actions: [
      'Pick up where you left off',
      'See today\'s habits and questions',
      'Open your latest entries',
    ],
    released: false,
  },
  {
    key: 'books',
    number: '02',
    greek: 'Bibliotheke',
    plain: 'Books',
    meaning: 'From biblion, a book, and theke, a place to keep things. A store of books.',
    inApp: 'Your shelves. Every book you want, are reading or have finished lives here.',
    actions: [
      'Add books one by one or in bulk',
      'Move them between Want, Reading and Read',
      'Track progress and pin favorites',
    ],
    released: false,
  },
  {
    key: 'screen',
    number: '03',
    greek: 'Theatron',
    plain: 'Movies and Series',
    meaning: 'From theaomai, to watch. The seeing place of the Greek theatre.',
    inApp: 'Your watchlist and archive for films and series.',
    actions: [
      'Add titles and track seasons and episodes',
      'Move titles between Watchlist, Watching and Watched',
      'Spin the wheel when you cannot choose',
    ],
    released: false,
  },
  {
    key: 'journal',
    number: '04',
    greek: 'Hypomnemata',
    plain: 'Journal',
    meaning: 'Notes kept as reminders. A personal notebook for thinking over your own life.',
    inApp: 'Your private writing space. Entries save as you type.',
    actions: [
      'Write freely, or answer three daily questions',
      'Add a photo, a voice note or a mention',
      'Mark any entry Private',
    ],
    released: false,
  },
  {
    key: 'habits',
    number: '05',
    greek: 'Askesis',
    plain: 'Habits',
    meaning: 'Training or practice. The root of the word ascetic: effort repeated until it shapes you.',
    inApp: 'Your habit tracker, for every kind of habit.',
    actions: [
      'Track yes or no, counted, timed, scheduled and quit habits',
      'Hold to confirm each log',
      'Watch streaks and a heatmap build',
    ],
    released: false,
  },
  {
    key: 'focus',
    number: '06',
    greek: 'Kairos',
    plain: 'Focus',
    meaning: 'The right moment, as against chronos, time measured by the clock.',
    inApp: 'Timed sessions for deep work, reading and watching.',
    actions: [
      'Run a Pomodoro or a custom session',
      'Link a session to a book or a title',
      'Review your session history',
    ],
    released: false,
  },
  {
    key: 'letters',
    number: '07',
    greek: 'Epistole',
    plain: 'Letters',
    meaning: 'Something sent, a letter. The root of the word epistle.',
    inApp: 'Words with a destination, or deliberately without one.',
    actions: [
      'Write unsent letters to say what you cannot say',
      'Create a time capsule hidden until the date you choose',
      'Later, send one letter a day to a friend',
    ],
    released: false,
  },
  {
    key: 'friends',
    number: '08',
    greek: 'Philia',
    plain: 'Friends',
    meaning: 'Friendship and affection. Aristotle gave it two full books of his Nicomachean Ethics.',
    inApp: 'Your circle, by invitation only. Nothing is shared unless you choose.',
    actions: [
      'Add friends by username or invite link',
      'Recommend a book or a film',
      'Compare shelves',
    ],
    released: false,
  },
  {
    key: 'timeline',
    number: '09',
    greek: 'Chronos',
    plain: 'Timeline',
    meaning: 'Time as a measured line running from past to future.',
    inApp: 'Your days and months laid out as one continuous story.',
    actions: [
      'Scroll through everything you did',
      'Jump to any day or month',
      'Open an item from the moment it happened',
    ],
    released: false,
  },
  {
    key: 'settings',
    number: '10',
    greek: 'Oikos',
    plain: 'Settings',
    meaning: 'The household. It gives us economy, household management, and ecology.',
    inApp: 'How your home is arranged.',
    actions: [
      'Switch theme and label style',
      'Set focus defaults and privacy',
      'Export your data or delete your account',
    ],
    released: false,
  },
]
