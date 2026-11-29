import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../shared/ui/Button'
import { PageTitle } from '../../shared/ui/PageTitle'
import { SegmentedControl } from '../../shared/ui/SegmentedControl'
import { useTheme } from '../../app/ThemeContext'
import { useLabelStyle } from '../../app/LabelStyleContext'
import { useAuthOptional } from '../../app/AuthContext'
import { useLabel } from '../../i18n/useLabel'
import type { LabelKey } from '../../i18n/plain'

const TOTAL_STEPS = 3

const focusChoices: { key: LabelKey; value: string }[] = [
  { key: 'onboarding.choiceReading', value: 'reading' },
  { key: 'onboarding.choiceCinema', value: 'cinema' },
  { key: 'onboarding.choiceJournal', value: 'journal' },
  { key: 'onboarding.choiceDiscipline', value: 'discipline' },
]

export function OnboardingPage() {
  const label = useLabel()
  const navigate = useNavigate()
  const { theme, setTheme } = useTheme()
  const { labelStyle, setLabelStyle, openLexicon } = useLabelStyle()
  const auth = useAuthOptional()

  const [step, setStep] = useState(1)
  const [focus, setFocus] = useState<string[]>([])

  function toggleFocus(value: string) {
    setFocus((current) =>
      current.includes(value) ? current.filter((v) => v !== value) : [...current, value],
    )
  }

  function finish() {
    // A real session already reports 'ready'; demo mode advances its in-memory state.
    if (auth?.isDemo) auth.enterDemo()
    navigate('/')
  }

  function advance() {
    if (step < TOTAL_STEPS) setStep(step + 1)
    else finish()
  }

  const question =
    step === 1
      ? label('onboarding.question1')
      : step === 2
        ? label('onboarding.question2')
        : label('onboarding.question3')

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 px-4 py-12">
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">
          {label('onboarding.step')} {step} / {TOTAL_STEPS}
        </p>
        <PageTitle>{question}</PageTitle>
      </div>

      {step === 1 && (
        <div className="flex flex-col gap-3">
          {focusChoices.map((choice) => {
            const selected = focus.includes(choice.value)
            return (
              <button
                key={choice.value}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFocus(choice.value)}
                className={`flex min-h-[44px] items-center justify-center rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                  selected
                    ? 'border-border-strong bg-fg text-bg'
                    : 'border-divider bg-transparent text-muted hover:text-fg'
                }`}
              >
                {label(choice.key)}
              </button>
            )
          })}
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col items-center gap-4">
          <SegmentedControl
            aria-label={label('onboarding.question2')}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'dark', label: label('theme.dark') },
              { value: 'light', label: label('theme.light') },
            ]}
          />
          <div className="w-full rounded-card border border-divider bg-surface p-5">
            <p className="text-sm text-fg">{label('app.tagline')}</p>
            <p className="mt-1 text-xs text-muted">{label('settings.preview')}</p>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col items-center gap-4">
          <SegmentedControl
            aria-label={label('onboarding.question3')}
            value={labelStyle}
            onChange={setLabelStyle}
            options={[
              { value: 'plain', label: label('label.plain') },
              { value: 'greek', label: label('label.greek') },
            ]}
          />
          <div className="w-full rounded-card border border-divider bg-surface p-5">
            <p className="text-sm text-fg">{label('settings.preview')}</p>
            <p className="mt-1 text-xs text-muted">{label('nav.home')}</p>
            <Button
              variant="outline"
              className="mt-3 w-auto min-h-[44px]"
              onClick={() => openLexicon()}
            >
              Learn the Greek names
            </Button>
          </div>
        </div>
      )}

      <Button variant="primary" className="w-full" onClick={advance}>
        {step === TOTAL_STEPS ? label('onboarding.finishCta') : label('action.continue')}
      </Button>
    </div>
  )
}
