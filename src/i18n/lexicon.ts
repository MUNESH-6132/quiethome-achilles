export type LexiconEntry = {
  plain: string
  greek: string
  meaning: string
  thinker: string
  note: string
}

export const greekLexicon: LexiconEntry[] = [
  {
    plain: 'Home',
    greek: 'Agora',
    meaning: 'The gathering place',
    thinker: '',
    note: 'Where the day begins.',
  },
  {
    plain: 'Books',
    greek: 'Bibliotheke',
    meaning: 'A place for books',
    thinker: '',
    note: 'A shelf of one own.',
  },
  {
    plain: 'Movies and Shows',
    greek: 'Theatron',
    meaning: 'A place for seeing',
    thinker: '',
    note: 'What you watched and why.',
  },
  {
    plain: 'Journal',
    greek: 'Hypomnemata',
    meaning: 'Notes to oneself',
    thinker: 'Marcus Aurelius',
    note: 'Private notes, never published.',
  },
  {
    plain: 'Habits',
    greek: 'Askesis',
    meaning: 'Training, practice',
    thinker: 'Epictetus',
    note: 'Small daily acts.',
  },
  {
    plain: 'Focus',
    greek: 'Kairos',
    meaning: 'The right moment',
    thinker: '',
    note: 'Time given full attention.',
  },
  {
    plain: 'Letters',
    greek: 'Epistole',
    meaning: 'A message sent',
    thinker: 'Seneca',
    note: 'Words for one reader.',
  },
  {
    plain: 'Friends',
    greek: 'Philia',
    meaning: 'Friendship, love of friends',
    thinker: 'Aristotle',
    note: 'Held lightly.',
  },
  {
    plain: 'Timeline',
    greek: 'Chronos',
    meaning: 'Time, the years',
    thinker: '',
    note: 'A life in order.',
  },
  {
    plain: 'Settings',
    greek: 'Oikos',
    meaning: 'The household',
    thinker: '',
    note: 'How the app lives with you.',
  },
]