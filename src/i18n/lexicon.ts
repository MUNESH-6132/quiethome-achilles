import img01 from '../assets/lexicon/01-agora.jpg'
import img02 from '../assets/lexicon/02-bibliotheke.jpg'
import img03 from '../assets/lexicon/03-theatron.svg'
import img04 from '../assets/lexicon/04-hypomnemata.jpg'
import img05 from '../assets/lexicon/05-askesis.jpg'
import img06 from '../assets/lexicon/06-kairos.jpg'
import img07 from '../assets/lexicon/07-epistole.jpg'
import img08 from '../assets/lexicon/08-philia.jpg'
import img09 from '../assets/lexicon/09-chronos.jpg'
import img10 from '../assets/lexicon/10-oikos.jpg'

export type LexiconEntry = {
  index: string
  plain: string
  greek: string
  meaning: string
  thinker: string
  doctrine: string
  quote: string
  practice: string
  note: string
  image: string
  imageAlt: string
}

export const greekLexicon: LexiconEntry[] = [
  {
    index: '01',
    plain: 'Home',
    greek: 'Agora',
    meaning: 'The gathering place',
    thinker: 'Socrates',
    doctrine: 'The examined life begins in public speech',
    quote: 'The unexamined life is not worth living.',
    practice: 'Say the thought aloud before you trust it.',
    note: 'Where the day begins. The place where speech and thought meet.',
    image: img01,
    imageAlt: 'Agora',
  },
  {
    index: '02',
    plain: 'Books',
    greek: 'Bibliotheke',
    meaning: 'A place for books',
    thinker: 'Callimachus',
    doctrine: 'Ordered memory is a form of care',
    quote: 'A great book is a great evil, said the poet, and then he wrote one.',
    practice: 'Shelve one book by the question it answers.',
    note: "A shelf of one's own. Order is a form of care.",
    image: img02,
    imageAlt: 'Bibliotheke',
  },
  {
    index: '03',
    plain: 'Movies and Shows',
    greek: 'Theatron',
    meaning: 'A place for seeing',
    thinker: 'Sophocles',
    doctrine: 'Witnessed suffering teaches pity',
    quote: 'Nothing is so painful to the human mind as a great and sudden change.',
    practice: 'Name what the story asked you to feel.',
    note: 'What you watched and why. Seeing shapes the soul.',
    image: img03,
    imageAlt: 'Theatron',
  },
  {
    index: '04',
    plain: 'Journal',
    greek: 'Hypomnemata',
    meaning: 'Notes to oneself',
    thinker: 'Marcus Aurelius',
    doctrine: 'Unvarnished dialogue with oneself',
    quote: 'Look within. Within is the fountain of good.',
    practice: 'Write the sentence you would not say aloud.',
    note: 'Private notes, never published. Remember to remember.',
    image: img04,
    imageAlt: 'Hypomnemata',
  },
  {
    index: '05',
    plain: 'Habits',
    greek: 'Askesis',
    meaning: 'Training, practice',
    thinker: 'Epictetus',
    doctrine: 'Daily mastery of instinct',
    quote: 'No great thing is created suddenly.',
    practice: 'Repeat one small act until it stops needing will.',
    note: 'Small daily acts. Excellence is a habit.',
    image: img05,
    imageAlt: 'Askesis',
  },
  {
    index: '06',
    plain: 'Focus',
    greek: 'Kairos',
    meaning: 'The right moment',
    thinker: 'Zeno',
    doctrine: 'The seized moment, not the counted hour',
    quote: 'Well begun is half done.',
    practice: 'Give one hour its whole attention.',
    note: 'Time given full attention. Not every hour is equal.',
    image: img06,
    imageAlt: 'Kairos',
  },
  {
    index: '07',
    plain: 'Letters',
    greek: 'Epistole',
    meaning: 'A message sent',
    thinker: 'Seneca',
    doctrine: 'Distance made intimate by words',
    quote: 'We suffer more often in imagination than in reality.',
    practice: 'Write to one reader, not to a crowd.',
    note: 'Words for one reader. Distance made close.',
    image: img07,
    imageAlt: 'Epistole',
  },
  {
    index: '08',
    plain: 'Friends',
    greek: 'Philia',
    meaning: 'Friendship, love of friends',
    thinker: 'Aristotle',
    doctrine: 'Friendship as shared virtue',
    quote: 'A friend is a second self.',
    practice: 'Choose company that makes you better.',
    note: 'Held lightly. Company without noise.',
    image: img08,
    imageAlt: 'Philia',
  },
  {
    index: '09',
    plain: 'Timeline',
    greek: 'Chronos',
    meaning: 'Time, the years',
    thinker: 'Heraclitus',
    doctrine: 'The river that never repeats',
    quote: 'No man ever steps in the same river twice.',
    practice: 'Mark the year by what changed in you.',
    note: 'A life in order. You cannot step twice.',
    image: img09,
    imageAlt: 'Chronos',
  },
  {
    index: '10',
    plain: 'Settings',
    greek: 'Oikos',
    meaning: 'The household',
    thinker: 'Xenophon',
    doctrine: 'The household as an ordered soul',
    quote: 'Order is the first law of the house.',
    practice: 'Arrange the room before you arrange the day.',
    note: 'How the app lives with you. Order at home.',
    image: img10,
    imageAlt: 'Oikos',
  },
]
