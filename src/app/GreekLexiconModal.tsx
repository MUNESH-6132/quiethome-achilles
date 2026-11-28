import { useEffect } from 'react'
import { greekLexicon } from '../i18n/lexicon'
import { useLabel } from '../i18n/useLabel'
import { Button } from '../shared/ui/Button'

export function GreekLexiconModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const label = useLabel()

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    /* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg/80 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
    <dialog
        open
        aria-modal="true"
        aria-labelledby="greek-lexicon-title"
        className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-card border border-divider bg-surface p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="greek-lexicon-title"
              className="text-xl font-semibold text-fg"
            >
              {label('lexicon.title')}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {label('lexicon.subtitle')}
            </p>
          </div>
          <Button variant="outline" onClick={onClose}>
            {label('lexicon.close')}
          </Button>
        </div>
        <ul className="mt-6 flex flex-col gap-4">
          {greekLexicon.map((entry) => (
            <li
              key={entry.greek}
              className="border-t border-divider pt-4 first:border-t-0 first:pt-0"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-lg font-medium text-fg">
                  {entry.greek}
                </span>
                <span className="text-sm text-muted">{entry.plain}</span>
              </div>
              <p className="mt-1 text-sm text-fg">{entry.meaning}</p>
              {entry.thinker ? (
                <p className="mt-1 text-sm text-muted">{entry.thinker}</p>
              ) : null}
              <p className="mt-1 text-sm text-muted">{entry.note}</p>
            </li>
          ))}
        </ul>
      </dialog>
    </div>
  )
}