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
        className="m-0 w-full max-w-2xl rounded-card border border-divider bg-surface p-6 text-fg sm:p-8"
      >
        <div className="mb-6">
          <BrandMark />
        </div>
        <h2 id="intro-title" className="text-2xl font-semibold">
          {label('intro.title')}
        </h2>
        <p className="mt-2 max-w-prose text-sm leading-6 text-muted">
          This archive is built for quiet focus. Choose whether your navigation uses
          the classic Greek titles or plain functional labels. You can switch
          anytime in Settings.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(['plain', 'greek'] as const).map((style) => (
            <button
              key={style}
              type="button"
              aria-pressed={labelStyle === style}
              onClick={() => chooseStyle(style)}
              className={`flex min-h-32 flex-col items-start gap-2 rounded-card border p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                labelStyle === style
                  ? 'border-accent text-fg'
                  : 'border-border-strong text-muted'
              }`}
            >
              <span className="text-base font-semibold text-fg">
                {style === 'greek' ? 'Greek titles' : 'Plain titles'}
              </span>
              <span className="text-xs leading-5 text-muted">
                {style === 'greek'
                  ? 'The Citadel, Library, Screening Room, Ledger, Focus'
                  : 'Home, Books, Movies and Series, Journal, To Do and Timer'}
              </span>
            </button>
          ))}
        </div>
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
          <Button variant="outline" onClick={finish}>
            {label('intro.skip')}
          </Button>
          <Button variant="primary" onClick={finish}>
            Begin 3-step setup
          </Button>
        </footer>
      </dialog>
    </div>
  )
}
