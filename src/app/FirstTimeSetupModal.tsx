import { useState } from 'react'
import { useLabel } from '../i18n/useLabel'
import { Button } from '../shared/ui/Button'

const timeOfDayOptions = ['Morning', 'Midday', 'Evening'] as const

export function FirstTimeSetupModal({
  open,
  isDemo,
  onComplete,
}: {
  open: boolean
  isDemo: boolean
  onComplete: () => void
}) {
  const label = useLabel()
  const [book, setBook] = useState('')
  const [movie, setMovie] = useState('')
  const [timeOfDay, setTimeOfDay] = useState<(typeof timeOfDayOptions)[number] | null>(null)

  if (!open || isDemo || localStorage.getItem('setupDone') === '1') return null

  function finish() {
    localStorage.setItem('setupDone', '1')
    onComplete()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <dialog
        open
        aria-modal="true"
        aria-labelledby="setup-title"
        className="m-0 w-full max-w-2xl rounded-card border border-divider bg-surface p-6 text-fg sm:p-8"
      >
        <header className="flex items-start justify-between gap-4 border-b border-divider pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">First Time Setup</p>
            <h2 id="setup-title" className="mt-1 font-bebas-neue text-[32px] leading-[34px] text-fg">
              {label('setup.title')}
            </h2>
          </div>
          <span className="shrink-0 pt-1 text-xs tabular-nums text-muted">3 steps</span>
        </header>

        <div className="mt-6 flex flex-col gap-4">
          <label
            htmlFor="setup-book"
            className="flex flex-col gap-2 rounded border border-divider bg-bg p-4 text-xs uppercase tracking-wider text-muted"
          >
            Step 1 of 3: Add 1 book
            <input
              id="setup-book"
              aria-label="First book"
              value={book}
              onChange={(event) => setBook(event.target.value)}
              className="min-h-[44px] w-full rounded border border-divider bg-surface px-3 text-sm normal-case tracking-normal text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </label>
          <label
            htmlFor="setup-movie"
            className="flex flex-col gap-2 rounded border border-divider bg-bg p-4 text-xs uppercase tracking-wider text-muted"
          >
            Step 2 of 3: Add 1 movie
            <input
              id="setup-movie"
              aria-label="First movie"
              value={movie}
              onChange={(event) => setMovie(event.target.value)}
              className="min-h-[44px] w-full rounded border border-divider bg-surface px-3 text-sm normal-case tracking-normal text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </label>
          <fieldset className="rounded border border-divider bg-bg p-4">
            <legend className="px-1 text-xs uppercase tracking-wider text-muted">
              Step 3 of 3: When do you reflect best?
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {timeOfDayOptions.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={timeOfDay === time}
                  onClick={() => setTimeOfDay(time)}
                  className={`min-h-[44px] rounded-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    timeOfDay === time
                      ? 'border-fg bg-fg text-bg'
                      : 'border-divider bg-surface text-fg'
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
          <Button variant="outline" onClick={finish}>
            {label('setup.skip')}
          </Button>
          <Button variant="primary" onClick={finish}>
            {label('setup.enter')}
          </Button>
        </footer>
      </dialog>
    </div>
  )
}
