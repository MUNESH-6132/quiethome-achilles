import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useAuthOptional } from '../../app/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { getSupabaseClient } from '../../shared/supabase/client'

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

    await supabase.from('books').upsert({
      ...MEDITATIONS_BOOK,
      id: MEDITATIONS_BOOK.id,
      user_id: userId,
      client_id: MEDITATIONS_BOOK.id,
    })
    await supabase.from('movies').upsert({
      ...SEVENTH_SEAL_MOVIE,
      id: SEVENTH_SEAL_MOVIE.id,
      user_id: userId,
      client_id: SEVENTH_SEAL_MOVIE.id,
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
          className="static m-0 w-full max-w-md rounded-2xl border border-line bg-surface p-6 md:p-8 md:rounded-3xl shadow-card"
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="font-bebas text-2xl md:text-[40px] tracking-wider text-fg">
              WELCOME TO ACHILLES
            </h2>
            <p className="font-editorial text-base md:text-lg leading-relaxed text-fg/80 max-w-sm">
              A quiet record of a life. Your sanctuary is ready.
            </p>
          </div>
          <footer className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleClassics}
              className="min-h-11 w-full rounded-xl bg-ink text-base px-6 text-sm font-medium text-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Start with the Classics
            </button>
            <button
              type="button"
              onClick={handleCleanSlate}
              className="min-h-11 w-full rounded-xl border border-line bg-transparent text-base px-6 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Start with a Clean Slate
            </button>
          </footer>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
