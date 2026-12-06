import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useAuthOptional } from '../../app/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { getSupabaseClient } from '../../shared/supabase/client'
import { searchBooks } from '../../lib/openlibrary'
import { searchMovies } from '../../lib/tmdb'

const MEDITATIONS_BOOK = {
  id: crypto.randomUUID(),
  title: 'Meditations',
  creator: 'Marcus Aurelius',
  year: 180,
  status: 'reading' as const,
  progress: 0,
  source: 'manual' as const,
  match_state: 'none' as const,
}

const SEVENTH_SEAL_MOVIE = {
  id: crypto.randomUUID(),
  title: 'The Seventh Seal',
  creator: 'Ingmar Bergman',
  year: 1957,
  media_type: 'movie' as const,
  status: 'watchlist' as const,
  season: 1,
  episode: 0,
  source: 'manual' as const,
  match_state: 'none' as const,
}

export function WelcomeModal({
  open,
  bookCount,
  movieCount,
  journalCount,
  onComplete,
}: {
  open: boolean
  bookCount: number
  movieCount: number
  journalCount: number
  onComplete: () => void
}) {
  const [step, setStep] = useState<1 | 2>(1)
  const isDemoMode = useAuthStore((state) => state.isDemoMode)
  const auth = useAuthOptional()
  const userId = auth?.user?.id
  const reducedMotion = useReducedMotion() ?? false

  const hasContent = bookCount > 0 || movieCount > 0 || journalCount > 0
  const alreadyOnboarded = localStorage.getItem('achilles_onboarded') === 'true'

  if (!open || isDemoMode || hasContent || alreadyOnboarded) return null

  async function setOnboarded() {
    localStorage.setItem('achilles_onboarded', 'true')
    const supabase = getSupabaseClient()
    if (supabase && userId) {
      await supabase.auth.updateUser({
        data: { has_onboarded: true },
      })
    }
  }

  async function seedDemoData() {
    const supabase = getSupabaseClient()
    if (!supabase || !userId) return

    let meditationsCover = 'https://covers.openlibrary.org/b/id/12691901-L.jpg'
    let seventhSealPoster: string | null = null

    try {
      const books = await searchBooks('Meditations')
      if (books[0]?.cover_i) {
        meditationsCover = `https://covers.openlibrary.org/b/id/${books[0].cover_i}-L.jpg`
      }
    } catch (error) {
      console.error('Failed to fetch Meditations cover:', error)
    }

    try {
      const movies = await searchMovies('The Seventh Seal')
      if (movies[0]?.poster_path) {
        seventhSealPoster = `https://image.tmdb.org/t/p/w500${movies[0].poster_path}`
      }
    } catch (error) {
      console.error('Failed to fetch The Seventh Seal poster:', error)
    }

    await supabase.from('books').upsert({
      ...MEDITATIONS_BOOK,
      id: MEDITATIONS_BOOK.id,
      user_id: userId,
      client_id: MEDITATIONS_BOOK.id,
      cover_id: meditationsCover,
    })
    await supabase.from('movies').upsert({
      ...SEVENTH_SEAL_MOVIE,
      id: SEVENTH_SEAL_MOVIE.id,
      user_id: userId,
      client_id: SEVENTH_SEAL_MOVIE.id,
      cover_id: seventhSealPoster,
    })
  }

  async function handleClassics() {
    await seedDemoData()
    await setOnboarded()
    onComplete()
  }

  async function handleCleanSlate() {
    await setOnboarded()
    onComplete()
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-fg/20 md:items-center md:p-4"
      >
        <motion.div
          initial={reducedMotion ? false : { y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reducedMotion ? undefined : { y: '100%', opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.3 }}
          className="static m-0 w-full max-w-md rounded-lg border border-hairline bg-warm-paper p-5 md:p-8 shadow-card"
        >
          {step === 1 ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <p className="font-title text-sm uppercase tracking-wider text-charcoal/70">
                A PRACTICE OF ATTENTION
              </p>
              <h2 className="font-bebas text-3xl md:text-5xl tracking-tight text-charcoal">
                WELCOME TO ACHILLES
              </h2>
              <p className="font-quote text-base md:text-lg leading-relaxed text-charcoal max-w-sm">
                A quiet record of a life. Your sanctuary is ready.
              </p>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="mt-8 min-h-11 w-full rounded-md bg-charcoal text-warm-paper px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Begin
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h2 className="font-title text-xl md:text-2xl tracking-tight text-charcoal">
                HOW WOULD YOU LIKE TO BEGIN?
              </h2>
              <motion.button
                type="button"
                onClick={handleClassics}
                className="p-5 flex flex-row items-center gap-4 rounded-md border border-hairline bg-warm-paper text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="text-2xl">📚</span>
                <div className="flex flex-col gap-1">
                  <span className="font-title text-base font-semibold">Start with the Classics</span>
                  <span className="text-xs text-charcoal/60">Meditations &amp; The Seventh Seal</span>
                </div>
              </motion.button>
              <motion.button
                type="button"
                onClick={handleCleanSlate}
                className="p-5 flex flex-row items-center gap-4 rounded-md border border-hairline bg-warm-paper text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <span className="text-2xl">📖</span>
                <div className="flex flex-col gap-1">
                  <span className="font-title text-base font-semibold">Start from Scratch</span>
                  <span className="text-xs text-charcoal/60">A clean slate for your sanctuary</span>
                </div>
              </motion.button>
              <p className="mt-2 text-xs text-center text-charcoal/50">
                You can always add books and films later.
              </p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
