import { useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { APP_NAME } from '../shared/config'

export function IntroSplash({ onComplete }: { onComplete: () => void }) {
  const reduceMotion = useReducedMotion() ?? false

  useEffect(() => {
    if (reduceMotion) onComplete()
  }, [reduceMotion, onComplete])

  return (
    <output
      aria-label={APP_NAME}
      className="fixed inset-0 flex items-center justify-center bg-base"
    >
      <motion.p
        initial={{ opacity: 0 }}
        animate={reduceMotion ? { opacity: 1 } : { opacity: [0, 1, 1, 0] }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 2.5, times: [0, 0.6, 0.8, 1], ease: 'easeInOut' }
        }
        onAnimationComplete={reduceMotion ? undefined : onComplete}
        className="font-bebas text-6xl text-ink"
      >
        {APP_NAME}
      </motion.p>
    </output>
  )
}
