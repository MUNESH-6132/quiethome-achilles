import { useLabel } from '../i18n/useLabel'
import { BrandMark } from '../shared/ui/BrandMark'
import { Button } from '../shared/ui/Button'
import { useLabelStyle } from './LabelStyleContext'

export function IntroPopup({
  open,
  isDemo,
  onComplete,
}: {
  open: boolean
  isDemo: boolean
  onComplete: () => void
}) {
  const label = useLabel()
  const { labelStyle, setLabelStyle, closeLexicon } = useLabelStyle()

  if (!open || isDemo || localStorage.getItem('introSeen') === '1') return null

  function finish() {
    localStorage.setItem('introSeen', '1')
    onComplete()
  }

  function chooseStyle(style: 'plain' | 'greek') {
    setLabelStyle(style)
    if (style === 'greek') closeLexicon()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <dialog
        open
        aria-modal="true"
        aria-labelledby="intro-title"
        className="m-0 w-full max-w-md rounded-card border border-border-strong bg-surface p-6 text-fg"
      >
        <div className="mb-6">
          <BrandMark />
        </div>
        <h2 id="intro-title" className="text-xl font-semibold">
          {label('intro.title')}
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-4">
          {(['plain', 'greek'] as const).map((style) => (
            <button
              key={style}
              type="button"
              aria-pressed={labelStyle === style}
              onClick={() => chooseStyle(style)}
              className={`min-h-[96px] rounded-card border p-4 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                labelStyle === style
                  ? 'border-accent text-fg'
                  : 'border-border-strong text-muted'
              }`}
            >
              {label(`label.${style}`)}
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-3">
          <Button variant="accent" className="w-full" onClick={finish}>
            {label('action.continue')}
          </Button>
          <Button variant="outline" className="w-full" onClick={finish}>
            {label('intro.skip')}
          </Button>
        </div>
      </dialog>
    </div>
  )
}
