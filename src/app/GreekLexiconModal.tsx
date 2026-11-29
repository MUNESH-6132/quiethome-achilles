import { useEffect, useState } from 'react'
import { greekLexicon } from '../i18n/lexicon'
import { useLabel } from '../i18n/useLabel'
import { Button } from '../shared/ui/Button'
import { PageTitle } from '../shared/ui/PageTitle'

const DOT_CURSOR =
  "cursor-[url('data:image/svg+xml,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"16\" height=\"16\" viewBox=\"0 0 16 16\"><circle cx=\"8\" cy=\"8\" r=\"4\" fill=\"currentColor\"/></svg>')_8_8,_pointer]"

export function GreekLexiconModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const label = useLabel()
  const [active, setActive] = useState(0)
  const [detailOpen, setDetailOpen] = useState(false)
  const entry = greekLexicon[active]

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (detailOpen) setDetailOpen(false)
        else onClose()
      }
      if (event.key === 'ArrowLeft') {
        setActive((v) => (v - 1 + greekLexicon.length) % greekLexicon.length)
      }
      if (event.key === 'ArrowRight') {
        setActive((v) => (v + 1) % greekLexicon.length)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, detailOpen])

  if (!open || !entry) return null

  return (
    <div
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- full viewport overlay must stay a div
      role="dialog"
      aria-modal="true"
      aria-label={label('lexicon.title')}
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-bg text-fg"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <PageTitle>{label('lexicon.title')}</PageTitle>
            <p className="mt-1 text-sm text-muted">{label('lexicon.subtitle')}</p>
          </div>
          <Button variant="outline" onClick={onClose}>
            {label('lexicon.close')}
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-1">
          {greekLexicon.map((item, index) => (
            <button
              key={item.greek}
              type="button"
              onClick={() => setActive(index)}
              aria-current={index === active ? 'true' : undefined}
              className={`flex min-h-[44px] flex-col justify-center px-1 py-2 text-left transition-colors ${
                index === active ? 'text-accent-text' : 'text-muted hover:text-fg'
              }`}
            >
              <span className="text-sm font-medium">{item.greek}</span>
              <span className="text-xs opacity-80">{item.plain}</span>
            </button>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            aria-label={`Open ${entry.greek}`}
            className={`flex w-72 flex-col overflow-hidden rounded-card border border-border-strong bg-bg text-left ${DOT_CURSOR}`}
          >
            <img src={entry.image} alt={entry.imageAlt} className="h-56 w-full object-cover" />
            <div className="flex flex-col gap-1 p-4">
              <span className="text-sm font-medium text-fg">{entry.greek}</span>
              <span className="text-sm text-muted">{entry.plain}</span>
              <span className="text-sm text-muted">{entry.doctrine}</span>
            </div>
          </button>
        </div>

        {detailOpen && (
          <div className="fixed inset-0 z-10 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Close detail"
              onClick={() => setDetailOpen(false)}
              className="absolute inset-0 bg-bg"
            />
            <div className="relative grid w-full max-w-4xl gap-6 rounded-card border border-border-strong bg-bg p-6 md:grid-cols-2">
              <figure>
                <img
                  src={entry.image}
                  alt={entry.imageAlt}
                  className="w-full rounded-card border border-divider"
                />
                <figcaption className="mt-2 text-sm text-muted">
                  Plate {entry.index}. {entry.greek}, {entry.meaning.toLowerCase()}.
                </figcaption>
              </figure>
              <div>
                <h2 className="text-3xl font-medium text-fg">{entry.greek}</h2>
                <p className="text-sm text-muted">{entry.plain}</p>
                <p className="mt-4 text-sm text-fg">{entry.doctrine}</p>
                <p className="mt-3 text-sm text-muted">{entry.thinker}</p>
                <blockquote className="mt-4 border-l-2 border-accent pl-3 text-sm text-fg">
                  {entry.quote}
                </blockquote>
                <p className="mt-4 text-sm text-muted">{entry.practice}</p>
                <p className="mt-2 text-sm text-muted">{entry.note}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
