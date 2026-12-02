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
  const [step, setStep] = useState(0)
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
        className="m-0 w-full max-w-md rounded-card border border-border-strong bg-surface p-6 text-fg"
      >
        <p className="text-xs text-muted">Step {step + 1} of 3</p>
        <h2 id="setup-title" className="mt-2 text-xl font-semibold">
          {label('setup.title')}
        </h2>

        {step === 0 && (
          <div className="mt-6">
            <label htmlFor="setup-book" className="mb-2 block text-sm text-fg">
              A book you want to read
            </label>
            <input
              id="setup-book"
              value={book}
              onChange={(event) => setBook(event.target.value)}
              className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </div>
        )}

        {step === 1 && (
          <div className="mt-6">
            <label htmlFor="setup-movie" className="mb-2 block text-sm text-fg">
              A movie or series you want to watch
            </label>
            <input
              id="setup-movie"
              value={movie}
              onChange={(event) => setMovie(event.target.value)}
              className="min-h-[44px] w-full rounded-card border border-border-strong bg-surface-raised px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            />
          </div>
        )}

        {step === 2 && (
          <fieldset className="mt-6">
            <legend className="mb-3 text-sm text-fg">
              When do you like to make time for this?
            </legend>
            <div className="flex flex-col gap-2">
              {timeOfDayOptions.map((time) => (
                <button
                  key={time}
                  type="button"
                  aria-pressed={timeOfDay === time}
                  onClick={() => setTimeOfDay(time)}
                  className={`min-h-[44px] rounded-card border px-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                    timeOfDay === time
                      ? 'border-accent text-fg'
                      : 'border-border-strong text-muted'
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {step < 2 ? (
            <Button variant="accent" className="w-full" onClick={() => setStep(step + 1)}>
              {label('action.continue')}
            </Button>
          ) : (
            <Button variant="accent" className="w-full" onClick={finish}>
              {label('setup.enter')}
            </Button>
          )}
          <Button variant="outline" className="w-full" onClick={finish}>
            {label('setup.skip')}
          </Button>
        </div>
      </dialog>
    </div>
  )
}
