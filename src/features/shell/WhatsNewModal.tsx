import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { changelog, currentVersion } from '../../data/changelog'
import { useUIStore } from '../../store/useUIStore'

export function WhatsNewModal() {
  const isOpen = useUIStore((state) => state.isWhatsNewOpen)
  const closeWhatsNew = useUIStore((state) => state.closeWhatsNew)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const reducedMotion = useReducedMotion() ?? false
  const features = changelog[currentVersion] ?? []

  useEffect(() => {
    if (!isOpen) return

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    continueRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeWhatsNew()
        return
      }

      if (event.key !== 'Tab' || !continueRef.current) return
      event.preventDefault()
      continueRef.current.focus()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [closeWhatsNew, isOpen])

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <motion.button
            type="button"
            aria-label="Close What's New"
            tabIndex={-1}
            onClick={closeWhatsNew}
            className="absolute inset-0 bg-fg/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
          />
          <motion.dialog
            open
            ref={dialogRef}
            aria-modal="true"
            aria-labelledby="whats-new-title"
            aria-describedby="whats-new-description"
            tabIndex={-1}
            className="relative m-0 max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-line bg-surface p-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] text-fg sm:rounded-2xl sm:pb-6"
            initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
          >
            <div className="flex items-start justify-between gap-4">
              <h2
                id="whats-new-title"
                className="font-bebas text-[32px] uppercase leading-none tracking-wide"
              >
                What&apos;s New
              </h2>
              <span className="mt-1 rounded-full border border-line px-2.5 py-1 text-xs text-muted">
                v{currentVersion}
              </span>
            </div>
            <p id="whats-new-description" className="sr-only">
              New features included in version {currentVersion}.
            </p>
            <ul className="mt-5 flex flex-col gap-4">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-fg">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <footer className="mt-7">
              <button
                ref={continueRef}
                type="button"
                onClick={closeWhatsNew}
                className="h-11 w-full rounded-xl bg-ink text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Continue
              </button>
            </footer>
          </motion.dialog>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
