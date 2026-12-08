import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useAuthOptional } from '../../app/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { getSupabaseClient } from '../../shared/supabase/client'
import { PressableScale } from '../../shared/ui/PressableScale'

const staggerContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
}

const staggerItemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: 'easeOut' as const },
  },
}

const MEDITATIONS_BOOK = {
  id: crypto.randomUUID(),
  title: 'Meditations',
  creator: 'Marcus Aurelius',
  year: 180,
  status: 'reading' as const,
  progress_pct: 0,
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
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [birthday, setBirthday] = useState('')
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

    try {
      const result = await supabase.from('books').upsert({
        ...MEDITATIONS_BOOK,
        id: MEDITATIONS_BOOK.id,
        user_id: userId,
        client_id: MEDITATIONS_BOOK.id,
      })
      if (result?.error) {
        console.error('Failed to seed Meditations book:', result.error)
      }
    } catch (error) {
      console.error('Failed to seed Meditations book:', error)
    }

    try {
      const result = await supabase.from('titles').upsert({
        ...SEVENTH_SEAL_MOVIE,
        id: SEVENTH_SEAL_MOVIE.id,
        user_id: userId,
        client_id: SEVENTH_SEAL_MOVIE.id,
      })
      if (result?.error) {
        console.error('Failed to seed The Seventh Seal title:', result.error)
      }
    } catch (error) {
      console.error('Failed to seed The Seventh Seal title:', error)
    }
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

  function handleBirthdayContinue() {
    const value = birthday.trim()
    if (value) localStorage.setItem('achilles_birthday', value)
    setStep(3)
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
            <motion.div
              key="step-1"
              variants={reducedMotion ? undefined : staggerContainerVariants}
              initial={reducedMotion ? false : 'hidden'}
              animate="visible"
              className="flex flex-col items-center gap-4 text-center"
            >
              <motion.p
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="font-title text-sm uppercase tracking-wider text-charcoal/70"
              >
                A PRACTICE OF ATTENTION
              </motion.p>
              <motion.h2
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="font-bebas text-3xl md:text-5xl tracking-tight text-charcoal"
              >
                WELCOME TO ACHILLES
              </motion.h2>
              <motion.p
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="font-quote text-base md:text-lg leading-relaxed text-charcoal max-w-sm"
              >
                A quiet record of a life. Your sanctuary is ready.
              </motion.p>
              <motion.div
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="mt-8 w-full"
              >
                <PressableScale className="w-full">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-11 w-full rounded-md bg-charcoal text-warm-paper px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Begin
                  </button>
                </PressableScale>
              </motion.div>
            </motion.div>
          ) : step === 2 ? (
            <motion.div
              key="step-2"
              variants={reducedMotion ? undefined : staggerContainerVariants}
              initial={reducedMotion ? false : 'hidden'}
              animate="visible"
              className="flex flex-col gap-4"
            >
              <motion.h2
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="font-title text-xl md:text-2xl tracking-tight text-charcoal"
              >
                When were you born?
              </motion.h2>
              <motion.div variants={reducedMotion ? undefined : staggerItemVariants}>
                <input
                  type="date"
                  aria-label="When were you born?"
                  value={birthday}
                  onChange={(event) => setBirthday(event.target.value)}
                  className="min-h-11 w-full rounded-md border border-hairline bg-warm-paper px-4 text-sm text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                />
              </motion.div>
              <motion.div
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="mt-4 w-full"
              >
                <PressableScale className="w-full">
                  <button
                    type="button"
                    onClick={handleBirthdayContinue}
                    className="min-h-11 w-full rounded-md bg-charcoal text-warm-paper px-6 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    Continue
                  </button>
                </PressableScale>
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="step-3"
              variants={reducedMotion ? undefined : staggerContainerVariants}
              initial={reducedMotion ? false : 'hidden'}
              animate="visible"
              className="flex flex-col gap-4"
            >
              <motion.h2
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="font-title text-xl md:text-2xl tracking-tight text-charcoal"
              >
                HOW WOULD YOU LIKE TO BEGIN?
              </motion.h2>
              <motion.div variants={reducedMotion ? undefined : staggerItemVariants}>
                <PressableScale className="w-full">
                  <button
                    type="button"
                    onClick={handleClassics}
                    className="w-full min-h-11 p-5 flex flex-row items-center gap-4 text-left rounded-md border border-hairline bg-warm-paper text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="text-2xl">📚</span>
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-base font-semibold">Start with the Classics</span>
                      <span className="text-xs text-charcoal/60">Meditations &amp; The Seventh Seal</span>
                    </div>
                  </button>
                </PressableScale>
              </motion.div>
              <motion.div variants={reducedMotion ? undefined : staggerItemVariants}>
                <PressableScale className="w-full">
                  <button
                    type="button"
                    onClick={handleCleanSlate}
                    className="w-full min-h-11 p-5 flex flex-row items-center gap-4 text-left rounded-md border border-hairline bg-warm-paper text-charcoal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="text-2xl">📖</span>
                    <div className="flex flex-col gap-1">
                      <span className="font-title text-base font-semibold">Start from Scratch</span>
                      <span className="text-xs text-charcoal/60">A clean slate for your sanctuary</span>
                    </div>
                  </button>
                </PressableScale>
              </motion.div>
              <motion.p
                variants={reducedMotion ? undefined : staggerItemVariants}
                className="mt-2 text-xs text-center text-charcoal/50"
              >
                You can always add books and films later.
              </motion.p>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
